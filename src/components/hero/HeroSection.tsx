"use client";

import { MapPin } from "lucide-react";
import type { ProfileRecord, SiteSettingsRecord } from "@/types/portfolio";
import { HeroPortraitStage } from "./HeroPortraitStage";

interface HeroSectionProps {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
}

export function HeroSection({ profile, siteSettings }: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative flex min-h-[calc(100svh-64px)] items-center overflow-hidden border-b border-[#94B3D6]/12 bg-[#080B12]"
    >
      <div className="pointer-events-none absolute inset-0 portfolio-grid" aria-hidden="true" />
      <div className="pointer-events-none absolute left-[18%] top-[12%] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-[#39DDF5]/10 blur-[140px]" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-[8%] right-[12%] h-[24rem] w-[24rem] rounded-full bg-[#9270FF]/10 blur-[140px]" aria-hidden="true" />

      <div className="relative mx-auto grid w-full max-w-[90rem] items-center gap-4 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.05fr_1fr] lg:px-8 lg:py-16">
        <div className="relative z-20 min-w-0 text-center lg:text-left">
          {siteSettings.show_availability_badge && (
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#39DDF5]/25 bg-[#101622]/80 px-3 py-1.5 text-xs font-medium text-[#39DDF5] backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#39DDF5] shadow-[0_0_12px_#39DDF5]" />
              {profile.availability_label}
            </div>
          )}
          <p className="font-mono-tech text-xs font-semibold uppercase tracking-[0.28em] text-[#39DDF5]">
            FULL STACK DEVELOPER
          </p>
          <h1 className="mt-5 max-w-xl font-display text-[clamp(3rem,7vw,7.5rem)] font-bold leading-[0.88] tracking-[-0.055em] text-[#F4F7FB] lg:max-w-none">
            GOKUL
            <br />
            PRASANTH{" "}
            <span className="text-[#39DDF5]">S</span>
          </h1>
          <p className="mt-6 font-display text-lg font-semibold text-[#DCE7F5] sm:text-2xl">
            Python{" "}
            <span className="text-[#39DDF5]">|</span> MERN{" "}
            <span className="text-[#9270FF]">|</span> Web Development
          </p>
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-[#9AA7B8] lg:justify-start">
            <MapPin className="h-4 w-4 text-[#39DDF5]" aria-hidden="true" />
            <span>Tirupattur, Tamil Nadu, India</span>
          </div>
        </div>

        <div className="relative z-10 order-first min-h-[34rem] lg:order-none lg:min-h-[48rem]">
          <HeroPortraitStage
            portraitUrl={profile.hero_portrait_url}
            portraitAlt={profile.hero_portrait_alt}
          />
        </div>

        <div className="relative z-20 hidden lg:block">
          <div className="ml-auto max-w-xs rounded-2xl border border-[#94B3D6]/16 bg-[#101622]/70 p-5 backdrop-blur-xl">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#39DDF5]">
              Developer Profile
            </p>
            <p className="mt-3 text-sm leading-7 text-[#C7D3E3]">
              Building responsive applications, REST APIs, and end-to-end full-stack
              systems.
            </p>
          </div>
        </div>
      </div>

      <a
        href="#about"
        className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#9AA7B8] sm:flex"
      >
        <span>Scroll</span>
        <span className="h-8 w-px bg-gradient-to-b from-[#39DDF5] to-transparent" />
      </a>
    </section>
  );
}
