"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface Hero3DPortraitProps {
  portraitUrl: string | null;
  portraitAlt: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function Hero3DPortrait({
  portraitUrl,
  portraitAlt,
}: Hero3DPortraitProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const bgGlowRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const subjectRef = useRef<HTMLDivElement | null>(null);
  const mistRef = useRef<HTMLDivElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rmMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fpMq = window.matchMedia("(hover: hover) and (pointer: fine)");

    const sync = () => {
      setReducedMotion(rmMq.matches);
      setFinePointer(fpMq.matches);
    };

    sync();
    rmMq.addEventListener("change", sync);
    fpMq.addEventListener("change", sync);
    return () => {
      rmMq.removeEventListener("change", sync);
      fpMq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const stage = stageRef.current;
    const bgGlow = bgGlowRef.current;
    const ghost = ghostRef.current;
    const ring = ringRef.current;
    const subject = subjectRef.current;
    const mist = mistRef.current;

    if (!container || !stage || !bgGlow || !ghost || !ring || !subject || !mist) {
      return;
    }

    let rafId: number | null = null;
    let stopTimerId: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const applyTransforms = (nx: number, ny: number) => {
      // Max subtle 3D tilt: rotateX ±8deg, rotateY ±10deg, translate ±12px
      const rotX = -ny * 8;
      const rotY = nx * 10;
      const tx = nx * 12;
      const ty = ny * 12;

      stage.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      bgGlow.style.transform = `translate3d(${(-nx * 14).toFixed(2)}px, ${(-ny * 14).toFixed(2)}px, -65px)`;
      ghost.style.transform = `translate3d(${(-nx * 10).toFixed(2)}px, ${(-ny * 10).toFixed(2)}px, -42px)`;
      ring.style.transform = `translate3d(${(-nx * 6).toFixed(2)}px, ${(-ny * 6).toFixed(2)}px, -20px)`;
      subject.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 24px)`;
      mist.style.transform = `translate3d(${(nx * 15).toFixed(2)}px, ${(ny * 10).toFixed(2)}px, 46px)`;
    };

    const resetAtRest = () => {
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      applyTransforms(0, 0);
    };

    if (reducedMotion || !finePointer) {
      resetAtRest();
      return;
    }

    const tick = () => {
      rafId = null;
      currentX += (targetX - currentX) * 0.16;
      currentY += (targetY - currentY) * 0.16;
      applyTransforms(currentX, currentY);

      const remaining =
        Math.abs(targetX - currentX) > 0.002 ||
        Math.abs(targetY - currentY) > 0.002;

      if (remaining) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentX = targetX;
        currentY = targetY;
        applyTransforms(currentX, currentY);
      }
    };

    const scheduleFrame = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const clearIdleTimer = () => {
      if (stopTimerId !== null) {
        window.clearTimeout(stopTimerId);
        stopTimerId = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      const ny = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);

      targetX = nx;
      targetY = ny;
      scheduleFrame();

      clearIdleTimer();
      stopTimerId = window.setTimeout(() => {
        targetX = 0;
        targetY = 0;
        scheduleFrame();
      }, 650);
    };

    const handlePointerLeave = () => {
      clearIdleTimer();
      targetX = 0;
      targetY = 0;
      scheduleFrame();
    };

    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      clearIdleTimer();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [reducedMotion, finePointer]);

  const subjectSrc = portraitUrl || "/images/hero-portrait-foreground.png";
  const isLocalApi = subjectSrc.startsWith("/api/");

  return (
    <div
      ref={containerRef}
      data-testid="hero-3d-portrait-stage"
      className="relative mx-auto aspect-[680/585] w-full max-w-[390px] select-none sm:max-w-[500px] lg:max-w-[650px] xl:max-w-[700px]"
    >
      {/* 3D Scene Root */}
      <div
        ref={stageRef}
        data-testid="hero-3d-stage"
        style={{
          transformStyle: "preserve-3d",
          transform: "perspective(1100px) rotateX(0deg) rotateY(0deg)",
        }}
        className="relative h-full w-full will-change-transform"
      >
        {/* Layer 1: Background Radial Electric-Blue Glow */}
        <div
          ref={bgGlowRef}
          aria-hidden="true"
          style={{ transform: "translate3d(0px, 0px, -65px)" }}
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <div className="absolute left-1/2 top-[48%] h-[82%] w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(22,139,255,0.36)_0%,rgba(0,183,255,0.14)_45%,transparent_72%)] blur-2xl" />
        </div>

        {/* Layer 2A: Subtle Double-Exposure Monochrome Depth Silhouette */}
        {!portraitUrl && (
          <div
            ref={ghostRef}
            aria-hidden="true"
            style={{
              transform: "translate3d(0px, 0px, -42px)",
              maskImage:
                "radial-gradient(ellipse 68% 72% at 40% 42%, black 18%, transparent 72%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 68% 72% at 40% 42%, black 18%, transparent 72%)",
            }}
            className="pointer-events-none absolute -left-[12%] -top-[6%] h-[88%] w-[84%] opacity-[0.22] grayscale contrast-125 will-change-transform"
          >
            <Image
              src="/images/hero-portrait-foreground.png"
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 75vw, 560px"
              className="object-contain object-top"
            />
          </div>
        )}

        {/* Layer 2B: Electric Neon Blue Circular Halo Ring */}
        <div
          ref={ringRef}
          aria-hidden="true"
          style={{ transform: "translate3d(0px, 0px, -20px)" }}
          className="pointer-events-none absolute left-1/2 top-[48%] h-[64%] w-[55%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[#00B7FF]/90 shadow-[0_0_52px_#168BFF,inset_0_0_34px_rgba(0,183,255,0.45)] will-change-transform"
        />

        {/* Layer 3: Main Transparent Foreground Subject PNG */}
        <div
          ref={subjectRef}
          data-testid="hero-3d-subject"
          style={{
            transform: "translate3d(0px, 0px, 24px)",
            maskImage:
              "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to bottom, black 0%, black 85%, transparent 100%)",
          }}
          className="pointer-events-none relative z-10 h-full w-full will-change-transform"
        >
          <Image
            src={subjectSrc}
            alt={portraitAlt}
            fill
            priority
            unoptimized={isLocalApi}
            sizes="(max-width: 1024px) 92vw, 700px"
            className="object-contain object-bottom drop-shadow-[0_18px_38px_rgba(0,183,255,0.22)]"
          />
        </div>

        {/* Layer 4: Foreground Electric Mist & Subtle Mouse Effect Hint */}
        <div
          ref={mistRef}
          aria-hidden="true"
          style={{ transform: "translate3d(0px, 0px, 46px)" }}
          className="pointer-events-none absolute inset-0 z-20 will-change-transform"
        >
          {finePointer && !reducedMotion && (
            <div className="hidden items-center gap-1.5 rounded-full border border-[#00B7FF]/30 bg-[#050914]/80 px-2.5 py-1 font-mono-tech text-[10px] tracking-wide text-[#FFFFFF]/80 backdrop-blur-sm lg:inline-flex lg:absolute lg:right-2 lg:top-4">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00B7FF] shadow-[0_0_8px_#00B7FF]" />
              <span>Move Mouse to See Effect</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
