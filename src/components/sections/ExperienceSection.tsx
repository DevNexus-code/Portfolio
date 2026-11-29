"use client";

import { useState } from "react";
import {
  Briefcase,
  Download,
  Eye,
  FileText,
  FolderOpen,
  MapPin,
} from "lucide-react";
import {
  MegaDocumentModal,
  type MegaModalDocument,
} from "@/components/ui/MegaDocumentModal";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ExperienceRecord } from "@/types/portfolio";

interface ExperienceSectionProps {
  experiences: ExperienceRecord[];
}

export function ExperienceSection({ experiences }: ExperienceSectionProps) {
  const [activeDoc, setActiveDoc] = useState<MegaModalDocument | null>(null);

  const internships = experiences.filter((e) => e.entry_type === "internship");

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
            eyebrow="04 // Internships"
            title="INTERNSHIPS"
            description="Verified internship records with certificate previews and supporting documents sourced directly from MEGA Cloud."
          />
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {internships.map((item, idx) => {
            const certNodeId = item.certificate_node_id ?? null;
            const certFileName = item.certificate_file_name ?? `${item.organization}.pdf`;
            const supportingDocs = item.supporting_docs ?? [];

            return (
              <Reveal key={item.id} delayMs={idx * 45}>
                <article className="nexus-card nexus-card-interactive flex h-full flex-col justify-between rounded-xl p-6">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-1 font-mono-tech text-[11px] font-semibold text-[#39DDF5]">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{item.slot_label || `Internship ${idx + 1}`}</span>
                      </span>

                      <span className="rounded-md border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 font-mono-tech text-xs text-[#F4F7FB]">
                        {item.period_label}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-lg font-bold text-[#F4F7FB]">
                      {item.organization}
                    </h3>
                    <p className="mt-1 text-sm font-medium text-[#39DDF5]">
                      {item.role_title}
                    </p>

                    {item.location_mode && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#9AA7B8]">
                        <MapPin className="h-3.5 w-3.5 text-[#9270FF]" aria-hidden="true" />
                        <span>{item.location_mode}</span>
                      </p>
                    )}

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

                    {supportingDocs.length > 0 && (
                      <div className="mt-4 border-t border-[#94B3D6]/12 pt-4">
                        <p className="mb-2 flex items-center gap-1.5 font-mono-tech text-[11px] uppercase tracking-wider text-[#9AA7B8]">
                          <FolderOpen className="h-3.5 w-3.5 text-[#9270FF]" aria-hidden="true" />
                          <span>Supporting Documents ({supportingDocs.length})</span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {supportingDocs.map((doc) => (
                            <button
                              key={doc.mega_node_id}
                              type="button"
                              onClick={() =>
                                setActiveDoc({
                                  title: doc.title,
                                  subtitle: item.organization,
                                  nodeId: doc.mega_node_id,
                                  fileName: doc.file_name,
                                  previewKind: doc.preview_kind,
                                  dateLabel: item.period_label,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1.5 text-[11px] font-medium text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
                            >
                              <FileText className="h-3 w-3 text-[#9270FF]" aria-hidden="true" />
                              <span>{doc.doc_type}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {certNodeId && (
                    <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#94B3D6]/12 pt-4">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveDoc({
                            title: `${item.organization} — Certificate`,
                            subtitle: item.slot_label || item.role_title,
                            nodeId: certNodeId,
                            fileName: certFileName,
                            previewKind: certFileName.toLowerCase().endsWith(".pdf")
                              ? "pdf"
                              : "image",
                            dateLabel: item.period_label,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/12 px-3.5 py-2 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Certificate</span>
                      </button>

                      <a
                        href={`/api/mega-asset?nodeId=${encodeURIComponent(certNodeId)}&mode=download`}
                        download={certFileName}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-xs font-medium text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </a>
                    </div>
                  )}
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>

      <MegaDocumentModal doc={activeDoc} onClose={() => setActiveDoc(null)} />
    </section>
  );
}
