import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboardLoader } from "@/components/admin/AdminDashboardLoader";

export const metadata: Metadata = {
  title: "Control Room",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ControlRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080B12] font-mono-tech text-xs text-[#9AA7B8]">
          Verifying admin session...
        </div>
      }
    >
      <AdminDashboardLoader />
    </Suspense>
  );
}
