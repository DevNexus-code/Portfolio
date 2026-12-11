"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { ResumeActionButton } from "@/components/ui/ResumeActionButton";

const NAV_LINKS = [
  { href: "/#home", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/#skills", label: "Skills" },
  { href: "/#projects", label: "Projects" },
  { href: "/#internships", label: "Internships" },
  { href: "/#education", label: "Education" },
  { href: "/#certifications", label: "Certifications" },
  { href: "/#contact", label: "Contact" },
];

interface NavbarProps {
  brandName: string;
  resumeUrl: string | null;
  resumeFilename?: string | null;
  portraitUrl?: string | null;
  fullName?: string;
}

export function Navbar({
  resumeUrl,
  resumeFilename,
  portraitUrl,
  fullName = "GOKULPRASANTH S",
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [adminOptionVisible, setAdminOptionVisible] = useState(false);

  const tapTimestamps = useRef<number[]>([]);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const containerRef = useRef<HTMLElement | null>(null);
  const avatarSrc = portraitUrl || "/images/profile-circle-avatar.jpg";

  useEffect(() => {
    if (!desktopMenuOpen && !adminOptionVisible) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setDesktopMenuOpen(false);
        setAdminOptionVisible(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDesktopMenuOpen(false);
        setAdminOptionVisible(false);
        setMobileOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [desktopMenuOpen, adminOptionVisible]);

  /**
   * Secret 3-tap/click OR 700ms long-press gesture on the owner's profile photograph.
   * Requires deliberate rapid taps within 1800ms or touch-and-hold so normal navigation
   * never accidentally triggers it while staying reliable on mobile touchscreens.
   */
  const recordProfileTap = (): boolean => {
    const now = Date.now();
    const recent = tapTimestamps.current.filter((t) => now - t <= 1800);
    recent.push(now);
    tapTimestamps.current = recent;

    if (recent.length >= 3) {
      tapTimestamps.current = [];
      setAdminOptionVisible(true);
      setDesktopMenuOpen(false);
      setMobileOpen(false);
      return true;
    }
    return false;
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleAvatarPointerDown = () => {
    longPressTriggeredRef.current = false;
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      tapTimestamps.current = [];
      setAdminOptionVisible(true);
      setDesktopMenuOpen(false);
      setMobileOpen(false);
    }, 650);
  };

  const handleDesktopPhotoClick = () => {
    clearLongPressTimer();
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (recordProfileTap()) return;
    setAdminOptionVisible(false);
    setDesktopMenuOpen((v) => !v);
  };

  const handleMobilePhotoClick = () => {
    clearLongPressTimer();
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (recordProfileTap()) return;
    setAdminOptionVisible(false);
    setMobileOpen((v) => !v);
  };

  return (
    <header
      ref={containerRef}
      className="sticky top-0 z-40 w-full border-b border-[#94B3D6]/15 bg-[#080B12]/90 backdrop-blur-xl"
    >
      <div className="relative mx-auto flex h-16 max-w-[90rem] items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Mobile header brand: Profile photo triggers menu (3 quick taps -> Admin Access) + prominent Name */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3 lg:hidden">
          <button
            type="button"
            onPointerDown={handleAvatarPointerDown}
            onPointerUp={clearLongPressTimer}
            onPointerCancel={clearLongPressTimer}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleMobilePhotoClick}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={`${fullName} menu trigger`}
            className="relative h-9 w-9 shrink-0 touch-manipulation select-none overflow-hidden rounded-full border-2 border-[#39DDF5]/65 bg-[#101622] transition-transform hover:scale-105 cursor-pointer sm:h-10 sm:w-10"
          >
            <Image
              src={avatarSrc}
              alt={`${fullName} portrait`}
              fill
              priority
              unoptimized
              draggable={false}
              sizes="40px"
              className="pointer-events-none object-cover object-top"
            />
          </button>
          <Link
            href="/#home"
            className="min-w-0 truncate whitespace-nowrap font-display text-[12px] font-extrabold tracking-[0.04em] text-[#F4F7FB] min-[390px]:text-[13px] min-[390px]:tracking-[0.06em] sm:text-base sm:tracking-[0.1em]"
          >
            {fullName}
          </Link>
        </div>

        {/* Desktop top-left brand: Profile photo opens quick menu (3 quick clicks -> Admin Access) + prominent Name */}
        <div className="hidden items-center gap-3.5 lg:flex">
          <button
            type="button"
            onPointerDown={handleAvatarPointerDown}
            onPointerUp={clearLongPressTimer}
            onPointerCancel={clearLongPressTimer}
            onContextMenu={(e) => e.preventDefault()}
            onClick={handleDesktopPhotoClick}
            aria-expanded={desktopMenuOpen}
            aria-label={`${fullName} navigation menu`}
            className="relative h-11 w-11 shrink-0 touch-manipulation select-none overflow-hidden rounded-full border-2 border-[#39DDF5]/65 bg-[#101622] shadow-[0_0_20px_-6px_rgba(57,221,245,0.6)] transition-transform hover:scale-105 cursor-pointer"
          >
            <Image
              src={avatarSrc}
              alt={`${fullName} portrait`}
              fill
              priority
              unoptimized
              draggable={false}
              sizes="44px"
              className="pointer-events-none object-cover object-top"
            />
          </button>
          <Link
            href="/#home"
            className="font-display text-base font-extrabold tracking-[0.12em] text-[#F4F7FB] transition-colors hover:text-[#39DDF5] xl:text-lg"
          >
            {fullName}
          </Link>
        </div>

        {/* Desktop horizontal section navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.slice(1).map((item, idx) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative rounded-md px-3 py-2 text-xs font-medium transition-colors xl:px-3.5 xl:text-sm ${
                idx === 0
                  ? "text-[#39DDF5]"
                  : "text-[#A8B7CA] hover:bg-white/[0.04] hover:text-[#39DDF5]"
              }`}
            >
              <span>{item.label}</span>
              {idx === 0 && (
                <span
                  className="pointer-events-none absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#39DDF5] shadow-[0_0_12px_#39DDF5]"
                  aria-hidden="true"
                />
              )}
            </Link>
          ))}
        </nav>

        {/* Top-right compact VIEW RESUME button */}
        <div className="flex items-center gap-2">
          <ResumeActionButton
            resumeUrl={resumeUrl}
            resumeFilename={resumeFilename}
            variant="nav"
            label="View Resume"
          />
        </div>

        {/* Desktop profile-photo dropdown menu */}
        {desktopMenuOpen && !adminOptionVisible && (
          <div
            role="menu"
            aria-label="Quick section menu"
            className="nexus-card absolute left-4 top-[60px] z-50 hidden w-56 rounded-2xl border border-[#39DDF5]/25 p-2 shadow-2xl lg:block"
          >
            <p className="px-3 py-1.5 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#39DDF5]">
              Navigate Portfolio
            </p>
            <div className="mt-1 flex flex-col gap-0.5">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDesktopMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-[#DCE7F5] transition-colors hover:bg-[#39DDF5]/10 hover:text-[#39DDF5]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Hidden Admin Entry Revealed Strictly After 3 Quick Taps/Clicks */}
        {adminOptionVisible && (
          <div
            role="dialog"
            aria-label="Private admin access"
            className="nexus-card absolute left-4 top-[60px] z-50 w-60 rounded-2xl border border-[#39DDF5]/35 p-2.5 shadow-2xl sm:left-6 lg:left-8"
          >
            <div className="flex items-center justify-between px-2 pb-1.5">
              <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#39DDF5]">
                Owner Portal
              </span>
              <button
                type="button"
                onClick={() => setAdminOptionVisible(false)}
                aria-label="Dismiss admin menu"
                className="rounded p-1 text-[#9AA7B8] hover:text-[#F4F7FB]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <Link
              href="/control-room/login"
              onClick={() => setAdminOptionVisible(false)}
              className="flex items-center gap-2.5 rounded-xl border border-[#39DDF5]/25 bg-[#39DDF5]/10 px-3 py-2.5 text-sm font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/60 hover:text-[#39DDF5]"
            >
              <ShieldCheck className="h-4 w-4 text-[#39DDF5]" aria-hidden="true" />
              <span>Admin Login</span>
            </Link>
          </div>
        )}
      </div>

      {/* Smooth Mobile Navigation Drawer */}
      <div
        id="mobile-navigation-drawer"
        aria-hidden={!mobileOpen}
        className={`border-t border-[#94B3D6]/15 bg-[#0B101B] transition-all duration-300 lg:hidden ${
          mobileOpen
            ? "max-h-[calc(100dvh-4rem)] overflow-y-auto opacity-100"
            : "max-h-0 overflow-hidden border-t-0 opacity-0"
        }`}
      >
        <div className="px-4 py-4">
          <div className="mb-2 flex items-center justify-between border-b border-[#94B3D6]/12 pb-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#39DDF5]">
              Menu
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex items-center gap-1 rounded-md border border-[#94B3D6]/20 px-2 py-1 text-xs text-[#9AA7B8] hover:text-[#F4F7FB]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#A8B7CA] transition-colors hover:bg-white/[0.05] hover:text-[#39DDF5]"
              >
                {item.label}
              </Link>
            ))}
            <ResumeActionButton
              resumeUrl={resumeUrl}
              resumeFilename={resumeFilename}
              variant="secondary"
              label="View Resume"
              className="mt-3 w-full"
              onTrigger={() => setMobileOpen(false)}
            />
          </nav>
        </div>
      </div>
    </header>
  );
}
