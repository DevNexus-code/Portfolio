"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Download, Eye, Search, X } from "lucide-react";
import {
  MegaDocumentModal,
  type MegaModalDocument,
} from "@/components/ui/MegaDocumentModal";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CertificationRecord } from "@/types/portfolio";

interface CertificationsSectionProps {
  certifications: CertificationRecord[];
}

type ProviderBucket =
  | "Infosys"
  | "Oracle"
  | "Google"
  | "Naan Mudhalvan"
  | "MongoDB"
  | "Others";

function getCategoryBucket(provider: string): ProviderBucket {
  const p = provider.toLowerCase();
  if (p.includes("infosys")) return "Infosys";
  if (p.includes("oracle")) return "Oracle";
  if (p.includes("google")) return "Google";
  if (p.includes("naan")) return "Naan Mudhalvan";
  if (p.includes("mongo")) return "MongoDB";
  return "Others";
}

function resolveWatermarkLogo(cert: CertificationRecord): {
  src: string;
  invert?: boolean;
  lightCard?: boolean;
  label: string;
} {
  const p = cert.provider.toLowerCase();
  const title = cert.title.toLowerCase();

  if (p.includes("infosys")) {
    return { src: "/images/logos/infosys.svg", label: "Infosys Springboard" };
  }
  if (p.includes("oracle")) {
    return { src: "/images/logos/oracle.svg", label: "Oracle" };
  }
  if (p.includes("google")) {
    return { src: "/images/logos/google.svg", label: "Google" };
  }
  if (p.includes("naan")) {
    if (title.includes("cambridge")) {
      return {
        src: "/images/logos/cambridge.png",
        invert: true,
        label: "Naan Mudhalvan & Cambridge",
      };
    }
    return {
      src: "/images/logos/naan-mudhalvan.png",
      label: "Naan Mudhalvan",
    };
  }
  if (p.includes("mongo")) {
    return { src: "/images/logos/mongodb.svg", label: "MongoDB University" };
  }
  if (p.includes("hubspot")) {
    return { src: "/images/logos/hubspot.svg", label: "HubSpot Academy" };
  }
  if (p.includes("besant")) {
    return {
      src: "/images/logos/besant-technologies.png",
      invert: true,
      label: "Besant Technologies",
    };
  }
  return { src: "/images/logos/tn-govt.png", label: cert.provider };
}

