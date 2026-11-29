"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { HeroPortraitFallback } from "./HeroPortraitFallback";

const LazyHeroPortraitCanvas = dynamic(
  () => import("./HeroPortraitCanvas").then((mod) => mod.HeroPortraitCanvas),
  { ssr: false }
);

interface HeroPortraitStageProps {
  portraitUrl: string | null;
  portraitAlt: string;
}

export function HeroPortraitStage({
  portraitUrl,
  portraitAlt,
}: HeroPortraitStageProps) {
  const [use3D, setUse3D] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isTabletOrDesktop = window.matchMedia("(min-width: 768px)").matches;
    if (!reducedMotion && isTabletOrDesktop) {
      const id = window.requestAnimationFrame(() => setUse3D(true));
      return () => window.cancelAnimationFrame(id);
    }
  }, []);

  const resolvedPortraitUrl = portraitUrl || "/api/portrait";

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[420px] overflow-visible">
      {/* Subtle dual rim radial glow behind transparent cutout silhouette */}
      <div
        className="pointer-events-none absolute -left-8 top-8 h-64 w-64 rounded-full bg-[#39DDF5]/14 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-8 bottom-4 h-64 w-64 rounded-full bg-[#9270FF]/16 blur-3xl"
        aria-hidden="true"
      />

      {use3D && !webglFailed ? (
        <div className="relative h-full w-full">
          <LazyHeroPortraitCanvas
            portraitUrl={resolvedPortraitUrl}
            onWebGLError={() => setWebglFailed(true)}
          />
        </div>
      ) : (
        <HeroPortraitFallback
          portraitUrl={resolvedPortraitUrl}
          portraitAlt={portraitAlt}
        />
      )}
    </div>
  );
}
