"use client";

import { useMemo, useState } from "react";
import { FolderSearch } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ProjectFilterCategory, ProjectRecord } from "@/types/portfolio";
import { ProjectCard } from "./ProjectCard";

const FILTER_TABS: ProjectFilterCategory[] = [
  "All",
  "Full Stack",
  "Python",
  "MERN",
  "AI / Data",
  "E-Commerce",
];

interface ProjectsSectionProps {
  projects: ProjectRecord[];
}

export function ProjectsSection({ projects }: ProjectsSectionProps) {
  const [activeFilter, setActiveFilter] =
    useState<ProjectFilterCategory>("All");

  const filteredProjects = useMemo(() => {
    if (activeFilter === "All") return projects;
    return projects.filter(
      (project) =>
        project.category === activeFilter ||
        project.categories.includes(activeFilter)
    );
  }, [activeFilter, projects]);

  return (
    <section
      id="projects"
      className="border-b border-[#94B3D6]/12 bg-[#0A0E17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="03 // Projects"
              title="PROJECTS"
              description="Full-stack web applications, Python security and speech systems, and e-commerce builds structured for GitHub Pages and Vercel links."
            />
          </Reveal>

          {/* Filter controls */}
          <div
            role="tablist"
            aria-label="Filter projects by category"
            className="flex flex-wrap gap-2"
          >
            {FILTER_TABS.map((filter) => {
              const active = activeFilter === filter;
              const count =
                filter === "All"
                  ? projects.length
                  : projects.filter(
                      (p) =>
                        p.category === filter || p.categories.includes(filter)
                    ).length;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(filter)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#39DDF5]/60 bg-[#39DDF5]/15 text-[#39DDF5]"
                      : "border-[#94B3D6]/18 bg-[#101622] text-[#9AA7B8] hover:border-[#94B3D6]/40 hover:text-[#F4F7FB]"
                  }`}
                >
                  <span>{filter}</span>
                  <span className="font-mono-tech text-[10px] opacity-75">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredProjects.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project, idx) => (
              <Reveal key={project.id} delayMs={idx * 40}>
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
              No Published Projects Under “{activeFilter}”
            </h3>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9AA7B8]">
              No published portfolio projects are currently tagged with this
              category. Additional projects can be added and categorized via the
              Admin Dashboard.
            </p>
            <button
              type="button"
              onClick={() => setActiveFilter("All")}
              className="mt-5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-4 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20"
            >
              Show All Projects
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
