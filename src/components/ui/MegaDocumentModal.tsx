"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cleanDocumentTitle } from "@/lib/library-helpers";
import { getOrFetchDocumentBlob } from "@/lib/pdf-preview-cache";
import { PdfAsImagesViewer } from "./PdfAsImagesViewer";

export interface MegaModalDocument {
  title: string;
  subtitle?: string | null;
  nodeId: string;
  fileName: string;
  previewKind: "image" | "pdf" | "none";
  staticImageUrl?: string | null;
  credentialId?: string | null;
  dateLabel?: string | null;
}

interface MegaDocumentModalProps {
  doc: MegaModalDocument | null;
  onClose: () => void;
}

interface PreviewFetchState {
  key: string;
  blob: Blob | null;
  blobUrl: string | null;
  error: string | null;
}

const IMAGE_ZOOM_STEPS = [75, 100, 125, 150, 200];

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
  const modalBoxRef = useRef<HTMLDivElement | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [previewState, setPreviewState] = useState<PreviewFetchState | null>(
    null
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [imgZoom, setImgZoom] = useState(100);
  const currentKey = `${doc.nodeId}:${doc.previewKind}:${doc.staticImageUrl ?? ""}:${attempt}`;

  const cleanTitle = cleanDocumentTitle(doc.title, cleanDocumentTitle(doc.fileName, "Credential"));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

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
      // Fallback to viewport-filling CSS fullscreen when native Fullscreen API is unavailable
    }
    setIsFullscreen((v) => !v);
  };

  useEffect(() => {
    if (doc.previewKind === "none" || doc.staticImageUrl) return;

    const controller = new AbortController();
    let objectUrl: string | null = null;
    const previewUrl = `/api/mega-asset?nodeId=${encodeURIComponent(doc.nodeId)}&mode=preview`;

    getOrFetchDocumentBlob(previewUrl, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPreviewState({ key: currentKey, blob, blobUrl: objectUrl, error: null });
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setPreviewState({
          key: currentKey,
          blob: null,
          blobUrl: null,
          error:
            err instanceof Error
              ? err.message
              : "Unable to retrieve credential right now.",
        });
      });

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [doc.nodeId, doc.previewKind, doc.staticImageUrl, currentKey]);

  const activeResult = previewState?.key === currentKey ? previewState : null;
  const loading =
    doc.previewKind !== "none" && !doc.staticImageUrl && activeResult === null;
  const blob = activeResult?.blob ?? null;
  const resolvedImageSrc = doc.staticImageUrl || activeResult?.blobUrl || null;
  const error = activeResult?.error ?? null;

  const stepImgZoom = (delta: number) => {
    const idx = IMAGE_ZOOM_STEPS.indexOf(imgZoom);
    const cur = idx >= 0 ? idx : 1;
    const next = Math.max(0, Math.min(IMAGE_ZOOM_STEPS.length - 1, cur + delta));
    setImgZoom(IMAGE_ZOOM_STEPS[next]);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm ${
        isFullscreen ? "p-0" : "p-2.5 sm:p-5"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mega-doc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalBoxRef}
        className={`nexus-card flex flex-col overflow-hidden border border-[#94B3D6]/25 ${
          isFullscreen
            ? "h-[100dvh] w-screen max-w-none rounded-none"
            : "max-h-[92dvh] w-full max-w-5xl rounded-2xl"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#94B3D6]/15 bg-[#0B101B] px-3.5 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3D6]/25 bg-[#101622] px-2.5 py-1 text-xs font-medium text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] cursor-pointer"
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
              {cleanTitle}
            </h3>
            {doc.credentialId && (
              <p className="mt-0.5 truncate font-mono-tech text-[11px] text-[#9AA7B8]">
                Credential ID: {doc.credentialId}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(doc.previewKind === "image" || Boolean(doc.staticImageUrl)) && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? "Exit full screen" : "Full screen view"}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 text-xs font-medium text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20 cursor-pointer"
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
              aria-label="Close viewer"
              className="rounded-lg border border-[#94B3D6]/25 bg-[#101622] p-2 text-[#9AA7B8] transition-colors hover:border-[#39DDF5]/45 hover:text-[#F4F7FB] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-[#080B12] p-3 sm:p-5">
          {doc.previewKind === "none" && !doc.staticImageUrl ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <Award className="h-10 w-10 text-[#39DDF5]" aria-hidden="true" />
              <p className="mt-3 font-display text-sm font-semibold text-[#F4F7FB]">
                Preview unavailable right now
              </p>
              <p className="mt-1 text-xs text-[#9AA7B8]">
                Unable to render an inline preview for {cleanTitle}.
              </p>
            </div>
          ) : loading ? (
            <div className="flex min-h-[340px] flex-col items-center justify-center gap-3 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#39DDF5]" aria-hidden="true" />
              <p className="font-mono-tech text-xs text-[#9AA7B8]">
                Loading {cleanTitle}...
              </p>
            </div>
          ) : error || (!resolvedImageSrc && !blob) ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
              <AlertCircle className="h-8 w-8 text-amber-400" aria-hidden="true" />
              <div>
                <p className="font-display text-sm font-semibold text-[#F4F7FB]">
                  Preview could not load right now
                </p>
                <p className="mt-1 text-xs text-[#9AA7B8]">
                  {error || "Please retry loading the preview."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAttempt((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/10 px-3.5 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20 cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry Preview</span>
                </button>
              </div>
            </div>
          ) : doc.previewKind === "image" || Boolean(doc.staticImageUrl) ? (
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

              <div className="flex min-h-[320px] items-center justify-center overflow-auto rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-2 sm:p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedImageSrc!}
                  alt={cleanTitle}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{
                    width: imgZoom === 100 ? "auto" : `${imgZoom}%`,
                    maxWidth: imgZoom === 100 ? "100%" : "none",
                  }}
                  className={`select-none rounded object-contain transition-all duration-150 ${
                    imgZoom === 100
                      ? isFullscreen
                        ? "max-h-[78dvh]"
                        : "max-h-[68vh]"
                      : ""
                  }`}
                />
              </div>
            </div>
          ) : (
            <PdfAsImagesViewer
              sourceBlob={blob}
              title={cleanTitle}
              onRetry={() => setAttempt((n) => n + 1)}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
            />
          )}
        </div>
      </div>
    </div>
  );
}
