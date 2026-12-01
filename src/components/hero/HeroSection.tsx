"use client";

import { ChevronDown, MapPin } from "lucide-react";
import type { ProfileRecord, SiteSettingsRecord } from "@/types/portfolio";
import { HeroPortraitStage } from "./HeroPortraitStage";

interface HeroSectionProps {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
}

export function HeroSection({ profile, siteSettings }: HeroSectionProps) {
  const scrollToAbout = () => {
    document.getElementById("about")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="home"
      className="relative flex min-h-[calc(100svh-64px)] flex-col justify-center overflow-hidden border-b border-[#94B3D6]/15 bg-gradient-to-b from-[#070B14] via-[#090F1E] to-[#080B12]"
    >
      <div
        className="pointer-events-none absolute inset-0 portfolio-grid"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-[24%] top-[16%] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-[#39DDF5]/12 blur-[145px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-[8%] right-[18%] h-[26rem] w-[26rem] rounded-full bg-[#9270FF]/12 blur-[145px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-[90rem] items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.05fr_1.1fr] lg:gap-10 lg:px-8 lg:py-10">
        {/* Main Identity Typography */}
        <div className="relative z-20 flex flex-col items-center text-center lg:items-start lg:text-left">
          {siteSettings.show_availability_badge && (
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#39DDF5]/25 bg-[#101622]/85 px-3.5 py-1.5 text-xs font-medium text-[#39DDF5] backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#39DDF5] shadow-[0_0_12px_#39DDF5]" />
              <span>{profile.availability_label}</span>
            </div>
          )}

          <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.28em] text-[#39DDF5] sm:text-sm">
            FULL STACK DEVELOPER
          </p>

          <h1 className="mt-4 font-display text-[clamp(2.85rem,6.4vw,6.25rem)] font-bold leading-[0.9] tracking-[-0.045em] text-[#F4F7FB]">
            GOKUL
            <br />
            PRASANTH{" "}
            <span className="bg-gradient-to-r from-[#39DDF5] via-[#60A5FA] to-[#9270FF] bg-clip-text text-transparent">
              S
            </span>
          </h1>

          <p className="mt-5 font-display text-lg font-semibold text-[#DCE7F5] sm:text-2xl">
            Python{" "}
            <span className="text-[#39DDF5]">|</span> MERN{" "}
            <span className="text-[#9270FF]">|</span> Web Development
          </p>

          <div className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-[#9AA7B8] sm:text-sm">
            <MapPin className="h-4 w-4 shrink-0 text-[#39DDF5]" aria-hidden="true" />
            <span>Tirupattur, Tamil Nadu, India</span>
          </div>
        </div>

        {/* Centerpiece Large Transparent 3D Cutout Portrait (no box/circle frame) */}
        <div className="relative z-10 order-first flex items-center justify-center lg:order-none">
          <HeroPortraitStage
            portraitUrl={profile.hero_portrait_url}
            portraitAlt={profile.hero_portrait_alt}
          />
        </div>
      </div>

      {/* Next-section smooth scroll control */}
      <div className="relative z-20 flex justify-center pb-5 pt-2">
        <button
          type="button"
          onClick={scrollToAbout}
          aria-label="Scroll to About Me section"
          className="group inline-flex flex-col items-center gap-1 rounded-full px-4 py-1.5 font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#9AA7B8] transition-colors hover:text-[#39DDF5] cursor-pointer"
        >
          <span>Explore</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-[#39DDF5]" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
