import { type NextRequest, connection } from "next/server";
import { resolveApprovedFileForStreaming } from "@/lib/mega";
import { serveApprovedMegaFileResponse } from "@/lib/mega-http";

export async function GET(request: NextRequest) {
  await connection();
  const { searchParams } = request.nextUrl;
  const itemId = searchParams.get("id")?.trim();
  const mode = searchParams.get("mode") === "download" ? "download" : "preview";

  if (!itemId || itemId.length > 120) {
    return new Response("Missing or invalid file identifier.", { status: 400 });
  }

  try {
    const handle = await resolveApprovedFileForStreaming(itemId);
    if (!handle) {
      return new Response("File not found or not approved for public access.", {
        status: 404,
      });
    }

    return await serveApprovedMegaFileResponse(request, handle, mode);
  } catch {
    return new Response("Unable to stream file from MEGA Cloud right now.", {
      status: 502,
    });
  }
}
