"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Lock, LogIn, ShieldCheck } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface AdminLoginFormProps {
  supabaseConfigured: boolean;
  reason?: string;
}

export function AdminLoginForm({
  supabaseConfigured,
  reason,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    reason === "unauthorized"
      ? "Signed-in account is not authorized in public.admin_users."
      : null
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabaseConfigured) return;
    setError(null);
    setLoading(true);

    try {
      const supabase = createBrowserSupabaseClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message || "Invalid credentials.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in right now."
      );
      setLoading(false);
    }
  };

  return (
    <div className="nexus-card w-full max-w-md rounded-xl p-7 sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 text-[#39DDF5]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#39DDF5]">
            GOKULPRASANTH S // Admin Auth
          </p>
          <h1 className="font-display text-xl font-bold text-[#F4F7FB]">
            Portfolio Administration
          </h1>
        </div>
      </div>

      {!supabaseConfigured ? (
        <div className="mt-6 rounded-lg border border-amber-400/35 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-200">
          <p className="font-semibold text-amber-100">
            Supabase Environment Not Configured
          </p>
          <p className="mt-1.5">
            Set{" "}
            <code className="rounded bg-black/40 px-1 py-0.5 font-mono-tech">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            and{" "}
            <code className="rounded bg-black/40 px-1 py-0.5 font-mono-tech">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            in <code className="font-mono-tech">.env.local</code>, apply the SQL
            migrations, and register your owner account in{" "}
            <code className="font-mono-tech">public.admin_users</code>.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="flex items-center gap-2 rounded-md border border-[#94B3D6]/15 bg-[#101622] px-3 py-2 text-[11px] text-[#9AA7B8]">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-[#39DDF5]"
              aria-hidden="true"
            />
            <span>
              Protected by Supabase Auth &amp; PostgreSQL RLS. Public signup is
              disabled.
            </span>
          </div>

          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium text-[#F4F7FB]"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2.5 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/50 focus:border-[#39DDF5] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-[#F4F7FB]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="mt-1.5 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2.5 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/50 focus:border-[#39DDF5] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-400/35 bg-rose-500/10 p-3 text-xs text-rose-200"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2.5 text-sm font-semibold text-[#080B12] transition-colors hover:bg-[#5ce5f8] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? "Signing In..." : "Sign In to Admin"}</span>
          </button>
        </form>
      )}
    </div>
  );
}
