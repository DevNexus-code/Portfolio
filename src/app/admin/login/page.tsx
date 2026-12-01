import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { FirebaseAdminLogin } from "@/components/admin/FirebaseAdminLogin";
import { getAdminSession } from "@/lib/auth/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const [{ reason }, session] = await Promise.all([
    searchParams,
    getAdminSession(),
  ]);

  if (session.configured && session.adminUser) {
    redirect("/control-room");
  }

  const supabaseConfigured = isSupabaseConfigured();

  return (
    <div className="w-full max-w-md space-y-5">
      <FirebaseAdminLogin reason={reason} />
      {supabaseConfigured && (
        <AdminLoginForm supabaseConfigured={true} reason={reason} />
      )}
    </div>
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  return (
    <main className="portfolio-grid flex min-h-screen flex-col items-center justify-center bg-[#080B12] px-4 py-12">
      <div className="mb-6 w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#9AA7B8] hover:text-[#39DDF5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Portfolio</span>
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="nexus-card h-80 w-full max-w-md animate-pulse rounded-xl p-8" />
        }
      >
        <AdminLoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
