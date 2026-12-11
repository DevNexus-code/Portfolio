"use server";

import { cookies } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdminSession, verifyAdminApiRequest } from "@/lib/auth/admin";
import { FIREBASE_SESSION_COOKIE_NAME } from "@/lib/firebase/server";
import {
  addImageToLocalProject,
  removeImageFromLocalProject,
  updateLocalStore,
  upsertLocalRecord,
  type LocalPortfolioState,
} from "@/lib/local-portfolio-store";
import { clearMegaCacheForTests } from "@/lib/mega";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  certificationUpsertSchema,
  educationUpsertSchema,
  experienceUpsertSchema,
  megaItemUpdateSchema,
  megaSourceUpsertSchema,
  profileUpdateSchema,
  projectUpsertSchema,
  siteSettingsUpdateSchema,
  skillUpsertSchema,
} from "@/lib/validation";

export interface ActionResult {
  ok: boolean;
  message: string;
}

type LocalCollectionKey =
  | "projects"
  | "skills"
  | "experiences"
  | "certifications"
  | "education"
  | "megaSources";

function invalidatePortfolioCache() {
  updateTag("portfolio");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
  revalidatePath("/control-room");
}

async function upsertRecordDual(params: {
  supabase: SupabaseClient | null;
  table: string;
  localKey: LocalCollectionKey;
  id: string | undefined;
  data: Record<string, unknown>;
  createMsg: string;
  updateMsg: string;
}): Promise<ActionResult> {
  if (params.supabase) {
    const result = params.id
      ? await params.supabase
          .from(params.table)
          .update(params.data)
          .eq("id", params.id)
      : await params.supabase.from(params.table).insert(params.data);
    if (result.error) return { ok: false, message: result.error.message };
    return {
      ok: true,
      message: params.id ? params.updateMsg : params.createMsg,
    };
  }

  await updateLocalStore((state: LocalPortfolioState) => {
    const list = state[params.localKey] as unknown as Array<{
      id: string;
      display_order?: number;
    }>;
    (state[params.localKey] as unknown) = upsertLocalRecord(
      list,
      params.id,
      params.data
    );
  });

  return {
    ok: true,
    message: params.id ? params.updateMsg : params.createMsg,
  };
}

async function deleteRecordDual(params: {
  supabase: SupabaseClient | null;
  table: string;
  localKey: LocalCollectionKey | "messages" | "megaItems";
  id: string;
  successMsg: string;
}): Promise<ActionResult> {
  if (params.supabase) {
    const { error } = await params.supabase
      .from(params.table)
      .delete()
      .eq("id", params.id);
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: params.successMsg };
  }

  await updateLocalStore((state: LocalPortfolioState) => {
    const list = state[params.localKey] as unknown as Array<{ id: string }>;
    (state[params.localKey] as unknown) = list.filter(
      (item) => item.id !== params.id
    );
  });

  return { ok: true, message: params.successMsg };
}

export async function signOutAdminAction() {
  const cookieStore = await cookies();
  cookieStore.delete(FIREBASE_SESSION_COOKIE_NAME);

  const session = await getAdminSession().catch(() => null);
  if (session?.authMethod === "supabase") {
    const supabase = await createServerSupabaseClient();
    await supabase?.auth.signOut();
  }
  redirect("/control-room/login");
}

export async function updateProfileAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = profileUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid profile data.",
    };
  }

  if (auth.supabase) {
    let { error } = await auth.supabase
      .from("profiles")
      .upsert({ slug: "primary", ...parsed.data }, { onConflict: "slug" });
    if (error && error.message.includes("instagram_")) {
      const legacyPayload = { ...parsed.data };
      delete (legacyPayload as { instagram_username?: string | null }).instagram_username;
      delete (legacyPayload as { instagram_url?: string | null }).instagram_url;
      ({ error } = await auth.supabase
        .from("profiles")
        .upsert({ slug: "primary", ...legacyPayload }, { onConflict: "slug" }));
    }
    if (error) return { ok: false, message: error.message };
  } else {
    await updateLocalStore((state) => {
      state.profile = {
        ...state.profile,
        ...parsed.data,
        updated_at: new Date().toISOString(),
      };
    });
  }

  invalidatePortfolioCache();
  return { ok: true, message: "Profile updated and published." };
}

