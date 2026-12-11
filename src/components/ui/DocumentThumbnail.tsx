"use client";

import { useEffect, useRef, useState } from "react";
import { Award, Film, Music, Sparkles } from "lucide-react";
import {
  enqueuePdfThumbnail,
  getCachedPdfThumbnail,
} from "@/lib/pdf-preview-cache";

interface DocumentThumbnailProps {
  title: string;
  previewKind: "image" | "pdf" | "video" | "audio" | "text" | "none";
  sourceUrl?: string | null;
  staticImageUrl?: string | null;
  watermarkSrc?: string | null;
  watermarkInvert?: boolean;
  subtitle?: string | null;
  aspectClassName?: string;
}

export function DocumentThumbnail({
  title,
  previewKind,
  sourceUrl = null,
  staticImageUrl = null,
  watermarkSrc = null,
  watermarkInvert = false,
  subtitle = null,
  aspectClassName = "aspect-[16/10]",
}: DocumentThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const directUrl =
    staticImageUrl || (previewKind === "image" ? sourceUrl : null);

  const [inView, setInView] = useState(false);
  const [renderedSrc, setRenderedSrc] = useState<string | null>(() =>
    previewKind === "pdf" && sourceUrl ? getCachedPdfThumbnail(sourceUrl) : null
  );
  const [imageLoaded, setImageLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "220px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (previewKind !== "pdf" || !sourceUrl || directUrl || !inView) return;

    const cached = getCachedPdfThumbnail(sourceUrl);
    if (cached) {
      const frame = window.requestAnimationFrame(() => setRenderedSrc(cached));
      return () => window.cancelAnimationFrame(frame);
    }

    let cancelled = false;
    enqueuePdfThumbnail(sourceUrl)
      .then((dataUrl) => {
        if (!cancelled) {
          setRenderedSrc(dataUrl);
          setFailed(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [previewKind, sourceUrl, directUrl, inView]);

  const effectiveSrc = directUrl || renderedSrc;
  const shouldLoadImage = Boolean(effectiveSrc && (inView || Boolean(directUrl)));

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden rounded-xl border border-[#94B3D6]/16 bg-gradient-to-br from-[#0F172A] via-[#0B1120] to-[#080B12] ${aspectClassName}`}
    >
      {/* Visual Preview Surface */}
      {shouldLoadImage && effectiveSrc && !failed ? (
        <>
          {!imageLoaded && (
            <div
              className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#131C2E] via-[#0D1524] to-[#090E1A]"
              aria-hidden="true"
            />
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={effectiveSrc}
            alt={title}
            loading="lazy"
            decoding="async"
            draggable={false}
            onLoad={() => setImageLoaded(true)}
            onError={() => setFailed(true)}
            onContextMenu={(e) => e.preventDefault()}
            className={`h-full w-full select-none object-cover object-top transition-all duration-500 group-hover:scale-[1.03] ${
              imageLoaded ? "opacity-100" : "opacity-0"
            }`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B12]/70 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-40"
          />
        </>
      ) : (
        /* Graceful Stylized Sheet Preview (loading, deferred, or fallback — zero raw file-type labels) */
        <div className="relative flex h-full w-full flex-col justify-between p-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_18%,rgba(57,221,245,0.12),transparent_55%),radial-gradient(circle_at_15%_85%,rgba(146,112,255,0.12),transparent_50%)]"
          />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#39DDF5]/25 bg-[#101622]/90 text-[#39DDF5]">
              {previewKind === "video" ? (
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
              ) : previewKind === "audio" ? (
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
              ) : previewKind === "pdf" || previewKind === "image" ? (
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </span>

            {watermarkSrc && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={watermarkSrc}
                alt=""
                className={`h-6 w-20 object-contain object-right opacity-80 ${
                  watermarkInvert ? "brightness-0 invert" : ""
                }`}
              />
            )}
          </div>

          <div className="relative z-10 my-auto space-y-2 py-2" aria-hidden="true">
            <div className="h-2 w-2/3 rounded-full bg-[#94B3D6]/18" />
            <div className="h-2 w-11/12 rounded-full bg-[#94B3D6]/12" />
            <div className="h-2 w-4/5 rounded-full bg-[#94B3D6]/10" />
          </div>

          <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] font-medium text-[#9AA7B8]">
            <span className="truncate">{subtitle || "Verified Credential"}</span>
            {!failed && previewKind === "pdf" && sourceUrl && (
              <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-[#39DDF5]" />
            )}
          </div>
        </div>
      )}

      {/* Subtle issuer logo chip when rendered preview image is active */}
      {shouldLoadImage && effectiveSrc && !failed && watermarkSrc && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#080B12]/75 p-1 backdrop-blur-md"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={watermarkSrc}
            alt=""
            className={`h-full w-full object-contain ${
              watermarkInvert ? "brightness-0 invert" : ""
            }`}
          />
        </div>
      )}
    </div>
  );
}
