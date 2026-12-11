"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { getOrFetchDocumentBlob } from "@/lib/pdf-preview-cache";

interface RenderedPdfPage {
  pageNumber: number;
  url: string;
}

interface PdfAsImagesViewerProps {
  sourceBlob?: Blob | null;
  sourceUrl?: string | null;
  title: string;
  onRetry?: () => void;
  maxPages?: number;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

interface PdfViewerState {
  key: string;
  pages: RenderedPdfPage[];
  totalPages: number;
  done: boolean;
  error: string | null;
}

const ZOOM_STEPS = [75, 100, 125, 150, 175, 200, 225];

/**
 * Renders every page of a PDF document client-side into standalone PNG <img> elements
 * via pdfjs-dist offscreen canvas so PDFs always display as native images (desktop & mobile)
 * with zoom, page navigation, and full-screen viewing controls.
 */
export function PdfAsImagesViewer({
  sourceBlob = null,
  sourceUrl = null,
  title,
  onRetry,
  maxPages = 40,
  isFullscreen = false,
  onToggleFullscreen,
}: PdfAsImagesViewerProps) {
  const [internalAttempt, setInternalAttempt] = useState(0);
  const [state, setState] = useState<PdfViewerState | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomPercent, setZoomPercent] = useState(100);

  const sourceKey = `${sourceBlob ? `blob:${sourceBlob.size}` : ""}|${sourceUrl ?? ""}|${internalAttempt}`;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!sourceBlob && !sourceUrl) return;

    let cancelled = false;
    const controller = new AbortController();
    const createdUrls: string[] = [];
    let loadingTask: { promise: Promise<unknown>; destroy: () => Promise<void> } | null = null;

    const renderPages = async () => {
      try {
        const resolvedBlob =
          sourceBlob ??
          (await getOrFetchDocumentBlob(sourceUrl as string, controller.signal));
        const buffer = await resolvedBlob.arrayBuffer();

        if (cancelled) return;

        const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
        if (cancelled) return;

        pdfjsLib.GlobalWorkerOptions.workerSrc =
          "/vendor/pdfjs/pdf.worker.min.mjs";

        const task = pdfjsLib.getDocument({
          data: new Uint8Array(buffer),
          cMapUrl: "/vendor/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/vendor/pdfjs/standard_fonts/",
          iccUrl: "/vendor/pdfjs/iccs/",
          wasmUrl: "/vendor/pdfjs/wasm/",
        });
        loadingTask = task;

        const doc = await task.promise;
        if (cancelled) {
          await task.destroy().catch(() => {});
          return;
        }

        const total = Math.min(doc.numPages, maxPages);
        if (total === 0) {
          setState({
            key: sourceKey,
            pages: [],
            totalPages: 0,
            done: true,
            error: "Document contains no renderable pages.",
          });
          return;
        }
        const targetWidth = Math.min(
          1600,
          Math.max(960, Math.round((window.innerWidth || 1000) * 1.6))
        );

        const rendered: RenderedPdfPage[] = [];
        for (let pageNumber = 1; pageNumber <= total; pageNumber++) {
          if (cancelled) break;

          const page = await doc.getPage(pageNumber);
          const baseViewport = page.getViewport({ scale: 1 });
          const scale = Math.min(
            2.6,
            Math.max(1.35, targetWidth / Math.max(baseViewport.width, 320))
          );
          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.floor(viewport.width));
          canvas.height = Math.max(1, Math.floor(viewport.height));
          const ctx = canvas.getContext("2d", { alpha: false });
          if (!ctx) {
            throw new Error("Canvas 2D context is unavailable in this browser.");
          }

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise;

          const imageBlob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (result) =>
                result
                  ? resolve(result)
                  : reject(new Error("Failed to encode page preview.")),
              "image/png"
            );
          });

          page.cleanup();
          canvas.width = 0;
          canvas.height = 0;

          if (cancelled) break;

          const objectUrl = URL.createObjectURL(imageBlob);
          createdUrls.push(objectUrl);
          rendered.push({ pageNumber, url: objectUrl });

          setState({
            key: sourceKey,
            pages: [...rendered],
            totalPages: doc.numPages,
            done: pageNumber === total,
            error: null,
          });
        }
      } catch (err) {
        if (cancelled || controller.signal.aborted) return;
        setState({
          key: sourceKey,
          pages: [],
          totalPages: 0,
          done: true,
          error:
            err instanceof Error
              ? err.message
              : "Unable to render preview cleanly.",
        });
      }
    };

    void renderPages();

    return () => {
      cancelled = true;
      controller.abort();
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [sourceBlob, sourceUrl, maxPages, sourceKey]);

  const active = state?.key === sourceKey ? state : null;
  const pages = active?.pages ?? [];
  const totalPages = active?.totalPages ?? 0;
  const isRendering = active === null || !active.done;
  const error = active?.error ?? null;

  const safeCurrentPage = Math.max(1, Math.min(currentPage, Math.max(1, pages.length)));
  const activePage =
    pages.find((p) => p.pageNumber === safeCurrentPage) ?? pages[0] ?? null;

  const stepZoom = (delta: number) => {
    const idx = ZOOM_STEPS.indexOf(zoomPercent);
    const currentIdx = idx >= 0 ? idx : 1;
    const nextIdx = Math.max(0, Math.min(ZOOM_STEPS.length - 1, currentIdx + delta));
    setZoomPercent(ZOOM_STEPS[nextIdx]);
  };

  if (error && pages.length === 0) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-8 text-center">
        <AlertCircle className="h-8 w-8 text-amber-400" aria-hidden="true" />
        <div>
          <p className="font-display text-sm font-semibold text-[#F4F7FB]">
            Preview could not be rendered
          </p>
          <p className="mt-1 text-xs text-[#9AA7B8]">{error}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (onRetry) {
              onRetry();
            } else {
              setInternalAttempt((n) => n + 1);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/10 px-3.5 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20"
        >
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Retry Preview</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-rendered-as="image-pages">
      {/* Interactive Viewer Controls: Zoom + Page Navigation + Full-Screen */}
      {pages.length > 0 && (
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#94B3D6]/18 bg-[#0B101B]/95 px-3 py-2 backdrop-blur-md">
          {/* Page Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage <= 1}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="px-2 font-mono-tech text-xs text-[#DCE7F5]">
              Page {safeCurrentPage} of {totalPages || pages.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setCurrentPage((p) =>
                  Math.min(pages.length, p + 1)
                )
              }
              disabled={safeCurrentPage >= pages.length}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Zoom + Full-Screen Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepZoom(-1)}
              disabled={zoomPercent <= ZOOM_STEPS[0]}
              aria-label="Zoom out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="min-w-[46px] text-center font-mono-tech text-xs text-[#39DDF5]">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => stepZoom(1)}
              disabled={zoomPercent >= ZOOM_STEPS[ZOOM_STEPS.length - 1]}
              aria-label="Zoom in"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {zoomPercent !== 100 && (
              <button
                type="button"
                onClick={() => setZoomPercent(100)}
                aria-label="Reset zoom"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-2 text-[11px] font-medium text-[#9AA7B8] hover:text-[#F4F7FB] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? "Exit full screen" : "Full screen view"}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 text-xs font-medium text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Page Stage */}
      {activePage && (
        <div className="overflow-auto rounded-xl border border-[#94B3D6]/18 bg-[#0B101B] p-2 sm:p-4">
          <div className="flex min-w-full justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activePage.url}
              alt={`${title} — Page ${activePage.pageNumber}`}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              style={{
                width: zoomPercent === 100 ? "auto" : `${zoomPercent}%`,
                maxWidth: zoomPercent === 100 ? "100%" : "none",
              }}
              className={`block h-auto select-none rounded shadow-lg transition-all duration-150 object-contain ${
                zoomPercent === 100
                  ? isFullscreen
                    ? "max-h-[78dvh]"
                    : "max-h-[66dvh]"
                  : ""
              }`}
            />
          </div>
        </div>
      )}

      {/* Multi-Page Thumbnail Strip */}
      {pages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {pages.map((page) => {
            const isSelected = page.pageNumber === safeCurrentPage;
            return (
              <button
                key={page.pageNumber}
                type="button"
                onClick={() => setCurrentPage(page.pageNumber)}
                className={`group relative shrink-0 overflow-hidden rounded-lg border p-1 transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#39DDF5] bg-[#39DDF5]/15 ring-1 ring-[#39DDF5]/50"
                    : "border-[#94B3D6]/20 bg-[#101622] opacity-75 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={page.url}
                  alt={`Page ${page.pageNumber}`}
                  className="h-16 w-14 rounded object-cover"
                />
                <span className="mt-1 block text-center font-mono-tech text-[10px] text-[#DCE7F5]">
                  {page.pageNumber}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isRendering && (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-lg border border-[#94B3D6]/15 bg-[#0B101B] p-6 text-center">
          <Loader2
            className="h-6 w-6 animate-spin text-[#39DDF5]"
            aria-hidden="true"
          />
          <p className="font-mono-tech text-xs text-[#9AA7B8]">
            {pages.length > 0
              ? `Loading remaining pages (${pages.length}/${totalPages || "?"})...`
              : "Preparing document preview..."}
          </p>
        </div>
      )}
    </div>
  );
}
