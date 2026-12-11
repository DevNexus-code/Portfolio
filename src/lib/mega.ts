import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import {
  File as MegaFile,
  Storage as MegaStorage,
} from "megajs/dist/main.node-es.mjs";
import {
  classifyMegaFileCategory,
  getFileExtension,
  getPreviewKind,
  inferMimeType,
} from "@/lib/library-helpers";
import { getApprovedMegaCareerAsset } from "@/lib/mega-portfolio-map";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { createServiceSupabaseClient } from "@/lib/supabase/service";
import { isValidMegaShareUrl } from "@/lib/validation";
import type {
  DigitalLibraryCategory,
  MegaLibraryItemRecord,
  MegaLibrarySourceRecord,
  PublicLibraryItem,
} from "@/types/portfolio";

if (typeof window !== "undefined") {
  throw new Error("MEGA Cloud SDK module must only execute on the server.");
}

export interface ResolvedMegaNode {
  externalKey: string;
  megaNodeId: string | null;
  fileName: string;
  folderPath: string;
  fileExtension: string;
  mimeType: string;
  fileSize: number;
  category: DigitalLibraryCategory;
  openInMegaUrl: string | null;
  megaModifiedAt: string | null;
  sourceType: "shared_url" | "approved_account_folder";
  sourceShareUrl: string | null;
  sourceFolderName: string | null;
}

interface EnvMegaConfig {
  sharedUrls: string[];
  email: string | null;
  password: string | null;
  secondFactorCode: string | undefined;
  approvedFolders: string[];
  ttlMinutes: number;
}

interface EnvCatalogCache {
  expiresAt: number;
  items: ResolvedMegaNode[];
}

let envCache: EnvCatalogCache | null = null;
const globalForMega = globalThis as unknown as {
  __portfolioMegaAssetCache?: Map<string, { data: Buffer; expiresAt: number }>;
  __portfolioMegaSession?: {
    key: string;
    promise: Promise<MegaStorage>;
    expiresAt: number;
  } | null;
};
const assetBufferCache =
  globalForMega.__portfolioMegaAssetCache ??
  (globalForMega.__portfolioMegaAssetCache = new Map<
    string,
    { data: Buffer; expiresAt: number }
  >());
const MAX_IN_MEMORY_ASSET_BYTES = 12 * 1024 * 1024; // 12 MB buffer cache cap

export const MAX_PREVIEW_BUFFER_BYTES = 25 * 1024 * 1024; // 25 MB safety cap

function getEnvMegaConfig(): EnvMegaConfig {
  const sharedRaw = process.env.MEGA_SHARED_URLS?.trim() ?? "";
  let sharedUrls: string[] = [];
  if (sharedRaw) {
    if (sharedRaw.startsWith("[")) {
      try {
        const parsed = JSON.parse(sharedRaw);
        if (Array.isArray(parsed)) {
          sharedUrls = parsed
            .map((v) => String(v).trim())
            .filter(isValidMegaShareUrl);
        }
      } catch {
        sharedUrls = [];
      }
    } else {
      sharedUrls = sharedRaw
        .split(",")
        .map((v) => v.trim())
        .filter(isValidMegaShareUrl);
    }
  }

  const email = process.env.MEGA_EMAIL?.trim() || null;
  const password = process.env.MEGA_PASSWORD?.trim() || null;
  const secondFactorCode = process.env.MEGA_SECOND_FACTOR_CODE?.trim() || undefined;
  const approvedFolders = (process.env.MEGA_APPROVED_FOLDERS?.trim() ?? "")
    .split(",")
    .map((f) => f.trim())
    .filter(Boolean);

  const ttlRaw = Number(process.env.MEGA_CACHE_TTL_MINUTES ?? "30");
  const ttlMinutes = Number.isFinite(ttlRaw)
    ? Math.max(5, Math.min(1440, ttlRaw))
    : 30;

  return {
    sharedUrls,
    email,
    password,
    secondFactorCode,
    approvedFolders,
    ttlMinutes,
  };
}

