"use client";

import { useEffect, useRef, useState } from "react";

const MAGNETIC_SELECTOR =
  'a, button, [role="button"], input, textarea, select, [data-magnetic]';

export function InteractiveCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const finePointerMq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotionMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateEnabled = () => {
      setEnabled(finePointerMq.matches && !reducedMotionMq.matches);
    };

    updateEnabled();
    finePointerMq.addEventListener("change", updateEnabled);
    reducedMotionMq.addEventListener("change", updateEnabled);
    return () => {
      finePointerMq.removeEventListener("change", updateEnabled);
      reducedMotionMq.removeEventListener("change", updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const dotEl = dotRef.current;
    const ringEl = ringRef.current;
    if (!dotEl || !ringEl) return;

    let rafId: number | null = null;
    let visible = false;
    let isPressed = false;
    let isMagnetic = false;

    let mouseX = -100;
    let mouseY = -100;
    let dotX = -100;
    let dotY = -100;
    let ringX = -100;
    let ringY = -100;
    let ringTargetX = -100;
    let ringTargetY = -100;
    let currentScale = 1;
    let targetScale = 1;

    const renderFrame = () => {
      rafId = null;

      dotX += (mouseX - dotX) * 0.45;
      dotY += (mouseY - dotY) * 0.45;
      ringX += (ringTargetX - ringX) * 0.18;
      ringY += (ringTargetY - ringY) * 0.18;
      currentScale += (targetScale - currentScale) * 0.2;

      const vx = ringTargetX - ringX;
      const vy = ringTargetY - ringY;
      const tiltX = Math.max(-8, Math.min(8, -vy * 0.18));
      const tiltY = Math.max(-8, Math.min(8, vx * 0.18));

      dotEl.style.transform = `translate3d(${(dotX - 4).toFixed(2)}px, ${(dotY - 4).toFixed(2)}px, 0)`;
      ringEl.style.transform = `translate3d(${(ringX - 18).toFixed(2)}px, ${(ringY - 18).toFixed(2)}px, 0) perspective(500px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) scale(${(isPressed ? currentScale * 0.85 : currentScale).toFixed(3)})`;

      const settled =
        Math.abs(mouseX - dotX) < 0.08 &&
        Math.abs(mouseY - dotY) < 0.08 &&
        Math.abs(ringTargetX - ringX) < 0.08 &&
        Math.abs(ringTargetY - ringY) < 0.08 &&
        Math.abs(targetScale - currentScale) < 0.005;

      if (!settled && visible) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const ensureLoop = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const setVisibility = (show: boolean) => {
      visible = show;
      const opacity = show ? "1" : "0";
      dotEl.style.opacity = opacity;
      ringEl.style.opacity = opacity;
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (!visible) {
        dotX = mouseX;
        dotY = mouseY;
        ringX = mouseX;
        ringY = mouseY;
        setVisibility(true);
      }

      const targetEl = (e.target instanceof Element ? e.target : null)?.closest(
        MAGNETIC_SELECTOR
      );

      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        ringTargetX = mouseX + (centerX - mouseX) * 0.24;
        ringTargetY = mouseY + (centerY - mouseY) * 0.24;
        targetScale = 1.38;
        if (!isMagnetic) {
          isMagnetic = true;
          ringEl.style.borderColor = "rgba(0, 183, 255, 0.92)";
          ringEl.style.boxShadow =
            "0 0 26px rgba(0, 183, 255, 0.45), inset 0 0 14px rgba(22, 139, 255, 0.28)";
        }
      } else {
        ringTargetX = mouseX;
        ringTargetY = mouseY;
        targetScale = 1;
        if (isMagnetic) {
          isMagnetic = false;
          ringEl.style.borderColor = "rgba(22, 139, 255, 0.6)";
          ringEl.style.boxShadow =
            "0 0 18px rgba(0, 183, 255, 0.24), inset 0 0 10px rgba(22, 139, 255, 0.14)";
        }
      }

      ensureLoop();
    };

    const handleMouseDown = () => {
      isPressed = true;
      ensureLoop();
    };

    const handleMouseUp = () => {
      isPressed = false;
      ensureLoop();
    };

    const handleMouseLeave = () => {
      setVisibility(false);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mousedown", handleMouseDown, { passive: true });
    window.addEventListener("mouseup", handleMouseUp, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("mouseleave", handleMouseLeave);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
    >
      <div
        ref={ringRef}
        data-testid="custom-cursor-ring"
        style={{ opacity: 0 }}
        className="absolute left-0 top-0 h-9 w-9 rounded-full border border-[#168BFF]/60 bg-[#00B7FF]/[0.04] shadow-[0_0_18px_rgba(0,183,255,0.24),inset_0_0_10px_rgba(22,139,255,0.14)] transition-opacity duration-200 will-change-transform"
      />
      <div
        ref={dotRef}
        data-testid="custom-cursor-dot"
        style={{ opacity: 0 }}
        className="absolute left-0 top-0 h-2 w-2 rounded-full bg-[#00B7FF] shadow-[0_0_12px_#00B7FF,0_0_24px_rgba(22,139,255,0.85)] transition-opacity duration-150 will-change-transform"
      />
    </div>
  );
}
