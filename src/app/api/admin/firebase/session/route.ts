import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createSignedFirebaseAdminCookie,
  FIREBASE_SESSION_COOKIE_NAME,
  verifyFirebaseIdToken,
  verifyFirebaseSessionCookie,
} from "@/lib/firebase/server";

const SESSION_DURATION_MS = 5 * 60 * 60 * 1000;

export async function GET() {
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(FIREBASE_SESSION_COOKIE_NAME)?.value;
  if (!rawCookie) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  const verified = await verifyFirebaseSessionCookie(rawCookie);
  if (!verified.ok) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    email: verified.email,
  });
}

export async function POST(request: Request) {
  const { idToken } = (await request.json().catch(() => ({ idToken: null }))) as {
    idToken?: string | null;
  };
  if (!idToken || typeof idToken !== "string") {
    return NextResponse.json(
      { error: "Authentication token required." },
      { status: 400 }
    );
  }

  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified.ok) {
    const status = verified.reason === "unconfigured" ? 503 : 403;
    return NextResponse.json(
      {
        error:
          verified.reason === "unauthorized"
            ? "Access denied. This Google account is not authorized for admin access."
            : verified.reason === "unconfigured"
              ? "Server admin allowlist configuration is missing."
              : "Authentication verification failed.",
      },
      { status }
    );
  }

  const sessionCookie = await createSignedFirebaseAdminCookie(
    idToken,
    { uid: verified.uid, email: verified.email },
    SESSION_DURATION_MS
  );
  if (!sessionCookie) {
    return NextResponse.json(
      { error: "Unable to create a secure admin session." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(FIREBASE_SESSION_COOKIE_NAME, sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_DURATION_MS / 1000,
    path: "/",
  });

  return NextResponse.json({ ok: true, email: verified.email });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(FIREBASE_SESSION_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
