"use client";

import { useEffect } from "react";
import { ArrowLeft, Download, ExternalLink, FileText, X } from "lucide-react";

export interface MegaModalDocument {
  title: string;
  subtitle?: string | null;
  nodeId: string;
  fileName: string;
  previewKind: "image" | "pdf" | "none";
  credentialId?: string | null;
  dateLabel?: string | null;
}

interface MegaDocumentModalProps {
  doc: MegaModalDocument | null;
  onClose: () => void;
}

export function MegaDocumentModal({ doc, onClose }: MegaDocumentModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const previewUrl = `/api/mega-asset?nodeId=${encodeURIComponent(doc.nodeId)}&mode=preview`;
  const downloadUrl = `/api/mega-asset?nodeId=${encodeURIComponent(doc.nodeId)}&mode=download`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mega-doc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="nexus-card flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#94B3D6]/25">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#94B3D6]/15 bg-[#0B101B] px-4 py-3.5 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3D6]/25 bg-[#101622] px-2.5 py-1 text-xs font-medium text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
              {doc.subtitle && (
                <span className="font-mono-tech text-xs text-[#39DDF5]">
                  {doc.subtitle}
                </span>
              )}
              {doc.dateLabel && (
                <span className="font-mono-tech text-[11px] text-[#9AA7B8]">
                  · {doc.dateLabel}
                </span>
              )}
            </div>

            <h3
              id="mega-doc-modal-title"
              className="mt-2 truncate font-display text-base font-bold text-[#F4F7FB] sm:text-lg"
            >
              {doc.title}
            </h3>
            <p className="mt-0.5 truncate font-mono-tech text-[11px] text-[#9AA7B8]">
              {doc.fileName}
              {doc.credentialId ? ` · ID: ${doc.credentialId}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-3 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#9270FF]/55"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Open Tab</span>
            </a>

            <a
              href={downloadUrl}
              download={doc.fileName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-3.5 py-2 text-xs font-semibold text-[#080B12] transition-colors hover:bg-[#5ce5f8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="rounded-lg border border-[#94B3D6]/25 bg-[#101622] p-2 text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/45 hover:text-[#F4F7FB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-[#080B12] p-3 sm:p-5">
          {doc.previewKind === "image" ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={doc.title}
                className="max-h-[70vh] w-auto max-w-full rounded object-contain"
              />
            </div>
          ) : doc.previewKind === "pdf" ? (
            <div className="space-y-3">
              <div className="h-[64vh] min-h-[340px] w-full overflow-hidden rounded-lg border border-[#94B3D6]/15 bg-[#101622]">
                <object
                  data={previewUrl}
                  type="application/pdf"
                  aria-label={doc.title}
                  className="h-full w-full"
                >
                  <iframe
                    src={previewUrl}
                    title={doc.title}
                    className="h-full w-full border-0"
                  />
                </object>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#94B3D6]/15 bg-[#101622] px-3.5 py-2.5 text-xs text-[#9AA7B8]">
                <span>
                  Inline PDF preview loaded from MEGA Cloud ({doc.fileName}).
                  If your browser disables embedded PDF plugins, open in a new tab or download directly.
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#39DDF5] hover:underline"
                  >
                    Open PDF Tab
                  </a>
                  <span>·</span>
                  <a
                    href={downloadUrl}
                    download={doc.fileName}
                    className="font-semibold text-[#F4F7FB] hover:text-[#39DDF5] hover:underline"
                  >
                    Download Original
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <FileText className="h-10 w-10 text-[#39DDF5]" aria-hidden="true" />
              <p className="mt-3 font-display text-sm font-semibold text-[#F4F7FB]">
                Inline preview unavailable for this file type
              </p>
              <p className="mt-1 text-xs text-[#9AA7B8]">
                Use Download above to save the original document ({doc.fileName}).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
