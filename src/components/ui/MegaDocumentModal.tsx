"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  FileText,
  Loader2,
  RotateCw,
  X,
} from "lucide-react";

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

interface PreviewFetchState {
  key: string;
  blobUrl: string | null;
  error: string | null;
}

export function MegaDocumentModal({ doc, onClose }: MegaDocumentModalProps) {
  if (!doc) return null;
  return (
    <MegaDocumentModalBody key={doc.nodeId} doc={doc} onClose={onClose} />
  );
}

function MegaDocumentModalBody({
  doc,
  onClose,
}: {
  doc: MegaModalDocument;
  onClose: () => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [previewState, setPreviewState] = useState<PreviewFetchState | null>(
    null
  );
  const currentKey = `${doc.nodeId}:${doc.previewKind}:${attempt}`;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (doc.previewKind === "none") return;

    const controller = new AbortController();
    let objectUrl: string | null = null;
    const previewUrl = `/api/mega-asset?nodeId=${encodeURIComponent(doc.nodeId)}&mode=preview`;

    fetch(previewUrl, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          const msg = await res.text().catch(() => "");
          throw new Error(msg.trim() || `Unable to load preview (${res.status}).`);
        }
        return await res.blob();
      })
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewState({ key: currentKey, blobUrl: objectUrl, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setPreviewState({
          key: currentKey,
          blobUrl: null,
          error:
            err instanceof Error
              ? err.message
              : "Unable to retrieve document right now.",
        });
      });

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [doc.nodeId, doc.previewKind, currentKey]);

  const activeResult = previewState?.key === currentKey ? previewState : null;
  const loading = doc.previewKind !== "none" && activeResult === null;
  const blobUrl = activeResult?.blobUrl ?? null;
  const error = activeResult?.error ?? null;

  const previewUrl = `/api/mega-asset?nodeId=${encodeURIComponent(doc.nodeId)}&mode=preview`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2.5 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mega-doc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="nexus-card flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#94B3D6]/25">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#94B3D6]/15 bg-[#0B101B] px-3.5 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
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
          {doc.previewKind === "none" ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <FileText className="h-10 w-10 text-[#39DDF5]" aria-hidden="true" />
              <p className="mt-3 font-display text-sm font-semibold text-[#F4F7FB]">
                Inline preview unavailable for this file type
              </p>
              <p className="mt-1 text-xs text-[#9AA7B8]">
                Direct inline viewing is not supported for {doc.fileName}.
              </p>
            </div>
          ) : loading ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#39DDF5]" aria-hidden="true" />
              <p className="font-mono-tech text-xs text-[#9AA7B8]">
                Loading document preview ({doc.fileName})...
              </p>
            </div>
          ) : error || !blobUrl ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <AlertCircle className="h-8 w-8 text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-display text-sm font-semibold text-[#F4F7FB]">
                  Preview could not load right now
                </p>
                <p className="mt-1 text-xs text-[#9AA7B8]">
                  {error || "Please retry loading the document preview."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAttempt((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/10 px-3.5 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Preview</span>
                </button>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#39DDF5] px-3.5 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open in New Tab</span>
                </a>
              </div>
            </div>
          ) : doc.previewKind === "image" ? (
            <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={blobUrl}
                alt={doc.title}
                className="max-h-[70vh] w-auto max-w-full rounded object-contain"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#39DDF5]/25 bg-[#101622] px-3 py-2.5 text-xs text-[#9AA7B8] sm:hidden">
                <span>Tap below if your mobile browser opens PDFs in a tab:</span>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#39DDF5]/40 bg-[#39DDF5]/12 px-2.5 py-1 font-semibold text-[#39DDF5]"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span>Open PDF</span>
                </a>
              </div>
              <div className="h-[58dvh] min-h-[300px] w-full overflow-hidden rounded-lg border border-[#94B3D6]/15 bg-[#101622] sm:h-[64vh] sm:min-h-[340px]">
                <iframe
                  src={blobUrl}
                  title={doc.title}
                  className="h-full w-full border-0"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#94B3D6]/15 bg-[#101622] px-3.5 py-2.5 text-xs text-[#9AA7B8]">
                <span>
                  Inline PDF preview loaded ({doc.fileName}).
                </span>
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#39DDF5] hover:underline"
                >
                  Open PDF Tab
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
