import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FirebaseAdminLogin } from "@/components/admin/FirebaseAdminLogin";

export const metadata: Metadata = { title: "Authorized Admin Login", robots: { index: false, follow: false } };

export default function ControlRoomLoginPage() {
  return (
    <main className="portfolio-grid flex min-h-screen items-center justify-center px-4 py-12 bg-[#080B12]">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-5 inline-flex items-center gap-2 text-xs text-[#9AA7B8] hover:text-[#39DDF5]"><ArrowLeft className="h-3.5 w-3.5" />Back to portfolio</Link>
        <FirebaseAdminLogin />
      </div>
    </main>
  );
}
