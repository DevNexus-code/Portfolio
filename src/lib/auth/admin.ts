import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { verifyFirebaseSessionCookie } from "@/lib/firebase/server";

export interface AdminUserRecord {
  id: string;
  email: string;
  role: "owner" | "admin";
  is_active: boolean;
}

export interface AdminSessionResult {
  configured: boolean;
  user: User | null;
  adminUser: AdminUserRecord | null;
  errorReason:
    | "unconfigured"
    | "unauthenticated"
    | "not_authorized_admin"
    | null;
}

export async function getAdminSession(): Promise<AdminSessionResult> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      user: null,
      adminUser: null,
      errorReason: "unconfigured",
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      user: null,
      adminUser: null,
      errorReason: "unconfigured",
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      configured: true,
      user: null,
      adminUser: null,
      errorReason: "unauthenticated",
    };
  }

  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("id, email, role, is_active")
    .eq("id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (adminError || !adminRow) {
    return {
      configured: true,
      user,
      adminUser: null,
      errorReason: "not_authorized_admin",
    };
  }

  return {
    configured: true,
    user,
    adminUser: adminRow as AdminUserRecord,
    errorReason: null,
  };
}

export async function requireAdminSession() {
  const session = await getAdminSession();
  if (!session.configured) {
    redirect("/admin/login?reason=unconfigured");
  }
  if (!session.user || !session.adminUser) {
    const reason =
      session.errorReason === "not_authorized_admin"
        ? "unauthorized"
        : "login_required";
    redirect(`/admin/login?reason=${reason}`);
  }
  return session as {
    configured: true;
    user: User;
    adminUser: AdminUserRecord;
    errorReason: null;
  };
}

export async function verifyAdminApiRequest() {
  const session = await getAdminSession();
  if (!session.configured) {
    return { ok: false as const, status: 503, error: "Supabase is not configured." };
  }
  if (!session.user) {
    return { ok: false as const, status: 401, error: "Authentication required." };
  }
  if (!session.adminUser) {
    return {
      ok: false as const,
      status: 403,
      error: "Account is not authorized as an active GOKULPRASANTH S administrator.",
    };
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false as const, status: 503, error: "Supabase client unavailable." };
  }
  return {
    ok: true as const,
    user: session.user,
    adminUser: session.adminUser,
    supabase,
  };
}

export async function verifyAdminApiRequestWithFirebase() {
  const cookieStore = await cookies();
  const firebaseSessionCookie = cookieStore.get("firebase_admin_session");
  if (!firebaseSessionCookie) {
    return { ok: false as const, status: 401, error: "Firebase authentication required." };
  }
  const firebaseSession = await verifyFirebaseSessionCookie(firebaseSessionCookie.value);
  if (!firebaseSession.ok) {
    return { ok: false as const, status: 403, error: "Firebase administrator account is not authorized." };
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { ok: false as const, status: 503, error: "Supabase client unavailable." };
  }
  return { ok: true as const, firebaseSession, supabase };
}