export function isMegaServerEnvConfigured(): boolean {
  const cfg = getEnvMegaConfig();
  const hasShared = cfg.sharedUrls.length > 0;
  const hasPrivateAllowlisted = Boolean(
    cfg.email && cfg.password && cfg.approvedFolders.length > 0
  );
  return hasShared || hasPrivateAllowlisted;
}

function makeExternalKey(seed: string): string {
  return createHash("sha256").update(seed).digest("hex").slice(0, 32);
}

function buildChildShareUrl(
  baseShareUrl: string,
  nodeId: string | null,
  isRootSingleFile: boolean
): string {
  if (isRootSingleFile || !nodeId) return baseShareUrl;
  const cleanBase = baseShareUrl.replace(/\/+$/, "");
  if (cleanBase.includes("/folder/")) {
    return `${cleanBase}/file/${encodeURIComponent(nodeId)}`;
  }
  return baseShareUrl;
}

function walkMegaTree(
  node: MegaFile,
  currentFolderPath: string,
  options: {
    sourceType: "shared_url" | "approved_account_folder";
    sourceKeyPrefix: string;
    sourceShareUrl: string | null;
    sourceFolderName: string | null;
    defaultCategory?: DigitalLibraryCategory | null;
    isRootSingleFile?: boolean;
  },
  acc: ResolvedMegaNode[],
  depth = 0
) {
  if (depth > 6) return;

  if (!node.directory) {
    const fileName = node.name?.trim() || "Untitled File";
    const fileExtension = getFileExtension(fileName);
    const mimeType = inferMimeType(fileName);
    const megaNodeId = node.nodeId ? String(node.nodeId) : null;
    const downloadRef = Array.isArray(node.downloadId)
      ? node.downloadId.join(":")
      : String(node.downloadId || "");
    const externalKey = makeExternalKey(
      `${options.sourceKeyPrefix}:${megaNodeId || downloadRef || `${currentFolderPath}/${fileName}`}`
    );

    const openInMegaUrl = options.sourceShareUrl
      ? buildChildShareUrl(
          options.sourceShareUrl,
          megaNodeId,
          Boolean(options.isRootSingleFile)
        )
      : null;

    const modifiedAt =
      typeof node.timestamp === "number" && node.timestamp > 0
        ? new Date(node.timestamp * 1000).toISOString()
        : null;

    acc.push({
      externalKey,
      megaNodeId,
      fileName,
      folderPath: currentFolderPath || "Shared",
      fileExtension,
      mimeType,
      fileSize: typeof node.size === "number" && node.size >= 0 ? node.size : 0,
      category: classifyMegaFileCategory(
        fileName,
        currentFolderPath,
        options.defaultCategory
      ),
      openInMegaUrl,
      megaModifiedAt: modifiedAt,
      sourceType: options.sourceType,
      sourceShareUrl: options.sourceShareUrl,
      sourceFolderName: options.sourceFolderName,
    });
    return;
  }

  const folderLabel = node.name?.trim() || currentFolderPath;
  const nextPath =
    depth === 0
      ? folderLabel || "Shared"
      : `${currentFolderPath} / ${folderLabel}`;

  for (const child of node.children ?? []) {
    walkMegaTree(
      child,
      nextPath,
      { ...options, isRootSingleFile: false },
      acc,
      depth + 1
    );
  }
}

export async function readMegaSharedUrlReadOnly(
  megaUrl: string,
  defaultCategory?: DigitalLibraryCategory | null
): Promise<ResolvedMegaNode[]> {
  if (!isValidMegaShareUrl(megaUrl)) {
    throw new Error("Invalid public MEGA share URL.");
  }

  const root = MegaFile.fromURL(megaUrl);
  await root.loadAttributes();

  const results: ResolvedMegaNode[] = [];
  const rootName = root.name?.trim() || "Shared";

  walkMegaTree(
    root,
    root.directory ? rootName : "Shared",
    {
      sourceType: "shared_url",
      sourceKeyPrefix: makeExternalKey(megaUrl),
      sourceShareUrl: megaUrl,
      sourceFolderName: null,
      defaultCategory,
      isRootSingleFile: !root.directory,
    },
    results,
    0
  );

  return results;
}

