import "server-only";
import { randomUUID } from "node:crypto";
import fsSync from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import {
  enrichCertificationsWithSeed,
  enrichExperiencesWithSeed,
  enrichProjectsWithSeed,
} from "@/lib/portfolio-enrichment";
import type {
  CertificationRecord,
  ContactMessageRecord,
  EducationRecord,
  ExperienceRecord,
  GitHubRepoRecord,
  MegaLibraryItemRecord,
  MegaLibrarySourceRecord,
  PortfolioDataBundle,
  ProfileRecord,
  ProjectImageRecord,
  ProjectRecord,
  SiteSettingsRecord,
  SkillRecord,
  SocialLinkRecord,
} from "@/types/portfolio";

export interface LocalPortfolioState {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
  projects: ProjectRecord[];
  skills: SkillRecord[];
  experiences: ExperienceRecord[];
  certifications: CertificationRecord[];
  education: EducationRecord[];
  socialLinks: SocialLinkRecord[];
  githubRepos: GitHubRepoRecord[];
  messages: ContactMessageRecord[];
  megaSources: MegaLibrarySourceRecord[];
  megaItems: MegaLibraryItemRecord[];
  updatedAt: string;
}

const DEFAULT_DATA_DIR = path.join(process.cwd(), ".portfolio-data");
const DEFAULT_STORE_FILE = path.join(DEFAULT_DATA_DIR, "portfolio-store.json");
const DEFAULT_UPLOADS_DIR = path.join(DEFAULT_DATA_DIR, "uploads");

const globalForStore = globalThis as unknown as {
  __portfolioLocalStoreState?: LocalPortfolioState;
  __portfolioLocalStoreLock?: Promise<void>;
};

function getDataDir(): string {
  return process.env.PORTFOLIO_LOCAL_DATA_DIR?.trim() || DEFAULT_DATA_DIR;
}

function getStoreFilePath(): string {
  const dir = getDataDir();
  return dir === DEFAULT_DATA_DIR
    ? DEFAULT_STORE_FILE
    : path.join(dir, "portfolio-store.json");
}

function getUploadsDir(): string {
  const dir = getDataDir();
  return dir === DEFAULT_DATA_DIR
    ? DEFAULT_UPLOADS_DIR
    : path.join(dir, "uploads");
}

function createInitialState(): LocalPortfolioState {
  return structuredClone({
    profile: SEED_PORTFOLIO_DATA.profile,
    siteSettings: SEED_PORTFOLIO_DATA.siteSettings,
    projects: SEED_PORTFOLIO_DATA.projects,
    skills: SEED_PORTFOLIO_DATA.skills,
    experiences: SEED_PORTFOLIO_DATA.experiences,
    certifications: SEED_PORTFOLIO_DATA.certifications,
    education: SEED_PORTFOLIO_DATA.education,
    socialLinks: SEED_PORTFOLIO_DATA.socialLinks,
    githubRepos: SEED_PORTFOLIO_DATA.githubRepos,
    messages: [],
    megaSources: [],
    megaItems: [],
    updatedAt: new Date().toISOString(),
  });
}

function normalizeLoadedState(
  raw: Partial<LocalPortfolioState> | null | undefined
): LocalPortfolioState {
  const fallback = createInitialState();
  if (!raw || typeof raw !== "object") return fallback;

  return {
    profile: raw.profile ? { ...fallback.profile, ...raw.profile } : fallback.profile,
    siteSettings: raw.siteSettings
      ? { ...fallback.siteSettings, ...raw.siteSettings }
      : fallback.siteSettings,
    projects: Array.isArray(raw.projects)
      ? enrichProjectsWithSeed(raw.projects)
      : fallback.projects,
    skills: Array.isArray(raw.skills) ? raw.skills : fallback.skills,
    experiences: Array.isArray(raw.experiences)
      ? enrichExperiencesWithSeed(raw.experiences)
      : fallback.experiences,
    certifications: Array.isArray(raw.certifications)
      ? enrichCertificationsWithSeed(raw.certifications)
      : fallback.certifications,
    education: Array.isArray(raw.education) ? raw.education : fallback.education,
    socialLinks: Array.isArray(raw.socialLinks)
      ? raw.socialLinks
      : fallback.socialLinks,
    githubRepos: Array.isArray(raw.githubRepos)
      ? raw.githubRepos
      : fallback.githubRepos,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    megaSources: Array.isArray(raw.megaSources) ? raw.megaSources : [],
    megaItems: Array.isArray(raw.megaItems) ? raw.megaItems : [],
    updatedAt:
      typeof raw.updatedAt === "string"
        ? raw.updatedAt
        : new Date().toISOString(),
  };
}

