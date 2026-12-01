import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ExternalLink, FolderGit2, Globe, Layers } from "lucide-react";
import { isAllowedHref } from "@/lib/validation";
import type { ProjectRecord } from "@/types/portfolio";

interface ProjectCardProps {
  project: ProjectRecord;
}

function getDemoHostBadge(demoUrl: string): string {
  const lower = demoUrl.toLowerCase();
  if (lower.includes("github.io")) return "GitHub Pages Demo";
  if (lower.includes("vercel.app")) return "Vercel Live Demo";
  return "Live Demo";
}

export function ProjectCard({ project }: ProjectCardProps) {
  const safeGithubUrl = isAllowedHref(project.github_url)
    ? project.github_url
    : null;
  const safeDemoUrl = isAllowedHref(project.live_demo_url)
    ? project.live_demo_url
    : null;
  const previewImage =
    project.thumbnail_url || project.images?.[0]?.image_url || null;

  return (
    <article className="nexus-card nexus-card-interactive group flex h-full flex-col overflow-hidden rounded-xl">
      {/* 4. Project Preview Image (shows project-type visual preview or structured showcase) */}
      <Link
        href={`/projects/${project.slug}`}
        className="relative block aspect-[16/9] w-full overflow-hidden border-b border-[#94B3D6]/12 bg-[#0B101B]"
      >
        {previewImage ? (
          <Image
            src={previewImage}
            alt={`${project.title} preview visual`}
            fill
            unoptimized={previewImage.endsWith(".svg")}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="nexus-grid-bg relative flex h-full w-full flex-col justify-between p-5">
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#39DDF5]/12 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-[#9270FF]/14 blur-2xl"
              aria-hidden="true"
            />

            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#39DDF5]/30 bg-[#39DDF5]/10 px-2 py-0.5 font-mono-tech text-[11px] font-medium text-[#39DDF5]">
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>{project.category}</span>
              </span>
              <span className="rounded border border-[#94B3D6]/20 bg-[#101622]/90 px-2 py-0.5 font-mono-tech text-[10px] text-[#9AA7B8]">
                {project.dev_status}
              </span>
            </div>

            <div className="relative">
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#9AA7B8]">
                Technology Stack
              </p>
              <p className="mt-1 truncate font-display text-sm font-semibold text-[#F4F7FB]">
                {project.tech_stack.slice(0, 4).join(" · ")}
              </p>
            </div>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-6">
        {/* 1. Project Name */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold leading-snug text-[#F4F7FB] transition-colors group-hover:text-[#39DDF5]">
            <Link href={`/projects/${project.slug}`} className="hover:underline">
              {project.title}
            </Link>
          </h3>
          {project.is_featured && (
            <span className="shrink-0 rounded border border-[#9270FF]/35 bg-[#9270FF]/12 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-[#C4B5FD]">
              Featured
            </span>
          )}
        </div>

        {/* 2. Project Description */}
        <p className="mt-2.5 text-sm leading-relaxed text-[#9AA7B8]">
          {project.short_summary}
        </p>

        {project.ownership_note && (
          <p className="mt-3 rounded-md border border-[#94B3D6]/15 bg-[#101622] px-3 py-1.5 text-[11px] text-[#9AA7B8]">
            {project.ownership_note}
          </p>
        )}

        {/* 3. Technologies Used */}
        <ul
          className="mt-4 flex flex-wrap gap-1.5"
          aria-label={`${project.title} technologies used`}
        >
          {project.tech_stack.slice(0, 5).map((tech) => (
            <li
              key={tech}
              className="rounded border border-[#94B3D6]/15 bg-[#101622] px-2 py-0.5 font-mono-tech text-[11px] text-[#9AA7B8]"
            >
              {tech}
            </li>
          ))}
          {project.tech_stack.length > 5 && (
            <li className="rounded border border-[#94B3D6]/15 bg-[#101622] px-2 py-0.5 font-mono-tech text-[11px] text-[#39DDF5]">
              +{project.tech_stack.length - 5}
            </li>
          )}
        </ul>

        {/* 5. Live Demo Link (GitHub Pages / Vercel) & 6. GitHub Repository Link beneath card */}
        <div className="mt-auto space-y-3 border-t border-[#94B3D6]/12 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            {safeDemoUrl && (
              <a
                href={safeDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#39DDF5]/40 bg-[#39DDF5]/12 px-3 py-1.5 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{getDemoHostBadge(safeDemoUrl)}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {safeGithubUrl && (
              <a
                href={safeGithubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#9270FF]/35 bg-[#9270FF]/12 px-3 py-1.5 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#9270FF]/65"
              >
                <FolderGit2 className="h-3.5 w-3.5 text-[#C4B5FD]" aria-hidden="true" />
                <span>GitHub Repository</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <Link
              href={`/projects/${project.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#39DDF5] transition-colors hover:text-[#6fe7f9]"
            >
              <span>View Case Study</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <span className="font-mono-tech text-[10px] text-[#9AA7B8]">
              {project.category}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
