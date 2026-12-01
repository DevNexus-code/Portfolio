import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import { readLocalStore, updateLocalStore } from "@/lib/local-portfolio-store";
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

  let sourceList: MegaLibrarySourceRecord[] = [];
  let existingItems: Array<{
    external_key: string;
    override_category: MegaLibrarySourceRecord["default_category"];
    is_approved_public: boolean;
    is_published: boolean;
  }> = [];

  if (auth.supabase) {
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
    sourceList = (sources ?? []) as MegaLibrarySourceRecord[];

    const { data: dbExisting } = await auth.supabase
      .from("mega_library_items")
      .select(
        "external_key, override_category, is_approved_public, is_published"
      );
    existingItems = dbExisting ?? [];
  } else {
    const localState = await readLocalStore();
    sourceList = localState.megaSources.filter(
      (s) => s.is_published && (!body.sourceId || s.id === body.sourceId)
    );
    existingItems = localState.megaItems;
  }

  if (sourceList.length === 0) {
    return NextResponse.json(
      { error: "No active MEGA library sources configured to sync." },
      { status: 400 }
    );
  }

  const existingMap = new Map(
    existingItems.map((row) => [row.external_key, row])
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

        if (auth.supabase) {
          const { error: upsertErr } = await auth.supabase
            .from("mega_library_items")
            .upsert(upsertRows, { onConflict: "external_key" });

          if (upsertErr) {
            errors.push(`${source.label}: ${upsertErr.message}`);
            continue;
          }
        } else {
          await updateLocalStore((state) => {
            const existingIds = new Map(
              state.megaItems.map((i) => [i.external_key, i.id])
            );
            const merged = new Map(
              state.megaItems.map((i) => [i.external_key, i])
            );
            for (const row of upsertRows) {
              merged.set(row.external_key, {
                ...row,
                id: existingIds.get(row.external_key) ?? randomUUID(),
              });
            }
            state.megaItems = Array.from(merged.values());
          });
        }
        totalSynced += upsertRows.length;
      }

      if (auth.supabase) {
        await auth.supabase
          .from("mega_library_sources")
          .update({ last_synced_at: new Date().toISOString() })
          .eq("id", source.id);
      } else {
        await updateLocalStore((state) => {
          state.megaSources = state.megaSources.map((s) =>
            s.id === source.id
              ? { ...s, last_synced_at: new Date().toISOString() }
              : s
          );
        });
      }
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
  revalidatePath("/control-room");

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
