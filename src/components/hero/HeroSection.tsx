"use client";

import Image from "next/image";
import { Code2, Download, MapPin, Play } from "lucide-react";
import type { ProfileRecord, SiteSettingsRecord } from "@/types/portfolio";
import { Hero3DPortrait } from "./Hero3DPortrait";

interface HeroSectionProps {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
}

const HERO_STACK_ICONS = [
  { src: "/images/skills/python.svg", label: "Python" },
  { src: "/images/skills/react.svg", label: "React" },
  { src: "/images/skills/nodejs.svg", label: "Node.js" },
];

export function HeroSection({ profile, siteSettings }: HeroSectionProps) {
  const locationText =
    profile.location || "Bengaluru, Karnataka, India, 560100";
  const resumeHref = profile.resume_url || "/api/resume";
  const resumeDownloadName =
    profile.resume_filename || "GOKUL_PRASANTH_S_Resume.docx";
  const portraitAlt =
    profile.hero_portrait_alt || "Portrait of GOKULPRASANTH S — Full Stack Developer";

  const scrollToAbout = () => {
    document.getElementById("about")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="home"
      className="relative flex min-h-[calc(100svh-64px)] items-center overflow-hidden border-b border-[#94B3D6]/15 bg-[#050914]"
    >
      {/* Subtle dark cinematic electric-blue backdrop */}
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_22%_38%,rgba(22,139,255,0.16),transparent_52%),radial-gradient(circle_at_76%_44%,rgba(0,183,255,0.14),transparent_52%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 portfolio-grid opacity-40 [animation:none]"
        aria-hidden="true"
      />

      <div className="relative z-20 mx-auto grid w-full max-w-[90rem] items-center gap-6 px-4 py-5 sm:px-6 sm:py-8 lg:grid-cols-12 lg:gap-8 lg:px-10 lg:py-8">
        {/* Main Identity Typography & CTAs */}
        <div className="order-2 flex w-full min-w-0 flex-col items-center text-center lg:order-1 lg:col-span-6 lg:items-start lg:text-left">
          {siteSettings.show_availability_badge && (
            <div className="mb-3.5 inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#39DDF5]/25 bg-[#0D1628]/85 px-4 py-1.5 text-xs font-medium text-[#D6E4F7] shadow-[0_0_24px_-8px_rgba(57,221,245,0.35)] backdrop-blur-md">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_12px_#34D399]" />
              <span className="truncate">{profile.availability_label}</span>
            </div>
          )}

          <div className="flex w-full max-w-lg items-center justify-center gap-3 lg:justify-start">
            <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.26em] text-[#39DDF5] sm:text-sm sm:tracking-[0.3em]">
              FULL STACK DEVELOPER
            </p>
            <span
              className="hidden h-px flex-1 max-w-[140px] bg-gradient-to-r from-[#39DDF5]/60 to-transparent sm:block"
              aria-hidden="true"
            />
          </div>

          <h1 className="mt-2.5 max-w-full break-words font-display text-[clamp(2.2rem,6vw,4.75rem)] font-extrabold leading-[0.94] tracking-[-0.035em] text-[#F8FAFC] sm:mt-3">
            GOKUL
            <br />
            PRASANTH{" "}
            <span className="bg-gradient-to-b from-[#67E8F9] via-[#38BDF8] to-[#2563EB] bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(56,189,248,0.45)]">
              S
            </span>
          </h1>

          <p className="mt-3 font-display text-base font-bold text-[#F1F5F9] sm:mt-4 sm:text-xl">
            Python <span className="px-1 text-[#94B3D6]/70">|</span> MERN{" "}
            <span className="px-1 text-[#94B3D6]/70">|</span> Web Development
          </p>

          <div className="mt-2.5 inline-flex items-center gap-2 text-xs font-medium text-[#CBD5E1] sm:text-sm">
            <MapPin
              className="h-4 w-4 shrink-0 text-[#39DDF5]"
              aria-hidden="true"
            />
            <span>{locationText}</span>
          </div>

          <p className="mt-3 max-w-lg text-sm italic leading-relaxed text-[#94A3B8] sm:text-base">
            Building Scalable Web Applications
            <br className="hidden sm:inline" /> with Passion and Code...
          </p>

          {/* Clean Tech Emblem Strip (no database, auth, SMTP, or cloud icons) */}
          <div className="mt-4 flex items-center gap-3.5">
            {HERO_STACK_ICONS.map((item) => (
              <span
                key={item.label}
                title={item.label}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#0D1526]/80 p-1.5 backdrop-blur-sm"
              >
                <Image
                  src={item.src}
                  alt={item.label}
                  width={24}
                  height={24}
                  priority
                  unoptimized
                  className="h-6 w-6 object-contain"
                />
              </span>
            ))}
            <span
              className="h-6 w-px bg-[#94B3D6]/25"
              aria-hidden="true"
            />
            <span
              title="Clean Engineering"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#39DDF5]/25 bg-[#0D1526]/80 text-[#38BDF8]"
            >
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>

          {/* Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
            <a
              href={resumeHref}
              download={resumeDownloadName}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#1D8CF8] to-[#38BDF8] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_28px_-6px_rgba(37,99,235,0.75)] transition-all hover:brightness-110"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Download Resume</span>
            </a>

            <button
              type="button"
              onClick={scrollToAbout}
              className="inline-flex items-center justify-center gap-2.5 rounded-full border border-white/25 bg-[#0A1120]/70 px-5 py-3 text-sm font-semibold text-[#F8FAFC] backdrop-blur-md transition-colors hover:border-[#39DDF5]/60 hover:text-[#39DDF5] cursor-pointer"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/55">
                <Play className="ml-0.5 h-2.5 w-2.5 fill-current" aria-hidden="true" />
              </span>
              <span>Know More</span>
            </button>
          </div>
        </div>

        {/* Interactive 3D Layered Profile Portrait (top on mobile, right on desktop) */}
        <div className="order-1 w-full lg:order-2 lg:col-span-6 lg:flex lg:items-center lg:justify-center">
          <Hero3DPortrait
            portraitUrl={profile.hero_portrait_url}
            portraitAlt={portraitAlt}
          />
        </div>
      </div>
    </section>
  );
}
