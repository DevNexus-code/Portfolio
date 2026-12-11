import "server-only";
import { createHmac, createVerify, timingSafeEqual } from "node:crypto";

export const FIREBASE_SESSION_COOKIE_NAME = "firebase_admin_session";
const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let certCache: { certs: Record<string, string>; expiresAt: number } | null =
  null;
// Derive fallback secret deterministically without per-process IDs across serverless workers
const runtimeFallbackSecret = createHmac("sha256", "portfolio-admin-runtime")
  .update(
    `${process.env.FIREBASE_PROJECT_ID || ""}:${process.env.NEXT_PUBLIC_FIREBASE_API_KEY || ""}:${process.env.FIREBASE_ADMIN_EMAIL || ""}:${process.env.MEGA_PASSWORD || ""}`
  )
  .digest("hex");

function getFirebaseProjectId(): string | null {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    null
  );
}

export function getAuthorizedAdminEmail(): string | null {
  const email = process.env.FIREBASE_ADMIN_EMAIL?.trim().toLowerCase();
  return email && email.includes("@") ? email : null;
}

function getSessionHmacSecret(): string {
  return (
    process.env.FIREBASE_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    runtimeFallbackSecret
  );
}

async function fetchGooglePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && certCache.expiresAt > now) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Unable to fetch Google secure token certificates.");
  }

  const cacheControl = res.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 300_000;
  const certs = (await res.json()) as Record<string, string>;

  certCache = {
    certs,
    expiresAt: now + Math.max(60_000, maxAgeMs),
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const json = Buffer.from(padded, "base64").toString("utf8");
  return JSON.parse(json) as T;
}

async function verifyIdTokenWithGoogleCerts(
  idToken: string,
  projectId: string
): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  provider?: string;
} | null> {
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== "RS256" || !header.kid) return null;

  const certs = await fetchGooglePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) return null;

  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const sigBuf = Buffer.from(
    sigB64.replace(/-/g, "+").replace(/_/g, "/"),
    "base64"
  );
  if (!verifier.verify(certPem, sigBuf)) return null;

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
    email?: string;
    email_verified?: boolean;
    firebase?: { sign_in_provider?: string };
  }>(payloadB64);

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) {
    return null;
  }
  if (!payload.exp || payload.exp <= now) return null;
  if (!payload.iat || payload.iat > now + 60) return null;
  if (payload.auth_time && payload.auth_time > now + 60) return null;
  if (!payload.email) return null;

  return {
    uid: payload.sub,
    email: payload.email,
    emailVerified: Boolean(payload.email_verified),
    provider: payload.firebase?.sign_in_provider,
  };
}

export async function verifyFirebaseIdToken(idToken: string) {
  const projectId = getFirebaseProjectId();
  const authorizedEmail = getAuthorizedAdminEmail();
  if (!projectId || !authorizedEmail) {
    return { ok: false as const, reason: "unconfigured" };
  }

  try {
    const verified = await verifyIdTokenWithGoogleCerts(idToken, projectId);
    if (!verified) return { ok: false as const, reason: "invalid" };

    const { uid, email, emailVerified, provider } = verified;

    if (provider && provider !== "google.com") {
      return { ok: false as const, reason: "unauthorized" };
    }
    if (!emailVerified) {
      return { ok: false as const, reason: "email_unverified" };
    }
    if (email.trim().toLowerCase() !== authorizedEmail) {
      return { ok: false as const, reason: "unauthorized" };
    }

    return { ok: true as const, uid, email };
  } catch {
    return { ok: false as const, reason: "invalid" };
  }
}

export async function createSignedFirebaseAdminCookie(
  _idToken: string,
  identity: { uid: string; email: string },
  expiresInMs: number
): Promise<string | null> {
  const payloadObj = {
    uid: identity.uid,
    email: identity.email.trim().toLowerCase(),
    exp: Math.floor((Date.now() + expiresInMs) / 1000),
    v: 1,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getSessionHmacSecret())
    .update(payloadB64)
    .digest("base64url");
  return `hsc:${payloadB64}.${sig}`;
}

export async function verifyFirebaseSessionCookie(rawCookie: string) {
  const authorizedEmail = getAuthorizedAdminEmail();
  if (!authorizedEmail) {
    return { ok: false as const, reason: "unconfigured" };
  }

  const token = rawCookie.startsWith("hsc:") ? rawCookie.slice(4) : rawCookie;
  const parts = token.split(".");
  if (parts.length !== 2) return { ok: false as const, reason: "invalid" };

  const [payloadB64, providedSig] = parts;
  const expectedSig = createHmac("sha256", getSessionHmacSecret())
    .update(payloadB64)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false as const, reason: "invalid" };
  }

  try {
    const payload = decodeBase64UrlJson<{
      uid?: string;
      email?: string;
      exp?: number;
    }>(payloadB64);
    const now = Math.floor(Date.now() / 1000);
    if (!payload.uid || !payload.email || !payload.exp || payload.exp <= now) {
      return { ok: false as const, reason: "invalid" };
    }
    if (payload.email.trim().toLowerCase() !== authorizedEmail) {
      return { ok: false as const, reason: "unauthorized" };
    }
    return { ok: true as const, uid: payload.uid, email: payload.email };
  } catch {
    return { ok: false as const, reason: "invalid" };
  }
}
