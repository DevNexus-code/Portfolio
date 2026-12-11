import { cacheLife, cacheTag } from "next/cache";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { HeroSection } from "@/components/hero/HeroSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { CertificationsSection } from "@/components/sections/CertificationsSection";
import { ContactSection } from "@/components/sections/ContactSection";
import { EducationSection } from "@/components/sections/EducationSection";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { GitHubSection } from "@/components/sections/GitHubSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { SkillsSection } from "@/components/sections/SkillsSection";
import { getPortfolioData } from "@/lib/portfolio-data";
import {
  getRegularCertifications,
  isPublicSkillAllowed,
} from "@/lib/portfolio-enrichment";
import { getSiteUrl } from "@/lib/supabase/config";

export default async function HomePage() {
  "use cache";
  cacheLife("hours");
  cacheTag("portfolio");

  const data = await getPortfolioData();
  const baseUrl = getSiteUrl(data.siteSettings.canonical_url);

  const sameAsLinks = [
    data.profile.linkedin_url,
    data.profile.github_verified ? data.profile.github_profile_url : null,
    data.profile.instagram_url,
  ].filter((val): val is string => Boolean(val));

  const regularCertifications = getRegularCertifications(
    data.certifications,
    data.experiences
  );

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: data.profile.full_name,
    alternateName: data.profile.brand_name,
    jobTitle: data.profile.designation,
    url: baseUrl,
    email: `mailto:${data.profile.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Bengaluru",
      addressRegion: "Karnataka",
      postalCode: "560100",
      addressCountry: "IN",
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Government Arts And Science College, Tirupattur (Thiruvalluvar University)",
    },
    knowsAbout: data.skills
      .filter(isPublicSkillAllowed)
      .map((s) => s.name),
    sameAs: sameAsLinks,
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080B12] text-[#F4F7FB]">
      <Navbar
        brandName={data.profile.brand_name}
        resumeUrl={data.profile.resume_url}
        resumeFilename={data.profile.resume_filename}
        portraitUrl={data.profile.hero_portrait_url}
        fullName={data.profile.full_name}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />

      <main id="main-content" className="flex-1 overflow-x-clip">
        <HeroSection profile={data.profile} siteSettings={data.siteSettings} />
        <AboutSection profile={data.profile} />
        <SkillsSection skills={data.skills} />
        <ProjectsSection projects={data.projects} />
        <ExperienceSection
          experiences={data.experiences}
          certifications={data.certifications}
        />
        <EducationSection education={data.education} />
        <CertificationsSection
          certifications={regularCertifications}
          experiences={data.experiences}
        />
        <GitHubSection
          profile={data.profile}
          siteSettings={data.siteSettings}
          curatedRepos={data.githubRepos}
        />
        <ContactSection profile={data.profile} />
      </main>

      <Footer profile={data.profile} siteSettings={data.siteSettings} />
    </div>
  );
}
