"use client";

import { useState, useTransition } from "react";
import { Edit3, Eye, EyeOff, Plus, Save, Star, Trash2, X } from "lucide-react";
import {
  addProjectImageAction,
  deleteProjectAction,
  deleteProjectImageAction,
  upsertProjectAction,
} from "@/app/admin/actions";
import type { ProjectRecord } from "@/types/portfolio";
import { AdminUploadField } from "./AdminUploadField";

interface AdminProjectsTabProps {
  projects: ProjectRecord[];
}

const EMPTY_PROJECT: Omit<ProjectRecord, "id"> = {
  slug: "",
  title: "",
  category: "Full Stack",
  categories: ["Full Stack"],
  short_summary: "",
  overview: "",
  problem_statement: "",
  solution: "",
  features: [],
  tech_stack: [],
  role_contribution: "",
  ownership_note: "",
  dev_status: "Completed",
  github_url: null,
  live_demo_url: null,
  document_url: null,
  thumbnail_url: null,
  is_featured: false,
  is_published: true,
  display_order: 0,
  images: [],
};

export function AdminProjectsTab({ projects }: AdminProjectsTabProps) {
  const [editing, setEditing] = useState<
    (Omit<ProjectRecord, "id"> & { id?: string }) | null
  >(null);
  const [featuresText, setFeaturesText] = useState("");
  const [techStackText, setTechStackText] = useState("");
  const [categoriesText, setCategoriesText] = useState("");
  const [screenshotCaption, setScreenshotCaption] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const startCreate = () => {
    setStatus(null);
    setEditing({ ...EMPTY_PROJECT, display_order: projects.length + 1 });
    setFeaturesText("");
    setTechStackText("");
    setCategoriesText("Full Stack");
  };

  const startEdit = (project: ProjectRecord) => {
    setStatus(null);
    setEditing({ ...project });
    setFeaturesText(project.features.join("\n"));
    setTechStackText(project.tech_stack.join(", "));
    setCategoriesText(project.categories.join(", "));
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    setStatus(null);

    const payload = {
      ...editing,
      categories: categoriesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      tech_stack: techStackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      features: featuresText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    startTransition(async () => {
      const res = await upsertProjectAction(payload);
      setStatus({ ok: res.ok, text: res.message });
      if (res.ok) setEditing(null);
    });
  };

  const handleDelete = (id: string, title: string) => {
    if (!window.confirm(`Delete project "${title}"? This cannot be undone.`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteProjectAction(id);
      setStatus({ ok: res.ok, text: res.message });
    });
  };

  const handleQuickToggle = (
    project: ProjectRecord,
    field: "is_published" | "is_featured"
  ) => {
    startTransition(async () => {
      const res = await upsertProjectAction({
        ...project,
        [field]: !project[field],
      });
      setStatus({ ok: res.ok, text: res.message });
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
            Projects &amp; Case Studies ({projects.length})
          </h2>
          <p className="text-xs text-[#9AA7B8]">
            Manage project records, screenshots, repository links, visibility,
            and featured status.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Project</span>
        </button>
      </div>

      {status && (
        <div
          role={status.ok ? "status" : "alert"}
          className={`rounded-lg border px-4 py-3 text-xs ${
            status.ok
              ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200"
              : "border-rose-400/35 bg-rose-500/10 text-rose-200"
          }`}
        >
          {status.text}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSave} className="nexus-card rounded-xl p-6">
          <div className="flex items-center justify-between border-b border-[#94B3D6]/12 pb-3">
            <h3 className="font-display text-base font-bold text-[#F4F7FB]">
              {editing.id ? `Edit: ${editing.title}` : "Create New Project"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              aria-label="Close project editor"
              className="rounded-md p-1 text-[#9AA7B8] hover:text-[#F4F7FB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Project Title
              </label>
              <input
                type="text"
                required
                value={editing.title}
                onChange={(e) =>
                  setEditing({ ...editing, title: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                URL Slug (lowercase, hyphens)
              </label>
              <input
                type="text"
                required
                value={editing.slug}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
                  })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 font-mono-tech text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Primary Category
              </label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              >
                <option value="Full Stack">Full Stack</option>
                <option value="Python">Python</option>
                <option value="MERN">MERN</option>
                <option value="AI / Data">AI / Data</option>
                <option value="E-Commerce">E-Commerce</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Filter Categories (comma-separated)
              </label>
              <input
                type="text"
                required
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                placeholder="Full Stack, AI / Data"
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Short Summary
              </label>
              <textarea
                rows={2}
                required
                value={editing.short_summary}
                onChange={(e) =>
                  setEditing({ ...editing, short_summary: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Project Overview
              </label>
              <textarea
                rows={3}
                required
                value={editing.overview}
                onChange={(e) =>
                  setEditing({ ...editing, overview: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Problem Statement
              </label>
              <textarea
                rows={3}
                required
                value={editing.problem_statement}
                onChange={(e) =>
                  setEditing({ ...editing, problem_statement: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Solution
              </label>
              <textarea
                rows={3}
                required
                value={editing.solution}
                onChange={(e) =>
                  setEditing({ ...editing, solution: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Features (one per line)
              </label>
              <textarea
                rows={4}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-xs text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Technology Tags (comma-separated)
              </label>
              <textarea
                rows={4}
                required
                value={techStackText}
                onChange={(e) => setTechStackText(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-xs text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Role / Contribution
              </label>
              <input
                type="text"
                value={editing.role_contribution ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, role_contribution: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Development Status
              </label>
              <input
                type="text"
                required
                value={editing.dev_status}
                onChange={(e) =>
                  setEditing({ ...editing, dev_status: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Ownership / Context Note (optional)
              </label>
              <input
                type="text"
                value={editing.ownership_note ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, ownership_note: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                GitHub Repository URL (leave empty to hide button)
              </label>
              <input
                type="url"
                value={editing.github_url ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, github_url: e.target.value || null })
                }
                placeholder="https://github.com/..."
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Live Demo URL (leave empty to hide button)
              </label>
              <input
                type="url"
                value={editing.live_demo_url ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    live_demo_url: e.target.value || null,
                  })
                }
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Project Document URL (Docs / README / #documentation)
              </label>
              <input
                type="text"
                value={editing.document_url ?? ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    document_url: e.target.value || null,
                  })
                }
                placeholder="https://github.com/.../docs or /projects/...#documentation"
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Display Order
              </label>
              <input
                type="number"
                value={editing.display_order}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    display_order: Number(e.target.value) || 0,
                  })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>

            <div className="flex items-end gap-5 pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
                <input
                  type="checkbox"
                  checked={editing.is_published}
                  onChange={(e) =>
                    setEditing({ ...editing, is_published: e.target.checked })
                  }
                />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
                <input
                  type="checkbox"
                  checked={editing.is_featured}
                  onChange={(e) =>
                    setEditing({ ...editing, is_featured: e.target.checked })
                  }
                />
                <span>Featured</span>
              </label>
            </div>

            <div className="sm:col-span-2">
              <AdminUploadField
                label="Primary Project Thumbnail Screenshot"
                kind="project"
                value={editing.thumbnail_url}
                accept="image/png,image/jpeg,image/webp,image/avif"
                onUploaded={(url) =>
                  setEditing((prev) =>
                    prev ? { ...prev, thumbnail_url: url } : prev
                  )
                }
                onClear={() =>
                  setEditing((prev) =>
                    prev ? { ...prev, thumbnail_url: null } : prev
                  )
                }
              />
            </div>

            {editing.id && (
              <div className="sm:col-span-2 rounded-lg border border-[#94B3D6]/15 bg-[#101622] p-4">
                <p className="text-xs font-semibold text-[#F4F7FB]">
                  Additional Case Study Screenshots (
                  {editing.images?.length ?? 0})
                </p>
                <div className="mt-2 flex flex-col gap-3">
                  <input
                    type="text"
                    placeholder="Optional caption for next uploaded screenshot"
                    value={screenshotCaption}
                    onChange={(e) => setScreenshotCaption(e.target.value)}
                    className="w-full rounded-lg border border-[#94B3D6]/20 bg-[#080B12] px-3 py-2 text-xs text-[#F4F7FB]"
                  />
                  <AdminUploadField
                    label="Add Screenshot to Gallery"
                    kind="project"
                    value={null}
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onUploaded={(url, filename) => {
                      if (!editing.id) return;
                      startTransition(async () => {
                        const res = await addProjectImageAction({
                          project_id: editing.id!,
                          image_url: url,
                          alt_text: `${editing.title} — ${filename}`,
                          caption: screenshotCaption || null,
                        });
                        setStatus({ ok: res.ok, text: res.message });
                        setScreenshotCaption("");
                      });
                    }}
                  />
                  {(editing.images ?? []).length > 0 && (
                    <ul className="space-y-2">
                      {(editing.images ?? []).map((img) => (
                        <li
                          key={img.id}
                          className="flex items-center justify-between gap-3 rounded border border-[#94B3D6]/15 bg-[#080B12] px-3 py-2 text-xs"
                        >
                          <span className="truncate text-[#9AA7B8]">
                            {img.caption || img.alt_text}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              startTransition(async () => {
                                const res = await deleteProjectImageAction(
                                  img.id
                                );
                                setStatus({ ok: res.ok, text: res.message });
                              })
                            }
                            className="text-rose-300 hover:text-rose-200"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-[#94B3D6]/20 px-4 py-2 text-xs font-semibold text-[#9AA7B8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isPending ? "Saving..." : "Save Project"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Existing Projects List */}
      <div className="space-y-3">
        {projects.map((project) => (
          <div
            key={project.id}
            className="nexus-card flex flex-col justify-between gap-4 rounded-xl p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tech text-[11px] text-[#39DDF5]">
                  #{project.display_order}
                </span>
                <h3 className="truncate font-display text-sm font-bold text-[#F4F7FB]">
                  {project.title}
                </h3>
                <span className="rounded border border-[#94B3D6]/20 bg-[#101622] px-2 py-0.5 font-mono-tech text-[10px] text-[#9AA7B8]">
                  {project.category}
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-[#9AA7B8]">
                {project.tech_stack.join(" · ")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickToggle(project, "is_featured")}
                title="Toggle Featured"
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs ${
                  project.is_featured
                    ? "border-[#9270FF]/50 bg-[#9270FF]/15 text-[#C4B5FD]"
                    : "border-[#94B3D6]/20 bg-[#101622] text-[#9AA7B8]"
                }`}
              >
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{project.is_featured ? "Featured" : "Standard"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleQuickToggle(project, "is_published")}
                title="Toggle Visibility"
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs ${
                  project.is_published
                    ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                    : "border-amber-400/35 bg-amber-400/10 text-amber-300"
                }`}
              >
                {project.is_published ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{project.is_published ? "Published" : "Draft"}</span>
              </button>

              <button
                type="button"
                onClick={() => startEdit(project)}
                className="inline-flex items-center gap-1 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-2.5 py-1.5 text-xs font-medium text-[#39DDF5]"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>

              <button
                type="button"
                onClick={() => handleDelete(project.id, project.title)}
                className="inline-flex items-center gap-1 rounded-md border border-rose-400/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
