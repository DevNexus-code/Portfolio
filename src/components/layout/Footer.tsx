"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { ProfileRecord, SiteSettingsRecord } from "@/types/portfolio";

interface FooterProps {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
}

export function Footer({ profile, siteSettings }: FooterProps) {
  return (
    <footer className="border-t border-[#94B3D6]/15 bg-[#080B12]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="min-w-0">
          <p className="font-display text-lg font-bold tracking-[0.08em] text-[#F4F7FB]">
            {profile.full_name}
          </p>
          <p className="mt-1.5 text-xs text-[#9AA7B8]">
            {profile.designation} · Python | MERN | Web Development
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9AA7B8]">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-w-0 max-w-full items-center gap-1.5 break-all hover:text-[#39DDF5] sm:break-normal"
            >
              <Mail className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
              <span>{profile.email}</span>
            </a>
            <a
              href={`tel:${profile.phone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-1.5 hover:text-[#39DDF5]"
            >
              <Phone className="h-3.5 w-3.5 text-[#9270FF]" aria-hidden="true" />
              <span>{profile.phone}</span>
            </a>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#39DDF5]" aria-hidden="true" />
              <span>Tirupattur, Tamil Nadu, India</span>
            </span>
          </div>
          <p className="mt-2 text-xs text-[#7F8DA0]">
            {siteSettings.footer_note}
          </p>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          <a
            href={profile.resume_url || "/api/resume"}
            download={
              profile.resume_filename || "GOKUL_PRASANTH_S_Resume.docx"
            }
            className="inline-flex items-center justify-center rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/12 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
          >
            DOWNLOAD RESUME
          </a>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-4 text-xs text-[#9AA7B8]"
          >
            <Link href="/#about" className="hover:text-[#39DDF5]">
              About
            </Link>
            <Link href="/#projects" className="hover:text-[#39DDF5]">
              Projects
            </Link>
            <Link href="/#internships" className="hover:text-[#39DDF5]">
              Internships
            </Link>
            <Link href="/#education" className="hover:text-[#39DDF5]">
              Education
            </Link>
            <Link href="/#certifications" className="hover:text-[#39DDF5]">
              Certifications
            </Link>
            <Link href="/#contact" className="hover:text-[#39DDF5]">
              Contact
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
