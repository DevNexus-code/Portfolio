import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { FirebaseAdminLogin } from "@/components/admin/FirebaseAdminLogin";
import { getAdminSession } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Authorized Admin Login",
  robots: { index: false, follow: false },
};

async function ControlRoomLoginContent({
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

  return <FirebaseAdminLogin reason={reason} />;
}

export default function ControlRoomLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  return (
    <main className="portfolio-grid flex min-h-screen items-center justify-center bg-[#080B12] px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-2 text-xs text-[#9AA7B8] hover:text-[#39DDF5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to portfolio</span>
        </Link>
        <Suspense
          fallback={
            <div className="nexus-card h-64 w-full animate-pulse rounded-2xl p-8" />
          }
        >
          <ControlRoomLoginContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
