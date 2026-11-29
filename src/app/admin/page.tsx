import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboardShell } from "@/components/admin/AdminDashboardShell";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { requireAdminSession } from "@/lib/auth/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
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

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

async function AdminDashboardLoader() {
  const session = await requireAdminSession();
  const supabase = await createServerSupabaseClient();

  if (!supabase) {
    return (
      <div className="p-8 text-center text-sm text-[#9AA7B8]">
        Supabase server client unavailable.
      </div>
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
      profile={
        (profileRes.data as ProfileRecord | null) ?? SEED_PORTFOLIO_DATA.profile
      }
      siteSettings={
        (settingsRes.data as SiteSettingsRecord | null) ??
        SEED_PORTFOLIO_DATA.siteSettings
      }
      projects={projects}
      skills={(skillsRes.data as SkillRecord[] | null) ?? []}
      experiences={(experiencesRes.data as ExperienceRecord[] | null) ?? []}
      education={(educationRes.data as EducationRecord[] | null) ?? []}
      certifications={
        (certificationsRes.data as CertificationRecord[] | null) ?? []
      }
      megaSources={
        (megaSourcesRes.data as MegaLibrarySourceRecord[] | null) ?? []
      }
      megaItems={
        (megaItemsRes.data as MegaLibraryItemRecord[] | null) ?? []
      }
      githubRepos={(githubReposRes.data as GitHubRepoRecord[] | null) ?? []}
      messages={(messagesRes.data as ContactMessageRecord[] | null) ?? []}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#080B12] text-xs font-mono-tech text-[#9AA7B8]">
          Verifying admin session...
        </div>
      }
    >
      <AdminDashboardLoader />
    </Suspense>
  );
}
