"use client";

import { useState } from "react";
import { signInWithPopup, signOut } from "firebase/auth";
import { ShieldCheck } from "lucide-react";
import { createFirebaseBrowserAuth, createGoogleProvider } from "@/lib/firebase/client";
import { useRouter } from "next/navigation";

export function FirebaseAdminLogin() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    setError(null); setLoading(true);
    const auth = createFirebaseBrowserAuth();
    if (!auth) { setError("Firebase configuration is incomplete."); setLoading(false); return; }
    try {
      const result = await signInWithPopup(auth, createGoogleProvider());
      const idToken = await result.user.getIdToken(true);
      const response = await fetch("/api/admin/firebase/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }) });
      const json = await response.json();
      if (!response.ok) {
        await signOut(auth);
        setError(json.error || "Access denied."); setLoading(false); return;
      }
      router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in was unsuccessful."); setLoading(false);
    }
  };

  return (
    <div className="nexus-card w-full max-w-md rounded-2xl p-7 sm:p-8">
      <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#39DDF5]/30 bg-[#39DDF5]/10 text-[#39DDF5]"><ShieldCheck className="h-5 w-5" /></span><div><p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#39DDF5]">Authorized Admin</p><h1 className="mt-1 font-display text-xl font-bold text-[#F4F7FB]">Secure Control Room</h1></div></div>
      <p className="mt-6 text-sm leading-relaxed text-[#9AA7B8]">Sign in with the explicitly authorized Google account. Other accounts are denied by server-side verification.</p>
      {error && <p className="mt-4 rounded-lg border border-red-400/25 bg-red-400/10 px-3 py-2 text-xs text-red-200">{error}</p>}
      <button type="button" onClick={signIn} disabled={loading} className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-[#39DDF5] px-4 py-3 text-sm font-bold text-[#080B12] disabled:opacity-60">
        <span className="text-lg">G</span>{loading ? "Verifying…" : "Continue with Google"}
      </button>
    </div>
  );
}
