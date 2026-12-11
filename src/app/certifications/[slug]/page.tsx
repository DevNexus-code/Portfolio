import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import {
  getAllPublishedCertificationSlugs,
  getCertificationBySlug,
  getPortfolioData,
} from "@/lib/portfolio-data";
import { cleanDocumentTitle } from "@/lib/portfolio-data";
import { isAllowedHref } from "@/lib/validation";

export async function generateStaticParams() {
  const slugs = await getAllPublishedCertificationSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [certification, bundle] = await Promise.all([
    getCertificationBySlug(slug),
    getPortfolioData(),
  ]);

  return certification
    ? {
        title: cleanDocumentTitle(certification.title),
        description: `${certification.title} — ${certification.provider}`,
      }
    : { title: "Certification Not Found" };
}

export default async function CertificationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [certification, bundle] = await Promise.all([
    getCertificationBySlug(slug),
    getPortfolioData(),
  ]);

  if (!certification) notFound();

  const title = cleanDocumentTitle(certification.title);
  const previewUrl = certification.certificate_image_url
    ? certification.certificate_image_url
    : certification.mega_node_id
      ? `/api/mega-asset?nodeId=${encodeURIComponent(certification.mega_node_id)}&mode=preview`
      : null;
  const downloadUrl = certification.mega_node_id
    ? `/api/mega-asset?nodeId=${encodeURIComponent(certification.mega_node_id)}&mode=download`
    : isAllowedHref(certification.credential_url)
      ? certification.credential_url
      : null;
  const isPdf =
    certification.preview_kind === "pdf" ||
    certification.file_name?.toLowerCase().endsWith(".pdf") ||
    false;

  return (
    <div className="flex min-h-screen flex-col bg-[#080B12] text-[#F4F7FB]">
      <Navbar
        brandName={bundle.profile.brand_name}
        resumeUrl={bundle.profile.resume_url}
        resumeFilename={bundle.profile.resume_filename}
        portraitUrl={bundle.profile.hero_portrait_url}
        fullName={bundle.profile.full_name}
      />

      <main className="flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-5xl">
          <Link
            href="/#certifications"
            className="inline-flex items-center gap-2 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-1.5 text-xs font-medium text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/40 hover:text-[#39DDF5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Certifications
          </Link>

          <header className="mt-8 border-b border-[#94B3D6]/15 pb-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-1 font-mono-tech text-xs text-[#39DDF5]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {certification.verification_status}
              </span>
              <span className="rounded border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 text-xs text-[#9AA7B8]">
                {certification.category}
              </span>
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold sm:text-4xl">{title}</h1>
            <p className="mt-3 text-[#9AA7B8]">{certification.provider}</p>
          </header>

          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            <section className="nexus-card min-h-[420px] overflow-hidden rounded-2xl p-3">
              {previewUrl ? (
                isPdf ? (
                  <iframe
                    src={`${previewUrl}#view=FitH`}
                    title={title}
                    className="h-[70vh] min-h-[520px] w-full rounded-xl bg-white"
                  />
                ) : (
                  <div className="relative min-h-[520px] overflow-hidden rounded-xl bg-white">
                    <Image
                      src={previewUrl}
                      alt={`${title} certificate`}
                      fill
                      unoptimized
                      className="object-contain"
                    />
                  </div>
                )
              ) : (
                <div className="flex min-h-[520px] items-center justify-center rounded-xl border border-dashed border-[#94B3D6]/20 text-[#9AA7B8]">
                  <div className="text-center">
                    <FileText className="mx-auto h-10 w-10" />
                    <p className="mt-3 text-sm">Certificate preview unavailable</p>
                  </div>
                </div>
              )}
            </section>

            <aside className="nexus-card h-fit rounded-2xl p-5">
              <h2 className="font-display text-lg font-bold">Certificate Details</h2>
              <dl className="mt-4 space-y-4 text-sm">
                {certification.issue_date && (
                  <div>
                    <dt className="text-[#9AA7B8]">Issued</dt>
                    <dd className="mt-1 font-semibold">{certification.issue_date}</dd>
                  </div>
                )}
                {certification.valid_until && (
                  <div>
                    <dt className="text-[#9AA7B8]">Valid Until</dt>
                    <dd className="mt-1 font-semibold">{certification.valid_until}</dd>
                  </div>
                )}
                {certification.credential_id && (
                  <div>
                    <dt className="text-[#9AA7B8]">Credential ID</dt>
                    <dd className="mt-1 break-all font-semibold">{certification.credential_id}</dd>
                  </div>
                )}
              </dl>

              {downloadUrl && (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2.5 text-sm font-semibold text-[#080B12]"
                >
                  View Certificate
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </aside>
          </div>
        </div>
      </main>

      <Footer
        profile={bundle.profile}
        copyright={bundle.profile.copyright}
        socialLinks={bundle.profile.social_links}
        resumeUrl={bundle.profile.resume_url}
        resumeFilename={bundle.profile.resume_filename}
      />
    </div>
  );
}