export async function readMegaApprovedAccountFolderReadOnly(
  folderName: string,
  defaultCategory?: DigitalLibraryCategory | null
): Promise<ResolvedMegaNode[]> {
  const cfg = getEnvMegaConfig();
  const normalizedTarget = folderName.trim().toLowerCase();
  const isAllowlisted = cfg.approvedFolders.some(
    (allowed) => allowed.toLowerCase() === normalizedTarget
  );

  if (!isAllowlisted) {
    throw new Error(
      `Folder "${folderName}" is not listed in server MEGA_APPROVED_FOLDERS.`
    );
  }

  const storage = await getSharedCareerStorage(cfg);
  const targetFolder = (storage.root.children ?? []).find(
    (child) =>
      child.directory &&
      (child.name?.trim().toLowerCase() ?? "") === normalizedTarget
  );

  if (!targetFolder) {
    throw new Error(`Approved MEGA folder "${folderName}" was not found.`);
  }

  const results: ResolvedMegaNode[] = [];
  walkMegaTree(
    targetFolder,
    targetFolder.name?.trim() || folderName,
    {
      sourceType: "approved_account_folder",
      sourceKeyPrefix: `account-folder:${normalizedTarget}`,
      sourceShareUrl: null,
      sourceFolderName: targetFolder.name?.trim() || folderName,
      defaultCategory,
      isRootSingleFile: false,
    },
    results,
    0
  );

  return results;
}

export async function loadEnvConfiguredMegaNodes(
  bypassCache = false
): Promise<ResolvedMegaNode[]> {
  const cfg = getEnvMegaConfig();
  const now = Date.now();
  if (!bypassCache && envCache && envCache.expiresAt > now) {
    return envCache.items;
  }

  const items: ResolvedMegaNode[] = [];

  for (const url of cfg.sharedUrls) {
    try {
      const nodes = await readMegaSharedUrlReadOnly(url);
      items.push(...nodes);
    } catch {
      // Skip failing individual share URL without breaking others
    }
  }

  if (cfg.email && cfg.password && cfg.approvedFolders.length > 0) {
    for (const folder of cfg.approvedFolders) {
      try {
        const nodes = await readMegaApprovedAccountFolderReadOnly(folder);
        items.push(...nodes);
      } catch {
        // Skip failing individual folder
      }
    }
  }

  envCache = {
    expiresAt: now + cfg.ttlMinutes * 60 * 1000,
    items,
  };

  return items;
}

