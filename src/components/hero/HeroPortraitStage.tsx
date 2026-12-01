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
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[340px] sm:max-w-[430px] lg:max-w-[520px] overflow-visible">
      {/* Soft cyan & violet rim lighting behind the transparent cutout portrait */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#39DDF5]/14 blur-[95px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-4 bottom-6 h-64 w-64 rounded-full bg-[#9270FF]/16 blur-[90px]"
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
