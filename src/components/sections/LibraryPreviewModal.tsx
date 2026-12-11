"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileWarning,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { PdfAsImagesViewer } from "@/components/ui/PdfAsImagesViewer";
import { cleanDocumentTitle } from "@/lib/library-helpers";
import type { PublicLibraryItem } from "@/types/portfolio";

interface LibraryPreviewModalProps {
  item: PublicLibraryItem | null;
  onClose: () => void;
}

const IMAGE_ZOOM_STEPS = [75, 100, 125, 150, 200];

export function LibraryPreviewModal({
  item,
  onClose,
}: LibraryPreviewModalProps) {
  const modalBoxRef = useRef<HTMLDivElement | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [imgZoom, setImgZoom] = useState(100);

  useEffect(() => {
    if (!item) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [item, onClose]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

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
            setTextError("Unable to load text preview right now.");
            setTextLoading(false);
          }
          return;
        }
        const raw = await res.text();
        if (!cancelled) {
          setTextContent(
            raw.length > 100_000
              ? `${raw.slice(0, 100_000)}\n\n... [Preview truncated at 100 KB]`
              : raw
          );
          setTextLoading(false);
        }
      } catch {
        if (!cancelled) {
          setTextError("Network error while loading preview.");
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

  const cleanTitle = cleanDocumentTitle(item.fileName);
  const previewUrl = `/api/library/file?id=${encodeURIComponent(item.id)}&mode=preview`;

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && modalBoxRef.current?.requestFullscreen) {
        await modalBoxRef.current.requestFullscreen();
        setIsFullscreen(true);
        return;
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        setIsFullscreen(false);
        return;
      }
    } catch {
      // Fallback to full-viewport CSS mode cleanly
    }
    setIsFullscreen((v) => !v);
  };

  const stepImgZoom = (delta: number) => {
    const idx = IMAGE_ZOOM_STEPS.indexOf(imgZoom);
    const cur = idx >= 0 ? idx : 1;
    const next = Math.max(0, Math.min(IMAGE_ZOOM_STEPS.length - 1, cur + delta));
    setImgZoom(IMAGE_ZOOM_STEPS[next]);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm ${
        isFullscreen ? "p-0" : "p-3 sm:p-4"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalBoxRef}
        className={`nexus-card relative flex flex-col overflow-hidden ${
          isFullscreen
            ? "h-[100dvh] w-screen max-w-none rounded-none"
            : "max-h-[92vh] w-full max-w-5xl rounded-2xl"
        }`}
      >
        {/* Clean Header (Zero extensions, MIME types, or cloud URLs) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#94B3D6]/15 bg-[#0B101B] px-5 py-4">
          <div className="min-w-0">
            <span className="rounded-full border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-0.5 font-mono-tech text-[10px] text-[#39DDF5]">
              {item.category}
            </span>
            <h3
              id="library-preview-title"
              className="mt-1.5 truncate font-display text-base font-bold text-[#F4F7FB] sm:text-lg"
            >
              {cleanTitle}
            </h3>
            {item.folderPath && (
              <p className="truncate font-mono-tech text-[11px] text-[#9AA7B8]">
                {item.folderPath}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {item.previewKind === "image" && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? "Exit full screen" : "Full screen view"}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 text-xs font-medium text-[#39DDF5] hover:bg-[#39DDF5]/20 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#9AA7B8] hover:text-[#F4F7FB] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Preview Stage */}
        <div className="flex-1 overflow-auto bg-[#080B12] p-4 sm:p-6">
          {item.previewKind === "image" && (
            <div className="space-y-3">
              <div className="flex items-center justify-end gap-1.5 rounded-xl border border-[#94B3D6]/15 bg-[#0B101B] px-3 py-2">
                <button
                  type="button"
                  onClick={() => stepImgZoom(-1)}
                  disabled={imgZoom <= IMAGE_ZOOM_STEPS[0]}
                  aria-label="Zoom out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#F4F7FB] hover:border-[#39DDF5]/50 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[46px] text-center font-mono-tech text-xs text-[#39DDF5]">
                  {imgZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => stepImgZoom(1)}
                  disabled={imgZoom >= IMAGE_ZOOM_STEPS[IMAGE_ZOOM_STEPS.length - 1]}
                  aria-label="Zoom in"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#F4F7FB] hover:border-[#39DDF5]/50 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {imgZoom !== 100 && (
                  <button
                    type="button"
                    onClick={() => setImgZoom(100)}
                    aria-label="Reset zoom"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-2 text-[11px] text-[#9AA7B8] hover:text-[#F4F7FB] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="flex items-center justify-center overflow-auto rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={cleanTitle}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{
                    width: imgZoom === 100 ? "auto" : `${imgZoom}%`,
                    maxWidth: imgZoom === 100 ? "100%" : "none",
                  }}
                  className={`select-none rounded-lg object-contain transition-all duration-150 ${
                    imgZoom === 100 ? "max-h-[68vh]" : ""
                  }`}
                />
              </div>
            </div>
          )}

          {item.previewKind === "pdf" && (
            <PdfAsImagesViewer
              sourceUrl={previewUrl}
              title={cleanTitle}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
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
                  Loading preview...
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
                Preview Unavailable for {cleanTitle}
              </h4>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9AA7B8]">
                Inline preview is currently unavailable for this archive entry.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
