import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createSignedFirebaseAdminCookie,
  getAuthorizedAdminEmail,
  verifyFirebaseSessionCookie,
} from "@/lib/firebase/server";

const ORIG_EMAIL = process.env.FIREBASE_ADMIN_EMAIL;
const ORIG_SECRET = process.env.FIREBASE_SESSION_SECRET;
const ORIG_PROJECT = process.env.FIREBASE_PROJECT_ID;
const ORIG_SA = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

describe("Firebase Admin Session & Brand Integrity Guardrails", () => {
  beforeEach(() => {
    process.env.FIREBASE_ADMIN_EMAIL = "prasanthgokul736@gmail.com";
    process.env.FIREBASE_SESSION_SECRET = "test-session-secret-0123456789abcdef";
    process.env.FIREBASE_PROJECT_ID = "vision-board-14815";
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  });

  afterEach(() => {
    if (ORIG_EMAIL === undefined) delete process.env.FIREBASE_ADMIN_EMAIL;
    else process.env.FIREBASE_ADMIN_EMAIL = ORIG_EMAIL;

    if (ORIG_SECRET === undefined) delete process.env.FIREBASE_SESSION_SECRET;
    else process.env.FIREBASE_SESSION_SECRET = ORIG_SECRET;

    if (ORIG_PROJECT === undefined) delete process.env.FIREBASE_PROJECT_ID;
    else process.env.FIREBASE_PROJECT_ID = ORIG_PROJECT;

    if (ORIG_SA === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    else process.env.FIREBASE_SERVICE_ACCOUNT_JSON = ORIG_SA;
  });

  it("normalizes FIREBASE_ADMIN_EMAIL and rejects missing configuration", () => {
    expect(getAuthorizedAdminEmail()).toBe("prasanthgokul736@gmail.com");
    process.env.FIREBASE_ADMIN_EMAIL = "  PRASANTHGOKUL736@GMAIL.COM ";
    expect(getAuthorizedAdminEmail()).toBe("prasanthgokul736@gmail.com");
    delete process.env.FIREBASE_ADMIN_EMAIL;
    expect(getAuthorizedAdminEmail()).toBeNull();
  });

  it("issues and verifies signed HMAC session cookies for the authorized admin email", async () => {
    const cookie = await createSignedFirebaseAdminCookie(
      "unused-without-service-account",
      { uid: "uid-gokul-1", email: "prasanthgokul736@gmail.com" },
      60 * 60 * 1000
    );
    expect(cookie).toMatch(/^hsc:/);

    const verified = await verifyFirebaseSessionCookie(cookie!);
    expect(verified).toEqual({
      ok: true,
      uid: "uid-gokul-1",
      email: "prasanthgokul736@gmail.com",
    });
  });

  it("rejects tampered signatures, expired cookies, and unauthorized emails", async () => {
    const cookie = await createSignedFirebaseAdminCookie(
      "unused",
      { uid: "uid-gokul-1", email: "prasanthgokul736@gmail.com" },
      60 * 60 * 1000
    );
    const tampered = `${cookie!.slice(0, -4)}zzzz`;
    expect(await verifyFirebaseSessionCookie(tampered)).toEqual({
      ok: false,
      reason: "invalid",
    });

    const expiredCookie = await createSignedFirebaseAdminCookie(
      "unused",
      { uid: "uid-gokul-1", email: "prasanthgokul736@gmail.com" },
      -10_000
    );
    expect(await verifyFirebaseSessionCookie(expiredCookie!)).toEqual({
      ok: false,
      reason: "invalid",
    });

    const wrongEmailCookie = await createSignedFirebaseAdminCookie(
      "unused",
      { uid: "uid-attacker", email: "attacker@example.com" },
      60 * 60 * 1000
    );
    expect(await verifyFirebaseSessionCookie(wrongEmailCookie!)).toEqual({
      ok: false,
      reason: "unauthorized",
    });
  });

  it("enforces brand cleanup, Besant Technologies spelling, and verified student portal across UI and html5 files", () => {
    const root = process.cwd();
    const filesToCheck = [
      "src/components/layout/Navbar.tsx",
      "src/components/layout/Footer.tsx",
      "src/components/hero/HeroSection.tsx",
      "src/components/sections/AboutSection.tsx",
      "src/components/sections/EducationSection.tsx",
      "src/components/sections/CertificationsSection.tsx",
      "html5/index.html",
      "html5/js/data.js",
    ];

    for (const relPath of filesToCheck) {
      const content = fs.readFileSync(path.join(root, relPath), "utf8");
      expect(content).not.toMatch(/\bNEX\s*Hub\b/i);
      expect(content).not.toMatch(/Vision Technologies/i);
    }

    const educationUi = fs.readFileSync(
      path.join(root, "src/components/sections/EducationSection.tsx"),
      "utf8"
    );
    expect(educationUi).toContain("Besant Technologies");
    expect(educationUi).toContain("https://coe.tvu.edu.in/student_login");

    const firebaseConfig = JSON.parse(
      fs.readFileSync(path.join(root, "firebase.json"), "utf8")
    ) as {
      auth?: { providers?: { googleSignIn?: unknown } };
      hosting?: { site?: string; public?: string; cleanUrls?: boolean };
    };
    expect(firebaseConfig.auth?.providers?.googleSignIn).toBeTruthy();
    expect(firebaseConfig.hosting?.site).toBe("portfolio-gokul709");
    expect(firebaseConfig.hosting?.public).toBe("html5");
    expect(firebaseConfig.hosting?.cleanUrls).toBe(true);
  });
});