export function CertificationsSection({
  certifications,
}: CertificationsSectionProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<"All" | ProviderBucket>("All");
  const [activeDoc, setActiveDoc] = useState<MegaModalDocument | null>(null);
  const [fallback, setFallback] = useState<CertificationRecord | null>(null);

  // Only show filter tabs backed by actual verified files (never empty categories)
  const categories = useMemo(() => {
    const ordered: ProviderBucket[] = [
      "Infosys",
      "Oracle",
      "Google",
      "Naan Mudhalvan",
      "MongoDB",
      "Others",
    ];
    const present = new Set(
      certifications.map((c) => getCategoryBucket(c.provider))
    );
    return ["All" as const, ...ordered.filter((cat) => present.has(cat))];
  }, [certifications]);

  const visible = useMemo(
    () =>
      certifications.filter((cert) => {
        const bucket = getCategoryBucket(cert.provider);
        if (selected !== "All" && bucket !== selected) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return `${cert.title} ${cert.provider} ${cert.category} ${cert.file_name}`
          .toLowerCase()
          .includes(q);
      }),
    [certifications, selected, query]
  );

  const openCertificate = (cert: CertificationRecord) => {
    if (cert.mega_node_id) {
      setActiveDoc({
        title: cert.title,
        subtitle: cert.provider,
        nodeId: cert.mega_node_id,
        fileName: cert.file_name || `${cert.title}.pdf`,
        previewKind: cert.preview_kind || "pdf",
        credentialId: cert.credential_id,
        dateLabel: cert.valid_until || cert.issue_date,
      });
    } else if (cert.certificate_image_url) {
      setFallback(cert);
    }
  };

  return (
    <section
      id="certifications"
      className="border-b border-[#94B3D6]/12 bg-[#080B12] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <SectionHeading
              eyebrow="Certificates"
              title="CERTIFICATIONS"
              description="Verified technical, cloud, database, and professional learning credentials."
            />

            <button
              type="button"
              onClick={() => {
                if (searchOpen) setQuery("");
                setSearchOpen((v) => !v);
              }}
              aria-expanded={searchOpen}
              aria-label={
                searchOpen ? "Close certificate search" : "Search certifications"
              }
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#94B3D6]/25 bg-[#101622] text-[#39DDF5] transition-colors hover:border-[#39DDF5]/60 cursor-pointer"
            >
              {searchOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </Reveal>

        {searchOpen && (
          <div className="mt-6 flex max-w-xl items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#39DDF5]"
                aria-hidden="true"
              />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search certificates by course, provider, or topic..."
                aria-label="Search certification documents"
                className="w-full rounded-xl border border-[#39DDF5]/35 bg-[#101622] py-2.5 pl-10 pr-4 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/70 focus:border-[#39DDF5] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="rounded-xl border border-[#94B3D6]/20 bg-[#101622] px-3 py-2.5 text-xs font-medium text-[#9AA7B8] hover:text-[#F4F7FB] cursor-pointer"
            >
              Close
            </button>
          </div>
        )}

        <div
          className="mt-6 flex flex-wrap gap-2"
          role="group"
          aria-label="Certification categories"
        >
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelected(category)}
              aria-pressed={selected === category}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                selected === category
                  ? "border-[#39DDF5]/60 bg-[#39DDF5]/15 text-[#39DDF5]"
                  : "border-[#94B3D6]/18 bg-[#101622] text-[#A8B7CA] hover:border-[#94B3D6]/40 hover:text-[#F4F7FB]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((cert) => {
            const watermark = resolveWatermarkLogo(cert);
            const downloadHref = cert.mega_node_id
              ? `/api/mega-asset?nodeId=${encodeURIComponent(cert.mega_node_id)}&mode=download`
              : null;

            return (
              <article
                key={cert.id}
                role="button"
                tabIndex={0}
                onClick={() => openCertificate(cert)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openCertificate(cert);
                  }
                }}
                className="nexus-card nexus-card-interactive group relative min-h-52 cursor-pointer overflow-hidden rounded-2xl p-5 backdrop-blur-md"
              >
                {/* Authentic provider brand logo watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-3 -right-3 flex h-36 w-52 items-center justify-end p-4 opacity-[0.14] blur-[0.4px] transition-opacity duration-300 group-hover:opacity-[0.22]"
                >
                  <Image
                    src={watermark.src}
                    alt=""
                    width={180}
                    height={110}
                    loading="eager"
                    unoptimized
                    className={`max-h-28 w-auto max-w-[11rem] object-contain ${
                      watermark.invert ? "brightness-0 invert" : ""
                    }`}
                  />
                </div>

                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#39DDF5]">
                      {cert.provider}
                    </p>
                    <h3 className="mt-3 max-w-[90%] font-display text-lg font-bold leading-snug text-[#F4F7FB]">
                      {cert.title}
                    </h3>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#94B3D6]/14 pt-3">
                    <span className="text-xs text-[#9AA7B8]">
                      {cert.valid_until || cert.issue_date || cert.category}
                    </span>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#39DDF5]/30 bg-[#101622]/70 text-[#39DDF5]"
                        title="Open certificate preview"
                        aria-hidden="true"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </span>
                      {downloadHref && (
                        <a
                          href={downloadHref}
                          download={cert.file_name}
                          aria-label={`Download ${cert.title}`}
                          title="Download original certificate"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#94B3D6]/25 bg-[#101622]/80 text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {visible.length === 0 && (
          <div className="nexus-card mt-8 rounded-xl p-10 text-center text-sm text-[#9AA7B8]">
            No matching certificates found.
          </div>
        )}
      </div>

      <MegaDocumentModal doc={activeDoc} onClose={() => setActiveDoc(null)} />
      {fallback?.certificate_image_url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="nexus-card relative w-full max-w-4xl rounded-xl p-4">
            <button
              type="button"
              onClick={() => setFallback(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-[#101622] p-2"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="relative aspect-[16/11]">
              <Image
                src={fallback.certificate_image_url}
                alt={fallback.title}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