export async function upsertProjectAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = projectUpsertSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid project fields.",
    };
  }

  const { id, ...rest } = parsed.data;
  const projectPayload = { ...rest, updated_at: new Date().toISOString() };
  let res = await upsertRecordDual({
    supabase: auth.supabase,
    table: "projects",
    localKey: "projects",
    id,
    data: projectPayload,
    createMsg: "Project created successfully.",
    updateMsg: "Project updated successfully.",
  });
  if (!res.ok && auth.supabase && res.message.includes("document_url")) {
    const legacyPayload = { ...projectPayload };
    delete (legacyPayload as { document_url?: string | null }).document_url;
    res = await upsertRecordDual({
      supabase: auth.supabase,
      table: "projects",
      localKey: "projects",
      id,
      data: legacyPayload,
      createMsg: "Project created successfully.",
      updateMsg: "Project updated successfully.",
    });
  }
  if (!res.ok) return res;

  updateTag(`project:${rest.slug}`);
  revalidatePath(`/projects/${rest.slug}`);
  invalidatePortfolioCache();
  return res;
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "projects",
    localKey: "projects",
    id,
    successMsg: "Project deleted.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function addProjectImageAction(input: {
  project_id: string;
  image_url: string;
  alt_text: string;
  caption?: string | null;
}): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  if (!input.project_id || !input.image_url || !input.alt_text.trim()) {
    return {
      ok: false,
      message: "Project, uploaded image URL, and alt text are required.",
    };
  }

  if (auth.supabase) {
    const { error } = await auth.supabase.from("project_images").insert({
      project_id: input.project_id,
      image_url: input.image_url,
      alt_text: input.alt_text.trim(),
      caption: input.caption?.trim() || null,
      is_published: true,
    });
    if (error) return { ok: false, message: error.message };
  } else {
    const { result } = await updateLocalStore((state) => {
      const added = addImageToLocalProject(state.projects, input);
      state.projects = added.projects;
      return added.ok;
    });
    if (!result) {
      return { ok: false, message: "Target project not found." };
    }
  }

  invalidatePortfolioCache();
  return { ok: true, message: "Project screenshot added." };
}

export async function deleteProjectImageAction(
  imageId: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  if (auth.supabase) {
    const { error } = await auth.supabase
      .from("project_images")
      .delete()
      .eq("id", imageId);
    if (error) return { ok: false, message: error.message };
  } else {
    await updateLocalStore((state) => {
      state.projects = removeImageFromLocalProject(state.projects, imageId);
    });
  }

  invalidatePortfolioCache();
  return { ok: true, message: "Screenshot removed." };
}

export async function upsertSkillAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = skillUpsertSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid skill data.",
    };
  }

  const { id, ...rest } = parsed.data;
  const res = await upsertRecordDual({
    supabase: auth.supabase,
    table: "skills",
    localKey: "skills",
    id,
    data: rest,
    createMsg: "Skill added.",
    updateMsg: "Skill updated.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function deleteSkillAction(id: string): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "skills",
    localKey: "skills",
    id,
    successMsg: "Skill deleted.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function upsertExperienceAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = experienceUpsertSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid experience entry.",
    };
  }

  const { id, ...rest } = parsed.data;
  let res = await upsertRecordDual({
    supabase: auth.supabase,
    table: "experiences",
    localKey: "experiences",
    id,
    data: rest,
    createMsg: "Experience entry created.",
    updateMsg: "Experience entry updated.",
  });
  if (!res.ok && auth.supabase) {
    const legacyPayload = {
      organization: rest.organization,
      role_title: rest.role_title,
      entry_type: rest.entry_type,
      location_mode: rest.location_mode,
      period_label: rest.period_label,
      description: rest.description,
      project_reference: rest.project_reference,
      display_order: rest.display_order,
      is_published: rest.is_published,
    };
    res = await upsertRecordDual({
      supabase: auth.supabase,
      table: "experiences",
      localKey: "experiences",
      id,
      data: legacyPayload,
      createMsg: "Experience entry created.",
      updateMsg: "Experience entry updated.",
    });
  }
  if (!res.ok) return res;
  if (rest.slug) {
    updateTag(`internship:${rest.slug}`);
    revalidatePath(`/internships/${rest.slug}`);
  }
  invalidatePortfolioCache();
  return res;
}

export async function deleteExperienceAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "experiences",
    localKey: "experiences",
    id,
    successMsg: "Experience entry deleted.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function upsertCertificationAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = certificationUpsertSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid certification data.",
    };
  }

  const { id, ...rest } = parsed.data;
  const normalizedData = {
    ...rest,
    internship_id: rest.internship_id || null,
    is_internship_certificate:
      Boolean(rest.internship_id) || Boolean(rest.is_internship_certificate),
  };
  let res = await upsertRecordDual({
    supabase: auth.supabase,
    table: "certifications",
    localKey: "certifications",
    id,
    data: normalizedData,
    createMsg: "Certification created.",
    updateMsg: "Certification updated.",
  });
  if (!res.ok && auth.supabase) {
    const legacyPayload = {
      title: rest.title,
      provider: rest.provider,
      issue_date: rest.issue_date,
      valid_until: rest.valid_until,
      credential_id: rest.credential_id,
      credential_url: rest.credential_url,
      certificate_image_url: rest.certificate_image_url,
      verification_status: rest.verification_status,
      category: rest.category,
      display_order: rest.display_order,
      is_published: rest.is_published,
    };
    res = await upsertRecordDual({
      supabase: auth.supabase,
      table: "certifications",
      localKey: "certifications",
      id,
      data: legacyPayload,
      createMsg: "Certification created.",
      updateMsg: "Certification updated.",
    });
  }
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function deleteCertificationAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "certifications",
    localKey: "certifications",
    id,
    successMsg: "Certification deleted.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function upsertEducationAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = educationUpsertSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid education entry.",
    };
  }

  const { id, ...rest } = parsed.data;
  const res = await upsertRecordDual({
    supabase: auth.supabase,
    table: "education",
    localKey: "education",
    id,
    data: rest,
    createMsg: "Education record created.",
    updateMsg: "Education record updated.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function deleteEducationAction(id: string): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "education",
    localKey: "education",
    id,
    successMsg: "Education record deleted.",
  });
  if (!res.ok) return res;
  invalidatePortfolioCache();
  return res;
}

