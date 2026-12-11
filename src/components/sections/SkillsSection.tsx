import Image from "next/image";
import {
  Cloud,
  Code2,
  Database,
  GitBranch,
  KeyRound,
  Layout,
  Server,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { isPublicSkillAllowed } from "@/lib/portfolio-enrichment";
import type { SkillRecord } from "@/types/portfolio";

const CATEGORY_META: Record<
  string,
  {
    icon: typeof Code2;
    accent: string;
    bgPattern: string;
    subtitle: string;
  }
> = {
  Programming: {
    icon: Code2,
    accent: "#39DDF5",
    bgPattern:
      "radial-gradient(circle at 90% 10%, rgba(57,221,245,0.14), transparent 55%)",
    subtitle: "Core Languages",
  },
  Frontend: {
    icon: Layout,
    accent: "#60A5FA",
    bgPattern:
      "linear-gradient(135deg, rgba(59,130,246,0.12) 0%, transparent 55%), repeating-linear-gradient(90deg, rgba(59,130,246,0.04) 0 1px, transparent 1px 22px)",
    subtitle: "Responsive UI Engineering",
  },
  Backend: {
    icon: Server,
    accent: "#39DDF5",
    bgPattern:
      "radial-gradient(circle at 85% 15%, rgba(57,221,245,0.13), transparent 50%), repeating-linear-gradient(0deg, rgba(57,221,245,0.03) 0 1px, transparent 1px 20px)",
    subtitle: "APIs & Runtime",
  },
  Databases: {
    icon: Database,
    accent: "#9270FF",
    bgPattern:
      "radial-gradient(ellipse at 90% 18%, rgba(146,112,255,0.16), transparent 55%)",
    subtitle: "SQL & NoSQL Systems",
  },
  "Cloud and Platforms": {
    icon: Cloud,
    accent: "#39DDF5",
    bgPattern:
      "radial-gradient(circle at 80% 12%, rgba(57,221,245,0.15), transparent 45%), radial-gradient(circle at 20% 90%, rgba(59,130,246,0.1), transparent 50%)",
    subtitle: "Deployment & Hosting",
  },
  Development: {
    icon: GitBranch,
    accent: "#9270FF",
    bgPattern:
      "radial-gradient(circle at 85% 20%, rgba(146,112,255,0.14), transparent 55%)",
    subtitle: "Developer Tooling",
  },
  Cybersecurity: {
    icon: ShieldCheck,
    accent: "#39DDF5",
    bgPattern:
      "radial-gradient(circle at 88% 12%, rgba(16,185,129,0.12), transparent 50%), radial-gradient(circle at 15% 88%, rgba(57,221,245,0.12), transparent 55%)",
    subtitle: "Applied Security Practices",
  },
};

function resolveSkillIconPath(name: string): string | null {
  const normalized = name.toLowerCase().trim();
  const map: Array<[RegExp, string]> = [
    [/^python$/i, "/images/skills/python.svg"],
    [/^javascript$/i, "/images/skills/javascript.svg"],
    [/^typescript$/i, "/images/skills/typescript.svg"],
    [/^html5?$/i, "/images/skills/html5.svg"],
    [/^css3?$/i, "/images/skills/css3.svg"],
    [/^react$/i, "/images/skills/react.svg"],
    [/^next\.?js$/i, "/images/skills/nextjs.svg"],
    [/^angular$/i, "/images/skills/angular.svg"],
    [/tailwind/i, "/images/skills/tailwind.svg"],
    [/^node\.?js$/i, "/images/skills/nodejs.svg"],
    [/express/i, "/images/skills/expressjs.svg"],
    [/mysql/i, "/images/skills/mysql.svg"],
    [/mongodb/i, "/images/skills/mongodb.svg"],
    [/postgresql/i, "/images/skills/postgresql.svg"],
    [/oracle/i, "/images/skills/oracle.svg"],
    [/supabase/i, "/images/skills/supabase.svg"],
    [/firebase/i, "/images/skills/firebase.svg"],
    [/vercel/i, "/images/skills/vercel.svg"],
    [/^git$/i, "/images/skills/git.svg"],
    [/github/i, "/images/skills/github.svg"],
    [/prisma/i, "/images/skills/prisma.svg"],
  ];

  for (const [pattern, assetPath] of map) {
    if (pattern.test(normalized)) return assetPath;
  }
  return null;
}

interface SkillsSectionProps {
  skills: SkillRecord[];
}

export function SkillsSection({ skills }: SkillsSectionProps) {
  const publicSkills = skills.filter(isPublicSkillAllowed);

  const grouped = new Map<string, SkillRecord[]>();
  publicSkills.forEach((skill) =>
    grouped.set(skill.category, [
      ...(grouped.get(skill.category) || []),
      skill,
    ])
  );

  const order = [
    "Programming",
    "Frontend",
    "Backend",
    "Databases",
    "Cloud and Platforms",
    "Development",
    "Cybersecurity",
  ];
  const categories = Array.from(grouped.keys()).sort(
    (a, b) =>
      (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) -
      (order.indexOf(b) < 0 ? 99 : order.indexOf(b))
  );

  return (
    <section
      id="skills"
      className="border-b border-[#94B3D6]/12 bg-[#080B12] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Skills"
            title="TECHNOLOGY SKILLS"
            description="Core programming languages, frameworks, databases, cloud platforms, and developer tools."
          />
        </Reveal>

        <div
          className={`mt-10 grid gap-5 sm:grid-cols-2 ${
            categories.length === 4 ? "lg:grid-cols-2" : "lg:grid-cols-3"
          }`}
        >
          {categories.map((category, index) => {
            const meta = CATEGORY_META[category] || {
              icon: Code2,
              accent: "#39DDF5",
              bgPattern:
                "radial-gradient(circle at 90% 10%, rgba(57,221,245,0.12), transparent 55%)",
              subtitle: "Verified Capabilities",
            };
            const CategoryIcon = meta.icon;
            const items = grouped.get(category) || [];

            return (
              <Reveal key={category} delayMs={index * 45} className="h-full">
                <article
                  style={{ backgroundImage: meta.bgPattern }}
                  className="nexus-card nexus-card-interactive relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl p-4 sm:p-6"
                >
                  <div className="flex items-center justify-between border-b border-[#94B3D6]/12 pb-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#94B3D6]/20 bg-[#101622]"
                        style={{ color: meta.accent }}
                      >
                        <CategoryIcon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#F4F7FB]">
                          {category}
                        </h3>
                        <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#9AA7B8]">
                          {meta.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div
                    className={`mt-5 grid gap-2.5 ${
                      items.length <= 3
                        ? "grid-cols-1"
                        : "grid-cols-1 min-[360px]:grid-cols-2"
                    }`}
                  >
                    {items.map((item) => {
                      const iconPath = resolveSkillIconPath(item.name);
                      const isSecurity = category === "Cybersecurity";

                      return (
                        <div
                          key={item.id}
                          className="flex min-w-0 min-h-11 items-center gap-2 rounded-xl border border-[#94B3D6]/14 bg-[#101622]/90 px-2.5 py-2 text-xs font-semibold text-[#DCE7F5] sm:min-h-12 sm:gap-2.5 sm:px-3"
                        >
                          {iconPath ? (
                            <Image
                              src={iconPath}
                              alt=""
                              width={20}
                              height={20}
                              loading="eager"
                              unoptimized
                              className="h-5 w-5 shrink-0 object-contain"
                            />
                          ) : isSecurity ? (
                            <KeyRound
                              className="h-4 w-4 shrink-0 text-[#39DDF5]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Terminal
                              className="h-4 w-4 shrink-0 text-[#9270FF]"
                              aria-hidden="true"
                            />
                          )}
                          <span className="min-w-0 break-words leading-snug">
                            {item.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
