"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="nexus-grid-bg flex min-h-screen flex-col items-center justify-center bg-[#080B12] px-4 text-center text-[#F4F7FB]">
      <div className="nexus-card max-w-md rounded-xl p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-rose-400/35 bg-rose-500/10 text-rose-300">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-mono-tech text-xs uppercase tracking-[0.2em] text-rose-300">
          Application Recovery
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F4F7FB]">
          Something Went Wrong
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#9AA7B8]">
          An unexpected rendering error occurred. You can retry loading the view
          or return to the main portfolio.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2.5 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] hover:border-[#39DDF5]/45"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
