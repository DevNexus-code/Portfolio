import { type NextRequest, connection } from "next/server";
import { resolveApprovedCareerAssetByNodeId } from "@/lib/mega";
import { serveApprovedMegaFileResponse } from "@/lib/mega-http";

export async function GET(request: NextRequest) {
  await connection();
  const { searchParams } = request.nextUrl;
  const nodeId = searchParams.get("nodeId")?.trim();
  const mode = searchParams.get("mode") === "download" ? "download" : "preview";

  if (!nodeId || !/^[A-Za-z0-9_-]{4,32}$/.test(nodeId)) {
    return new Response("Invalid or missing asset identifier.", { status: 400 });
  }

  try {
    const handle = await resolveApprovedCareerAssetByNodeId(nodeId);
    if (!handle) {
      return new Response(
        "Requested document is not approved for public access.",
        { status: 404 }
      );
    }

    return await serveApprovedMegaFileResponse(request, handle, mode);
  } catch (err) {
    console.error("[api/mega-asset] error:", err instanceof Error ? err.message : err);
    return new Response("Unable to retrieve document right now.", {
      status: 502,
    });
  }
}
