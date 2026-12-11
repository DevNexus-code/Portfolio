"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  browserLocalPersistence,
  getRedirectResult,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createFirebaseBrowserAuth,
  createGoogleProvider,
} from "@/lib/firebase/client";

interface FirebaseAdminLoginProps {
  reason?: string;
}

const INITIAL_REASON_MESSAGES: Record<string, string> = {
  unauthorized: "Signed-in account is not authorized for portfolio administration.",
  unconfigured: "Admin authentication allowlist is not configured on the server.",
};

export function FirebaseAdminLogin({ reason }: FirebaseAdminLoginProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(
    (reason && INITIAL_REASON_MESSAGES[reason]) || null
  );
  const [loading, setLoading] = useState(false);

  const exchangeSessionAndEnter = useCallback(
    async (auth: Auth, user: User) => {
      const idToken = await user.getIdToken(true);
      const response = await fetch("/api/admin/firebase/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });

      const json = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        await signOut(auth).catch(() => {});
        setError(json.error || "Access denied.");
        setLoading(false);
        return false;
      }

      router.push("/control-room");
      router.refresh();
      return true;
    },
    [router]
  );

  const formatAuthError = (err: unknown): string => {
    const code =
      typeof err === "object" && err && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    if (code === "auth/popup-closed-by-user") {
      return "Google Sign-In popup was closed before completing login. On mobile browsers, tap 'Mobile Redirect Sign-In' below.";
    }
    if (code === "auth/popup-blocked") {
      return "Popup blocked by this mobile browser. Tap 'Mobile Redirect Sign-In' below.";
    }
    if (code === "auth/unauthorized-domain") {
      const host =
        typeof window !== "undefined" ? window.location.hostname : "this domain";
      return `Domain "${host}" is not yet added under Authorized Domains in Google Sign-In project settings.`;
    }
    if (code === "auth/web-storage-unsupported") {
      return "Third-party browser storage is blocked on this device. Enable site cookies/storage or sign in via Safari/Chrome instead of an in-app browser.";
    }
    return err instanceof Error
      ? err.message
      : "Google Sign-In could not be completed.";
  };

  useEffect(() => {
    let active = true;
    const auth = createFirebaseBrowserAuth();
    if (!auth) return;

    getRedirectResult(auth)
      .then(async (result) => {
        if (!active || !result?.user) return;
        setLoading(true);
        await exchangeSessionAndEnter(auth, result.user);
      })
      .catch((err) => {
        if (!active) return;
        setError(formatAuthError(err));
      });

    return () => {
      active = false;
    };
  }, [exchangeSessionAndEnter]);

  const signInWithRedirectFlow = async () => {
    setError(null);
    setLoading(true);
    const auth = createFirebaseBrowserAuth();
    if (!auth) {
      setError("Sign-in configuration is incomplete.");
      setLoading(false);
      return;
    }
    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      await signInWithRedirect(auth, createGoogleProvider());
    } catch (err) {
      setError(formatAuthError(err));
      setLoading(false);
    }
  };

  const signIn = async () => {
    setError(null);
    setLoading(true);

    const auth = createFirebaseBrowserAuth();
    if (!auth) {
      setError("Sign-in configuration is incomplete.");
      setLoading(false);
      return;
    }

    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const result = await signInWithPopup(auth, createGoogleProvider());
      await exchangeSessionAndEnter(auth, result.user);
    } catch (err) {
      const code =
        typeof err === "object" && err && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      // On mobile browsers that block OAuth popups, seamlessly fall back to full-page redirect
      if (
        code === "auth/popup-blocked" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        try {
          await signInWithRedirect(auth, createGoogleProvider());
          return;
        } catch (redirectErr) {
          setError(formatAuthError(redirectErr));
          setLoading(false);
          return;
        }
      }
      setError(formatAuthError(err));
      setLoading(false);
    }
  };

  return (
    <div className="nexus-card w-full max-w-md rounded-2xl p-6 sm:p-8">
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#39DDF5]/35 bg-[#39DDF5]/10 text-[#39DDF5]">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#39DDF5]">
            GOKULPRASANTH S · Admin Portal
          </p>
          <h1 className="mt-1 font-display text-xl font-bold text-[#F4F7FB]">
            Authorized Access Only
          </h1>
        </div>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-[#9AA7B8]">
        Sign in with the portfolio owner&apos;s authorized Google account. Every
        request is cryptographically verified server-side against an explicit
        allowlist.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={signIn}
        disabled={loading}
        className="mt-6 flex min-h-[46px] w-full touch-manipulation items-center justify-center gap-3 rounded-xl bg-[#F4F7FB] px-4 py-3 text-sm font-bold text-[#080B12] transition-colors hover:bg-white disabled:opacity-60 cursor-pointer"
      >
        <Image
          src="/images/logos/google.svg"
          alt=""
          width={18}
          height={18}
          unoptimized
          className="h-4.5 w-4.5 shrink-0"
        />
        <span>{loading ? "Verifying Account..." : "Continue with Google"}</span>
      </button>

      <button
        type="button"
        onClick={signInWithRedirectFlow}
        disabled={loading}
        className="mt-3 flex min-h-[42px] w-full touch-manipulation items-center justify-center rounded-xl border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-4 py-2.5 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20 disabled:opacity-50 cursor-pointer"
      >
        Mobile Redirect Sign-In (Recommended on Phones)
      </button>
    </div>
  );
}