const TMP_STORE_FILE = path.join(
  os.tmpdir(),
  "nexus-portfolio-data",
  "portfolio-store.json"
);

export function readLocalStoreSync(): LocalPortfolioState {
  if (globalForStore.__portfolioLocalStoreState) {
    return structuredClone(globalForStore.__portfolioLocalStoreState);
  }

  for (const candidate of [TMP_STORE_FILE, getStoreFilePath()]) {
    try {
      if (fsSync.existsSync(/*turbopackIgnore: true*/ candidate)) {
        const content = fsSync.readFileSync(/*turbopackIgnore: true*/ candidate, "utf8");
        const parsed = JSON.parse(content) as Partial<LocalPortfolioState>;
        const normalized = normalizeLoadedState(parsed);
        globalForStore.__portfolioLocalStoreState = normalized;
        return structuredClone(normalized);
      }
    } catch {
      // Try next readable candidate location
    }
  }

  const initial = createInitialState();
  globalForStore.__portfolioLocalStoreState = initial;
  return structuredClone(initial);
}

export async function readLocalStore(): Promise<LocalPortfolioState> {
  if (globalForStore.__portfolioLocalStoreState) {
    return structuredClone(globalForStore.__portfolioLocalStoreState);
  }

  for (const candidate of [TMP_STORE_FILE, getStoreFilePath()]) {
    try {
      const content = await fs.readFile(/*turbopackIgnore: true*/ candidate, "utf8");
      const parsed = JSON.parse(content) as Partial<LocalPortfolioState>;
      const normalized = normalizeLoadedState(parsed);
      globalForStore.__portfolioLocalStoreState = normalized;
      return structuredClone(normalized);
    } catch {
      // Try next readable candidate location
    }
  }

  return readLocalStoreSync();
}

