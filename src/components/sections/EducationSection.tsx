import { BookOpen, ExternalLink } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { EducationRecord } from "@/types/portfolio";

interface EducationSectionProps {
  education: EducationRecord[];
}

export function EducationSection({ education }: EducationSectionProps) {
  const college = education.find((item) =>
    item.institution.toLowerCase().includes("government arts")
  );
  const diploma = education.find((item) =>
    item.degree_or_program.toLowerCase().includes("diploma in c")
  );
  const office = education.find((item) =>
    item.degree_or_program.toLowerCase().includes("ms office")
  );
  const vision = education.find((item) =>
    item.institution.toLowerCase().includes("vision")
  );

  const cards: Array<{
    title: string;
    subtitle: string;
    institution: string;
    detail: string;
    status: string;
    mark: string;
  }> = [
    {
      title: college?.degree_or_program || "B.Sc. Computer Science",
      subtitle: college?.university_or_board || "Thiruvalluvar University",
      institution: "Government Arts College, Tirupattur",
      detail: college?.grade_or_cgpa || "",
      status: college?.completion_label || "Completed",
      mark: "GAC",
    },
    {
      title: diploma?.degree_or_program || "Diploma in C Programming Language",
      subtitle: diploma?.institution || "CSC Computer Software College",
      institution: "CSC Computer Software College",
      detail: diploma?.grade_or_cgpa || "",
      status: diploma?.completion_label || "Completed",
      mark: "CSC",
    },
    {
      title: "Python Full Stack Developer and MERN Stack Developer",
      subtitle: "Professional Full Stack Development Training",
      institution: vision?.institution || "Vision Technologies",
      detail: "Python | MERN | Web Development",
      status: vision?.completion_label || "Ongoing",
      mark: "VT",
    },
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
            description="Academic qualifications and professional full-stack training."
          />
        </Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, index) => (
            <Reveal key={card.title} delayMs={index * 50}>
              <article className="nexus-card nexus-card-interactive flex h-full min-h-[22rem] flex-col justify-between rounded-2xl p-6">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#39DDF5]/30 bg-gradient-to-br from-[#39DDF5]/15 to-[#9270FF]/10 font-display text-lg font-bold text-[#F4F7FB] shadow-[0_12px_30px_-18px_rgba(57,221,245,.5)]">
                      {card.mark}
                    </div>
                    <span className="rounded-full border border-[#39DDF5]/25 bg-[#39DDF5]/8 px-3 py-1 text-[11px] text-[#39DDF5]">
                      {card.status}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold leading-snug text-[#F4F7FB]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-[#39DDF5]">
                    {card.institution}
                  </p>
                  <p className="mt-1 text-xs text-[#9AA7B8]">
                    {card.subtitle}
                  </p>
                </div>
                <div className="mt-5 border-t border-[#94B3D6]/12 pt-4">
                  {card.detail && (
                    <p className="text-xs text-[#C7D3E3]">{card.detail}</p>
                  )}
                  {index === 0 && (
                    <a
                      href="https://tvuonline.org/tvuweb/login/index.php"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#39DDF5]/30 px-3.5 py-2 text-xs font-semibold text-[#39DDF5]"
                    >
                      Student Portal{" "}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
        {office && (
          <Reveal delayMs={160}>
            <article className="mt-5 rounded-2xl border border-[#94B3D6]/15 bg-[#101622]/70 p-5">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-[#9270FF]" />
                <div>
                  <p className="text-sm font-semibold text-[#F4F7FB]">
                    {office.degree_or_program}
                  </p>
                  <p className="mt-1 text-xs text-[#9AA7B8]">
                    {office.institution} · {office.completion_label}
                  </p>
                </div>
              </div>
            </article>
          </Reveal>
        )}
      </div>
    </section>
  );
}
