"use client";

import { useEffect, useState } from "react";
import {
  Download,
  ExternalLink,
  FileWarning,
  X,
} from "lucide-react";
import { formatFileSize } from "@/lib/library-helpers";
import { isAllowedHref } from "@/lib/validation";
import type { PublicLibraryItem } from "@/types/portfolio";

interface LibraryPreviewModalProps {
  item: PublicLibraryItem | null;
  onClose: () => void;
}

export function LibraryPreviewModal({
  item,
  onClose,
}: LibraryPreviewModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  useEffect(() => {
    if (!item || item.previewKind !== "text") {
      return;
    }

    let cancelled = false;
    const previewUrl = `/api/library/file?id=${encodeURIComponent(item.id)}&mode=preview`;

    const loadText = async () => {
      setTextLoading(true);
      setTextError(null);
      setTextContent(null);
      try {
        const res = await fetch(previewUrl);
        if (!res.ok) {
          if (!cancelled) {
            setTextError("Unable to load text preview for this file.");
            setTextLoading(false);
          }
          return;
        }
        const raw = await res.text();
        if (!cancelled) {
          setTextContent(
            raw.length > 100_000
              ? `${raw.slice(0, 100_000)}\n\n... [Preview truncated at 100 KB; download for full file]`
              : raw
          );
          setTextLoading(false);
        }
      } catch {
        if (!cancelled) {
          setTextError("Network error while loading file preview.");
          setTextLoading(false);
        }
      }
    };

    void loadText();
    return () => {
      cancelled = true;
    };
  }, [item]);

  if (!item) return null;

  const previewUrl = `/api/library/file?id=${encodeURIComponent(item.id)}&mode=preview`;
  const downloadUrl = `/api/library/file?id=${encodeURIComponent(item.id)}&mode=download`;
  const safeMegaUrl = isAllowedHref(item.openInMegaUrl)
    ? item.openInMegaUrl
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-preview-title"
    >
      <div className="nexus-card relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#94B3D6]/15 bg-[#0B101B] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2 py-0.5 font-mono-tech text-[10px] text-[#39DDF5]">
                {item.category}
              </span>
              <span className="font-mono-tech text-[11px] text-[#9AA7B8]">
                {item.fileExtension ? item.fileExtension.toUpperCase() : "FILE"} ·{" "}
                {formatFileSize(item.fileSize)}
              </span>
            </div>
            <h3
              id="library-preview-title"
              className="mt-1 truncate font-display text-base font-bold text-[#F4F7FB]"
            >
              {item.fileName}
            </h3>
            <p className="truncate font-mono-tech text-[11px] text-[#9AA7B8]">
              Folder: {item.folderPath}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={downloadUrl}
              download={item.fileName}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#39DDF5] px-3 py-1.5 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download</span>
            </a>

            {safeMegaUrl && (
              <a
                href={safeMegaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#9270FF]/40 bg-[#9270FF]/12 px-3 py-1.5 text-xs font-semibold text-[#F4F7FB] hover:border-[#9270FF]/70"
              >
                <span>Open in MEGA</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close file preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#9AA7B8] hover:text-[#F4F7FB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 overflow-auto bg-[#080B12] p-4 sm:p-6">
          {item.previewKind === "image" && (
            <div className="flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={item.fileName}
                className="max-h-[65vh] w-auto rounded-lg border border-[#94B3D6]/15 object-contain"
              />
            </div>
          )}

          {item.previewKind === "pdf" && (
            <iframe
              src={previewUrl}
              title={`PDF Preview — ${item.fileName}`}
              className="h-[65vh] w-full rounded-lg border border-[#94B3D6]/15 bg-[#101622]"
            />
          )}

          {item.previewKind === "video" && (
            <video
              controls
              preload="metadata"
              src={previewUrl}
              className="mx-auto max-h-[65vh] w-full rounded-lg border border-[#94B3D6]/15 bg-black"
            />
          )}

          {item.previewKind === "audio" && (
            <div className="flex flex-col items-center justify-center py-12">
              <audio controls preload="metadata" src={previewUrl} className="w-full max-w-md" />
            </div>
          )}

          {item.previewKind === "text" && (
            <div>
              {textLoading && (
                <p className="py-10 text-center font-mono-tech text-xs text-[#9AA7B8]">
                  Decrypting and loading text preview...
                </p>
              )}
              {textError && (
                <p className="py-10 text-center text-xs text-rose-300" role="alert">
                  {textError}
                </p>
              )}
              {textContent !== null && (
                <pre className="max-h-[60vh] overflow-auto rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-4 font-mono-tech text-xs leading-relaxed text-[#F4F7FB]">
                  <code>{textContent}</code>
                </pre>
              )}
            </div>
          )}

          {item.previewKind === "none" && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#9AA7B8]">
                <FileWarning className="h-6 w-6" aria-hidden="true" />
              </span>
              <h4 className="mt-4 font-display text-base font-semibold text-[#F4F7FB]">
                Inline Preview Unavailable for This File Format
              </h4>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9AA7B8]">
                Browser preview is supported for images, PDFs, videos, audio,
                and plain text/code files. You can download this file directly
                or open it in MEGA.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
