"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  FolderGit2,
  GitFork,
  RefreshCw,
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
          error: json.error || "Unable to fetch GitHub repositories.",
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
        error: "Unable to load GitHub repositories right now.",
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
            error: json.error || "Unable to fetch GitHub repositories.",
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
          error: "Unable to load GitHub repositories right now.",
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
        }))
      : liveState.repos
          .filter((r) => r.name.toLowerCase() !== (profile.github_username || "").toLowerCase())
          .slice(0, 6)
          .map((repo) => ({
            id: String(repo.id),
            name: repo.name,
            description: repo.description,
            html_url: repo.html_url,
            language: repo.language,
            stargazers_count: repo.stargazers_count,
            forks_count: repo.forks_count,
          }));

  const avatarSrc =
    liveState.profile?.avatar_url || "/images/logos/github-avatar.jpg";
  const githubHref =
    liveState.profile?.html_url ||
    profile.github_profile_url ||
    "https://github.com/DevNexus-code";

  return (
    <section
      id="github"
      className="border-b border-[#94B3D6]/12 bg-[#0A0E17] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <Reveal>
            <SectionHeading
              eyebrow="Code"
              title="GITHUB"
              description="Repositories and codebases published on GitHub."
            />
          </Reveal>

          {canFetchLive && (
            <button
              type="button"
              onClick={() => loadLiveGitHub(true)}
              disabled={liveState.loading}
              className="inline-flex items-center gap-2 self-start rounded-lg border border-[#94B3D6]/25 bg-[#101622] px-3.5 py-2 text-xs font-semibold text-[#F4F7FB] transition-colors hover:border-[#39DDF5]/50 hover:text-[#39DDF5] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${liveState.loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{liveState.loading ? "Refreshing..." : "Refresh"}</span>
            </button>
          )}
        </div>

        <div className="mt-8 space-y-6">
          {/* Compact Verified GitHub Profile Bar */}
          <div className="nexus-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
              <Image
                src={avatarSrc}
                alt={`${profile.full_name} GitHub avatar`}
                width={52}
                height={52}
                unoptimized
                className="h-12 w-12 shrink-0 rounded-full border-2 border-[#39DDF5]/40 object-cover sm:h-13 sm:w-13"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-[#F4F7FB]">
                    {liveState.profile?.name || profile.full_name}
                  </h3>
                  <span className="font-mono-tech text-xs text-[#39DDF5]">
                    @{liveState.profile?.login || profile.github_username}
                  </span>
                </div>
                {liveState.profile?.bio && (
                  <p className="mt-0.5 text-xs text-[#9AA7B8]">
                    {liveState.profile.bio}
                  </p>
                )}
              </div>
            </div>

            <a
              href={githubHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-[#39DDF5]/35 bg-[#39DDF5]/10 px-4 py-2 text-xs font-semibold text-[#39DDF5] transition-colors hover:bg-[#39DDF5]/20"
            >
              <span>View GitHub Profile</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {liveState.loading && displayRepos.length === 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="nexus-card h-36 animate-pulse rounded-xl p-5"
                >
                  <div className="h-4 w-1/2 rounded bg-white/10" />
                  <div className="mt-3 h-3 w-full rounded bg-white/5" />
                  <div className="mt-2 h-3 w-2/3 rounded bg-white/5" />
                </div>
              ))}
            </div>
          )}

          {liveState.error && displayRepos.length === 0 && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-[#94B3D6]/20 bg-[#101622] p-4 text-xs text-[#9AA7B8]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#39DDF5]" aria-hidden="true" />
              <span>Repositories can be opened directly from the GitHub profile link above.</span>
            </div>
          )}

          {displayRepos.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayRepos.map((repo) => (
                <article
                  key={repo.id}
                  className="nexus-card nexus-card-interactive flex min-w-0 flex-col justify-between rounded-xl p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="min-w-0 font-display text-sm font-bold text-[#F4F7FB]">
                        <a
                          href={repo.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1.5 hover:text-[#39DDF5]"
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
                    {repo.description && (
                      <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#9AA7B8]">
                        {repo.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#94B3D6]/12 pt-3 font-mono-tech text-[11px] text-[#9AA7B8]">
                    <span>{repo.language || "Code"}</span>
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
          )}
        </div>
      </div>
    </section>
  );
}
