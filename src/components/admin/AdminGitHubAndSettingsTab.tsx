"use client";

import { useEffect, useState, useTransition } from "react";
import { Mail, RefreshCw, Save, Trash2 } from "lucide-react";
import {
  deleteContactMessageAction,
  updateContactMessageStatusAction,
  updateGitHubRepoOverrideAction,
  updateSiteSettingsAction,
} from "@/app/admin/actions";
import type {
  ContactMessageRecord,
  GitHubRepoRecord,
  ProfileRecord,
  SiteSettingsRecord,
} from "@/types/portfolio";
import { AdminUploadField } from "./AdminUploadField";

interface AdminGitHubAndSettingsTabProps {
  mode: "github" | "messages" | "settings";
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
  githubRepos: GitHubRepoRecord[];
  messages: ContactMessageRecord[];
}

export function AdminGitHubAndSettingsTab({
  mode,
  profile,
  siteSettings,
  githubRepos,
  messages,
}: AdminGitHubAndSettingsTabProps) {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  // GitHub sync state
  const [ghUsername, setGhUsername] = useState(
    profile.github_username ?? "DevNexus-code"
  );
  const [ghVerified, setGhVerified] = useState(profile.github_verified);
  const [syncing, setSyncing] = useState(false);

  // Email notification status & test trigger state
  const [mailConfig, setMailConfig] = useState<{
    configured: boolean;
    providers: string[];
    recipientEmail: string;
  } | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);

  useEffect(() => {
    if (mode !== "messages") return;
    let active = true;
    fetch("/api/admin/contact/test-email")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.recipientEmail === "string") {
          setMailConfig(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [mode]);

  // SEO & Settings state
  const [settingsForm, setSettingsForm] =
    useState<SiteSettingsRecord>(siteSettings);
  const [keywordsText, setKeywordsText] = useState(
    siteSettings.seo_keywords.join(", ")
  );

  if (mode === "github") {
    const handleSync = async () => {
      setSyncing(true);
      setStatus(null);
      try {
        const res = await fetch("/api/admin/github/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: ghUsername.trim(),
            markOwnershipVerified: ghVerified,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setStatus({ ok: false, text: json.error || "Sync failed." });
        } else {
          setStatus({
            ok: true,
            text: `Synced ${json.syncedCount} public repositories for @${json.profile?.login}.`,
          });
        }
      } catch {
        setStatus({ ok: false, text: "Network error during GitHub sync." });
      } finally {
        setSyncing(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="nexus-card rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
            GitHub Integration &amp; Ownership Verification
          </h2>
          <p className="mt-1 text-xs text-[#9AA7B8]">
            Confirm your active GitHub username and ownership before public
            repositories are displayed on the portfolio.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#F4F7FB]">
                GitHub Username
              </label>
              <input
                type="text"
                value={ghUsername}
                onChange={(e) => setGhUsername(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 font-mono-tech text-sm text-[#F4F7FB]"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs text-[#F4F7FB]">
                <input
                  type="checkbox"
                  checked={ghVerified}
                  onChange={(e) => setGhVerified(e.target.checked)}
                />
                <span>Confirm this GitHub account belongs to me</span>
              </label>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-4 py-2 text-xs font-semibold text-[#080B12] hover:bg-[#5ce5f8] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>
                {syncing
                  ? "Syncing Public Repos..."
                  : "Save & Sync Public Repositories"}
              </span>
            </button>
          </div>
        </div>

        {status && (
          <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-3 text-xs text-[#F4F7FB]">
            {status.text}
          </div>
        )}

        <div className="space-y-3">
          {githubRepos.map((repo) => (
            <RepoOverrideRow
              key={repo.id}
              repo={repo}
              onResult={(msg) => setStatus(msg)}
            />
          ))}
        </div>
      </div>
    );
  }

  if (mode === "messages") {
    const handleSendTestEmail = async () => {
      setTestingEmail(true);
      setStatus(null);
      try {
        const res = await fetch("/api/admin/contact/test-email", {
          method: "POST",
        });
        const json = await res.json();
        setStatus({
          ok: res.ok,
          text: json.message || json.error || "Test email completed.",
        });
      } catch {
        setStatus({ ok: false, text: "Network error testing email delivery." });
      } finally {
        setTestingEmail(false);
      }
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
              Contact Inbox ({messages.length})
            </h2>
            <p className="text-xs text-[#9AA7B8]">
              Messages submitted via the public Contact form.
            </p>
          </div>
          <button
            type="button"
            disabled={testingEmail}
            onClick={handleSendTestEmail}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1.5 text-xs font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20 disabled:opacity-60"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{testingEmail ? "Sending Test..." : "Send Test Email"}</span>
          </button>
        </div>

        {mailConfig && (
          <div
            className={`rounded-xl border px-4 py-3 text-xs ${
              mailConfig.configured
                ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                : "border-amber-400/30 bg-amber-500/10 text-amber-200"
            }`}
          >
            {mailConfig.configured ? (
              <span>
                Direct email delivery active &rarr;{" "}
                <strong>{mailConfig.recipientEmail}</strong>
              </span>
            ) : (
              <span>
                Email forwarding needs server mail configuration in{" "}
                <code>.env.local</code> to receive alerts at{" "}
                <strong>{mailConfig.recipientEmail}</strong>.
              </span>
            )}
          </div>
        )}

        {status && (
          <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-2.5 text-xs text-[#F4F7FB]">
            {status.text}
          </div>
        )}

        {messages.length === 0 ? (
          <div className="nexus-card rounded-xl p-8 text-center text-xs text-[#9AA7B8]">
            No contact messages received yet.
          </div>
        ) : (
          messages.map((msg) => (
            <article key={msg.id} className="nexus-card rounded-xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
                    {msg.subject}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#39DDF5]">
                    {msg.sender_name} ({msg.sender_email})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={msg.status}
                    onChange={(e) =>
                      startTransition(async () => {
                        const res = await updateContactMessageStatusAction(
                          msg.id,
                          e.target.value as ContactMessageRecord["status"]
                        );
                        setStatus({ ok: res.ok, text: res.message });
                      })
                    }
                    className="rounded border border-[#94B3D6]/20 bg-[#101622] px-2.5 py-1 text-xs text-[#F4F7FB]"
                  >
                    <option value="new">New</option>
                    <option value="read">Read</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await deleteContactMessageAction(msg.id);
                        setStatus({ ok: res.ok, text: res.message });
                      })
                    }
                    className="rounded border border-rose-400/30 p-1.5 text-rose-300"
                    aria-label="Delete message"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-[#9AA7B8]">
                {msg.message}
              </p>
              <p className="mt-3 font-mono-tech text-[10px] text-[#9AA7B8]/70">
                Received: {new Date(msg.created_at).toLocaleString()}
              </p>
            </article>
          ))
        )}
      </div>
    );
  }

  // SEO & Site Settings
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const res = await updateSiteSettingsAction({
            ...settingsForm,
            seo_keywords: keywordsText
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          });
          setStatus({ ok: res.ok, text: res.message });
        });
      }}
      className="nexus-card space-y-5 rounded-xl p-6"
    >
      <h2 className="font-display text-lg font-bold text-[#F4F7FB]">
        SEO Metadata &amp; Website Settings
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#F4F7FB]">
            Default Site Title
          </label>
          <input
            type="text"
            required
            value={settingsForm.site_title}
            onChange={(e) =>
              setSettingsForm({ ...settingsForm, site_title: e.target.value })
            }
            className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#F4F7FB]">
            Meta Description
          </label>
          <textarea
            rows={2}
            required
            value={settingsForm.site_description}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                site_description: e.target.value,
              })
            }
            className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#F4F7FB]">
            Canonical Base URL
          </label>
          <input
            type="url"
            required
            value={settingsForm.canonical_url}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                canonical_url: e.target.value,
              })
            }
            className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#F4F7FB]">
            Hero Eyebrow Badge Text
          </label>
          <input
            type="text"
            required
            value={settingsForm.hero_badge_text}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                hero_badge_text: e.target.value,
              })
            }
            className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#F4F7FB]">
            SEO Keywords (comma-separated)
          </label>
          <input
            type="text"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-[#F4F7FB]">
            Footer Attribution Note
          </label>
          <input
            type="text"
            required
            value={settingsForm.footer_note}
            onChange={(e) =>
              setSettingsForm({ ...settingsForm, footer_note: e.target.value })
            }
            className="mt-1 w-full rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-2 text-sm text-[#F4F7FB]"
          />
        </div>

        <div className="sm:col-span-2">
          <AdminUploadField
            label="Custom Open Graph Share Image (optional)"
            kind="og"
            value={settingsForm.og_image_url}
            accept="image/png,image/jpeg,image/webp"
            onUploaded={(url) =>
              setSettingsForm((prev) => ({ ...prev, og_image_url: url }))
            }
            onClear={() =>
              setSettingsForm((prev) => ({ ...prev, og_image_url: null }))
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 border-t border-[#94B3D6]/12 pt-4 text-xs text-[#F4F7FB]">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={settingsForm.show_availability_badge}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                show_availability_badge: e.target.checked,
              })
            }
          />
          <span>Show Hero Availability Badge</span>
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={settingsForm.show_github_section}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                show_github_section: e.target.checked,
              })
            }
          />
          <span>Show GitHub Section</span>
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={settingsForm.show_digital_library ?? true}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                show_digital_library: e.target.checked,
              })
            }
          />
          <span>Show My Digital Library Section</span>
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={settingsForm.github_sync_enabled}
            onChange={(e) =>
              setSettingsForm({
                ...settingsForm,
                github_sync_enabled: e.target.checked,
              })
            }
          />
          <span>Enable Live GitHub Sync</span>
        </label>
      </div>

      {status && (
        <div className="rounded-lg border border-[#39DDF5]/30 bg-[#101622] px-4 py-2.5 text-xs text-[#F4F7FB]">
          {status.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-[#39DDF5] px-5 py-2.5 text-xs font-semibold text-[#080B12]"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isPending ? "Saving..." : "Save SEO & Site Settings"}</span>
        </button>
      </div>
    </form>
  );
}

function RepoOverrideRow({
  repo,
  onResult,
}: {
  repo: GitHubRepoRecord;
  onResult: (msg: { ok: boolean; text: string }) => void;
}) {
  const [overrideDesc, setOverrideDesc] = useState(
    repo.override_description ?? ""
  );
  const [visible, setVisible] = useState(repo.is_visible);
  const [featured, setFeatured] = useState(repo.is_featured);
  const [verified, setVerified] = useState(repo.ownership_verified);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="nexus-card rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-sm font-bold text-[#F4F7FB]">
          {repo.full_name}
        </p>
        <span className="font-mono-tech text-[11px] text-[#9AA7B8]">
          {repo.language || "N/A"} · ★ {repo.stargazers_count}
        </span>
      </div>
      <p className="mt-1 text-xs text-[#9AA7B8]">
        Detected: {repo.description || "None"}
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-12">
        <input
          type="text"
          value={overrideDesc}
          onChange={(e) => setOverrideDesc(e.target.value)}
          placeholder="Override repository description (optional)"
          className="sm:col-span-6 rounded-lg border border-[#94B3D6]/20 bg-[#101622] px-3 py-1.5 text-xs text-[#F4F7FB]"
        />
        <div className="sm:col-span-4 flex flex-wrap items-center gap-3 text-xs text-[#F4F7FB]">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />
            <span>Visible</span>
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            <span>Featured</span>
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={verified}
              onChange={(e) => setVerified(e.target.checked)}
            />
            <span>Verified</span>
          </label>
        </div>
        <div className="sm:col-span-2 flex justify-end">
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const res = await updateGitHubRepoOverrideAction({
                  id: repo.id,
                  override_description: overrideDesc || null,
                  is_visible: visible,
                  is_featured: featured,
                  ownership_verified: verified,
                });
                onResult({ ok: res.ok, text: res.message });
              })
            }
            className="rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1.5 text-xs font-semibold text-[#39DDF5]"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
