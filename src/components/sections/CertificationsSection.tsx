"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import type { CertificationRecord, ExperienceRecord } from "@/types/portfolio";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import { resolveCertificateLogo } from "@/lib/certification-logos";
import { cleanDocumentTitle } from "@/lib/library-helpers";
import {
  getCertificationSlug,
  getRegularCertifications,
} from "@/lib/portfolio-enrichment";

interface CertificationsSectionProps {
  certifications: CertificationRecord[];
  experiences?: ExperienceRecord[];
}

export function CertificationsSection({
  certifications,
  experiences = [],
}: CertificationsSectionProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const regularCertifications = useMemo(
    () => getRegularCertifications(certifications, experiences),
    [certifications, experiences]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalizedQuery) return regularCertifications;
    return regularCertifications.filter((cert) => {
      const cleanTitle = cleanDocumentTitle(cert.title).toLowerCase();
      return (
        cleanTitle.includes(normalizedQuery) ||
        cert.provider.toLowerCase().includes(normalizedQuery) ||
        cert.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [regularCertifications, normalizedQuery]);

  return (
    <section
      id="certifications"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          eyebrow="Verified Credentials"
          title="CERTIFICATIONS"
          description="Technical and industry certifications across core platforms and cloud ecosystems. Select any credential to open its verified preview and full details."
        />

        <div className="flex flex-wrap items-center gap-2">
          {searchOpen ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#39DDF5]/35 bg-[#0F1624] px-3 py-1.5">
              <Search
                className="h-3.5 w-3.5 shrink-0 text-[#39DDF5]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search certificates..."
                aria-label="Search certificates"
                autoFocus
                className="w-40 bg-transparent text-xs text-[#F4F7FB] placeholder:text-[#9AA7B8]/70 focus:outline-none sm:w-52"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setQuery("");
                  setSearchOpen(false);
                }}
                className="rounded p-0.5 text-[#9AA7B8] transition-colors hover:text-[#F4F7FB]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search certifications"
              className="inline-flex items-center gap-2 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-xs font-medium text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Search ({regularCertifications.length})</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="nexus-card mt-10 rounded-2xl p-8 text-center">
          <p className="text-sm text-[#9AA7B8]">
            No certifications matched{" "}
            <span className="font-semibold text-[#F4F7FB]">
              &ldquo;{query}&rdquo;
            </span>
            .
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cert, index) => {
            const cleanTitle = cleanDocumentTitle(cert.title);
            const watermark = resolveCertificateLogo(cert);
            const slug = getCertificationSlug(cert);

            return (
              <Reveal key={cert.id} delayMs={Math.min(index * 40, 280)}>
                <Link
                  href={`/certifications/${slug}`}
                  aria-label={`View ${cleanTitle} certificate and details`}
                  className="nexus-card nexus-card-interactive group relative flex min-h-48 w-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-4 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[#39DDF5]/45 sm:min-h-52 sm:p-5"
                >
                  {/* Signature faint brand logo watermark matching original portfolio cards */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-12 right-5 flex h-16 w-40 items-center justify-end opacity-[0.42] transition-all duration-300 group-hover:scale-105 group-hover:opacity-[0.62] sm:w-44"
                  >
                    <img
                      src={watermark.src}
                      alt=""
                      loading="lazy"
                      className={`max-h-12 w-auto max-w-full object-contain object-right ${
                        watermark.invert
                          ? "brightness-0 invert contrast-125"
                          : "contrast-110"
                      }`}
                    />
                  </div>

                  <div className="relative z-10 pb-14">
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#39DDF5]">
                      {cert.provider}
                    </p>
                    <h3 className="mt-3 max-w-[92%] break-words font-display text-base font-bold leading-snug text-[#F4F7FB] transition-colors group-hover:text-[#39DDF5] sm:text-lg">
                      {cleanTitle}
                    </h3>
                  </div>

                  <div className="relative z-10 mt-4 flex items-center justify-between gap-2 border-t border-[#94B3D6]/14 pt-3 text-xs text-[#9AA7B8]">
                    <span className="truncate">
                      {cert.valid_until || cert.issue_date || cert.category}
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
