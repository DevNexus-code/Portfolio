import "server-only";
import { getApps, initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function initializeFirebaseAdmin() {
  if (getApps().length) return getApps()[0];
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    const serviceAccount = JSON.parse(serviceAccountJson);
    return initializeApp({ credential: cert(serviceAccount), projectId: projectId || serviceAccount.project_id });
  }
  if (projectId) return initializeApp({ projectId, credential: applicationDefault() });
  return null;
}

export async function verifyFirebaseIdToken(idToken: string) {
  const app = initializeFirebaseAdmin();
  if (!app) return { ok: false as const, reason: "unconfigured" };

  try {
    const decoded = await getAuth(app).verifyIdToken(idToken, true);
    const authorizedEmail = process.env.FIREBASE_ADMIN_EMAIL?.trim().toLowerCase();
    const email = decoded.email?.trim().toLowerCase();
    if (!authorizedEmail || !email || email !== authorizedEmail) {
      return { ok: false as const, reason: "unauthorized" };
    }
    if (!decoded.email_verified) return { ok: false as const, reason: "email_unverified" };
    return { ok: true as const, uid: decoded.uid, email: decoded.email! };
  } catch {
    return { ok: false as const, reason: "invalid" };
  }
}

export async function verifyFirebaseSessionCookie(sessionCookie: string) {
  const app = initializeFirebaseAdmin();
  if (!app) return { ok: false as const, reason: "unconfigured" };
  try {
    const decoded = await getAuth(app).verifySessionCookie(sessionCookie, true);
    const authorizedEmail = process.env.FIREBASE_ADMIN_EMAIL?.trim().toLowerCase();
    const email = decoded.email?.trim().toLowerCase();
    if (!authorizedEmail || !email || email !== authorizedEmail || !decoded.email_verified) {
      return { ok: false as const, reason: "unauthorized" };
    }
    return { ok: true as const, uid: decoded.uid, email: decoded.email! };
  } catch {
    return { ok: false as const, reason: "invalid" };
  }
}
