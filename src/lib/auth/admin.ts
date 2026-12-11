import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  FIREBASE_SESSION_COOKIE_NAME,
  getAuthorizedAdminEmail,
  verifyFirebaseSessionCookie,
} from "@/lib/firebase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceSupabaseClient } from "@/lib/supabase/service";

export interface AdminUserRecord {
  id: string;
  email: string;
  role: "owner" | "admin";
  is_active: boolean;
}

export interface AdminSessionResult {
  configured: boolean;
  authMethod: "firebase" | "supabase" | null;
  user: User | null;
  adminUser: AdminUserRecord | null;
  errorReason:
    | "unconfigured"
    | "unauthenticated"
    | "not_authorized_admin"
    | null;
}

function isFirebaseServerConfigured(): boolean {
  return Boolean(
    (process.env.FIREBASE_PROJECT_ID ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) &&
      getAuthorizedAdminEmail()
  );
}

export async function getAdminSession(): Promise<AdminSessionResult> {
  const firebaseConfigured = isFirebaseServerConfigured();
  const supabaseConfigured = isSupabaseConfigured();

  // 1. Check verified Firebase Admin session cookie first (primary hidden portal auth)
  if (firebaseConfigured) {
    const cookieStore = await cookies();
    const firebaseCookie = cookieStore.get(FIREBASE_SESSION_COOKIE_NAME)?.value;
    if (firebaseCookie) {
      const fb = await verifyFirebaseSessionCookie(firebaseCookie);
      if (fb.ok) {
        return {
          configured: true,
          authMethod: "firebase",
          user: null,
          adminUser: {
            id: fb.uid,
            email: fb.email,
            role: "owner",
            is_active: true,
          },
          errorReason: null,
        };
      }
    }
  }

  // 2. Fallback to existing Supabase Auth + public.admin_users check
  if (supabaseConfigured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!authError && user) {
        const { data: adminRow, error: adminError } = await supabase
          .from("admin_users")
          .select("id, email, role, is_active")
          .eq("id", user.id)
          .eq("is_active", true)
          .maybeSingle();

        if (adminError || !adminRow) {
          return {
            configured: true,
            authMethod: "supabase",
            user,
            adminUser: null,
            errorReason: "not_authorized_admin",
          };
        }

        return {
          configured: true,
          authMethod: "supabase",
          user,
          adminUser: adminRow as AdminUserRecord,
          errorReason: null,
        };
      }
    }
  }

  if (!firebaseConfigured && !supabaseConfigured) {
    return {
      configured: false,
      authMethod: null,
      user: null,
      adminUser: null,
      errorReason: "unconfigured",
    };
  }

  return {
    configured: true,
    authMethod: null,
    user: null,
    adminUser: null,
    errorReason: "unauthenticated",
  };
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session.configured) {
    redirect("/control-room/login?reason=unconfigured");
  }
  if (!session.adminUser) {
    const reason =
      session.errorReason === "not_authorized_admin"
        ? "unauthorized"
        : "login_required";
    redirect(`/control-room/login?reason=${reason}`);
  }
  return session as {
    configured: true;
    authMethod: "firebase" | "supabase";
    user: User | null;
    adminUser: AdminUserRecord;
    errorReason: null;
  };
}

export async function resolveAdminSupabaseClient(
  authMethod: "firebase" | "supabase" | null
) {
  if (!authMethod) return null;
  if (authMethod === "firebase") {
    // Only use privileged service-role / secret client when authenticated via Firebase;
    // falling back to the unauthenticated anon client would trigger RLS write rejections.
    return createServiceSupabaseClient();
  }
  return await createServerSupabaseClient();
}

export async function verifyAdminApiRequest() {
  const session = await getAdminSession();
  if (!session.configured) {
    return {
      ok: false as const,
      status: 503,
      error: "Admin authentication is not configured.",
    };
  }
  if (!session.adminUser) {
    if (session.errorReason === "not_authorized_admin") {
      return {
        ok: false as const,
        status: 403,
        error:
          "Account is not authorized as an active portfolio administrator.",
      };
    }
    return { ok: false as const, status: 401, error: "Authentication required." };
  }

  const supabase = await resolveAdminSupabaseClient(session.authMethod);

  return {
    ok: true as const,
    authMethod: session.authMethod,
    user: session.user,
    adminUser: session.adminUser,
    supabase,
    persistenceMode: supabase ? ("supabase" as const) : ("workspace" as const),
  };
}