async function persistLocalStore(state: LocalPortfolioState): Promise<void> {
  globalForStore.__portfolioLocalStoreState = structuredClone(state);
  const json = JSON.stringify(state, null, 2);

  for (const target of [getStoreFilePath(), TMP_STORE_FILE]) {
    try {
      const dir = path.dirname(target);
      await fs.mkdir(dir, { recursive: true });
      const tmpFile = `${target}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmpFile, json, "utf8");
      await fs.rename(tmpFile, target);
      return;
    } catch {
      // Fall back to os.tmpdir() when bundled app directory is read-only (e.g. serverless production)
    }
  }
}

export async function updateLocalStore<T>(
  mutator: (state: LocalPortfolioState) => T | Promise<T>
): Promise<{ state: LocalPortfolioState; result: T }> {
  const prevLock = globalForStore.__portfolioLocalStoreLock ?? Promise.resolve();
  let releaseLock!: () => void;
  const nextLock = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });
  globalForStore.__portfolioLocalStoreLock = nextLock;

  await prevLock;
  try {
    const state = await readLocalStore();
    const result = await mutator(state);
    state.updatedAt = new Date().toISOString();
    await persistLocalStore(state);
    return { state: structuredClone(state), result };
  } finally {
    releaseLock();
  }
}

export function upsertLocalRecord<
  T extends { id: string; display_order?: number },
>(list: T[], id: string | undefined, data: Omit<T, "id">): T[] {
  const cleanId = id?.trim() || undefined;
  const nowId = cleanId || randomUUID();
  const nextRecord = { ...data, id: nowId } as T;
  const idx = cleanId ? list.findIndex((item) => item.id === cleanId) : -1;

  const updated =
    idx >= 0
      ? list.map((item, i) => (i === idx ? { ...item, ...nextRecord } : item))
      : [...list, nextRecord];

  return updated.sort(
    (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)
  );
}

export function getLocalPublicPortfolioBundle(): PortfolioDataBundle {
  const state = readLocalStoreSync();
  return {
    dataSource: "seed",
    profile: state.profile,
    siteSettings: state.siteSettings,
    projects: state.projects
      .filter((p) => p.is_published)
      .map((p) => ({
        ...p,
        images: (p.images ?? []).filter((img) => img.is_published),
      }))
      .sort((a, b) => a.display_order - b.display_order),
    skills: state.skills
      .filter((s) => s.is_published)
      .sort((a, b) => a.display_order - b.display_order),
    experiences: state.experiences
      .filter((e) => e.is_published)
      .sort((a, b) => a.display_order - b.display_order),
    certifications: state.certifications
      .filter((c) => c.is_published)
      .sort((a, b) => a.display_order - b.display_order),
    education: state.education
      .filter((ed) => ed.is_published)
      .sort((a, b) => a.display_order - b.display_order),
    socialLinks: state.socialLinks
      .filter((link) => link.is_published)
      .sort((a, b) => a.display_order - b.display_order),
    githubRepos: state.githubRepos
      .filter((repo) => repo.is_visible && repo.ownership_verified)
      .sort(
        (a, b) =>
          Number(b.is_featured) - Number(a.is_featured) ||
          b.stargazers_count - a.stargazers_count
      ),
  };
}

export async function appendLocalContactMessage(input: {
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  ip_hash: string;
}): Promise<ContactMessageRecord> {
  const record: ContactMessageRecord = {
    id: randomUUID(),
    sender_name: input.sender_name,
    sender_email: input.sender_email,
    subject: input.subject,
    message: input.message,
    status: "new",
    ip_hash: input.ip_hash,
    created_at: new Date().toISOString(),
  };

  await updateLocalStore((state) => {
    state.messages = [record, ...state.messages];
  });

  return record;
}

export async function saveLocalUploadedMedia(
  relativePath: string,
  bytes: Uint8Array
): Promise<string> {
  const uploadsRoot = path.resolve(getUploadsDir());
  const normalizedRel = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  const destPath = path.resolve(uploadsRoot, normalizedRel);

  if (!destPath.startsWith(`${uploadsRoot}${path.sep}`)) {
    throw new Error("Invalid media upload path.");
  }

  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, bytes);
  return `/api/local-media?path=${encodeURIComponent(normalizedRel)}`;
}

export async function readLocalUploadedMedia(relativePath: string): Promise<{
  bytes: Buffer;
  mimeType: string;
} | null> {
  const uploadsRoot = path.resolve(getUploadsDir());
  const normalizedRel = relativePath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalizedRel || normalizedRel.includes("..")) {
    return null;
  }

  const targetPath = path.resolve(uploadsRoot, normalizedRel);
  if (!targetPath.startsWith(`${uploadsRoot}${path.sep}`)) {
    return null;
  }

  const ext = path.extname(targetPath).toLowerCase();
  const mimeMap: Record<string, string> = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".pdf": "application/pdf",
  };
  const mimeType = mimeMap[ext];
  if (!mimeType) return null;

  try {
    const bytes = await fs.readFile(targetPath);
    return { bytes, mimeType };
  } catch {
    return null;
  }
}

export function addImageToLocalProject(
  projects: ProjectRecord[],
  input: {
    project_id: string;
    image_url: string;
    alt_text: string;
    caption?: string | null;
  }
): { ok: boolean; projects: ProjectRecord[] } {
  let found = false;
  const next = projects.map((project) => {
    if (project.id !== input.project_id) return project;
    found = true;
    const existingImages = project.images ?? [];
    const newImg: ProjectImageRecord = {
      id: randomUUID(),
      project_id: project.id,
      image_url: input.image_url,
      alt_text: input.alt_text.trim(),
      caption: input.caption?.trim() || null,
      display_order: existingImages.length + 1,
      is_published: true,
    };
    return {
      ...project,
      images: [...existingImages, newImg],
    };
  });
  return { ok: found, projects: next };
}

export function removeImageFromLocalProject(
  projects: ProjectRecord[],
  imageId: string
): ProjectRecord[] {
  return projects.map((project) => ({
    ...project,
    images: (project.images ?? []).filter((img) => img.id !== imageId),
  }));
}

export function clearLocalStoreCacheForTests() {
  globalForStore.__portfolioLocalStoreState = undefined;
}
