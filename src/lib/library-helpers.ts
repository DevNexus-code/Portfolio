import type {
  DigitalLibraryCategory,
  LibraryPreviewKind,
} from "@/types/portfolio";

export const LIBRARY_CATEGORIES: DigitalLibraryCategory[] = [
  "Documents",
  "Certificates",
  "Projects",
  "Images",
  "Videos",
  "Other Files",
];

const MIME_MAP: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json; charset=utf-8",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  rtf: "application/rtf",
  odt: "application/vnd.oasis.opendocument.text",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
  mkv: "video/x-matroska",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  zip: "application/zip",
  tar: "application/x-tar",
  gz: "application/gzip",
  "7z": "application/x-7z-compressed",
  rar: "application/vnd.rar",
  py: "text/x-python; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  ts: "text/typescript; charset=utf-8",
  tsx: "text/typescript; charset=utf-8",
  jsx: "text/javascript; charset=utf-8",
  html: "text/html; charset=utf-8",
  css: "text/css; charset=utf-8",
  sql: "application/sql; charset=utf-8",
  yml: "text/yaml; charset=utf-8",
  yaml: "text/yaml; charset=utf-8",
};

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "avif", "bmp"]);
const VIDEO_EXTS = new Set(["mp4", "webm", "mov", "m4v", "mkv"]);
const AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "m4a"]);
const DOCUMENT_EXTS = new Set([
  "pdf",
  "doc",
  "docx",
  "txt",
  "md",
  "rtf",
  "odt",
  "csv",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
]);
const PROJECT_EXTS = new Set([
  "zip",
  "tar",
  "gz",
  "7z",
  "rar",
  "py",
  "js",
  "ts",
  "tsx",
  "jsx",
  "html",
  "css",
  "json",
  "sql",
  "yml",
  "yaml",
  "ipynb",
]);
const TEXT_PREVIEW_EXTS = new Set([
  "txt",
  "md",
  "csv",
  "json",
  "py",
  "js",
  "ts",
  "tsx",
  "jsx",
  "css",
  "sql",
  "yml",
  "yaml",
]);

export function getFileExtension(fileName: string): string {
  const leaf = fileName.trim().split(/[\\/]/).pop() ?? "";
  const idx = leaf.lastIndexOf(".");
  if (idx <= 0 || idx === leaf.length - 1) return "";
  return leaf.slice(idx + 1).toLowerCase();
}

export function inferMimeType(fileName: string): string {
  const ext = getFileExtension(fileName);
  return MIME_MAP[ext] ?? "application/octet-stream";
}

export function classifyMegaFileCategory(
  fileName: string,
  folderPath: string,
  defaultCategory?: DigitalLibraryCategory | null
): DigitalLibraryCategory {
  if (defaultCategory) return defaultCategory;

  const ext = getFileExtension(fileName);
  const haystack = `${folderPath} ${fileName}`.toLowerCase();

  if (
    haystack.includes("certificate") ||
    haystack.includes("certificates") ||
    haystack.includes("credential") ||
    haystack.includes("diploma")
  ) {
    return "Certificates";
  }

  if (IMAGE_EXTS.has(ext)) return "Images";
  if (VIDEO_EXTS.has(ext)) return "Videos";

  if (
    haystack.includes("project") ||
    haystack.includes("source") ||
    haystack.includes("code") ||
    PROJECT_EXTS.has(ext)
  ) {
    return "Projects";
  }

  if (DOCUMENT_EXTS.has(ext)) return "Documents";

  return "Other Files";
}

export function getPreviewKind(
  mimeType: string,
  fileName: string
): LibraryPreviewKind {
  const ext = getFileExtension(fileName);
  const lowerMime = mimeType.toLowerCase();

  if (IMAGE_EXTS.has(ext) || (lowerMime.startsWith("image/") && ext !== "svg")) {
    return "image";
  }
  if (ext === "pdf" || lowerMime === "application/pdf") {
    return "pdf";
  }
  if (VIDEO_EXTS.has(ext) || lowerMime.startsWith("video/")) {
    return "video";
  }
  if (AUDIO_EXTS.has(ext) || lowerMime.startsWith("audio/")) {
    return "audio";
  }
  if (TEXT_PREVIEW_EXTS.has(ext)) {
    return "text";
  }
  return "none";
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const exponent = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  );
  const value = bytes / 1024 ** exponent;
  const formatted = value >= 10 || exponent === 0 ? value.toFixed(0) : value.toFixed(1);
  return `${formatted} ${units[exponent]}`;
}

const KNOWN_FILE_EXTENSION_RE =
  /\.(pdf|jpe?g|png|webp|gif|avif|svg|bmp|docx?|xlsx?|pptx?|rtf|odt|txt|md|csv|json|zip|tar|gz|7z|rar|mp4|webm|mov|m4v|mkv|mp3|wav|ogg|m4a|py|[jt]sx?|html|css|sql|ya?ml)$/i;

const BRACKETED_FORMAT_TAG_RE =
  /\s*[\(\[]\s*(?:pdf|jpe?g|png|webp|gif|avif|docx?|xlsx?|pptx?|image|document|file)\s*[\)\]]/gi;

const TRAILING_FORMAT_WORD_RE =
  /(?:\s*[-–—:|/]?\s*\b(?:pdf|jpe?g|png|webp|gif|avif|bmp|docx?|xlsx?|pptx?|rtf|odt|image|document|file)\b\s*)+$/i;

/**
 * Normalizes filenames and document labels for public portfolio presentation:
 * strips file extensions and trailing/bracketed technical words such as PDF, JPG,
 * PNG, DOC, DOCX, Document, or Image without mutating stored source filenames.
 */
export function cleanDocumentTitle(
  rawName: string | null | undefined,
  fallback = "Untitled"
): string {
  if (!rawName) return fallback;

  let value = rawName.trim();
  if (!value) return fallback;

  // Strip directory prefixes only when input actually looks like a file path,
  // avoiding truncation of legitimate display titles containing "/" like "(60 Days / 120 Hours)" or "WL/INT/AGR/2026".
  const looksLikeFilePath =
    KNOWN_FILE_EXTENSION_RE.test(value) &&
    !value.includes(" / ") &&
    !/\([^)]*\/[^)]*\)/.test(value);
  if (looksLikeFilePath) {
    value = value.split(/[\\/]/).pop() ?? value;
  }

  while (KNOWN_FILE_EXTENSION_RE.test(value)) {
    value = value.replace(KNOWN_FILE_EXTENSION_RE, "");
  }

  value = value
    .replace(/_/g, " ")
    .replace(BRACKETED_FORMAT_TAG_RE, "")
    .replace(/\s+/g, " ")
    .trim();

  // Strip redundant format labels only when trailing (e.g. "Google Resume Document" -> "Google Resume"),
  // preserving legitimate mid-title phrasing like "MongoDB and the Document Model".
  let prev = "";
  while (value && value !== prev) {
    prev = value;
    value = value.replace(TRAILING_FORMAT_WORD_RE, "").trim();
    value = value.replace(/[-–—:|/]+$/, "").trim();
  }

  return value || fallback;
}
