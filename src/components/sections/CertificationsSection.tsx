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

const providerKey = (provider: string) => {
  const p = provider.toLowerCase();
  if (p.includes("infosys")) return "Infosys";
  if (p.includes("oracle")) return "Oracle";
  if (p.includes("google")) return "Google";
  if (p.includes("naan")) return "Naan Mudhalvan";
  return "Others";
};

const providerMark: Record<string, string> = {
  Infosys: "INFOSYS",
  Oracle: "ORACLE",
  Google: "Google",
  "Naan Mudhalvan": "NAAN MUDHALVAN",
  Others: "OTHERS",
};

export function CertificationsSection({
  certifications,
}: CertificationsSectionProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("All");
  const [activeDoc, setActiveDoc] = useState<MegaModalDocument | null>(null);
  const [fallback, setFallback] = useState<CertificationRecord | null>(null);

  const categories = [
    "All",
    "Infosys",
    "Oracle",
    "Google",
    "Naan Mudhalvan",
    "Others",
  ];
  const visible = useMemo(
    () =>
      certifications.filter((cert) => {
        const key = providerKey(cert.provider);
        if (selected !== "All" && key !== selected) return false;
        const q = query.trim().toLowerCase();
        return !q
          ? true
          : `${cert.title} ${cert.provider} ${cert.category} ${cert.file_name}`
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
    } else if (cert.certificate_image_url) setFallback(cert);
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
              description="Verified professional and academic learning credentials."
            />
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search certifications"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#94B3D6]/25 bg-[#101622] text-[#39DDF5]"
            >
              {searchOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </button>
          </div>
        </Reveal>

        {searchOpen && (
          <div className="mt-6 max-w-xl">
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses or providers"
              aria-label="Search certification documents"
              className="w-full rounded-xl border border-[#39DDF5]/30 bg-[#101622] px-4 py-3 text-sm text-[#F4F7FB] outline-none"
            />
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
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                selected === category
                  ? "border-[#39DDF5]/60 bg-[#39DDF5]/15 text-[#39DDF5]"
                  : "border-[#94B3D6]/18 bg-[#101622] text-[#A8B7CA]"
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((cert) => {
            const key = providerKey(cert.provider);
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
                  if (e.key === "Enter" || e.key === " ")
                    openCertificate(cert);
                }}
                className="nexus-card nexus-card-interactive group relative min-h-52 cursor-pointer overflow-hidden rounded-2xl p-5"
              >
                <div
                  className={`pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 select-none whitespace-nowrap font-display text-4xl font-black tracking-[0.08em] opacity-[0.07] ${
                    key === "Infosys"
                      ? "text-[#4DA3FF]"
                      : key === "Oracle"
                      ? "text-[#FF6B57]"
                      : key === "Google"
                      ? "text-[#56A8FF]"
                      : key === "Naan Mudhalvan"
                      ? "text-[#9270FF]"
                      : "text-[#39DDF5]"
                  }`}
                >
                  {providerMark[key]}
                </div>
                <div className="relative z-10 flex h-full flex-col justify-between">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#39DDF5]">
                      {cert.provider}
                    </p>
                    <h3 className="mt-3 max-w-[88%] font-display text-lg font-bold leading-snug text-[#F4F7FB]">
                      {cert.title}
                    </h3>
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-[#94B3D6]/12 pt-3">
                    <span className="text-xs text-[#9AA7B8]">
                      {cert.issue_date || cert.category}
                    </span>
                    <div
                      className="flex gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#39DDF5]/30 text-[#39DDF5]"
                        title="Preview"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </span>
                      {downloadHref && (
                        <a
                          href={downloadHref}
                          download={cert.file_name}
                          aria-label={`Download ${cert.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#94B3D6]/20 text-[#F4F7FB] hover:text-[#39DDF5]"
                        >
                          <Download className="h-3.5 w-3.5" />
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
