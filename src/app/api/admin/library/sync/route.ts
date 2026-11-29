import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import {
  clearMegaCacheForTests,
  readMegaApprovedAccountFolderReadOnly,
  readMegaSharedUrlReadOnly,
} from "@/lib/mega";
import type { MegaLibrarySourceRecord } from "@/types/portfolio";

export async function POST(request: NextRequest) {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { sourceId?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  let query = auth.supabase
    .from("mega_library_sources")
    .select("*")
    .eq("is_published", true);

  if (body.sourceId) {
    query = query.eq("id", body.sourceId);
  }

  const { data: sources, error: sourceErr } = await query;
  if (sourceErr) {
    return NextResponse.json(
      { error: `Failed to read MEGA sources: ${sourceErr.message}` },
      { status: 500 }
    );
  }

  const sourceList = (sources ?? []) as MegaLibrarySourceRecord[];
  if (sourceList.length === 0) {
    return NextResponse.json(
      { error: "No active MEGA library sources configured to sync." },
      { status: 400 }
    );
  }

  const { data: existingItems } = await auth.supabase
    .from("mega_library_items")
    .select("external_key, override_category, is_approved_public, is_published");

  const existingMap = new Map(
    (existingItems ?? []).map((row) => [row.external_key, row])
  );

  let totalSynced = 0;
  const errors: string[] = [];

  for (const source of sourceList) {
    try {
      const resolvedNodes =
        source.source_type === "shared_url" && source.mega_url
          ? await readMegaSharedUrlReadOnly(
              source.mega_url,
              source.default_category
            )
          : source.source_type === "approved_account_folder" &&
              source.folder_name
            ? await readMegaApprovedAccountFolderReadOnly(
                source.folder_name,
                source.default_category
              )
            : [];

      if (resolvedNodes.length > 0) {
        const upsertRows = resolvedNodes.map((node) => {
          const existing = existingMap.get(node.externalKey);
          return {
            source_id: source.id,
            external_key: node.externalKey,
            mega_node_id: node.megaNodeId,
            file_name: node.fileName,
            folder_path: node.folderPath,
            file_extension: node.fileExtension,
            mime_type: node.mimeType,
            file_size: node.fileSize,
            category: node.category,
            override_category: existing?.override_category ?? null,
            open_in_mega_url: node.openInMegaUrl,
            mega_modified_at: node.megaModifiedAt,
            is_approved_public:
              existing?.is_approved_public ?? source.is_approved_public,
            is_published: existing?.is_published ?? true,
            synced_at: new Date().toISOString(),
          };
        });

        const { error: upsertErr } = await auth.supabase
          .from("mega_library_items")
          .upsert(upsertRows, { onConflict: "external_key" });

        if (upsertErr) {
          errors.push(`${source.label}: ${upsertErr.message}`);
          continue;
        }
        totalSynced += upsertRows.length;
      }

      await auth.supabase
        .from("mega_library_sources")
        .update({ last_synced_at: new Date().toISOString() })
        .eq("id", source.id);
    } catch (err) {
      errors.push(
        `${source.label}: ${
          err instanceof Error ? err.message : "Sync failed."
        }`
      );
    }
  }

  clearMegaCacheForTests();
  revalidateTag("portfolio", "max");
  revalidatePath("/");
  revalidatePath("/admin");

  if (totalSynced === 0 && errors.length > 0) {
    return NextResponse.json(
      { error: errors.join(" | "), syncedCount: 0 },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    syncedCount: totalSynced,
    warnings: errors,
  });
}
