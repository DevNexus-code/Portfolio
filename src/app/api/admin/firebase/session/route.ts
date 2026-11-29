import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuth } from "firebase-admin/auth";
import { getApps, initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { verifyFirebaseIdToken } from "@/lib/firebase/server";

export async function POST(request: Request) {
  const { idToken } = await request.json().catch(() => ({ idToken: null })) as { idToken?: string };
  if (!idToken) return NextResponse.json({ error: "Authentication token required." }, { status: 400 });

  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified.ok) {
    const status = verified.reason === "unconfigured" ? 503 : 403;
    return NextResponse.json({ error: verified.reason === "unauthorized" ? "This Google account is not authorized." : "Authentication verification failed." }, { status });
  }

  const app = getApps()[0] || initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, credential: process.env.FIREBASE_SERVICE_ACCOUNT_JSON ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) : applicationDefault() });
  const expiresIn = 5 * 60 * 60 * 1000;
  let sessionCookie: string;
  try {
    sessionCookie = await getAuth(app).createSessionCookie(idToken, { expiresIn });
  } catch {
    return NextResponse.json({ error: "Unable to create a secure admin session." }, { status: 401 });
  }

  const cookieStore = await cookies();
  cookieStore.set("firebase_admin_session", sessionCookie, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: expiresIn / 1000, path: "/" });
  return NextResponse.json({ ok: true, email: verified.email });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete("firebase_admin_session");
  return NextResponse.json({ ok: true });
}
