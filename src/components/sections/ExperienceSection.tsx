"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Clock,
  MapPin,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  getInternshipRelatedDocuments,
  getInternshipSlug,
} from "@/lib/portfolio-enrichment";
import type { CertificationRecord, ExperienceRecord } from "@/types/portfolio";

interface ExperienceSectionProps {
  experiences: ExperienceRecord[];
  certifications?: CertificationRecord[];
}

export function ExperienceSection({
  experiences,
  certifications = [],
}: ExperienceSectionProps) {
  const displayedExperiences = experiences.filter((e) => e.is_published !== false);
  const hasAdditionalRoles = displayedExperiences.some(
    (e) => e.entry_type !== "internship"
  );

  return (
    <section
      id="internships"
      className="relative border-b border-[#94B3D6]/12 bg-[#080B12] py-16 sm:py-24"
    >
      {/* Anchor alias so legacy /#experience links still scroll cleanly here */}
      <span id="experience" className="pointer-events-none absolute -top-16" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow={hasAdditionalRoles ? "Experience" : "Internships"}
            title={hasAdditionalRoles ? "EXPERIENCE & INTERNSHIPS" : "INTERNSHIPS"}
            description="Select any internship to inspect full role responsibilities, technologies, timeline details, and related certificates."
          />
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {displayedExperiences.map((item, idx) => {
            const slug = getInternshipSlug(item);
            const detailHref = `/internships/${slug}`;
            const relatedDocs = getInternshipRelatedDocuments(item, certifications);
            const techList = item.technologies ?? [];
            const fallbackLabel =
              item.entry_type === "internship" ? `Internship ${idx + 1}` : "Experience";

            return (
              <Reveal key={item.id} delayMs={idx * 45} className="h-full">
                <article className="nexus-card nexus-card-interactive group flex h-full min-w-0 flex-col justify-between rounded-2xl p-5 sm:p-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
                      <div className="flex items-center gap-2.5">
                        {item.logo_url ? (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#94B3D6]/20 bg-[#101622] p-1.5">
                            <Image
                              src={item.logo_url}
                              alt={`${item.organization} logo`}
                              width={28}
                              height={28}
                              unoptimized
                              className="h-full w-full object-contain"
                            />
                          </span>
                        ) : (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#39DDF5]/30 bg-[#39DDF5]/10 text-[#39DDF5]">
                            <Building2 className="h-4.5 w-4.5" aria-hidden="true" />
                          </span>
                        )}

                        <span className="inline-flex max-w-full items-center gap-1.5 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[#39DDF5]">
                          <Briefcase className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{item.slot_label || fallbackLabel}</span>
                        </span>
                      </div>

                      <span className="max-w-full rounded-md border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 font-mono-tech text-xs text-[#F4F7FB]">
                        {item.period_label}
                      </span>
                    </div>

                    {/* Clickable Internship Name -> Dedicated Details Experience */}
                    <h3 className="mt-4 font-display text-lg font-bold leading-snug text-[#F4F7FB] sm:text-xl">
                      <Link
                        href={detailHref}
                        className="inline-flex items-baseline gap-2 transition-colors hover:text-[#39DDF5] focus:outline-none focus-visible:text-[#39DDF5]"
                      >
                        <span>
                          {item.organization} — {item.role_title}
                        </span>
                      </Link>
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#9AA7B8]">
                      {item.location_mode && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#9270FF]" aria-hidden="true" />
                          <span>{item.location_mode}</span>
                        </span>
                      )}
                      {item.duration_label && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
                          <span>{item.duration_label}</span>
                        </span>
                      )}
                    </div>

                    {item.description && (
                      <p className="mt-3 text-sm leading-relaxed text-[#9AA7B8]">
                        {item.description}
                      </p>
                    )}

                    {item.project_reference && (
                      <div className="mt-3.5 rounded-lg border border-[#39DDF5]/20 bg-[#39DDF5]/5 px-3.5 py-2 text-xs text-[#F4F7FB]">
                        <span className="font-mono-tech text-[#39DDF5]">
                          Deliverable:{" "}
                        </span>
                        <span>{item.project_reference}</span>
                      </div>
                    )}

                    {techList.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {techList.slice(0, 5).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md border border-[#94B3D6]/18 bg-[#101622] px-2 py-0.5 font-mono-tech text-[11px] text-[#DCE7F5]"
                          >
                            {tech}
                          </span>
                        ))}
                        {techList.length > 5 && (
                          <span className="rounded-md border border-[#94B3D6]/15 bg-[#101622]/70 px-2 py-0.5 font-mono-tech text-[11px] text-[#9AA7B8]">
                            +{techList.length - 5}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#94B3D6]/12 pt-4">
                    <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#9AA7B8]">
                      <Award className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
                      <span>
                        {relatedDocs.length}{" "}
                        {relatedDocs.length === 1
                          ? "Related Certificate"
                          : "Related Certificates"}
                      </span>
                    </span>

                    <Link
                      href={detailHref}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/12 px-3.5 py-2 text-xs font-semibold text-[#39DDF5] transition-all hover:bg-[#39DDF5]/22"
                    >
                      <span>View Internship Details</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
