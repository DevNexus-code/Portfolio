"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronRight,
  Folder,
  FolderOpen,
  RefreshCw,
  Search,
} from "lucide-react";
import { DocumentThumbnail } from "@/components/ui/DocumentThumbnail";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { cleanDocumentTitle, LIBRARY_CATEGORIES } from "@/lib/library-helpers";
import type { DigitalLibraryCategory, PublicLibraryItem } from "@/types/portfolio";
import { LibraryPreviewModal } from "./LibraryPreviewModal";

type CategoryTab = "All" | DigitalLibraryCategory;

const CATEGORY_TABS: CategoryTab[] = ["All", ...LIBRARY_CATEGORIES];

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
  standalone?: boolean;
}

export function DigitalLibrarySection({
  enabled = true,
  standalone = false,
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
            json.error || "Unable to retrieve public portfolio archive right now."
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
        setError("Network error while loading portfolio archive.");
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
      const cleanName = cleanDocumentTitle(item.fileName).toLowerCase();
      return (
        cleanName.includes(q) ||
        item.folderPath.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, activeCategory, activeFolder, searchQuery]);

  if (!enabled) {
    return null;
  }

  // Hide cleanly when embedded on non-standalone pages if no approved public entries exist
  if (!standalone && !loading && !error && (!configured || items.length === 0)) {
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
      className={
        standalone
          ? "bg-[#080B12] py-8 sm:py-12"
          : "border-b border-[#94B3D6]/12 bg-[#080B12] py-16 sm:py-24"
      }
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Portfolio Showcase"
              title="DOCUMENT & RECORD GALLERY"
              description="Visual previews of verified portfolio records, transcripts, and training artifacts. Select any card for interactive full-screen viewing."
            />
          </Reveal>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-xl border border-[#94B3D6]/25 bg-[#101622] px-3.5 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{loading ? "Loading Gallery..." : "Refresh Gallery"}</span>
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
                placeholder="Search by title, category, or collection..."
                aria-label="Search portfolio gallery"
                className="w-full rounded-xl border border-[#94B3D6]/20 bg-[#101622] py-2.5 pl-10 pr-4 text-sm text-[#F4F7FB] placeholder:text-[#9AA7B8]/70 focus:border-[#39DDF5] focus:outline-none"
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter gallery by category"
              className="flex flex-wrap gap-2"
            >
              {CATEGORY_TABS.map((category) => {
                const active = activeCategory === category;
                const count =
                  category === "All"
                    ? items.length
                    : items.filter((item) => item.category === category).length;
                if (category !== "All" && count === 0) return null;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(category)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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

          {/* Collection Breadcrumbs */}
          {allFolders.length > 0 && (
            <div className="nexus-card rounded-2xl p-4">
              <nav
                aria-label="Collection navigation"
                className="flex flex-wrap items-center gap-1.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveFolder("All")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    activeFolder === "All"
                      ? "bg-[#39DDF5]/15 text-[#39DDF5]"
                      : "text-[#9AA7B8] hover:text-[#F4F7FB]"
                  }`}
                >
                  <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>All Collections</span>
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
                      className={`rounded-md px-2 py-1 font-medium transition-colors cursor-pointer ${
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
                      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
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
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="nexus-card animate-pulse rounded-2xl p-3.5"
              >
                <div className="aspect-[16/10] w-full rounded-xl bg-white/8" />
                <div className="mt-3.5 h-4 w-1/3 rounded bg-white/10" />
                <div className="mt-2 h-5 w-3/4 rounded bg-white/10" />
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
                <p className="font-semibold">Gallery Temporarily Unavailable</p>
                <p className="mt-0.5 text-rose-200/85">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-lg border border-rose-300/40 bg-rose-500/20 px-3.5 py-2 font-semibold text-rose-100 hover:bg-rose-500/30 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Standalone Empty State (when dedicated /library page has no items yet) */}
        {standalone && !loading && !error && items.length === 0 && (
          <div className="nexus-card mt-8 rounded-2xl p-10 text-center">
            <p className="font-display text-base font-semibold text-[#F4F7FB]">
              No Public Records Available Yet
            </p>
            <p className="mt-1.5 text-xs text-[#9AA7B8]">
              Approved portfolio records and certificates will appear here as visual previews once loaded.
            </p>
          </div>
        )}

        {/* Filtered Empty State */}
        {!loading && !error && items.length > 0 && filteredItems.length === 0 && (
          <div className="nexus-card mt-8 rounded-2xl p-10 text-center">
            <p className="font-display text-sm font-semibold text-[#F4F7FB]">
              No matching entries found
            </p>
            <p className="mt-1 text-xs text-[#9AA7B8]">
              Clear your search filter or switch back to All Collections.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveCategory("All");
                setActiveFolder("All");
              }}
              className="mt-4 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-4 py-2 text-xs font-semibold text-[#39DDF5] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Premium Visual Document Cards (Zero extensions, zero PDF/Image badges) */}
        {!loading && !error && filteredItems.length > 0 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const cleanTitle = cleanDocumentTitle(item.fileName);
              const previewUrl = `/api/library/file?id=${encodeURIComponent(item.id)}&mode=preview`;

              return (
                <article
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${cleanTitle}`}
                  onClick={() => setPreviewItem(item)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setPreviewItem(item);
                    }
                  }}
                  className="nexus-card nexus-card-interactive group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl p-3.5 shadow-[0_14px_34px_-16px_rgba(0,0,0,0.75)] transition-all hover:-translate-y-0.5 hover:border-[#39DDF5]/50"
                >
                  <DocumentThumbnail
                    title={cleanTitle}
                    previewKind={item.previewKind}
                    sourceUrl={previewUrl}
                    subtitle={item.folderPath}
                  />

                  <div className="mt-3.5 flex flex-1 flex-col justify-between px-1 pb-1">
                    <div>
                      <span className="inline-block rounded-full border border-[#9270FF]/35 bg-[#9270FF]/12 px-2.5 py-0.5 font-mono-tech text-[10px] text-[#C4B5FD]">
                        {item.category}
                      </span>
                      <h3 className="mt-2 break-words font-display text-base font-bold leading-snug text-[#F4F7FB] transition-colors group-hover:text-[#39DDF5]">
                        {cleanTitle}
                      </h3>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#94B3D6]/12 pt-3 text-xs text-[#9AA7B8]">
                      <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
                        <Folder
                          className="h-3.5 w-3.5 shrink-0 text-[#9270FF]"
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.folderPath}</span>
                      </span>
                      <span className="shrink-0 font-mono-tech text-[10px] uppercase tracking-wider text-[#39DDF5]">
                        View
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <LibraryPreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
      />
    </section>
  );
}
