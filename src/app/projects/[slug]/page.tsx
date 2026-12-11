import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderGit2,
  Globe,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import {
  getAllPublishedProjectSlugs,
  getPortfolioData,
  getProjectBySlug,
} from "@/lib/portfolio-data";
import { getSiteUrl } from "@/lib/supabase/config";
import { isAllowedHref } from "@/lib/validation";

export async function generateStaticParams() {
  const slugs = await getAllPublishedProjectSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [project, bundle] = await Promise.all([
    getProjectBySlug(slug),
    getPortfolioData(),
  ]);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  const baseUrl = getSiteUrl(bundle.siteSettings.canonical_url);
  const canonical = `${baseUrl}/projects/${project.slug}`;

  return {
    title: project.title,
    description: project.short_summary,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      url: canonical,
      title: `${project.title} | ${bundle.profile.brand_name}`,
      description: project.short_summary,
      images: project.thumbnail_url ? [{ url: project.thumbnail_url }] : undefined,
    },
  };
}

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CachedProjectCaseStudy slug={slug} />;
}

async function CachedProjectCaseStudy({ slug }: { slug: string }) {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio", `project:${slug}`);

  const [project, bundle] = await Promise.all([
    getProjectBySlug(slug),
    getPortfolioData(),
  ]);

  if (!project) {
    notFound();
  }

  const allProjects = bundle.projects;
  const currentIndex = allProjects.findIndex((p) => p.slug === project.slug);
  const prevProject =
    currentIndex > 0 ? allProjects[currentIndex - 1] : null;
  const nextProject =
    currentIndex >= 0 && currentIndex < allProjects.length - 1
      ? allProjects[currentIndex + 1]
      : null;

  const safeGithubUrl = isAllowedHref(project.github_url)
    ? project.github_url
    : null;
  const safeDemoUrl = isAllowedHref(project.live_demo_url)
    ? project.live_demo_url
    : null;
  const safeDocumentUrl = isAllowedHref(project.document_url)
    ? project.document_url
    : "#documentation";

  const baseUrl = getSiteUrl(bundle.siteSettings.canonical_url);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: project.title,
    description: project.overview,
    applicationCategory: project.category,
    url: `${baseUrl}/projects/${project.slug}`,
    author: {
      "@type": "Person",
      name: bundle.profile.full_name,
    },
    keywords: project.tech_stack.join(", "),
  };

  const realImages = (project.images ?? []).filter(
    (img) => img.is_published !== false
  );
  const gallery =
    realImages.length > 0
      ? realImages
      : project.thumbnail_url
        ? [
            {
              id: "thumb",
              image_url: project.thumbnail_url,
              caption: `${project.title} — Primary View`,
              alt_text: `${project.title} primary screenshot`,
            },
          ]
        : [];

  return (
    <div className="flex min-h-screen flex-col bg-[#080B12] text-[#F4F7FB]">
      <Navbar
        brandName={bundle.profile.brand_name}
        resumeUrl={bundle.profile.resume_url}
        resumeFilename={bundle.profile.resume_filename}
        portraitUrl={bundle.profile.hero_portrait_url}
        fullName={bundle.profile.full_name}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main id="main-content" className="flex-1 overflow-x-clip py-12 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/#projects"
            className="inline-flex items-center gap-2 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-1.5 text-xs font-medium text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/40 hover:text-[#39DDF5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Projects</span>
          </Link>

          <header className="mt-8 border-b border-[#94B3D6]/15 pb-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-1 font-mono-tech text-xs font-medium text-[#39DDF5]">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{project.category}</span>
              </span>
              <span className="rounded border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 font-mono-tech text-xs text-[#9AA7B8]">
                Status: {project.dev_status}
              </span>
              {project.role_contribution && (
                <span className="rounded border border-[#9270FF]/35 bg-[#9270FF]/12 px-2.5 py-1 font-mono-tech text-xs text-[#C4B5FD]">
                  Role: {project.role_contribution}
                </span>
              )}
            </div>

            <h1 className="mt-5 font-display text-3xl font-bold tracking-tight text-[#F4F7FB] sm:text-4xl">
              {project.title}
            </h1>

            <p className="mt-4 text-base leading-relaxed text-[#9AA7B8] sm:text-lg">
              {project.short_summary}
            </p>

            {project.ownership_note && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-4 py-3 text-xs text-[#9AA7B8]">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#39DDF5]"
                  aria-hidden="true"
                />
                <span>{project.ownership_note}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {safeDemoUrl ? (
                <a
                  href={safeDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2.5 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#5ce5f8]"
                >
                  <Globe className="h-4 w-4" aria-hidden="true" />
                  <span>Live Demo</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-4 py-2.5 text-xs font-medium text-[#9AA7B8]">
                  <Globe className="h-4 w-4 text-[#9AA7B8]" aria-hidden="true" />
                  <span>Demo (Desktop App)</span>
                </span>
              )}
              {safeGithubUrl && (
                <a
                  href={safeGithubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#9270FF]/35 bg-[#9270FF]/12 px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#9270FF]/65 hover:text-[#39DDF5]"
                >
                  <FolderGit2 className="h-4 w-4 text-[#C4B5FD]" aria-hidden="true" />
                  <span>View Code</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
              {safeDocumentUrl && (
                safeDocumentUrl.startsWith("/") || safeDocumentUrl.startsWith("#") ? (
                  <a
                    href={safeDocumentUrl}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
                  >
                    <FileText className="h-4 w-4 text-[#39DDF5]" aria-hidden="true" />
                    <span>Document</span>
                  </a>
                ) : (
                  <a
                    href={safeDocumentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
                  >
                    <FileText className="h-4 w-4 text-[#39DDF5]" aria-hidden="true" />
                    <span>Document</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )
              )}
            </div>
          </header>

          {/* Large Hero Visual Preview */}
          {gallery[0] && (
            <div className="mt-8 overflow-hidden rounded-2xl border border-[#39DDF5]/25 bg-[#080B12] shadow-2xl">
              <div className="relative aspect-[16/9] w-full">
                <Image
                  src={gallery[0].image_url}
                  alt={gallery[0].alt_text}
                  fill
                  unoptimized={gallery[0].image_url.endsWith(".svg")}
                  sizes="(max-width: 1024px) 100vw, 1024px"
                  className={
                    gallery[0].image_url.endsWith(".svg")
                      ? "object-cover"
                      : "object-contain p-2"
                  }
                />
              </div>
              {gallery[0].caption && !gallery[0].image_url.endsWith(".svg") && (
                <p className="border-t border-[#94B3D6]/12 bg-[#0B101B] px-4 py-2.5 text-xs text-[#9AA7B8]">
                  {gallery[0].caption}
                </p>
              )}
            </div>
          )}

          {/* Case Study Sections */}
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              <section className="nexus-card rounded-xl p-6">
                <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
                  Project Overview
                </h2>
                <p className="mt-3 text-sm leading-7 text-[#9AA7B8]">
                  {project.overview}
                </p>
              </section>

              <div className="grid gap-6 sm:grid-cols-2">
                <section className="nexus-card rounded-xl p-6">
                  <h2 className="font-display text-base font-bold text-[#F4F7FB]">
                    Problem Statement
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#9AA7B8]">
                    {project.problem_statement}
                  </p>
                </section>

                <section className="nexus-card rounded-xl p-6">
                  <h2 className="font-display text-base font-bold text-[#F4F7FB]">
                    Implemented Solution
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#9AA7B8]">
                    {project.solution}
                  </p>
                </section>
              </div>

              <section className="nexus-card rounded-xl p-6">
                <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
                  Implemented Features
                </h2>
                <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {project.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 rounded-lg border border-[#94B3D6]/12 bg-[#101622] px-3.5 py-2.5 text-xs text-[#F4F7FB]/90"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#39DDF5]"
                        aria-hidden="true"
                      />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Screenshots Gallery & Visual Documentation */}
              <section id="documentation" className="nexus-card rounded-xl p-6 scroll-mt-20">
                <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
                  Screenshots & Visual Documentation
                </h2>
                {gallery.length > 0 ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {gallery.map((img) => (
                      <figure
                        key={img.id}
                        className="overflow-hidden rounded-lg border border-[#94B3D6]/15 bg-[#0B101B]"
                      >
                        <div className="relative aspect-[16/10] w-full bg-[#080B12]">
                          <Image
                            src={img.image_url}
                            alt={img.alt_text}
                            fill
                            unoptimized={img.image_url.endsWith(".svg")}
                            sizes="(max-width: 768px) 100vw, 420px"
                            className={
                              img.image_url.endsWith(".svg")
                                ? "object-cover"
                                : "object-contain p-1.5"
                            }
                          />
                        </div>
                        {img.caption && (
                          <figcaption className="px-3 py-2 text-xs text-[#9AA7B8]">
                            {img.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg border border-dashed border-[#94B3D6]/20 bg-[#101622]/70 px-4 py-6 text-center text-xs text-[#9AA7B8]">
                    No verified screenshots have been uploaded for this build
                    yet. Screenshots can be uploaded through the Admin Dashboard.
                  </p>
                )}
              </section>
            </div>

            {/* Sidebar metadata */}
            <aside className="space-y-6 lg:col-span-4">
              <div className="nexus-card rounded-xl p-6">
                <h2 className="font-display text-base font-bold text-[#F4F7FB]">
                  Technology Stack
                </h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {project.tech_stack.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-md border border-[#94B3D6]/18 bg-[#101622] px-2.5 py-1 font-mono-tech text-xs text-[#F4F7FB]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="nexus-card rounded-xl p-6">
                <h2 className="font-display text-base font-bold text-[#F4F7FB]">
                  Categories
                </h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {project.categories.map((cat) => (
                    <li
                      key={cat}
                      className="rounded border border-[#9270FF]/35 bg-[#9270FF]/10 px-2.5 py-1 font-mono-tech text-xs text-[#C4B5FD]"
                    >
                      {cat}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>

          {/* Case study pagination */}
          <nav
            aria-label="Other project case studies"
            className="mt-12 grid gap-4 border-t border-[#94B3D6]/15 pt-8 sm:grid-cols-2"
          >
            <div>
              {prevProject && (
                <Link
                  href={`/projects/${prevProject.slug}`}
                  className="nexus-card nexus-card-interactive block rounded-xl p-4"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#9AA7B8]">
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    <span>Previous Case Study</span>
                  </span>
                  <p className="mt-1 font-display text-sm font-semibold text-[#F4F7FB]">
                    {prevProject.title}
                  </p>
                </Link>
              )}
            </div>
            <div className="sm:text-right">
              {nextProject && (
                <Link
                  href={`/projects/${nextProject.slug}`}
                  className="nexus-card nexus-card-interactive block rounded-xl p-4"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#9AA7B8]">
                    <span>Next Case Study</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <p className="mt-1 font-display text-sm font-semibold text-[#F4F7FB]">
                    {nextProject.title}
                  </p>
                </Link>
              )}
            </div>
          </nav>
        </div>
      </main>

      <Footer profile={bundle.profile} siteSettings={bundle.siteSettings} />
    </div>
  );
}
