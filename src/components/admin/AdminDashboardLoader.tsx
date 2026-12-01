import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { requireAdminSession } from "@/lib/auth/admin";
import { readLocalStore } from "@/lib/local-portfolio-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createServiceSupabaseClient } from "@/lib/supabase/service";
import type {
  CertificationRecord,
  ContactMessageRecord,
  EducationRecord,
  ExperienceRecord,
  GitHubRepoRecord,
  MegaLibraryItemRecord,
  MegaLibrarySourceRecord,
  ProfileRecord,
  ProjectImageRecord,
  ProjectRecord,
  SiteSettingsRecord,
  SkillRecord,
} from "@/types/portfolio";

export async function AdminDashboardLoader() {
  const session = await requireAdminSession();

  const supabase =
    session.authMethod === "firebase"
      ? (createServiceSupabaseClient() ??
        (isSupabaseConfigured() ? await createServerSupabaseClient() : null))
      : await createServerSupabaseClient();

  if (!supabase) {
    const localState = await readLocalStore();
    return (
      <AdminDashboardShell
        adminUser={session.adminUser}
        authMethod={session.authMethod}
        dbPersistenceEnabled={true}
        persistenceMode="workspace"
        profile={localState.profile}
        siteSettings={localState.siteSettings}
        projects={localState.projects}
        skills={localState.skills}
        experiences={localState.experiences}
        education={localState.education}
        certifications={localState.certifications}
        megaSources={localState.megaSources}
        megaItems={localState.megaItems}
        githubRepos={localState.githubRepos}
        messages={localState.messages}
      />
    );
  }

  const [
    profileRes,
    settingsRes,
    projectsRes,
    imagesRes,
    skillsRes,
    experiencesRes,
    educationRes,
    certificationsRes,
    megaSourcesRes,
    megaItemsRes,
    githubReposRes,
    messagesRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("slug", "primary").maybeSingle(),
    supabase
      .from("site_settings")
      .select("*")
      .eq("site_key", "global")
      .maybeSingle(),
    supabase
      .from("projects")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("project_images")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("skills")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("experiences")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("education")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("certifications")
      .select("*")
      .order("display_order", { ascending: true }),
    supabase
      .from("mega_library_sources")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("mega_library_items")
      .select("*")
      .order("folder_path", { ascending: true })
      .order("file_name", { ascending: true }),
    supabase
      .from("github_repos")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("stargazers_count", { ascending: false }),
    supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const imagesByProject = new Map<string, ProjectImageRecord[]>();
  for (const img of (imagesRes.data ?? []) as ProjectImageRecord[]) {
    const arr = imagesByProject.get(img.project_id) ?? [];
    arr.push(img);
    imagesByProject.set(img.project_id, arr);
  }

  const projects = ((projectsRes.data ?? []) as ProjectRecord[]).map((p) => ({
    ...p,
    images: imagesByProject.get(p.id) ?? [],
  }));

  return (
    <AdminDashboardShell
      adminUser={session.adminUser}
      authMethod={session.authMethod}
      dbPersistenceEnabled={true}
      persistenceMode="supabase"
      profile={
        (profileRes.data as ProfileRecord | null) ?? SEED_PORTFOLIO_DATA.profile
      }
      siteSettings={
        (settingsRes.data as SiteSettingsRecord | null) ??
        SEED_PORTFOLIO_DATA.siteSettings
      }
      projects={
        projects.length > 0 ? projects : SEED_PORTFOLIO_DATA.projects
      }
      skills={
        (skillsRes.data as SkillRecord[] | null)?.length
          ? (skillsRes.data as SkillRecord[])
          : SEED_PORTFOLIO_DATA.skills
      }
      experiences={
        (experiencesRes.data as ExperienceRecord[] | null)?.length
          ? (experiencesRes.data as ExperienceRecord[])
          : SEED_PORTFOLIO_DATA.experiences
      }
      education={
        (educationRes.data as EducationRecord[] | null)?.length
          ? (educationRes.data as EducationRecord[])
          : SEED_PORTFOLIO_DATA.education
      }
      certifications={
        (certificationsRes.data as CertificationRecord[] | null)?.length
          ? (certificationsRes.data as CertificationRecord[])
          : SEED_PORTFOLIO_DATA.certifications
      }
      megaSources={
        (megaSourcesRes.data as MegaLibrarySourceRecord[] | null) ?? []
      }
      megaItems={(megaItemsRes.data as MegaLibraryItemRecord[] | null) ?? []}
      githubRepos={(githubReposRes.data as GitHubRepoRecord[] | null) ?? []}
      messages={(messagesRes.data as ContactMessageRecord[] | null) ?? []}
    />
  );
}
