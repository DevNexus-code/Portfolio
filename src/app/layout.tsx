import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { FirebaseAnalytics } from "@/components/analytics/FirebaseAnalytics";
import { InteractiveCursor } from "@/components/ui/InteractiveCursor";
import { getPortfolioData } from "@/lib/portfolio-data";
import { getSiteUrl } from "@/lib/supabase/config";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk-latin.woff2",
  weight: "300 700",
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  weight: "100 800",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#080B12",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { profile, siteSettings } = await getPortfolioData();
  const baseUrl = getSiteUrl(siteSettings.canonical_url);
  const title = siteSettings.site_title || `${profile.full_name} | ${profile.brand_name}`;
  const description = siteSettings.site_description;

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: `%s | ${profile.brand_name}`,
    },
    description,
    keywords: siteSettings.seo_keywords,
    authors: [{ name: profile.full_name }],
    creator: profile.full_name,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      type: "website",
      locale: "en_IN",
      url: baseUrl,
      siteName: `${profile.full_name} — ${profile.designation}`,
      title,
      description,
      images: siteSettings.og_image_url
        ? [{ url: siteSettings.og_image_url, width: 1200, height: 630, alt: title }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: siteSettings.og_image_url ? [siteSettings.og_image_url] : undefined,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#080B12] text-[#F4F7FB] selection:bg-[#39DDF5]/25 selection:text-[#F4F7FB]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-[#39DDF5] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#080B12]"
        >
          Skip to main content
        </a>
        {children}
        <InteractiveCursor />
        <FirebaseAnalytics />
      </body>
    </html>
  );
}
