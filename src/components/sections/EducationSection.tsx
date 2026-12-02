import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { EducationRecord } from "@/types/portfolio";

interface EducationSectionProps {
  education: EducationRecord[];
}

interface EducationCardItem {
  id: string;
  title: string;
  institution: string;
  subtitle: string;
  detail: string;
  status: string;
  logoSrc: string;
  logoAlt: string;
  logoSurface: "light" | "dark";
  logoWidth: number;
  logoHeight: number;
  portalHref?: string;
}

export function EducationSection({ education }: EducationSectionProps) {
  const college = education.find((item) =>
    item.institution.toLowerCase().includes("government arts")
  );
  const diplomaC = education.find((item) =>
    item.degree_or_program.toLowerCase().includes("diploma in c")
  );
  const besant = education.find(
    (item) =>
      item.institution.toLowerCase().includes("besant") ||
      item.institution.toLowerCase().includes("vision")
  );
  const office = education.find(
    (item) =>
      item.degree_or_program.toLowerCase().includes("ms office") ||
      item.degree_or_program.toLowerCase().includes("ms-office")
  );
  const school = education.find((item) =>
    item.degree_or_program.toLowerCase().includes("sslc")
  );

  const cards: EducationCardItem[] = [
    {
      id: "college",
      title: college?.degree_or_program || "B.Sc. Computer Science",
      institution:
        college?.institution || "Government Arts And Science College, Tirupattur",
      subtitle: college?.university_or_board || "Thiruvalluvar University",
      detail: [
        college?.duration_label || "2023 – 2026",
        college?.completion_label ? `Completion: ${college.completion_label}` : "Completion: April 2026",
        college?.grade_or_cgpa || "CGPA: 7.28/10",
      ].join(" · "),
      status: college?.status_label || "Completed",
      logoSrc: "/images/logos/gac-tirupattur.png",
      logoAlt: "Government Arts And Science College Tirupattur logo",
      logoSurface: "dark",
      logoWidth: 56,
      logoHeight: 56,
      portalHref: "https://coe.tvu.edu.in/student_login",
    },
    {
      id: "besant",
      title:
        besant?.degree_or_program ||
        "Python Full Stack Developer and MERN Stack Developer",
      institution: "Besant Technologies",
      subtitle: "Professional Full Stack Development Training",
      detail: besant?.grade_or_cgpa || "Python | MERN | Web Development",
      status: besant?.status_label || besant?.completion_label || "Ongoing",
      logoSrc: "/images/logos/besant-technologies.png",
      logoAlt: "Besant Technologies logo",
      logoSurface: "light",
      logoWidth: 128,
      logoHeight: 40,
    },
    {
      id: "diploma-c",
      title: "Diploma in C Programming Language",
      institution: "CSC Computer Software College",
      subtitle:
        diplomaC?.institution || "CSC Computer Software College, Thiruppattur",
      detail: [
        diplomaC?.grade_or_cgpa || "Grade A (Excellent)",
        diplomaC?.completion_label || "November 2021",
      ].join(" · "),
      status: diplomaC?.status_label || "Completed",
      logoSrc: "/images/logos/csc-college.webp",
      logoAlt: "CSC Computer Software College logo",
      logoSurface: "light",
      logoWidth: 96,
      logoHeight: 48,
    },
    {
      id: "ms-office",
      title: office?.degree_or_program || "Diploma in MS Office & Excel",
      institution: "CSC Computer Software College",
      subtitle: "MS Windows, Word, Excel, PowerPoint",
      detail: [
        office?.grade_or_cgpa || "Grade A (Excellent)",
        office?.completion_label || "June 2018",
      ].join(" · "),
      status: office?.status_label || "Completed",
      logoSrc: "/images/logos/csc-college.webp",
      logoAlt: "CSC Computer Software College logo",
      logoSurface: "light",
      logoWidth: 96,
      logoHeight: 48,
    },
    ...(school
      ? [
          {
            id: "schooling",
            title: school.degree_or_program,
            institution: school.institution,
            subtitle: school.university_or_board || "Tamil Nadu State Board",
            detail: school.completion_label || school.duration_label || "2018 – 2021",
            status: school.status_label || "Completed",
            logoSrc: "/images/logos/tn-govt.png",
            logoAlt: "Government of Tamil Nadu emblem",
            logoSurface: "dark" as const,
            logoWidth: 48,
            logoHeight: 52,
          },
        ]
      : []),
  ];

  return (
    <section
      id="education"
      className="border-b border-[#94B3D6]/12 bg-[#0A0E17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Education"
            title="EDUCATION"
            description="Academic qualifications, university portal, and verified technical training."
          />
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, index) => (
            <Reveal key={card.id} delayMs={index * 45} className="h-full">
              <article className="nexus-card nexus-card-interactive flex h-full min-h-[19rem] min-w-0 flex-col justify-between rounded-2xl p-5 sm:min-h-[21rem] sm:p-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                    <div
                      className={`flex h-16 min-w-16 max-w-[10.5rem] items-center justify-center overflow-hidden rounded-2xl border px-3 py-2 ${
                        card.logoSurface === "light"
                          ? "border-white/25 bg-white/95 shadow-[0_10px_28px_-14px_rgba(255,255,255,0.45)]"
                          : "border-[#39DDF5]/25 bg-[#101622] shadow-[0_12px_30px_-18px_rgba(57,221,245,0.45)]"
                      }`}
                    >
                      <Image
                        src={card.logoSrc}
                        alt={card.logoAlt}
                        width={card.logoWidth}
                        height={card.logoHeight}
                        unoptimized={card.logoSrc.endsWith(".webp")}
                        className="max-h-12 w-auto object-contain"
                      />
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-3 py-1 font-mono-tech text-[11px] font-medium ${
                        card.status.toLowerCase() === "ongoing"
                          ? "border-[#9270FF]/35 bg-[#9270FF]/12 text-[#C4B5FD]"
                          : "border-[#39DDF5]/30 bg-[#39DDF5]/10 text-[#39DDF5]"
                      }`}
                    >
                      {card.status}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-lg font-bold leading-snug text-[#F4F7FB]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-[#39DDF5]">
                    {card.institution}
                  </p>
                  <p className="mt-1 text-xs text-[#9AA7B8]">{card.subtitle}</p>
                </div>

                <div className="mt-5 border-t border-[#94B3D6]/12 pt-4">
                  <p className="text-xs leading-relaxed text-[#C7D3E3]">
                    {card.detail}
                  </p>
                  {card.portalHref && (
                    <a
                      href={card.portalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
                    >
                      <span>STUDENT PORTAL</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
