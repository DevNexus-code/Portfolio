import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/config";

const FIREBASE_SESSION_COOKIE_NAME = "firebase_admin_session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isAdminArea =
    pathname.startsWith("/admin") || pathname.startsWith("/control-room");
  if (!isAdminArea) {
    return NextResponse.next();
  }

  const isLoginRoute =
    pathname === "/control-room/login" || pathname === "/admin/login";
  if (isLoginRoute) {
    return NextResponse.next();
  }

  // Allow Firebase session cookie through to server-side cryptographic validation
  const hasFirebaseCookie = Boolean(
    request.cookies.get(FIREBASE_SESSION_COOKIE_NAME)?.value
  );
  if (hasFirebaseCookie) {
    return NextResponse.next();
  }

  const url = getSupabaseUrl();
  const anonKey = getSupabaseAnonKey();

  if (!url || !anonKey) {
    const loginUrl = new URL("/control-room/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/control-room/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/control-room/:path*"],
};
