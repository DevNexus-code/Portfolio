import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className="nexus-grid-bg flex min-h-screen flex-col items-center justify-center bg-[#080B12] px-4 text-center text-[#F4F7FB]">
      <div className="nexus-card max-w-md rounded-xl p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 text-[#39DDF5]">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-mono-tech text-xs uppercase tracking-[0.2em] text-[#39DDF5]">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#F4F7FB]">
          Route Not Found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#9AA7B8]">
          The requested page or case study could not be located. Return to the
          GOKULPRASANTH S portfolio home page to explore projects and experience.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-5 py-2.5 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#5ce5f8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return Home</span>
        </Link>
      </div>
    </main>
  );
}
