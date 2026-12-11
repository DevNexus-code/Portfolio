"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Sparkles,
  Wrench,
} from "lucide-react";
import { DocumentThumbnail } from "@/components/ui/DocumentThumbnail";
import {
  MegaDocumentModal,
  type MegaModalDocument,
} from "@/components/ui/MegaDocumentModal";
import { buildMegaAssetPreviewUrl } from "@/lib/mega-portfolio-map";
import type { ResolvedInternshipDocument } from "@/lib/portfolio-enrichment";
import type { ExperienceRecord } from "@/types/portfolio";

interface InternshipDetailViewProps {
  internship: ExperienceRecord;
  relatedDocs: ResolvedInternshipDocument[];
  matchingProjectSlug: string | null;
  prevInternship: { slug: string; title: string } | null;
  nextInternship: { slug: string; title: string } | null;
}

export function InternshipDetailView({
  internship,
  relatedDocs,
  matchingProjectSlug,
  prevInternship,
  nextInternship,
}: InternshipDetailViewProps) {
  const [activeDoc, setActiveDoc] = useState<MegaModalDocument | null>(null);

  const responsibilities = internship.responsibilities ?? [];
  const technologies = internship.technologies ?? [];
  const skillsGained = internship.skills_gained ?? [];
  const learningOutcomes = internship.learning_outcomes ?? [];
  const statusLabel = internship.status_label || "Completed";

  const openDocument = (doc: ResolvedInternshipDocument) => {
    setActiveDoc({
      title: doc.title,
      subtitle: doc.subtitle,
      nodeId: doc.nodeId,
      fileName: doc.fileName,
      previewKind: doc.previewKind,
      staticImageUrl: doc.staticImageUrl,
      credentialId: doc.credentialId,
      dateLabel: doc.dateLabel,
    });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
      {/* Breadcrumbs + Back Link */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <Link
          href="/#internships"
          className="inline-flex items-center gap-2 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-1.5 text-xs font-medium text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Internships</span>
        </Link>

        <ol className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[11px] text-[#9AA7B8]">
          <li>
            <Link href="/" className="hover:text-[#39DDF5]">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/#internships" className="hover:text-[#39DDF5]">
              Internships
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[#DCE7F5]">{internship.organization}</li>
        </ol>
      </nav>

      {/* A. INTERNSHIP HEADER */}
      <header className="nexus-card mt-8 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            {internship.logo_url ? (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#94B3D6]/25 bg-[#101622] p-2">
                <Image
                  src={internship.logo_url}
                  alt={`${internship.organization} logo`}
                  width={44}
                  height={44}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </span>
            ) : (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#39DDF5]/35 bg-[#39DDF5]/12 text-[#39DDF5]">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </span>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-[#39DDF5]">
                  <Briefcase className="h-3 w-3" aria-hidden="true" />
                  <span>{internship.slot_label || "Internship"}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span>{statusLabel}</span>
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#F4F7FB] sm:text-3xl">
                {internship.organization}
              </h1>
              <p className="mt-1 font-display text-base font-semibold text-[#39DDF5] sm:text-lg">
                {internship.role_title}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-1.5 font-mono-tech text-xs text-[#F4F7FB]">
              <Calendar className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
              <span>{internship.period_label}</span>
            </span>
            {internship.duration_label && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#9270FF]/35 bg-[#9270FF]/12 px-3 py-1.5 font-mono-tech text-xs text-[#C4B5FD]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{internship.duration_label}</span>
              </span>
            )}
          </div>
        </div>
      </header>

      {/* B. INTERNSHIP DESCRIPTION */}
      <section aria-labelledby="internship-overview-heading" className="mt-8">
        <div className="nexus-card rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#39DDF5]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <h2
              id="internship-overview-heading"
              className="font-mono-tech text-xs uppercase tracking-[0.2em]"
            >
              Internship Overview
            </h2>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#DCE7F5] sm:text-base">
            {internship.description ||
              `Completed ${internship.role_title} experience at ${internship.organization} during ${internship.period_label}.`}
          </p>

          {internship.project_reference && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#39DDF5]/25 bg-[#39DDF5]/8 px-4 py-3">
              <div className="text-xs sm:text-sm">
                <span className="font-mono-tech text-[#39DDF5]">
                  Deliverable Project:{" "}
                </span>
                <span className="font-semibold text-[#F4F7FB]">
                  {internship.project_reference}
                </span>
              </div>
              {matchingProjectSlug && (
                <Link
                  href={`/projects/${matchingProjectSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#101622] px-3 py-1.5 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/15"
                >
                  <span>View Project Case Study</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {(skillsGained.length > 0 || learningOutcomes.length > 0) && (
            <div className="mt-6 grid gap-5 border-t border-[#94B3D6]/12 pt-6 md:grid-cols-2">
              {skillsGained.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
                    Skills Gained
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {skillsGained.map((skill) => (
                      <li
                        key={skill}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#9AA7B8] sm:text-sm"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#39DDF5]"
                          aria-hidden="true"
                        />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {learningOutcomes.length > 0 && (
                <div>
                  <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
                    Learning Outcomes
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {learningOutcomes.map((outcome) => (
                      <li
                        key={outcome}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#9AA7B8] sm:text-sm"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#9270FF]"
                          aria-hidden="true"
                        />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* C. RESPONSIBILITIES */}
      {responsibilities.length > 0 && (
        <section aria-labelledby="internship-responsibilities-heading" className="mt-8">
          <div className="nexus-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[#39DDF5]">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <h2
                id="internship-responsibilities-heading"
                className="font-mono-tech text-xs uppercase tracking-[0.2em]"
              >
                Responsibilities &amp; Work Performed
              </h2>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-1">
              {responsibilities.map((item, idx) => (
                <div
                  key={item}
                  className="flex items-start gap-3 rounded-xl border border-[#94B3D6]/14 bg-[#101622]/90 p-4"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#39DDF5]/35 bg-[#39DDF5]/10 font-mono-tech text-[11px] font-bold text-[#39DDF5]">
                    {idx + 1}
                  </span>
                  <p className="text-sm leading-relaxed text-[#DCE7F5]">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* D. TECHNOLOGIES AND TOOLS */}
      {technologies.length > 0 && (
        <section aria-labelledby="internship-technologies-heading" className="mt-8">
          <div className="nexus-card rounded-2xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[#9270FF]">
              <Wrench className="h-4 w-4" aria-hidden="true" />
              <h2
                id="internship-technologies-heading"
                className="font-mono-tech text-xs uppercase tracking-[0.2em]"
              >
                Technologies &amp; Tools
              </h2>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {technologies.map((tech) => (
                <span
                  key={tech}
                  className="rounded-xl border border-[#94B3D6]/20 bg-[#101622] px-3.5 py-2 font-mono-tech text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* E. INTERNSHIP DETAILS (Structured Metadata & Timeline) */}
      <section aria-labelledby="internship-details-heading" className="mt-8">
        <div className="nexus-card rounded-2xl p-6 sm:p-8">
          <h2
            id="internship-details-heading"
            className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#39DDF5]"
          >
            Internship Details
          </h2>

          <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border border-[#94B3D6]/14 bg-[#101622] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                Organization
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#F4F7FB]">
                {internship.organization}
              </dd>
            </div>

            <div className="rounded-xl border border-[#94B3D6]/14 bg-[#101622] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                Role
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#F4F7FB]">
                {internship.role_title}
              </dd>
            </div>

            <div className="rounded-xl border border-[#94B3D6]/14 bg-[#101622] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                {internship.start_date && internship.end_date
                  ? "Start & End Dates"
                  : "Timeline"}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#F4F7FB]">
                {internship.start_date && internship.end_date
                  ? `${internship.start_date} – ${internship.end_date}`
                  : internship.period_label}
              </dd>
            </div>

            {internship.duration_label && (
              <div className="rounded-xl border border-[#94B3D6]/14 bg-[#101622] p-4">
                <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                  Duration
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#F4F7FB]">
                  {internship.duration_label}
                </dd>
              </div>
            )}

            {internship.location_mode && (
              <div className="rounded-xl border border-[#94B3D6]/14 bg-[#101622] p-4">
                <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                  Location / Mode
                </dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#F4F7FB]">
                  <MapPin className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
                  <span>{internship.location_mode}</span>
                </dd>
              </div>
            )}

            <div className="rounded-xl border border-[#94B3D6]/14 bg-[#101622] p-4">
              <dt className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                Status
              </dt>
              <dd className="mt-1 text-sm font-semibold text-emerald-300">
                {statusLabel}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* F. RELATED CERTIFICATIONS (Automatically linked at the bottom of the same page) */}
      <section
        id="related-certifications"
        aria-labelledby="related-certifications-heading"
        className="mt-10 border-t border-[#94B3D6]/15 pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#39DDF5]">
              Verified Records
            </p>
            <h2
              id="related-certifications-heading"
              className="mt-1.5 font-display text-2xl font-bold text-[#F4F7FB] sm:text-3xl"
            >
              RELATED CERTIFICATIONS
            </h2>
            <p className="mt-1.5 text-sm text-[#9AA7B8]">
              Certificates and internship credentials associated directly with{" "}
              {internship.organization.replace(/\.+$/, "")}. Click any card to
              view full-screen.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1 font-mono-tech text-xs font-semibold text-[#39DDF5]">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {relatedDocs.length}{" "}
              {relatedDocs.length === 1 ? "Certificate" : "Certificates"}
            </span>
          </span>
        </div>

        {relatedDocs.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {relatedDocs.map((doc) => {
              const previewUrl = buildMegaAssetPreviewUrl(doc.nodeId);
              return (
                <article
                  key={doc.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${doc.title}`}
                  onClick={() => openDocument(doc)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDocument(doc);
                    }
                  }}
                  className="nexus-card nexus-card-interactive group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl p-3.5 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.75)] transition-all hover:-translate-y-0.5 hover:border-[#39DDF5]/50"
                >
                  <DocumentThumbnail
                    title={doc.title}
                    previewKind={doc.previewKind}
                    sourceUrl={doc.staticImageUrl ? null : previewUrl}
                    staticImageUrl={doc.staticImageUrl}
                    watermarkSrc={internship.logo_url}
                    subtitle={doc.roleLabel}
                  />

                  <div className="mt-3.5 flex flex-1 flex-col justify-between px-1 pb-1">
                    <div>
                      <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#39DDF5]">
                        {doc.roleLabel}
                      </p>
                      <h3 className="mt-1.5 break-words font-display text-sm font-bold leading-snug text-[#F4F7FB] transition-colors group-hover:text-[#39DDF5] sm:text-base">
                        {doc.title}
                      </h3>
                    </div>

                    {doc.dateLabel && (
                      <p className="mt-3 border-t border-[#94B3D6]/12 pt-2.5 text-xs text-[#9AA7B8]">
                        {doc.dateLabel}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="nexus-card mt-6 rounded-2xl p-8 text-center text-sm text-[#9AA7B8]">
            No certificates have been attached to this internship record yet.
          </div>
        )}
      </section>

      {/* Prev / Next Internship Navigation */}
      {(prevInternship || nextInternship) && (
        <nav
          aria-label="Internship pagination"
          className="mt-12 grid gap-4 border-t border-[#94B3D6]/15 pt-8 sm:grid-cols-2"
        >
          {prevInternship ? (
            <Link
              href={`/internships/${prevInternship.slug}`}
              className="nexus-card nexus-card-interactive flex flex-col gap-1 rounded-xl p-4"
            >
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#9AA7B8]">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous Internship</span>
              </span>
              <span className="font-display text-sm font-bold text-[#F4F7FB]">
                {prevInternship.title}
              </span>
            </Link>
          ) : (
            <div />
          )}

          {nextInternship && (
            <Link
              href={`/internships/${nextInternship.slug}`}
              className="nexus-card nexus-card-interactive flex flex-col items-end gap-1 rounded-xl p-4 text-right"
            >
              <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#9AA7B8]">
                <span>Next Internship</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="font-display text-sm font-bold text-[#F4F7FB]">
                {nextInternship.title}
              </span>
            </Link>
          )}
        </nav>
      )}

      <MegaDocumentModal doc={activeDoc} onClose={() => setActiveDoc(null)} />
    </div>
  );
}
