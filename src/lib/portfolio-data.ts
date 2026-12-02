import { cacheLife, cacheTag } from "next/cache";
import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { getLocalPublicPortfolioBundle } from "@/lib/local-portfolio-store";
import {
  enrichCertificationsWithSeed,
  enrichProjectsWithSeed,
} from "@/lib/portfolio-enrichment";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import type {
  CertificationRecord,
  EducationRecord,
  ExperienceRecord,
  GitHubRepoRecord,
  PortfolioDataBundle,
  ProfileRecord,
  ProjectImageRecord,
  ProjectRecord,
  SiteSettingsRecord,
  SkillRecord,
  SocialLinkRecord,
} from "@/types/portfolio";

export async function getPortfolioData(): Promise<PortfolioDataBundle> {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio");

  if (!isSupabaseConfigured()) {
    return getLocalPublicPortfolioBundle();
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return getLocalPublicPortfolioBundle();
  }

  try {
    const [
      profileRes,
      settingsRes,
      projectsRes,
      imagesRes,
      skillsRes,
      experiencesRes,
      certificationsRes,
      educationRes,
      socialLinksRes,
      githubReposRes,
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("site_settings")
        .select("*")
        .eq("is_published", true)
        .limit(1)
        .maybeSingle(),
      supabase
        .from("projects")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("project_images")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("skills")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("experiences")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("certifications")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("education")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("social_links")
        .select("*")
        .eq("is_published", true)
        .order("display_order", { ascending: true }),
      supabase
        .from("github_repos")
        .select("*")
        .eq("is_visible", true)
        .eq("ownership_verified", true)
        .order("is_featured", { ascending: false })
        .order("stargazers_count", { ascending: false }),
    ]);

    if (profileRes.error && projectsRes.error) {
      return getLocalPublicPortfolioBundle();
    }

    const imagesByProject = new Map<string, ProjectImageRecord[]>();
    for (const img of (imagesRes.data ?? []) as ProjectImageRecord[]) {
      const list = imagesByProject.get(img.project_id) ?? [];
      list.push(img);
      imagesByProject.set(img.project_id, list);
    }

    const dbProjects = enrichProjectsWithSeed(
      (projectsRes.data ?? []) as ProjectRecord[],
      imagesByProject
    );

    const hasDatabaseContent = Boolean(profileRes.data || dbProjects.length > 0);
    if (!hasDatabaseContent) {
      return getLocalPublicPortfolioBundle();
    }

    const rawProfile =
      (profileRes.data as ProfileRecord | null) ?? SEED_PORTFOLIO_DATA.profile;
    const enrichedProfile: ProfileRecord = {
      ...rawProfile,
      hero_portrait_url:
        rawProfile.hero_portrait_url ?? SEED_PORTFOLIO_DATA.profile.hero_portrait_url,
      resume_url: rawProfile.resume_url ?? SEED_PORTFOLIO_DATA.profile.resume_url,
      resume_filename:
        rawProfile.resume_filename ?? SEED_PORTFOLIO_DATA.profile.resume_filename,
    };

    const seedExpMap = new Map(
      SEED_PORTFOLIO_DATA.experiences.map((e) => [
        `${e.organization.toLowerCase()}::${e.role_title.toLowerCase()}`,
        e,
      ])
    );
    const dbExperiences = ((experiencesRes.data ?? []) as ExperienceRecord[]).map(
      (exp) => {
        const match = seedExpMap.get(
          `${exp.organization.toLowerCase()}::${exp.role_title.toLowerCase()}`
        );
        return {
          ...exp,
          slot_label: exp.slot_label ?? match?.slot_label ?? null,
          certificate_node_id:
            exp.certificate_node_id ?? match?.certificate_node_id ?? null,
          certificate_file_name:
            exp.certificate_file_name ?? match?.certificate_file_name ?? null,
          supporting_docs: exp.supporting_docs ?? match?.supporting_docs,
        };
      }
    );

    const dbCerts = enrichCertificationsWithSeed(
      (certificationsRes.data ?? []) as CertificationRecord[]
    );

    return {
      dataSource: "supabase",
      profile: enrichedProfile,
      siteSettings:
        (settingsRes.data as SiteSettingsRecord | null) ??
        SEED_PORTFOLIO_DATA.siteSettings,
      projects:
        dbProjects.length > 0 ? dbProjects : SEED_PORTFOLIO_DATA.projects,
      skills:
        (skillsRes.data as SkillRecord[] | null)?.length
          ? (skillsRes.data as SkillRecord[])
          : SEED_PORTFOLIO_DATA.skills,
      experiences:
        dbExperiences.length > 0
          ? dbExperiences
          : SEED_PORTFOLIO_DATA.experiences,
      certifications:
        dbCerts.length > 0 ? dbCerts : SEED_PORTFOLIO_DATA.certifications,
      education:
        (educationRes.data as EducationRecord[] | null)?.length
          ? (educationRes.data as EducationRecord[])
          : SEED_PORTFOLIO_DATA.education,
      socialLinks:
        (socialLinksRes.data as SocialLinkRecord[] | null)?.length
          ? (socialLinksRes.data as SocialLinkRecord[])
          : SEED_PORTFOLIO_DATA.socialLinks,
      githubRepos: (githubReposRes.data as GitHubRepoRecord[] | null) ?? [],
    };
  } catch {
    return getLocalPublicPortfolioBundle();
  }
}

export async function getProjectBySlug(
  slug: string
): Promise<ProjectRecord | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio", `project:${slug}`);

  const data = await getPortfolioData();
  return data.projects.find((p) => p.slug === slug) ?? null;
}

export async function getAllPublishedProjectSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio");

  const data = await getPortfolioData();
  const slugs = data.projects.map((p) => p.slug);
  return slugs.length > 0
    ? slugs
    : SEED_PORTFOLIO_DATA.projects.map((p) => p.slug);
}
