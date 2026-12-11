import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { InternshipDetailView } from "@/components/sections/InternshipDetailView";
import {
  getAllPublishedInternshipSlugs,
  getInternshipBySlug,
  getPortfolioData,
} from "@/lib/portfolio-data";
import {
  enrichExperiencesWithSeed,
  getInternshipRelatedDocuments,
  getInternshipSlug,
} from "@/lib/portfolio-enrichment";
import { getSiteUrl } from "@/lib/supabase/config";

export async function generateStaticParams() {
  const slugs = await getAllPublishedInternshipSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [internship, bundle] = await Promise.all([
    getInternshipBySlug(slug),
    getPortfolioData(),
  ]);

  if (!internship) {
    return {
      title: "Internship Not Found",
    };
  }

  const baseUrl = getSiteUrl(bundle.siteSettings.canonical_url);
  const canonical = `${baseUrl}/internships/${getInternshipSlug(internship)}`;
  const fullTitle = `${internship.organization} — ${internship.role_title}`;

  return {
    title: fullTitle,
    description:
      internship.description ||
      `${internship.role_title} internship details and verified credentials for ${bundle.profile.full_name}.`,
    alternates: {
      canonical,
    },
    openGraph: {
      type: "article",
      url: canonical,
      title: `${fullTitle} | ${bundle.profile.brand_name}`,
      description:
        internship.description ||
        `${internship.role_title} at ${internship.organization}`,
    },
  };
}

export default async function InternshipDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CachedInternshipDetail slug={slug} />;
}

async function CachedInternshipDetail({ slug }: { slug: string }) {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio", `internship:${slug}`);

  const [internship, bundle] = await Promise.all([
    getInternshipBySlug(slug),
    getPortfolioData(),
  ]);

  if (!internship || internship.is_published === false) {
    notFound();
  }

  const allInternships = enrichExperiencesWithSeed(bundle.experiences).filter(
    (e) => e.is_published !== false
  );
  const currentIndex = allInternships.findIndex(
    (e) => getInternshipSlug(e) === slug
  );
  const prevItem =
    currentIndex > 0 ? allInternships[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < allInternships.length - 1
      ? allInternships[currentIndex + 1]
      : null;

  const relatedDocs = getInternshipRelatedDocuments(
    internship,
    bundle.certifications
  );

  const matchingProject = internship.project_reference
    ? bundle.projects.find(
        (p) =>
          p.title.toLowerCase() ===
          internship.project_reference!.trim().toLowerCase()
      ) ?? null
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#080B12] text-[#F4F7FB]">
      <Navbar
        brandName={bundle.profile.brand_name}
        resumeUrl={bundle.profile.resume_url}
        resumeFilename={bundle.profile.resume_filename}
        portraitUrl={bundle.profile.hero_portrait_url}
        fullName={bundle.profile.full_name}
      />

      <main id="main-content" className="flex-1 overflow-x-clip py-12 sm:py-16">
        <InternshipDetailView
          internship={internship}
          relatedDocs={relatedDocs}
          matchingProjectSlug={matchingProject?.slug ?? null}
          prevInternship={
            prevItem
              ? {
                  slug: getInternshipSlug(prevItem),
                  title: `${prevItem.organization} — ${prevItem.role_title}`,
                }
              : null
          }
          nextInternship={
            nextItem
              ? {
                  slug: getInternshipSlug(nextItem),
                  title: `${nextItem.organization} — ${nextItem.role_title}`,
                }
              : null
          }
        />
      </main>

      <Footer profile={bundle.profile} siteSettings={bundle.siteSettings} />
    </div>
  );
}
