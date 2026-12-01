"use client";

import Image from "next/image";
import { useState } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createFirebaseBrowserAuth,
  createGoogleProvider,
} from "@/lib/firebase/client";

interface FirebaseAdminLoginProps {
  reason?: string;
}

export function FirebaseAdminLogin({ reason }: FirebaseAdminLoginProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(
    reason === "unauthorized"
      ? "Signed-in account is not authorized for portfolio administration."
      : reason === "unconfigured"
        ? "Admin authentication allowlist is not configured on the server."
        : null
  );
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setError(null);
    setLoading(true);

    const auth = createFirebaseBrowserAuth();
    if (!auth) {
      setError("Firebase authentication configuration is incomplete.");
      setLoading(false);
      return;
    }

    try {
      const result = await signInWithPopup(auth, createGoogleProvider());
      const idToken = await result.user.getIdToken(true);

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
        return;
      }

      router.push("/control-room");
      router.refresh();
    } catch (err) {
      const code =
        typeof err === "object" && err && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (code === "auth/popup-closed-by-user") {
        setError("Google Sign-In popup was closed before completing login.");
      } else if (code === "auth/unauthorized-domain") {
        setError(
          "This domain is not yet authorized in Firebase Authentication settings (add localhost / deployment domain in Firebase Console)."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Google Sign-In could not be completed."
        );
      }
      setLoading(false);
    }
  };

  return (
    <div className="nexus-card w-full max-w-md rounded-2xl p-7 sm:p-8">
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
          className="mt-4 flex items-start gap-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        onClick={signIn}
        disabled={loading}
        className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-[#F4F7FB] px-4 py-3 text-sm font-bold text-[#080B12] transition-colors hover:bg-white disabled:opacity-60 cursor-pointer"
      >
        <Image
          src="/images/logos/google.svg"
          alt=""
          width={18}
          height={18}
          className="h-4.5 w-4.5 shrink-0"
        />
        <span>{loading ? "Verifying Account..." : "Continue with Google"}</span>
      </button>
    </div>
  );
}