export async function getPublicDigitalLibraryCatalog(): Promise<{
  configured: boolean;
  items: PublicLibraryItem[];
  folders: string[];
  sourceMode: "supabase" | "mega_env" | "unconfigured";
}> {
  if (isSupabaseConfigured()) {
    const supabase = createPublicSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("mega_library_items")
        .select("*")
        .eq("is_published", true)
        .eq("is_approved_public", true)
        .order("folder_path", { ascending: true })
        .order("file_name", { ascending: true });

      if (!error && data && data.length > 0) {
        const items: PublicLibraryItem[] = (data as MegaLibraryItemRecord[]).map(
          (row) => {
            const category = row.override_category || row.category;
            return {
              id: row.id,
              fileName: row.file_name,
              folderPath: row.folder_path,
              fileExtension: row.file_extension,
              mimeType: row.mime_type,
              fileSize: Number(row.file_size) || 0,
              category,
              previewKind: getPreviewKind(row.mime_type, row.file_name),
              openInMegaUrl: row.open_in_mega_url,
              modifiedAt: row.mega_modified_at,
            };
          }
        );

        const folders = Array.from(
          new Set(items.map((item) => item.folderPath))
        ).sort();

        return {
          configured: true,
          items,
          folders,
          sourceMode: "supabase",
        };
      }
    }
  }

  if (isMegaServerEnvConfigured()) {
    const nodes = await loadEnvConfiguredMegaNodes(false);
    const items: PublicLibraryItem[] = nodes.map((node) => ({
      id: `env:${node.externalKey}`,
      fileName: node.fileName,
      folderPath: node.folderPath,
      fileExtension: node.fileExtension,
      mimeType: node.mimeType,
      fileSize: node.fileSize,
      category: node.category,
      previewKind: getPreviewKind(node.mimeType, node.fileName),
      openInMegaUrl: node.openInMegaUrl,
      modifiedAt: node.megaModifiedAt,
    }));

    const folders = Array.from(
      new Set(items.map((item) => item.folderPath))
    ).sort();

    return {
      configured: true,
      items,
      folders,
      sourceMode: "mega_env",
    };
  }

  return {
    configured: false,
    items: [],
    folders: [],
    sourceMode: "unconfigured",
  };
}

export interface ApprovedFileHandle {
  fileName: string;
  mimeType: string;
  fileSize: number;
  openStream: (range?: { start: number; end: number }) => Promise<{
    stream: ReadableStream<Uint8Array>;
    cleanup?: () => Promise<void>;
  }>;
}

function findNodeInTree(
  root: MegaFile,
  megaNodeId: string | null,
  fileName: string
): MegaFile | null {
  if (!root.directory) {
    if (!megaNodeId || String(root.nodeId || "") === megaNodeId) {
      return root;
    }
    if ((root.name?.trim() ?? "") === fileName) {
      return root;
    }
    return null;
  }

  for (const child of root.children ?? []) {
    if (!child.directory) {
      if (megaNodeId && String(child.nodeId || "") === megaNodeId) {
        return child;
      }
      if (!megaNodeId && (child.name?.trim() ?? "") === fileName) {
        return child;
      }
    } else {
      const nested = findNodeInTree(child, megaNodeId, fileName);
      if (nested) return nested;
    }
  }
  return null;
}

function nodeReadableToWebStream(
  nodeStream: NodeJS.ReadableStream,
  onDone?: () => void
): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      nodeStream.on("data", (chunk: Buffer | Uint8Array) => {
        controller.enqueue(new Uint8Array(chunk));
      });
      nodeStream.on("end", () => {
        controller.close();
        onDone?.();
      });
      nodeStream.on("error", (err) => {
        controller.error(err);
        onDone?.();
      });
    },
    cancel() {
      if (
        "destroy" in nodeStream &&
        typeof (nodeStream as { destroy?: () => void }).destroy === "function"
      ) {
        (nodeStream as { destroy: () => void }).destroy();
      }
      onDone?.();
    },
  });
}

