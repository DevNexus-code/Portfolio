import { FolderSearch } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ProjectRecord } from "@/types/portfolio";
import { ProjectCard } from "./ProjectCard";

interface ProjectsSectionProps {
  projects: ProjectRecord[];
}

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  return (
    <section
      id="projects"
      className="border-b border-[#94B3D6]/12 bg-[#0A0E17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Projects"
            title="PROJECTS"
            description="Full-stack web applications, Python security and speech systems, and e-commerce builds."
          />
        </Reveal>

        {projects.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, idx) => (
              <Reveal key={project.id} delayMs={idx * 40} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="nexus-card mt-10 flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#94B3D6]/20 bg-[#101622] text-[#9AA7B8]">
              <FolderSearch className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-[#F4F7FB]">
              No Published Projects Yet
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9AA7B8]">
              Additional projects can be added and published via the Admin
              Dashboard.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
