"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { verifyAdminApiRequest } from "@/lib/auth/admin";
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
import { clearMegaCacheForTests } from "@/lib/mega";

export interface ActionResult {
  ok: boolean;
  message: string;
}

function invalidatePortfolioCache() {
  updateTag("portfolio");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
}

export async function signOutAdminAction() {
  const auth = await verifyAdminApiRequest();
  if (auth.ok) {
    await auth.supabase.auth.signOut();
  }
  redirect("/admin/login");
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

  const { error } = await auth.supabase
    .from("profiles")
    .upsert({ slug: "primary", ...parsed.data }, { onConflict: "slug" });

  if (error) return { ok: false, message: error.message };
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
  const result = id
    ? await auth.supabase.from("projects").update(rest).eq("id", id)
    : await auth.supabase.from("projects").insert(rest);

  if (result.error) return { ok: false, message: result.error.message };

  updateTag(`project:${rest.slug}`);
  revalidatePath(`/projects/${rest.slug}`);
  invalidatePortfolioCache();
  return {
    ok: true,
    message: id ? "Project updated successfully." : "Project created successfully.",
  };
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase.from("projects").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  invalidatePortfolioCache();
  return { ok: true, message: "Project deleted." };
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

  const { error } = await auth.supabase.from("project_images").insert({
    project_id: input.project_id,
    image_url: input.image_url,
    alt_text: input.alt_text.trim(),
    caption: input.caption?.trim() || null,
    is_published: true,
  });

  if (error) return { ok: false, message: error.message };
  invalidatePortfolioCache();
  return { ok: true, message: "Project screenshot added." };
}

export async function deleteProjectImageAction(
  imageId: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("project_images")
    .delete()
    .eq("id", imageId);
  if (error) return { ok: false, message: error.message };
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
  const result = id
    ? await auth.supabase.from("skills").update(rest).eq("id", id)
    : await auth.supabase.from("skills").insert(rest);

  if (result.error) return { ok: false, message: result.error.message };
  invalidatePortfolioCache();
  return { ok: true, message: id ? "Skill updated." : "Skill added." };
}

export async function deleteSkillAction(id: string): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase.from("skills").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  invalidatePortfolioCache();
  return { ok: true, message: "Skill deleted." };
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
  const result = id
    ? await auth.supabase.from("experiences").update(rest).eq("id", id)
    : await auth.supabase.from("experiences").insert(rest);

  if (result.error) return { ok: false, message: result.error.message };
  invalidatePortfolioCache();
  return {
    ok: true,
    message: id ? "Experience entry updated." : "Experience entry created.",
  };
}

export async function deleteExperienceAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("experiences")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  invalidatePortfolioCache();
  return { ok: true, message: "Experience entry deleted." };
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
  const result = id
    ? await auth.supabase.from("certifications").update(rest).eq("id", id)
    : await auth.supabase.from("certifications").insert(rest);

  if (result.error) return { ok: false, message: result.error.message };
  invalidatePortfolioCache();
  return {
    ok: true,
    message: id ? "Certification updated." : "Certification created.",
  };
}

export async function deleteCertificationAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("certifications")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  invalidatePortfolioCache();
  return { ok: true, message: "Certification deleted." };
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
  const result = id
    ? await auth.supabase.from("education").update(rest).eq("id", id)
    : await auth.supabase.from("education").insert(rest);

  if (result.error) return { ok: false, message: result.error.message };
  invalidatePortfolioCache();
  return {
    ok: true,
    message: id ? "Education record updated." : "Education record created.",
  };
}

export async function deleteEducationAction(id: string): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase.from("education").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  invalidatePortfolioCache();
  return { ok: true, message: "Education record deleted." };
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
  invalidatePortfolioCache();
  return { ok: true, message: "GitHub repository configuration updated." };
}

export async function updateContactMessageStatusAction(
  id: string,
  status: "new" | "read" | "archived"
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("contact_messages")
    .update({ status })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  return { ok: true, message: `Message marked as ${status}.` };
}

export async function deleteContactMessageAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("contact_messages")
    .delete()
    .eq("id", id);

  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin");
  return { ok: true, message: "Message deleted." };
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

  const { error } = await auth.supabase
    .from("site_settings")
    .upsert({ site_key: "global", ...parsed.data }, { onConflict: "site_key" });

  if (error) return { ok: false, message: error.message };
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
  const result = id
    ? await auth.supabase
        .from("mega_library_sources")
        .update(rest)
        .eq("id", id)
    : await auth.supabase.from("mega_library_sources").insert(rest);

  if (result.error) return { ok: false, message: result.error.message };
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return {
    ok: true,
    message: id ? "MEGA source updated." : "MEGA source added. Click Sync to load files.",
  };
}

export async function deleteMegaSourceAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("mega_library_sources")
    .delete()
    .eq("id", id);

  if (error) return { ok: false, message: error.message };
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return {
    ok: true,
    message: "MEGA source removed from portfolio index (MEGA Cloud files untouched).",
  };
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
  const { error } = await auth.supabase
    .from("mega_library_items")
    .update(rest)
    .eq("id", id);

  if (error) return { ok: false, message: error.message };
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return { ok: true, message: "Library item visibility/category updated." };
}

export async function deleteMegaItemAction(
  id: string
): Promise<ActionResult> {
  const auth = await verifyAdminApiRequest();
  if (!auth.ok) return { ok: false, message: auth.error };

  const { error } = await auth.supabase
    .from("mega_library_items")
    .delete()
    .eq("id", id);

  if (error) return { ok: false, message: error.message };
  clearMegaCacheForTests();
  invalidatePortfolioCache();
  return {
    ok: true,
    message: "Removed from portfolio catalog (MEGA Cloud file untouched).",
  };
}
