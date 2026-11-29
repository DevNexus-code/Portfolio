import type { MetadataRoute } from "next";
import { getPortfolioData } from "@/lib/portfolio-data";
import { getSiteUrl } from "@/lib/supabase/config";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const data = await getPortfolioData();
  const baseUrl = getSiteUrl(data.siteSettings.canonical_url);

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/projects/"],
        disallow: ["/admin", "/admin/", "/control-room", "/control-room/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
