import type { MetadataRoute } from "next";
import { getPortfolioData } from "@/lib/portfolio-data";
import {
  enrichExperiencesWithSeed,
  getCertificationSlug,
  getInternshipSlug,
  getRegularCertifications,
} from "@/lib/portfolio-enrichment";
import { getSiteUrl } from "@/lib/supabase/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getPortfolioData();
  const baseUrl = getSiteUrl(data.siteSettings.canonical_url);

  const projectRoutes: MetadataRoute.Sitemap = data.projects.map((project) => ({
    url: `${baseUrl}/projects/${project.slug}`,
    lastModified: project.updated_at ? new Date(project.updated_at) : new Date(),
    changeFrequency: "monthly",
    priority: project.is_featured ? 0.9 : 0.75,
  }));

  const internshipRoutes: MetadataRoute.Sitemap = enrichExperiencesWithSeed(
    data.experiences
  )
    .filter((exp) => exp.is_published !== false)
    .map((exp) => ({
      url: `${baseUrl}/internships/${getInternshipSlug(exp)}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  const certificationRoutes: MetadataRoute.Sitemap = getRegularCertifications(
    data.certifications,
    data.experiences
  ).map((cert) => ({
    url: `${baseUrl}/certifications/${getCertificationSlug(cert)}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [
    {
      url: baseUrl,
      lastModified: data.profile.updated_at
        ? new Date(data.profile.updated_at)
        : new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    ...projectRoutes,
    ...internshipRoutes,
    ...certificationRoutes,
  ];
}
