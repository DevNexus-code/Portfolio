import { type NextRequest } from "next/server";
import {
  MAX_PREVIEW_BUFFER_BYTES,
  type ApprovedFileHandle,
} from "@/lib/mega";

function sanitizeDispositionFilename(name: string): string {
  return name.replace(/["\\\r\n]/g, "_").slice(0, 140) || "file";
}

function parseByteRange(
  rangeHeader: string | null,
  totalSize: number
): { start: number; end: number } | null {
  if (!rangeHeader || totalSize <= 0) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;

  const rawStart = match[1];
  const rawEnd = match[2];

  let start = rawStart ? Number.parseInt(rawStart, 10) : 0;
  let end = rawEnd ? Number.parseInt(rawEnd, 10) : totalSize - 1;

  if (!rawStart && rawEnd) {
    const suffixLen = Number.parseInt(rawEnd, 10);
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) return null;
    start = Math.max(0, totalSize - suffixLen);
    end = totalSize - 1;
  }

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end >= totalSize ||
    start > end
  ) {
    return null;
  }

  return { start, end };
}

export async function serveApprovedMegaFileResponse(
  request: NextRequest,
  handle: ApprovedFileHandle,
  mode: "preview" | "download"
): Promise<Response> {
  const totalSize = handle.fileSize;
  const rangeHeader = request.headers.get("range");
  const parsedRange = parseByteRange(rangeHeader, totalSize);

  if (rangeHeader && !parsedRange && totalSize > 0) {
    return new Response("Requested range not satisfiable.", {
      status: 416,
      headers: { "Content-Range": `bytes */${totalSize}` },
    });
  }

  if (
    mode === "preview" &&
    !parsedRange &&
    totalSize > MAX_PREVIEW_BUFFER_BYTES &&
    !handle.mimeType.startsWith("video/") &&
    !handle.mimeType.startsWith("audio/")
  ) {
    return new Response(
      "File exceeds 25 MB inline preview limit. Use Download instead.",
      { status: 413 }
    );
  }

  const { stream } = await handle.openStream(parsedRange ?? undefined);
  const safeName = sanitizeDispositionFilename(handle.fileName);
  const disposition =
    mode === "download"
      ? `attachment; filename="${safeName}"`
      : `inline; filename="${safeName}"`;

  const isPdf = handle.mimeType === "application/pdf";
  const headers: Record<string, string> = {
    "Content-Type": handle.mimeType || "application/octet-stream",
    "Content-Disposition": disposition,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    // Keep sandbox CSP for arbitrary text/images while allowing same-origin iframe PDF previews
    "Content-Security-Policy": isPdf
      ? "frame-ancestors 'self'"
      : "sandbox; frame-ancestors 'self'",
    "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
  };

  if (parsedRange) {
    const chunkLength = parsedRange.end - parsedRange.start + 1;
    headers["Content-Length"] = String(chunkLength);
    headers["Content-Range"] =
      `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`;
    return new Response(stream, { status: 206, headers });
  }

  if (totalSize > 0) {
    headers["Content-Length"] = String(totalSize);
  }

  return new Response(stream, { status: 200, headers });
}
