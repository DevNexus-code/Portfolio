import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
import { fetchGitHubPublicData, isValidGitHubUsername } from "@/lib/github";
import { readLocalStore, updateLocalStore } from "@/lib/local-portfolio-store";

export async function POST(request: NextRequest) {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: { username?: string; markOwnershipVerified?: boolean } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const localSnapshot = auth.supabase ? null : await readLocalStore();
  const profileRow = auth.supabase
    ? (
        await auth.supabase
          .from("profiles")
          .select("id, github_username, github_verified")
          .eq("slug", "primary")
          .maybeSingle()
      ).data
    : localSnapshot?.profile;

  const username =
    body.username?.trim() || profileRow?.github_username?.trim() || "";

  if (!username || !isValidGitHubUsername(username)) {
    return NextResponse.json(
      { error: "Please provide a valid GitHub username before syncing." },
      { status: 400 }
    );
  }

  const result = await fetchGitHubPublicData(username, 30, true);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status: result.status }
    );
  }

  const ownershipVerified =
    typeof body.markOwnershipVerified === "boolean"
      ? body.markOwnershipVerified
      : Boolean(profileRow?.github_verified);

  // Fetch existing overrides so manual descriptions and visibility flags are preserved
  const existingRows = auth.supabase
    ? (
        await auth.supabase
          .from("github_repos")
          .select(
            "full_name, override_description, is_visible, is_featured, linked_project_id"
          )
      ).data
    : localSnapshot?.githubRepos;

  const existingMap = new Map(
    (existingRows ?? []).map((row) => [row.full_name, row])
  );

  const upsertPayload = result.repos.map((repo) => {
    const existing = existingMap.get(repo.full_name);
    return {
      github_id: repo.id,
      owner_username: result.profile.login,
      repo_name: repo.name,
      full_name: repo.full_name,
      description: repo.description,
      override_description: existing?.override_description ?? null,
      html_url: repo.html_url,
      homepage_url: repo.homepage,
      language: repo.language,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      topics: repo.topics,
      is_fork: repo.fork,
      is_visible: existing?.is_visible ?? true,
      is_featured: existing?.is_featured ?? false,
      ownership_verified: ownershipVerified,
      linked_project_id: existing?.linked_project_id ?? null,
      pushed_at: repo.pushed_at,
      synced_at: new Date().toISOString(),
    };
  });

  if (auth.supabase) {
    if (upsertPayload.length > 0) {
      const { error: upsertError } = await auth.supabase
        .from("github_repos")
        .upsert(upsertPayload, { onConflict: "full_name" });

      if (upsertError) {
        return NextResponse.json(
          { error: `Failed to store synced repositories: ${upsertError.message}` },
          { status: 500 }
        );
      }
    }

    if (profileRow?.id) {
      await auth.supabase
        .from("profiles")
        .update({
          github_username: result.profile.login,
          github_profile_url: result.profile.html_url,
          github_verified: ownershipVerified,
        })
        .eq("id", profileRow.id);
    }
  } else {
    await updateLocalStore((state) => {
      const prevIds = new Map(
        state.githubRepos.map((row) => [row.full_name, row.id])
      );
      state.githubRepos = upsertPayload.map((row) => ({
        ...row,
        id: prevIds.get(row.full_name) ?? randomUUID(),
      }));
      state.profile = {
        ...state.profile,
        github_username: result.profile.login,
        github_profile_url: result.profile.html_url,
        github_verified: ownershipVerified,
        updated_at: new Date().toISOString(),
      };
    });
  }

  revalidateTag("portfolio", "max");
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/control-room");

  return NextResponse.json({
    ok: true,
    syncedCount: upsertPayload.length,
    profile: result.profile,
    ownershipVerified,
  });
}
