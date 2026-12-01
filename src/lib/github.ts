export interface GitHubPublicProfile {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  location: string | null;
}

export interface GitHubPublicRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  fork: boolean;
  pushed_at: string | null;
}

export interface GitHubFetchResult {
  ok: true;
  profile: GitHubPublicProfile;
  repos: GitHubPublicRepo[];
  cached: boolean;
  rateLimitRemaining: string | null;
  fetchedAt: string;
}

export interface GitHubFetchError {
  ok: false;
  status: number;
  code: "INVALID_USERNAME" | "NOT_FOUND" | "RATE_LIMITED" | "UPSTREAM_ERROR";
  message: string;
  resetAt?: string | null;
}

interface CacheEntry {
  expiresAt: number;
  payload: GitHubFetchResult;
}

const githubCache = new Map<string, CacheEntry>();

const GITHUB_USERNAME_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

export function isValidGitHubUsername(username: string): boolean {
  return GITHUB_USERNAME_REGEX.test(username.trim());
}

function buildGitHubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Gokulprasanth-Portfolio-App",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  // Strictly server-only token if configured by the site owner
  const serverToken =
    typeof window === "undefined" ? process.env.GITHUB_TOKEN?.trim() : undefined;
  if (serverToken) {
    headers.Authorization = `Bearer ${serverToken}`;
  }
  return headers;
}

export async function fetchGitHubPublicData(
  rawUsername: string,
  ttlMinutes = 30,
  bypassCache = false
): Promise<GitHubFetchResult | GitHubFetchError> {
  const username = rawUsername.trim();
  if (!isValidGitHubUsername(username)) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_USERNAME",
      message: "Invalid GitHub username format.",
    };
  }

  const cacheKey = username.toLowerCase();
  const now = Date.now();
  const cached = githubCache.get(cacheKey);
  if (!bypassCache && cached && cached.expiresAt > now) {
    return { ...cached.payload, cached: true };
  }

  const headers = buildGitHubHeaders();

  try {
    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        cache: "no-store",
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&direction=desc&per_page=18`,
        {
          headers,
          cache: "no-store",
        }
      ),
    ]);

    const rateLimitRemaining = profileRes.headers.get("x-ratelimit-remaining");
    const resetEpoch = profileRes.headers.get("x-ratelimit-reset");
    const resetAt = resetEpoch
      ? new Date(Number(resetEpoch) * 1000).toISOString()
      : null;

    if (
      profileRes.status === 403 ||
      profileRes.status === 429 ||
      reposRes.status === 403 ||
      reposRes.status === 429
    ) {
      if (cached) {
        return { ...cached.payload, cached: true };
      }
      return {
        ok: false,
        status: 429,
        code: "RATE_LIMITED",
        message:
          "GitHub API rate limit reached. Try again later or configure a server-side GITHUB_TOKEN.",
        resetAt,
      };
    }

    if (profileRes.status === 404) {
      return {
        ok: false,
        status: 404,
        code: "NOT_FOUND",
        message: `GitHub user "${username}" was not found.`,
      };
    }

    if (!profileRes.ok || !reposRes.ok) {
      return {
        ok: false,
        status: 502,
        code: "UPSTREAM_ERROR",
        message: "Unable to retrieve public GitHub data right now.",
      };
    }

    const rawProfile = (await profileRes.json()) as GitHubPublicProfile;
    const rawRepos = (await reposRes.json()) as GitHubPublicRepo[];

    const payload: GitHubFetchResult = {
      ok: true,
      profile: {
        login: rawProfile.login,
        name: rawProfile.name ?? null,
        avatar_url: rawProfile.avatar_url,
        html_url: rawProfile.html_url,
        bio: rawProfile.bio ?? null,
        public_repos: rawProfile.public_repos ?? 0,
        followers: rawProfile.followers ?? 0,
        following: rawProfile.following ?? 0,
        location: rawProfile.location ?? null,
      },
      repos: Array.isArray(rawRepos)
        ? rawRepos.map((repo) => ({
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            description: repo.description ?? null,
            html_url: repo.html_url,
            homepage: repo.homepage ?? null,
            language: repo.language ?? null,
            stargazers_count: repo.stargazers_count ?? 0,
            forks_count: repo.forks_count ?? 0,
            topics: Array.isArray(repo.topics) ? repo.topics : [],
            fork: Boolean(repo.fork),
            pushed_at: repo.pushed_at ?? null,
          }))
        : [],
      cached: false,
      rateLimitRemaining,
      fetchedAt: new Date().toISOString(),
    };

    const ttlMs = Math.max(5, Math.min(1440, ttlMinutes)) * 60 * 1000;
    githubCache.set(cacheKey, {
      expiresAt: now + ttlMs,
      payload,
    });

    return payload;
  } catch {
    if (cached) {
      return { ...cached.payload, cached: true };
    }
    return {
      ok: false,
      status: 502,
      code: "UPSTREAM_ERROR",
      message: "Network error while contacting GitHub API.",
    };
  }
}

export function clearGitHubCacheForTests() {
  githubCache.clear();
}
