import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const CANDIDATE_FILES = [
  "hero-portrait-foreground.png",
  "hero-avatar.jpg",
  "portrait-cutout.png",
  "portrait-placeholder.webp",
  "portrait-placeholder.png",
  "portrait-placeholder.jpeg",
  "portrait-placeholder.jpg",
  "portrait-placeholder.svg",
];

function detectContentType(bytes: Buffer): string {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  const head = bytes.subarray(0, 256).toString("utf8").trimStart().toLowerCase();
  if (head.startsWith("<svg") || head.startsWith("<?xml")) {
    return "image/svg+xml";
  }
  return "application/octet-stream";
}

export async function GET() {
  const imagesDir = path.join(process.cwd(), "public", "images");

  for (const filename of CANDIDATE_FILES) {
    const filePath = path.join(imagesDir, filename);
    if (!existsSync(filePath)) continue;

    const bytes = readFileSync(filePath);
    const contentType = detectContentType(bytes);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return new Response("Portrait placeholder not found", { status: 404 });
}