export async function resolveApprovedFileForStreaming(
  itemId: string
): Promise<ApprovedFileHandle | null> {
  if (itemId.startsWith("env:")) {
    const key = itemId.slice(4);
    const nodes = await loadEnvConfiguredMegaNodes(false);
    const match = nodes.find((n) => n.externalKey === key);
    if (!match) return null;

    const cfg = getEnvMegaConfig();
    const cacheKey = match.megaNodeId || key;
    const diskMaxAgeMs = Math.max(cfg.ttlMinutes, 24 * 60) * 60 * 1000;

    return {
      fileName: match.fileName,
      mimeType: match.mimeType,
      fileSize: match.fileSize,
      openStream: async (range) => {
        const cached = assetBufferCache.get(cacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          const slice = range
            ? cached.data.subarray(range.start, range.end + 1)
            : cached.data;
          return { stream: nodeReadableToWebStream(Readable.from(slice)) };
        }

        const diskCached = await readApprovedAssetDiskCache(cacheKey, diskMaxAgeMs);
        if (diskCached && diskCached.length > 0) {
          assetBufferCache.set(cacheKey, {
            data: diskCached,
            expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
          });
          const slice = range
            ? diskCached.subarray(range.start, range.end + 1)
            : diskCached;
          return { stream: nodeReadableToWebStream(Readable.from(slice)) };
        }

        if (match.sourceType === "shared_url" && match.sourceShareUrl) {
          const root = MegaFile.fromURL(match.sourceShareUrl);
          await root.loadAttributes();
          const target = findNodeInTree(root, match.megaNodeId, match.fileName);
          if (!target || target.directory) {
            throw new Error("Approved archive file could not be located.");
          }
          if (!range && match.fileSize > 0 && match.fileSize <= MAX_IN_MEMORY_ASSET_BYTES) {
            const fullBuf = await target.downloadBuffer({});
            assetBufferCache.set(cacheKey, {
              data: fullBuf,
              expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
            });
            await writeApprovedAssetDiskCache(cacheKey, fullBuf);
            return { stream: nodeReadableToWebStream(Readable.from(fullBuf)) };
          }
          const readable = target.download(range ? { start: range.start, end: range.end } : {});
          return { stream: nodeReadableToWebStream(readable) };
        }

        if (match.sourceType === "approved_account_folder" && match.sourceFolderName) {
          if (!cfg.email || !cfg.password) {
            throw new Error("Document storage credentials unavailable.");
          }
          const storage = await getSharedCareerStorage(cfg);
          const folder = (storage.root.children ?? []).find(
            (c) =>
              c.directory &&
              (c.name?.trim().toLowerCase() ?? "") ===
                match.sourceFolderName!.toLowerCase()
          );
          if (!folder) {
            throw new Error("Approved archive folder not found.");
          }
          const target = findNodeInTree(folder, match.megaNodeId, match.fileName);
          if (!target || target.directory) {
            throw new Error("Approved archive file not found.");
          }
          if (!range && match.fileSize > 0 && match.fileSize <= MAX_IN_MEMORY_ASSET_BYTES) {
            const fullBuf = await target.downloadBuffer({});
            assetBufferCache.set(cacheKey, {
              data: fullBuf,
              expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
            });
            await writeApprovedAssetDiskCache(cacheKey, fullBuf);
            return { stream: nodeReadableToWebStream(Readable.from(fullBuf)) };
          }
          const readable = target.download(range ? { start: range.start, end: range.end } : {});
          return { stream: nodeReadableToWebStream(readable) };
        }

        throw new Error("Unsupported document source.");
      },
    };
  }

  // Supabase-backed curated catalog lookup (strictly approved & published only)
  if (!isSupabaseConfigured()) return null;
  const serviceClient = createServiceSupabaseClient();
  const publicClient = createPublicSupabaseClient();
  const reader = serviceClient ?? publicClient;
  if (!reader) return null;

  const { data: itemRow, error: itemErr } = await reader
    .from("mega_library_items")
    .select("*")
    .eq("id", itemId)
    .eq("is_published", true)
    .eq("is_approved_public", true)
    .maybeSingle();

  if (itemErr || !itemRow) return null;
  const item = itemRow as MegaLibraryItemRecord;

  // Need service client to read mega_library_sources (blocked by RLS for anon!)
  if (!serviceClient || !item.source_id) {
    if (item.open_in_mega_url && isValidMegaShareUrl(item.open_in_mega_url)) {
      return {
        fileName: item.file_name,
        mimeType: item.mime_type,
        fileSize: Number(item.file_size) || 0,
        openStream: async (range) => {
          const file = MegaFile.fromURL(item.open_in_mega_url!);
          await file.loadAttributes();
          const readable = file.download(range ? { start: range.start, end: range.end } : {});
          return { stream: nodeReadableToWebStream(readable) };
        },
      };
    }
    return null;
  }

  const { data: sourceRow } = await serviceClient
    .from("mega_library_sources")
    .select("*")
    .eq("id", item.source_id)
    .eq("is_published", true)
    .eq("is_approved_public", true)
    .maybeSingle();

  if (!sourceRow) return null;
  const source = sourceRow as MegaLibrarySourceRecord;

  return {
    fileName: item.file_name,
    mimeType: item.mime_type,
    fileSize: Number(item.file_size) || 0,
    openStream: async (range) => {
      if (source.source_type === "shared_url" && source.mega_url) {
        const root = MegaFile.fromURL(source.mega_url);
        await root.loadAttributes();
        const target = findNodeInTree(root, item.mega_node_id, item.file_name);
        if (!target || target.directory) {
          throw new Error("Approved MEGA file not found in shared source.");
        }
        const readable = target.download(range ? { start: range.start, end: range.end } : {});
        return { stream: nodeReadableToWebStream(readable) };
      }

      if (source.source_type === "approved_account_folder" && source.folder_name) {
        const cfg = getEnvMegaConfig();
        if (!cfg.email || !cfg.password) {
          throw new Error("Document storage credentials unavailable.");
        }
        const storage = await getSharedCareerStorage(cfg);
        const folder = (storage.root.children ?? []).find(
          (c) =>
            c.directory &&
            (c.name?.trim().toLowerCase() ?? "") ===
              source.folder_name!.trim().toLowerCase()
        );
        if (!folder) {
          throw new Error("Approved archive folder not found.");
        }
        const target = findNodeInTree(folder, item.mega_node_id, item.file_name);
        if (!target || target.directory) {
          throw new Error("Approved archive file not found.");
        }
        const cacheKey = item.mega_node_id || makeExternalKey(item.id);
        const diskMaxAgeMs = Math.max(cfg.ttlMinutes, 24 * 60) * 60 * 1000;
        const memCached = assetBufferCache.get(cacheKey);
        if (memCached && memCached.expiresAt > Date.now()) {
          const slice = range
            ? memCached.data.subarray(range.start, range.end + 1)
            : memCached.data;
          return { stream: nodeReadableToWebStream(Readable.from(slice)) };
        }
        const diskCached = await readApprovedAssetDiskCache(cacheKey, diskMaxAgeMs);
        if (diskCached && diskCached.length > 0) {
          assetBufferCache.set(cacheKey, {
            data: diskCached,
            expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
          });
          const slice = range
            ? diskCached.subarray(range.start, range.end + 1)
            : diskCached;
          return { stream: nodeReadableToWebStream(Readable.from(slice)) };
        }
        if (!range && Number(item.file_size) > 0 && Number(item.file_size) <= MAX_IN_MEMORY_ASSET_BYTES) {
          const fullBuf = await target.downloadBuffer({});
          assetBufferCache.set(cacheKey, {
            data: fullBuf,
            expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
          });
          await writeApprovedAssetDiskCache(cacheKey, fullBuf);
          return { stream: nodeReadableToWebStream(Readable.from(fullBuf)) };
        }
        const readable = target.download(range ? { start: range.start, end: range.end } : {});
        return {
          stream: nodeReadableToWebStream(readable),
        };
      }

      throw new Error("Unsupported MEGA source type.");
    },
  };
}