export async function updateGitHubRepoOverrideAction(input: {
  id: string;
  override_description: string | null;
  is_visible: boolean;
  is_featured: boolean;
  ownership_verified: boolean;
}): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  if (auth.supabase) {
    const { error } = await auth.supabase
      .from("github_repos")
      .update({
        override_description: input.override_description?.trim() || null,
        is_visible: input.is_visible,
        is_featured: input.is_featured,
        ownership_verified: input.ownership_verified,
      })
      .eq("id", input.id);
    if (error) return { ok: false, message: error.message };
  } else {
    await updateLocalStore((state) => {
      state.githubRepos = state.githubRepos.map((repo) =>
        repo.id === input.id
          ? {
              ...repo,
              override_description: input.override_description?.trim() || null,
              is_visible: input.is_visible,
              is_featured: input.is_featured,
              ownership_verified: input.ownership_verified,
            }
          : repo
      );
    });
  }

  invalidatePortfolioCache();
  return { ok: true, message: "GitHub repository configuration updated." };
}

export async function updateContactMessageStatusAction(
  id: string,
  status: "new" | "read" | "archived"
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  if (auth.supabase) {
    const { error } = await auth.supabase
      .from("contact_messages")
      .update({ status })
      .eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    await updateLocalStore((state) => {
      state.messages = state.messages.map((msg) =>
        msg.id === id ? { ...msg, status } : msg
      );
    });
  }

  revalidatePath("/admin");
  revalidatePath("/control-room");
  return { ok: true, message: `Message marked as ${status}.` };
}

export async function deleteContactMessageAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "contact_messages",
    localKey: "messages",
    id,
    successMsg: "Message deleted.",
  });
  if (!res.ok) return res;
  revalidatePath("/admin");
  revalidatePath("/control-room");
  return res;
}

export async function updateSiteSettingsAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = siteSettingsUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid site settings.",
    };
  }

  if (auth.supabase) {
    const { error } = await auth.supabase
      .from("site_settings")
      .upsert({ site_key: "global", ...parsed.data }, { onConflict: "site_key" });
    if (error) return { ok: false, message: error.message };
  } else {
    await updateLocalStore((state) => {
      state.siteSettings = {
        ...state.siteSettings,
        ...parsed.data,
      };
    });
  }

  invalidatePortfolioCache();
  return { ok: true, message: "SEO and website settings saved." };
}

export async function upsertMegaSourceAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = megaSourceUpsertSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid MEGA source settings.",
    };
  }

  const { id, ...rest } = parsed.data;
  const res = await upsertRecordDual({
    supabase: auth.supabase,
    table: "mega_library_sources",
    localKey: "megaSources",
    id,
    data: { ...rest, last_synced_at: null },
    createMsg: "MEGA source added. Click Sync to load files.",
    updateMsg: "MEGA source updated.",
  });
  if (!res.ok) return res;
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return res;
}

export async function deleteMegaSourceAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "mega_library_sources",
    localKey: "megaSources",
    id,
    successMsg: "MEGA source removed from portfolio index (files untouched).",
  });
  if (!res.ok) return res;
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return res;
}

export async function updateMegaItemAction(
  payload: unknown
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const parsed = megaItemUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message || "Invalid library item update.",
    };
  }

  const { id, ...rest } = parsed.data;
  if (auth.supabase) {
    const { error } = await auth.supabase
      .from("mega_library_items")
      .update(rest)
      .eq("id", id);
    if (error) return { ok: false, message: error.message };
  } else {
    await updateLocalStore((state) => {
      state.megaItems = state.megaItems.map((item) =>
        item.id === id ? { ...item, ...rest } : item
      );
    });
  }

  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return { ok: true, message: "Library item visibility/category updated." };
}

export async function deleteMegaItemAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const res = await deleteRecordDual({
    supabase: auth.supabase,
    table: "mega_library_items",
    localKey: "megaItems",
    id,
    successMsg: "Removed from portfolio catalog (source file untouched).",
  });
  if (!res.ok) return res;
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return res;
}
