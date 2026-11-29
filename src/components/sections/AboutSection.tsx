import { BookOpen, Code2, Cpu, Database, GraduationCap, Layers, MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ProfileRecord } from "@/types/portfolio";

interface AboutSectionProps {
  profile: ProfileRecord;
}

const FOCUS_PILLARS = [
  {
    icon: Layers,
    title: "Full-Stack Architecture",
    detail:
      "End-to-end application structure from responsive TypeScript UIs to modular backend services.",
  },
  {
    icon: Code2,
    title: "REST API Development",
    detail:
      "Structured API endpoints, validation schemas, role-based access enforcement, and audit logging.",
  },
  {
    icon: Database,
    title: "Database Integration",
    detail:
      "Relational modeling with PostgreSQL & Supabase alongside document workflows in MongoDB & Firestore.",
  },
  {
    icon: Cpu,
    title: "Continuous Learning",
    detail:
      "Advancing Python Full Stack and MERN Stack development skills through hands-on builds and training.",
  },
];

export function AboutSection({ profile }: AboutSectionProps) {
  const secondaryLocation =
    profile.secondary_location || "Tirupattur, Tamil Nadu, India";

  return (
    <section
      id="about"
      className="border-b border-[#94B3D6]/12 bg-[#0A0E17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="01 // About Me"
            title="Full Stack Developer Profile"
            description="Computer Science foundation paired with internships, project builds, and specialized Python & MERN full-stack training."
          />
        </Reveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Biography & Credentials Summary */}
          <Reveal className="min-w-0 lg:col-span-7">
            <div className="nexus-card h-full rounded-xl p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#94B3D6]/12 pb-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#F4F7FB]">
                    {profile.full_name}
                  </h3>
                  <p className="mt-0.5 font-mono-tech text-xs font-semibold uppercase tracking-wider text-[#39DDF5]">
                    {profile.designation} · Python | MERN | Web Development
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 font-mono-tech text-[11px] text-[#9AA7B8]">
                    <MapPin className="h-3 w-3 text-[#39DDF5]" aria-hidden="true" />
                    <span>{profile.location}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 font-mono-tech text-[11px] text-[#9AA7B8]">
                    <MapPin className="h-3 w-3 text-[#9270FF]" aria-hidden="true" />
                    <span>{secondaryLocation}</span>
                  </span>
                </div>
              </div>

              <p className="mt-5 text-sm leading-7 text-[#9AA7B8] sm:text-base">
                {profile.bio}
              </p>

              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-[#94B3D6]/15 bg-[#101622]/90 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#39DDF5]">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    <span>Education</span>
                  </div>
                  <p className="mt-2 font-display text-sm font-semibold text-[#F4F7FB]">
                    B.Sc. Computer Science
                  </p>
                  <p className="mt-1 text-xs text-[#9AA7B8]">
                    Government Arts and Science College, Tirupattur ·
                    Thiruvalluvar University
                  </p>
                  <p className="mt-2 font-mono-tech text-[11px] text-[#9AA7B8]">
                    Completion: April 2026
                  </p>
                </div>

                <div className="rounded-lg border border-[#9270FF]/25 bg-[#101622]/90 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9270FF]">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Professional Training</span>
                  </div>
                  <p className="mt-2 font-display text-sm font-semibold text-[#F4F7FB]">
                    Vision Technologies
                  </p>
                  <p className="mt-1 text-xs text-[#9AA7B8]">
                    Python Full Stack Developer and MERN Stack Developer
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#39DDF5]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#39DDF5]" />
                    <span>Status: Ongoing</span>
                  </p>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Technical Focus Pillars */}
          <Reveal delayMs={90} className="min-w-0 lg:col-span-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {FOCUS_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="nexus-card nexus-card-interactive rounded-xl p-5"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#39DDF5]/25 bg-[#39DDF5]/10 text-[#39DDF5]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="font-display text-sm font-semibold text-[#F4F7FB]">
                          {pillar.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#9AA7B8]">
                          {pillar.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