export function isMegaAccountConfiguredForAllowlist(): boolean {
  const cfg = getEnvMegaConfig();
  return Boolean(cfg.email && cfg.password);
}

export function clearMegaCacheForTests() {
  envCache = null;
  assetBufferCache.clear();
  if (globalForMega.__portfolioMegaSession) {
    void globalForMega.__portfolioMegaSession.promise
      .then((s) => s.close().catch(() => {}))
      .catch(() => {});
    globalForMega.__portfolioMegaSession = null;
  }
}

async function connectCareerStorageOnce(
  cfg: EnvMegaConfig,
  timeoutMs: number
): Promise<MegaStorage> {
  const storage = new MegaStorage({
    email: cfg.email!,
    password: cfg.password!,
    secondFactorCode: cfg.secondFactorCode,
    autologin: true,
    autoload: true,
    keepalive: false,
  });

  try {
    return await Promise.race([
      storage.ready.then(() => storage),
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Timed out connecting to document storage.")),
          timeoutMs
        )
      ),
    ]);
  } catch (err) {
    void storage.close().catch(() => {});
    throw err;
  }
}

async function getSharedCareerStorage(cfg: EnvMegaConfig): Promise<MegaStorage> {
  const key = `${cfg.email || ""}:${cfg.secondFactorCode || ""}`;
  const now = Date.now();
  const existing = globalForMega.__portfolioMegaSession;
  if (existing && existing.key === key && existing.expiresAt > now) {
    return existing.promise;
  }

  if (existing) {
    void existing.promise.then((s) => s.close().catch(() => {})).catch(() => {});
    globalForMega.__portfolioMegaSession = null;
  }

  const ttlMs = Math.max(cfg.ttlMinutes, 15) * 60 * 1000;
  const promise = connectCareerStorageOnce(cfg, 95_000).catch((err) => {
    if (globalForMega.__portfolioMegaSession?.promise === promise) {
      globalForMega.__portfolioMegaSession = null;
    }
    throw err;
  });

  globalForMega.__portfolioMegaSession = {
    key,
    promise,
    expiresAt: now + ttlMs,
  };

  return promise;
}

