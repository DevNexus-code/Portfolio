"use client";

import Link from "next/link";
import type { ProfileRecord, SiteSettingsRecord } from "@/types/portfolio";

interface FooterProps {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
}

export function Footer({ profile, siteSettings }: FooterProps) {
  return (
    <footer className="border-t border-[#94B3D6]/15 bg-[#080B12]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="font-display text-lg font-bold tracking-[0.08em] text-[#F4F7FB]">
            GOKULPRASANTH S
          </p>
          <p className="mt-2 text-xs text-[#9AA7B8]">
            FULL STACK DEVELOPER · Python | MERN | Web Development
          </p>
          <p className="mt-1 text-xs text-[#7F8DA0]">
            {siteSettings.footer_note}
          </p>
        </div>
        <div className="flex flex-col items-start gap-4 md:items-end">
          <a
            href={profile.resume_url || "/api/resume"}
            download={
              profile.resume_filename || "GOKULPRASANTH_S_Resume.pdf"
            }
            className="inline-flex items-center justify-center rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-4 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20"
          >
            DOWNLOAD RESUME
          </a>
          <div className="flex flex-wrap gap-4 text-xs text-[#9AA7B8]">
            <Link
              href="/#projects"
              className="hover:text-[#39DDF5]">
              Projects
            </Link>
            <Link
              href="/#education"
              className="hover:text-[#39DDF5]">
              Education
            </Link>
            <Link
              href="/#certifications"
              className="hover:text-[#39DDF5]">
              Certifications
            </Link>
            <Link
              href="/#contact"
              className="hover:text-[#39DDF5]">
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
