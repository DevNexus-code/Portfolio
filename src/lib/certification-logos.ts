import type { CertificationRecord } from "@/types/portfolio";

export interface CertificateBrandLogo {
  src: string;
  invert?: boolean;
  label: string;
}

/**
 * Resolves the authentic brand logo asset and dark-surface contrast treatment
 * for a certification based on its issuing provider and title.
 */
export function resolveCertificateLogo(
  cert: Pick<CertificationRecord, "provider" | "title">
): CertificateBrandLogo {
  const p = cert.provider.toLowerCase();
  const title = cert.title.toLowerCase();

  if (p.includes("infosys")) {
    return { src: "/images/logos/infosys.svg", label: "Infosys Springboard" };
  }
  if (p.includes("oracle")) {
    return { src: "/images/logos/oracle.svg", label: "Oracle" };
  }
  if (p.includes("google")) {
    return { src: "/images/logos/google.svg", label: "Google" };
  }
  if (p.includes("naan")) {
    if (title.includes("cambridge")) {
      return {
        src: "/images/logos/cambridge.png",
        invert: true,
        label: "Naan Mudhalvan & Cambridge",
      };
    }
    return {
      src: "/images/logos/naan-mudhalvan.png",
      label: "Naan Mudhalvan",
    };
  }
  if (p.includes("mongo")) {
    return { src: "/images/logos/mongodb.svg", label: "MongoDB University" };
  }
  if (p.includes("hubspot")) {
    return { src: "/images/logos/hubspot.svg", label: "HubSpot Academy" };
  }
  if (p.includes("besant")) {
    return {
      src: "/images/logos/besant-watermark.svg",
      label: "Besant Technologies",
    };
  }
  if (p.includes("edu tantr") || title.includes("edu tantr")) {
    return {
      src: "/images/logos/edutantr.svg",
      label: "EDU TANTR",
    };
  }
  if (title.includes("my bharat")) {
    return {
      src: "/images/logos/my-bharat.svg",
      label: "MY Bharat",
    };
  }
  if (title.includes("watershed")) {
    return {
      src: "/images/logos/watershed.svg",
      label: "Watershed Yatra",
    };
  }
  if (title.includes("integrity")) {
    return {
      src: "/images/logos/cvc-integrity.svg",
      label: "Integrity Pledge",
    };
  }
  return { src: "/images/logos/tn-govt.png", label: cert.provider };
}