function getCareerDiskCacheDirs(): string[] {
  const baseDir =
    process.env.PORTFOLIO_LOCAL_DATA_DIR?.trim() ||
    path.join(/*turbopackIgnore: true*/ process.cwd(), ".portfolio-data");
  return [
    path.join(/*turbopackIgnore: true*/ baseDir, "mega-cache"),
    path.join(/*turbopackIgnore: true*/ os.tmpdir(), "nexus-mega-cache"),
  ];
}

async function readApprovedAssetDiskCache(
  nodeId: string,
  maxAgeMs: number
): Promise<Buffer | null> {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(nodeId)) return null;
  for (const dir of getCareerDiskCacheDirs()) {
    try {
      const filePath = path.join(/*turbopackIgnore: true*/ dir, `${nodeId}.bin`);
      const stat = await fs.stat(/*turbopackIgnore: true*/ filePath);
      if (Date.now() - stat.mtimeMs > maxAgeMs) continue;
      return await fs.readFile(/*turbopackIgnore: true*/ filePath);
    } catch {
      // Try next cache directory
    }
  }
  return null;
}

async function writeApprovedAssetDiskCache(
  nodeId: string,
  data: Buffer
): Promise<void> {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(nodeId)) return;
  for (const dir of getCareerDiskCacheDirs()) {
    try {
      await fs.mkdir(/*turbopackIgnore: true*/ dir, { recursive: true });
      await fs.writeFile(/*turbopackIgnore: true*/ path.join(dir, `${nodeId}.bin`), data);
      return;
    } catch {
      // Fall back to os.tmpdir() on read-only serverless filesystems
    }
  }
}

function locateApprovedNodeInStorage(
  storage: MegaStorage,
  entry: NonNullable<ReturnType<typeof getApprovedMegaCareerAsset>>
): MegaFile | null {
  if (entry.folderHint) {
    const folder = (storage.root.children ?? []).find(
      (c) =>
        c.directory &&
        (c.name?.trim().toLowerCase() ?? "") ===
          entry.folderHint.trim().toLowerCase()
    );
    if (folder) {
      return findNodeInTree(folder, entry.nodeId, entry.fileName);
    }
    return null;
  }

  return (
    (storage.root.children ?? []).find(
      (c) => !c.directory && String(c.nodeId || "") === entry.nodeId
    ) ?? null
  );
}

/**
 * Strictly resolve a mapped certificate, internship document, or resume by its
 * explicitly allowlisted MEGA nodeId. Private folders (e.g. "My Details") are
 * unreachable because any unmapped nodeId returns null immediately.
 */
