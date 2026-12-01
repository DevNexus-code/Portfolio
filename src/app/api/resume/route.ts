import { type NextRequest, NextResponse, connection } from "next/server";
import { parseDocxResumeBlocks } from "@/lib/docx-preview";
import { resolveApprovedCareerAssetByNodeId } from "@/lib/mega";
import { serveApprovedMegaFileResponse } from "@/lib/mega-http";
import { MEGA_RESUME_ASSET } from "@/lib/mega-portfolio-map";

const MAX_DOCX_PREVIEW_BYTES = 10 * 1024 * 1024;

async function readWebStreamToBuffer(
  stream: ReadableStream<Uint8Array>,
  maxBytes: number
): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("Resume exceeds inline preview size limit.");
    }
    chunks.push(Buffer.from(value));
  }

  return Buffer.concat(chunks, total);
}

export async function GET(request: NextRequest) {
  await connection();
  const isPreview = request.nextUrl.searchParams.get("mode") === "preview";

  try {
    const handle = await resolveApprovedCareerAssetByNodeId(
      MEGA_RESUME_ASSET.nodeId
    );
    if (!handle) {
      if (isPreview) {
        return NextResponse.json(
          { error: "Resume source is not configured on the server." },
          { status: 404 }
        );
      }
      return new Response("Resume source is not configured on the server.", {
        status: 404,
      });
    }

    if (!isPreview) {
      return await serveApprovedMegaFileResponse(request, handle, "download");
    }

    const isPdf =
      handle.mimeType === "application/pdf" ||
      handle.fileName.toLowerCase().endsWith(".pdf");
    if (isPdf) {
      return await serveApprovedMegaFileResponse(request, handle, "preview");
    }

    if (handle.fileName.toLowerCase().endsWith(".docx")) {
      const { stream } = await handle.openStream();
      const buffer = await readWebStreamToBuffer(stream, MAX_DOCX_PREVIEW_BYTES);
      const blocks = parseDocxResumeBlocks(buffer);

      return NextResponse.json(
        {
          kind: "docx",
          fileName: handle.fileName,
          fileSize: handle.fileSize || buffer.length,
          blocks,
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, max-age=300",
            "X-Content-Type-Options": "nosniff",
          },
        }
      );
    }

    return await serveApprovedMegaFileResponse(request, handle, "preview");
  } catch (err) {
    console.error("[api/resume] error:", err instanceof Error ? err.message : err);
    if (isPreview) {
      return NextResponse.json(
        { error: "Unable to load resume preview right now." },
        { status: 502 }
      );
    }
    return new Response("Unable to download resume right now.", {
      status: 502,
    });
  }
}
