import { type NextRequest } from "next/server";
import { readLocalUploadedMedia } from "@/lib/local-portfolio-store";

export async function GET(request: NextRequest) {
  const relPath = request.nextUrl.searchParams.get("path")?.trim();
  if (!relPath) {
    return new Response("Missing media path.", { status: 400 });
  }

  const asset = await readLocalUploadedMedia(relPath);
  if (!asset) {
    return new Response("Media not found.", { status: 404 });
  }

  return new Response(new Uint8Array(asset.bytes), {
    status: 200,
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(asset.bytes.length),
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