export async function resolveApprovedCareerAssetByNodeId(
  nodeId: string
): Promise<ApprovedFileHandle | null> {
  const entry = getApprovedMegaCareerAsset(nodeId);
  if (!entry) return null;

  const cfg = getEnvMegaConfig();
  if (!cfg.email || !cfg.password) {
    return null;
  }

  const cached = assetBufferCache.get(entry.nodeId);
  if (cached && cached.expiresAt > Date.now()) {
    const buf = cached.data;
    return {
      fileName: entry.fileName,
      mimeType: entry.mimeType,
      fileSize: buf.length,
      openStream: async (range) => {
        const slice = range ? buf.subarray(range.start, range.end + 1) : buf;
        return { stream: nodeReadableToWebStream(Readable.from(slice)) };
      },
    };
  }

  const diskMaxAgeMs = Math.max(cfg.ttlMinutes, 24 * 60) * 60 * 1000;
  const diskCached = await readApprovedAssetDiskCache(entry.nodeId, diskMaxAgeMs);
  if (diskCached && diskCached.length > 0) {
    assetBufferCache.set(entry.nodeId, {
      data: diskCached,
      expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
    });
    return {
      fileName: entry.fileName,
      mimeType: entry.mimeType,
      fileSize: diskCached.length,
      openStream: async (range) => {
        const slice = range
          ? diskCached.subarray(range.start, range.end + 1)
          : diskCached;
        return { stream: nodeReadableToWebStream(Readable.from(slice)) };
      },
    };
  }

  let storage = await getSharedCareerStorage(cfg);
  const target = locateApprovedNodeInStorage(storage, entry);

  if (!target || target.directory) {
    return null;
  }

  const fileSize =
    typeof target.size === "number" && target.size > 0 ? target.size : 0;

  return {
    fileName: entry.fileName,
    mimeType: entry.mimeType || inferMimeType(entry.fileName),
    fileSize,
    openStream: async (range) => {
      const currentCached = assetBufferCache.get(entry.nodeId);
      if (currentCached && currentCached.expiresAt > Date.now()) {
        const slice = range
          ? currentCached.data.subarray(range.start, range.end + 1)
          : currentCached.data;
        return { stream: nodeReadableToWebStream(Readable.from(slice)) };
      }

      if (!range && fileSize > 0 && fileSize <= MAX_IN_MEMORY_ASSET_BYTES) {
        try {
          const fullBuf = await target!.downloadBuffer({});
          assetBufferCache.set(entry.nodeId, {
            data: fullBuf,
            expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
          });
          await writeApprovedAssetDiskCache(entry.nodeId, fullBuf);
          return { stream: nodeReadableToWebStream(Readable.from(fullBuf)) };
        } catch {
          // Reset shared session once and retry fresh download if session went stale
          if (globalForMega.__portfolioMegaSession) {
            void globalForMega.__portfolioMegaSession.promise
              .then((s) => s.close().catch(() => {}))
              .catch(() => {});
            globalForMega.__portfolioMegaSession = null;
          }
          storage = await getSharedCareerStorage(cfg);
          const refreshed = locateApprovedNodeInStorage(storage, entry);
          if (!refreshed || refreshed.directory) {
            throw new Error("Approved asset could not be located after session reset.");
          }
          const fullBuf = await refreshed.downloadBuffer({});
          assetBufferCache.set(entry.nodeId, {
            data: fullBuf,
            expiresAt: Date.now() + cfg.ttlMinutes * 60 * 1000,
          });
          await writeApprovedAssetDiskCache(entry.nodeId, fullBuf);
          return { stream: nodeReadableToWebStream(Readable.from(fullBuf)) };
        }
      }

      const readable = target!.download(
        range ? { start: range.start, end: range.end } : {}
      );
      return {
        stream: nodeReadableToWebStream(readable),
      };
    },
  };
}
