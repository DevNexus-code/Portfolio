"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  FolderGit2,
  GitFork,
  RefreshCw,
  ShieldAlert,
  Star,
} from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type {
  GitHubRepoRecord,
  ProfileRecord,
  SiteSettingsRecord,
} from "@/types/portfolio";

interface LiveGitHubState {
  loading: boolean;
  error: string | null;
  profile: {
    login: string;
    name: string | null;
    avatar_url: string;
    html_url: string;
    bio: string | null;
    public_repos: number;
    followers: number;
  } | null;
  repos: Array<{
    id: number;
    name: string;
    full_name: string;
    description: string | null;
    html_url: string;
    homepage: string | null;
    language: string | null;
    stargazers_count: number;
    forks_count: number;
  }>;
}

interface GitHubSectionProps {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
  curatedRepos: GitHubRepoRecord[];
}

export function GitHubSection({
  profile,
  siteSettings,
  curatedRepos,
}: GitHubSectionProps) {
  const canFetchLive =
    siteSettings.show_github_section &&
    siteSettings.github_sync_enabled &&
    profile.github_verified &&
    Boolean(profile.github_username);

  const [liveState, setLiveState] = useState<LiveGitHubState>({
    loading: canFetchLive && curatedRepos.length === 0,
    error: null,
    profile: null,
    repos: [],
  });

  const loadLiveGitHub = async (refresh = false) => {
    if (!canFetchLive) return;
    setLiveState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch(`/api/github${refresh ? "?refresh=1" : ""}`);
      const json = await res.json();
      if (!res.ok) {
        setLiveState((prev) => ({
          ...prev,
          loading: false,
          error: json.error || "Unable to fetch public GitHub repositories.",
        }));
        return;
      }
      setLiveState({
        loading: false,
        error: null,
        profile: json.profile ?? null,
        repos: Array.isArray(json.repos) ? json.repos : [],
      });
    } catch {
      setLiveState((prev) => ({
        ...prev,
        loading: false,
        error: "Network error while loading GitHub activity.",
      }));
    }
  };

  useEffect(() => {
    if (!canFetchLive || curatedRepos.length > 0) return;
    let cancelled = false;

    fetch("/api/github")
      .then(async (res) => {
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setLiveState((prev) => ({
            ...prev,
            loading: false,
            error: json.error || "Unable to fetch public GitHub repositories.",
          }));
          return;
        }
        setLiveState({
          loading: false,
          error: null,
          profile: json.profile ?? null,
          repos: Array.isArray(json.repos) ? json.repos : [],
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLiveState((prev) => ({
          ...prev,
          loading: false,
          error: "Network error while loading GitHub activity.",
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [canFetchLive, curatedRepos.length]);

  if (!siteSettings.show_github_section) {
    return null;
  }

  const displayRepos =
    curatedRepos.length > 0
      ? curatedRepos.map((repo) => ({
          id: repo.id,
          name: repo.repo_name,
          description: repo.override_description || repo.description,
          html_url: repo.html_url,
          language: repo.language,
          stargazers_count: repo.stargazers_count,
          forks_count: repo.forks_count,
          isCurated: true,
        }))
      : liveState.repos.slice(0, 6).map((repo) => ({
          id: String(repo.id),
          name: repo.name,
          description: repo.description,
          html_url: repo.html_url,
          language: repo.language,
          stargazers_count: repo.stargazers_count,
          forks_count: repo.forks_count,
          isCurated: false,
        }));

  return (
    <section
      id="github"
      className="border-b border-[#94B3D6]/12 bg-[#0A0E17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="07 // GitHub Integration"
              title="Open-Source Repositories & Code Synchronization"
              description="Synced public repository metrics with admin description overrides, API caching, rate-limit resilience, and verified ownership controls."
            />
          </Reveal>

          {canFetchLive && (
            <button
              type="button"
              onClick={() => loadLiveGitHub(true)}
              disabled={liveState.loading}
              className="inline-flex items-center gap-2 self-start rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-3.5 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${liveState.loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{liveState.loading ? "Syncing..." : "Refresh GitHub"}</span>
            </button>
          )}
        </div>

        {/* Unverified Ownership Guard Banner */}
        {!profile.github_verified && curatedRepos.length === 0 ? (
          <Reveal className="mt-8">
            <div className="nexus-card rounded-xl p-6 sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-amber-400/35 bg-amber-400/10 text-amber-300">
                    <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#F4F7FB]">
                      GitHub Account Verification Pending
                    </h3>
                    <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#9AA7B8]">
                      The resume references{" "}
                      <code className="rounded bg-[#101622] px-1.5 py-0.5 font-mono-tech text-xs text-[#39DDF5]">
                        github.com/{profile.github_username || "DevNexus-code"}
                      </code>
                      , while another GitHub profile may also be in use. To ensure
                      accurate attribution, public repositories are only displayed
                      once ownership is confirmed in the Admin Dashboard.
                    </p>
                  </div>
                </div>

                {profile.github_profile_url && (
                  <a
                    href={profile.github_profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5]"
                  >
                    <FolderGit2 className="h-4 w-4" aria-hidden="true" />
                    <span>View Resume GitHub URL</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        ) : (
          <div className="mt-8 space-y-6">
            {/* Verified GitHub Profile Bar */}
            {liveState.profile && (
              <div className="nexus-card flex flex-wrap items-center justify-between gap-4 rounded-xl p-5">
                <div className="flex items-center gap-4">
                  <Image
                    src={liveState.profile.avatar_url}
                    alt={`${liveState.profile.login} GitHub avatar`}
                    width={48}
                    height={48}
                    className="rounded-lg border border-[#39DDF5]/30"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-bold text-[#F4F7FB]">
                        {liveState.profile.name || liveState.profile.login}
                      </h3>
                      <span className="font-mono-tech text-xs text-[#39DDF5]">
                        @{liveState.profile.login}
                      </span>
                    </div>
                    {liveState.profile.bio && (
                      <p className="mt-0.5 text-xs text-[#9AA7B8]">
                        {liveState.profile.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 font-mono-tech text-xs text-[#9AA7B8]">
                  <span>{liveState.profile.public_repos} public repos</span>
                  <a
                    href={liveState.profile.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-3 py-1.5 font-sans font-semibold text-[#39DDF5] hover:bg-[#39DDF5]/20"
                  >
                    <span>Profile</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}

            {/* Loading state */}
            {liveState.loading && displayRepos.length === 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="nexus-card h-40 animate-pulse rounded-xl p-5"
                  >
                    <div className="h-4 w-1/2 rounded bg-white/10" />
                    <div className="mt-3 h-3 w-full rounded bg-white/5" />
                    <div className="mt-2 h-3 w-2/3 rounded bg-white/5" />
                  </div>
                ))}
              </div>
            )}

            {/* Error state */}
            {liveState.error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">GitHub Sync Notice</p>
                  <p className="mt-0.5 text-rose-200/85">{liveState.error}</p>
                </div>
              </div>
            )}

            {/* Repository cards */}
            {displayRepos.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {displayRepos.map((repo) => (
                  <article
                    key={repo.id}
                    className="nexus-card nexus-card-interactive flex flex-col justify-between rounded-xl p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[#F4F7FB]">
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 hover:text-[#39DDF5]"
                          >
                            <FolderGit2
                              className="h-4 w-4 shrink-0 text-[#39DDF5]"
                              aria-hidden="true"
                            />
                            <span className="truncate">{repo.name}</span>
                          </a>
                        </h3>
                        <ExternalLink
                          className="h-3.5 w-3.5 shrink-0 text-[#9AA7B8]"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-[#9AA7B8]">
                        {repo.description ||
                          "No repository description provided."}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#94B3D6]/12 pt-3 font-mono-tech text-[11px] text-[#9AA7B8]">
                      <span>{repo.language || "Multi-language"}</span>
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3 text-[#39DDF5]" aria-hidden="true" />
                          <span>{repo.stargazers_count}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GitFork className="h-3 w-3 text-[#9270FF]" aria-hidden="true" />
                          <span>{repo.forks_count}</span>
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              !liveState.loading &&
              !liveState.error && (
                <div className="nexus-card rounded-xl p-8 text-center text-xs text-[#9AA7B8]">
                  No public repositories synced yet. Use Admin &rarr; GitHub
                  Integration to sync and curate repositories.
                </div>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
