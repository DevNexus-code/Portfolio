"use client";

import { useState, useTransition } from "react";
import { Plus, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import {
  deleteMegaItemAction,
  deleteMegaSourceAction,
  updateMegaItemAction,
  upsertMegaSourceAction,
} from "@/app/admin/actions";
import { formatFileSize, LIBRARY_CATEGORIES } from "@/lib/library-helpers";
import type {
  DigitalLibraryCategory,
  MegaLibraryItemRecord,
  MegaLibrarySourceRecord,
} from "@/types/portfolio";

interface AdminDigitalLibraryTabProps {
  sources: MegaLibrarySourceRecord[];
  items: MegaLibraryItemRecord[];
}

export function AdminDigitalLibraryTab({
  sources,
  items,
}: AdminDigitalLibraryTabProps) {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [syncing, setSyncing] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [sourceForm, setSourceForm] = useState({
    label: "",
    source_type: "shared_url" as "shared_url" | "approved_account_folder",
    mega_url: "",
    folder_name: "",
    default_category: "" as "" | DigitalLibraryCategory,
    is_approved_public: true,
    is_published: true,
  });

  const handleAddSource = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus(null);
    startTransition(async () => {
      const res = await upsertMegaSourceAction({
        ...sourceForm,
        mega_url:
          sourceForm.source_type === "shared_url" ? sourceForm.mega_url : null,
        folder_name:
          sourceForm.source_type === "approved_account_folder"
            ? sourceForm.folder_name
            : null,
        default_category: sourceForm.default_category || null,
      });
      setStatus({ ok: res.ok, text: res.message });
      if (res.ok) {
        setSourceForm({
          label: "",
          source_type: "shared_url",
          mega_url: "",
          folder_name: "",
          default_category: "",
          is_approved_public: true,
          is_published: true,
        });
      }
    });
  };

  const handleSync = async () => {
    setSyncing(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/library/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus({ ok: false, text: json.error || "MEGA sync failed." });
      } else {
        setStatus({
          ok: true,
          text: `Synced ${json.syncedCount} read-only items from MEGA Cloud.`,
        });
      }
    } catch {
      setStatus({ ok: false, text: "Network error during MEGA Cloud sync." });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="nexus-card rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
              MEGA Cloud — My Digital Library
            </h2>
            <p className="mt-1 text-xs text-[#9AA7B8]">
              Add approved public MEGA shared links or server-allowlisted
              folders. Operations are strictly read-only; no MEGA files are
              ever modified or deleted.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSync}
            disabled={syncing || sources.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>{syncing ? "Syncing MEGA..." : "Sync MEGA Library"}</span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Public visitors only see items marked Approved Public &amp;
            Published. Private MEGA credentials remain strictly server-only.
          </span>
        </div>

        <form onSubmit={handleAddSource} className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Source Label
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Public Certificates Folder"
              value={sourceForm.label}
              onChange={(e) =>
                setSourceForm({ ...sourceForm, label: e.target.value })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Source Mode
            </label>
            <select
              value={sourceForm.source_type}
              onChange={(e) =>
                setSourceForm({
                  ...sourceForm,
                  source_type: e.target.value as
                    | "shared_url"
                    | "approved_account_folder",
                })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            >
              <option value="shared_url">Public MEGA Share URL</option>
              <option value="approved_account_folder">
                Approved Server Account Folder (MEGA_APPROVED_FOLDERS)
              </option>
            </select>
          </div>

          {sourceForm.source_type === "shared_url" ? (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Public MEGA Share URL (Folder or File)
              </label>
              <input
                type="url"
                required
                placeholder="https://mega.nz/folder/...#..."
                value={sourceForm.mega_url}
                onChange={(e) =>
                  setSourceForm({ ...sourceForm, mega_url: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 font-mono-tech text-xs text-[#F4F7FB]"
              />
            </div>
          ) : (
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#F4F7FB]">
                Approved Root Folder Name (must match MEGA_APPROVED_FOLDERS)
              </label>
              <input
                type="text"
                required
                placeholder="Portfolio Public"
                value={sourceForm.folder_name}
                onChange={(e) =>
                  setSourceForm({ ...sourceForm, folder_name: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#F4F7FB]">
              Default Category Assignment
            </label>
            <select
              value={sourceForm.default_category}
              onChange={(e) =>
                setSourceForm({
                  ...sourceForm,
                  default_category: e.target.value as
                    | ""
                    | DigitalLibraryCategory,
                })
              }
              className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
            >
              <option value="">Auto-classify by file type &amp; folder</option>
              {LIBRARY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3 pb-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
              <input
                type="checkbox"
                checked={sourceForm.is_approved_public}
                onChange={(e) =>
                  setSourceForm({
                    ...sourceForm,
                    is_approved_public: e.target.checked,
                  })
                }
              />
              <span>Approve items for public sharing</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/40 bg-[#39DDF5]/15 px-4 py-2 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/25"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add MEGA Source</span>
            </button>
          </div>
        </form>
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

      {/* Configured Sources */}
      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
          Configured MEGA Sources ({sources.length})
        </h3>
        {sources.length === 0 ? (
          <div className="nexus-card rounded-xl p-6 text-center text-xs text-[#9AA7B8]">
            No MEGA sources added yet.
          </div>
        ) : (
          sources.map((src) => (
            <div
              key={src.id}
              className="nexus-card flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
            >
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#F4F7FB]">
                  {src.label}
                </p>
                <p className="mt-0.5 truncate font-mono-tech text-[11px] text-[#9AA7B8]">
                  {src.source_type === "shared_url"
                    ? "Public Share URL"
                    : `Allowlisted Folder: ${src.folder_name}`}
                  {src.last_synced_at
                    ? ` · Synced ${new Date(src.last_synced_at).toLocaleString()}`
                    : " · Not synced yet"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded border px-2 py-0.5 font-mono-tech text-[10px] ${
                    src.is_approved_public
                      ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-300"
                      : "border-amber-400/35 bg-amber-400/10 text-amber-300"
                  }`}
                >
                  {src.is_approved_public ? "Public Approved" : "Private Staging"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await deleteMegaSourceAction(src.id);
                      setStatus({ ok: res.ok, text: res.message });
                    })
                  }
                  className="rounded border border-rose-400/30 p-1.5 text-rose-300"
                  aria-label={`Remove source ${src.label}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Synced Files Curation */}
      <div className="space-y-3">
        <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
          Synced Digital Library Files ({items.length})
        </h3>
        {items.length === 0 ? (
          <div className="nexus-card rounded-xl p-6 text-center text-xs text-[#9AA7B8]">
            Sync an approved MEGA source above to review, categorize, and
            approve individual files.
          </div>
        ) : (
          items.map((item) => (
            <LibraryItemRow
              key={item.id}
              item={item}
              onResult={(res) => setStatus(res)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function LibraryItemRow({
  item,
  onResult,
}: {
  item: MegaLibraryItemRecord;
  onResult: (msg: { ok: boolean; text: string }) => void;
}) {
  const [overrideCategory, setOverrideCategory] = useState<
    "" | DigitalLibraryCategory
  >(item.override_category ?? "");
  const [approved, setApproved] = useState(item.is_approved_public);
  const [published, setPublished] = useState(item.is_published);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="nexus-card rounded-xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-[#F4F7FB]">
            {item.file_name}
          </p>
          <p className="mt-0.5 font-mono-tech text-[11px] text-[#9AA7B8]">
            {item.folder_path} · {formatFileSize(item.file_size)} · Auto:{" "}
            {item.category}
          </p>
        </div>
        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const res = await deleteMegaItemAction(item.id);
              onResult({ ok: res.ok, text: res.message });
            })
          }
          className="rounded border border-rose-400/30 p-1.5 text-rose-300"
          aria-label={`Remove ${item.file_name} from catalog`}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <select
          value={overrideCategory}
          onChange={(e) =>
            setOverrideCategory(e.target.value as "" | DigitalLibraryCategory)
          }
          className="rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1.5 text-xs text-[#F4F7FB]"
        >
          <option value="">Auto ({item.category})</option>
          {LIBRARY_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-1.5 text-xs text-[#F4F7FB]">
          <input
            type="checkbox"
            checked={approved}
            onChange={(e) => setApproved(e.target.checked)}
          />
          <span>Approved Public</span>
        </label>

        <label className="inline-flex items-center gap-1.5 text-xs text-[#F4F7FB]">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          <span>Published</span>
        </label>

        <button
          type="button"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const res = await updateMegaItemAction({
                id: item.id,
                override_category: overrideCategory || null,
                is_approved_public: approved,
                is_published: published,
              });
              onResult({ ok: res.ok, text: res.message });
            })
          }
          className="ml-auto rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1.5 text-xs font-semibold text-[#39DDF5]"
        >
          Save
        </button>
      </div>
    </div>
  );
}
