import { Cloud, Code2, Database, GitBranch, Layout, Server } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { SkillRecord } from "@/types/portfolio";
import Image from "next/image";

const CATEGORY_META: Record<string, { icon: typeof Code2; accent: string }> = {
  Programming: { icon: Code2, accent: "#39DDF5" },
  Frontend: { icon: Layout, accent: "#9270FF" },
  Backend: { icon: Server, accent: "#39DDF5" },
  Databases: { icon: Database, accent: "#9270FF" },
  "Cloud and Platforms": { icon: Cloud, accent: "#39DDF5" },
  Development: { icon: GitBranch, accent: "#9270FF" },
};

function iconFor(name: string) {
  const key = name
    .toLowerCase()
    .replace(/\.js/g, "js")
    .replace(/[^a-z0-9]/g, "");
  const map: Record<string, string> = {
    html5: "html5",
    css3: "css3",
    javascript: "javascript",
    typescript: "typescript",
    react: "react",
    nextjs: "nextjs",
    angular: "angular",
    python: "python",
    nodejs: "nodejs",
    expressjs: "express",
    mongodb: "mongodb",
    postgresql: "postgresql",
    mysql: "mysql",
    oracle: "oracle",
    firebase: "firebase",
    supabase: "supabase",
    firebasefirestore: "firebase",
    git: "git",
    github: "github",
    vercel: "vercel",
    tailwindcss: "tailwindcss",
    docker: "docker",
  };
  return map[key]
    ? `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${map[key]}/${map[key]}-original.svg`
    : null;
}

interface SkillsSectionProps {
  skills: SkillRecord[];
}

export function SkillsSection({ skills }: SkillsSectionProps) {
  const grouped = new Map<string, SkillRecord[]>();
  skills.forEach((skill) =>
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
            description="Core languages, frameworks, databases, cloud tools, and development platforms."
          />
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => {
            const meta = CATEGORY_META[category] || {
              icon: Code2,
              accent: "#39DDF5",
            };
            const Icon = meta.icon;

            return (
              <Reveal key={category} delayMs={index * 45}>
                <article className="nexus-card nexus-card-interactive h-full rounded-2xl p-6">
                  <div className="flex items-center gap-3 border-b border-[#94B3D6]/12 pb-4">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#94B3D6]/20 bg-[#101622]"
                      style={{ color: meta.accent }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-display text-base font-bold text-[#F4F7FB]">
                      {category}
                    </h3>
                  </div>
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    {(grouped.get(category) || []).map((item) => {
                      const icon = iconFor(item.name);
                      return (
                        <div
                          key={item.id}
                          className="flex min-h-12 items-center gap-2.5 rounded-xl border border-[#94B3D6]/13 bg-[#101622]/85 px-3 py-2 text-xs font-semibold text-[#DCE7F5]"
                        >
                          {icon ? (
                            <Image
                              src={icon}
                              alt=""
                              width={20}
                              height={20}
                              unoptimized
                              className="h-5 w-5 object-contain"
                            />
                          ) : (
                            <span className="h-5 w-5 rounded-md border border-[#94B3D6]/25" />
                          )}
                          <span>{item.name}</span>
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
