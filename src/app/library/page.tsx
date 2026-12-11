import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { ArrowLeft } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { DigitalLibrarySection } from "@/components/sections/DigitalLibrarySection";
import { getPortfolioData } from "@/lib/portfolio-data";

export const metadata: Metadata = {
  title: "Document & Record Gallery",
  description:
    "Visual gallery of verified portfolio records, certificates, transcripts, and training artifacts.",
};

export default async function LibraryPage() {
  return <CachedLibraryPage />;
}

async function CachedLibraryPage() {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio");

  const bundle = await getPortfolioData();

  return (
    <div className="flex min-h-screen flex-col bg-[#080B12] text-[#F4F7FB]">
      <Navbar
        brandName={bundle.profile.brand_name}
        resumeUrl={bundle.profile.resume_url}
        resumeFilename={bundle.profile.resume_filename}
        portraitUrl={bundle.profile.hero_portrait_url}
        fullName={bundle.profile.full_name}
      />

      <main id="main-content" className="flex-1 overflow-x-clip">
        <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-1.5 text-xs font-medium text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Portfolio</span>
          </Link>
        </div>

        <DigitalLibrarySection enabled standalone />
      </main>

      <Footer profile={bundle.profile} siteSettings={bundle.siteSettings} />
    </div>
  );
}
