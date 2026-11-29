"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Award,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  File,
  FileText,
  Folder,
  FolderArchive,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Video,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { formatFileSize, LIBRARY_CATEGORIES } from "@/lib/library-helpers";
import { isAllowedHref } from "@/lib/validation";
import type { DigitalLibraryCategory, PublicLibraryItem } from "@/types/portfolio";
import { LibraryPreviewModal } from "./LibraryPreviewModal";

type CategoryTab = "All" | DigitalLibraryCategory;

const CATEGORY_TABS: CategoryTab[] = ["All", ...LIBRARY_CATEGORIES];

const CATEGORY_ICON: Record<DigitalLibraryCategory, typeof File> = {
  Documents: FileText,
  Certificates: Award,
  Projects: FolderArchive,
  Images: ImageIcon,
  Videos: Video,
  "Other Files": File,
};

interface LibraryApiResponse {
  configured: boolean;
  hidden?: boolean;
  items: PublicLibraryItem[];
  folders: string[];
  sourceMode: "supabase" | "mega_env" | "unconfigured";
  error?: string;
}

interface DigitalLibrarySectionProps {
  enabled?: boolean;
}

export function DigitalLibrarySection({
  enabled = true,
}: DigitalLibrarySectionProps) {
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState(false);
  const [items, setItems] = useState<PublicLibraryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryTab>("All");
  const [activeFolder, setActiveFolder] = useState<string>("All");
  const [previewItem, setPreviewItem] = useState<PublicLibraryItem | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    fetch("/api/library")
      .then(async (res) => {
        const json = (await res.json()) as LibraryApiResponse;
        if (cancelled) return;
        if (!res.ok) {
          setError(
            json.error || "Unable to retrieve approved MEGA Cloud files right now."
          );
          setLoading(false);
          return;
        }
        setConfigured(Boolean(json.configured));
        setItems(Array.isArray(json.items) ? json.items : []);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Network error while loading My Digital Library.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, reloadNonce]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  };

  // Derive unique folder paths & subfolder navigation under activeFolder
  const allFolders = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.folderPath, (map.get(item.folderPath) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [items]);

  const visibleSubfolders = useMemo(() => {
    if (activeFolder === "All") {
      return allFolders;
    }
    const prefix = `${activeFolder} / `;
    return allFolders.filter((f) => f.path.startsWith(prefix));
  }, [activeFolder, allFolders]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch =
        activeCategory === "All" || item.category === activeCategory;
      if (!catMatch) return false;

      const folderMatch =
        activeFolder === "All" ||
        item.folderPath === activeFolder ||
        item.folderPath.startsWith(`${activeFolder} / `);
      if (!folderMatch) return false;

      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.folderPath.toLowerCase().includes(q) ||
        item.fileExtension.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, activeCategory, activeFolder, searchQuery]);

  if (!enabled) {
    return null;
  }

  const breadcrumbs =
    activeFolder === "All"
      ? []
      : activeFolder.split(" / ").map((segment, index, arr) => ({
          label: segment,
          fullPath: arr.slice(0, index + 1).join(" / "),
        }));

  return (
    <section
      id="library"
      className="border-b border-[#94B3D6]/12 bg-[#080B12] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="07 // My Digital Library"
              title="My Digital Library"
              description="Approved public documents, certificates, project archives, images, and videos served securely from MEGA Cloud without exposing private account credentials."
            />
          </Reveal>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-3.5 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{loading ? "Loading Library..." : "Refresh Library"}</span>
          </button>
        </div>

        {/* Search & Category Filter Controls */}
        <div className="mt-8 space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA7B8]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files by name, type, or folder..."
                aria-label="Search digital library files"
                className="w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] py-2.5 pl-10 pr-4 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/70 focus:border-[#39DDF5] focus:outline-none"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter library files by category"
              className="flex flex-wrap gap-2"
            >
              {CATEGORY_TABS.map((category) => {
                const active = activeCategory === category;
                const count =
                  category === "All"
                    ? items.length
                    : items.filter((item) => item.category === category).length;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(category)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#39DDF5]/60 bg-[#39DDF5]/15 text-[#39DDF5]"
                        : "border-[#94B3D6]/18 bg-[#101622] text-[#9AA7B8] hover:border-[#94B3D6]/40 hover:text-[#F4F7FB]"
                    }`}
                  >
                    <span>{category}</span>
                    <span className="font-mono-tech text-[10px] opacity-75">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Folder Navigation Breadcrumbs & Folder Pills */}
          {allFolders.length > 0 && (
            <div className="nexus-card rounded-xl p-4">
              <nav
                aria-label="Folder navigation"
                className="flex flex-wrap items-center gap-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveFolder("All")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                    activeFolder === "All"
                      ? "bg-[#39DDF5]/15 text-[#39DDF5]"
                      : "text-[#9AA7B8] hover:text-[#F4F7FB]"
                  }`}
                >
                  <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>All Shared Folders</span>
                </button>

                {breadcrumbs.map((crumb) => (
                  <span key={crumb.fullPath} className="inline-flex items-center gap-1">
                    <ChevronRight
                      className="h-3.5 w-3.5 text-[#9AA7B8]"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => setActiveFolder(crumb.fullPath)}
                      className={`rounded-md px-2 py-1 font-medium transition-colors ${
                        activeFolder === crumb.fullPath
                          ? "bg-[#39DDF5]/15 text-[#39DDF5]"
                          : "text-[#9AA7B8] hover:text-[#F4F7FB]"
                      }`}
                    >
                      {crumb.label}
                    </button>
                  </span>
                ))}
              </nav>

              {visibleSubfolders.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-[#94B3D6]/12 pt-3">
                  {visibleSubfolders.map((folder) => (
                    <button
                      key={folder.path}
                      type="button"
                      onClick={() => setActiveFolder(folder.path)}
                      className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                        activeFolder === folder.path
                          ? "border-[#9270FF]/50 bg-[#9270FF]/15 text-[#F4F7FB]"
                          : "border-[#94B3D6]/18 bg-[#101622] text-[#9AA7B8] hover:border-[#39DDF5]/40 hover:text-[#F4F7FB]"
                      }`}
                    >
                      <Folder
                        className="h-3.5 w-3.5 text-[#9270FF]"
                        aria-hidden="true"
                      />
                      <span className="truncate">{folder.path}</span>
                      <span className="font-mono-tech text-[10px] opacity-75">
                        {folder.count}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="nexus-card h-48 animate-pulse rounded-xl p-5"
              >
                <div className="h-4 w-1/3 rounded bg-white/10" />
                <div className="mt-4 h-5 w-3/4 rounded bg-white/10" />
                <div className="mt-3 h-3 w-1/2 rounded bg-white/5" />
                <div className="mt-8 h-8 w-full rounded bg-white/5" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-400/35 bg-rose-500/10 p-5 text-xs text-rose-200"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">MEGA Cloud Library Unavailable</p>
                <p className="mt-0.5 text-rose-200/85">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-lg border border-rose-300/40 bg-rose-500/20 px-3.5 py-2 font-semibold text-rose-100 hover:bg-rose-500/30"
            >
              Retry
            </button>
          </div>
        )}

        {/* Unconfigured / No Approved Public Items State */}
        {!loading && !error && items.length === 0 && (
          <div className="nexus-card mt-8 flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-[#39DDF5]/30 bg-[#39DDF5]/10 text-[#39DDF5]">
              <HardDrive className="h-6 w-6" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-[#F4F7FB]">
              {configured
                ? "No Approved Public Files Yet"
                : "MEGA Cloud Public Library Pending Configuration"}
            </h3>
            <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#9AA7B8]">
              Only files and folders explicitly approved for public sharing are
              exposed here. Configure approved MEGA share links or server-side
              allowlisted folders in{" "}
              <code className="rounded bg-[#101622] px-1.5 py-0.5 font-mono-tech text-[#39DDF5]">
                /admin
              </code>{" "}
              (Digital Library) or server environment variables.
            </p>
          </div>
        )}

        {/* Filtered Empty State */}
        {!loading && !error && items.length > 0 && filteredItems.length === 0 && (
          <div className="nexus-card mt-8 rounded-xl p-10 text-center">
            <p className="font-display text-sm font-semibold text-[#F4F7FB]">
              No matching files found in My Digital Library
            </p>
            <p className="mt-1 text-xs text-[#9AA7B8]">
              Try clearing your search term, changing category, or returning to
              All Shared Folders.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
                setActiveFolder("All");
              }}
              className="mt-4 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-4 py-2 text-xs font-semibold text-[#39DDF5]"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Files Grid */}
        {!loading && !error && filteredItems.length > 0 && (
          <>
            <p className="mt-6 font-mono-tech text-xs text-[#9AA7B8]">
              Showing {filteredItems.length} of {items.length} approved public
              files
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => {
                const Icon = CATEGORY_ICON[item.category] ?? File;
                const downloadUrl = `/api/library/file?id=${encodeURIComponent(item.id)}&mode=download`;
                const safeMegaUrl = isAllowedHref(item.openInMegaUrl)
                  ? item.openInMegaUrl
                  : null;

                return (
                  <article
                    key={item.id}
                    className="nexus-card nexus-card-interactive flex min-w-0 flex-col justify-between rounded-xl p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#39DDF5]/30 bg-[#39DDF5]/10 text-[#39DDF5]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>

                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <span className="rounded border border-[#9270FF]/35 bg-[#9270FF]/10 px-2 py-0.5 font-mono-tech text-[10px] text-[#C4B5FD]">
                            {item.category}
                          </span>
                          <span className="rounded border border-[#94B3D6]/20 bg-[#101622] px-2 py-0.5 font-mono-tech text-[10px] text-[#9AA7B8]">
                            {item.fileExtension
                              ? item.fileExtension.toUpperCase()
                              : "FILE"}
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-3.5 break-words font-display text-sm font-bold leading-snug text-[#F4F7FB]">
                        {item.fileName}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tech text-[11px] text-[#9AA7B8]">
                        <span className="inline-flex items-center gap-1 truncate">
                          <Folder
                            className="h-3 w-3 shrink-0 text-[#9270FF]"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.folderPath}</span>
                        </span>
                        <span>{formatFileSize(item.fileSize)}</span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#94B3D6]/12 pt-4">
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1.5 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View</span>
                      </button>

                      <a
                        href={downloadUrl}
                        download={item.fileName}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-[#94B3D6]/25 bg-[#101622] px-3 py-1.5 text-xs font-medium text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/45 hover:text-[#39DDF5]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </a>

                      {safeMegaUrl && (
                        <a
                          href={safeMegaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-auto inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#9270FF]/35 bg-[#9270FF]/10 px-2.5 py-1.5 text-xs font-medium text-[#C4B5FD] transition-colors hover:border-[#9270FF]/65"
                        >
                          <span>Open in MEGA</span>
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      <LibraryPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
      />
    </section>
  );
}
