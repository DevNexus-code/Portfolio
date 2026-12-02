import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import type {
  CertificationRecord,
  ProjectImageRecord,
  ProjectRecord,
} from "@/types/portfolio";

/**
 * Merges database/local project rows with verified seed defaults so existing
 * stored records automatically receive missing code, demo, doc, and preview links.
 */
export function enrichProjectsWithSeed(
  projectsRaw: ProjectRecord[],
  imagesByProject?: Map<string, ProjectImageRecord[]>
): ProjectRecord[] {
  const seedProjectMap = new Map(
    SEED_PORTFOLIO_DATA.projects.map((p) => [p.slug, p])
  );
  return projectsRaw.map((proj) => {
    const match = seedProjectMap.get(proj.slug);
    return {
      ...proj,
      github_url: proj.github_url?.trim() || match?.github_url || null,
      live_demo_url:
        proj.live_demo_url?.trim() || match?.live_demo_url || null,
      document_url: proj.document_url?.trim() || match?.document_url || null,
      thumbnail_url: proj.thumbnail_url?.trim() || match?.thumbnail_url || null,
      images: imagesByProject
        ? (imagesByProject.get(proj.id) ?? proj.images ?? [])
        : (proj.images ?? []),
    };
  });
}

/**
 * Merges database certification rows with verified seed metadata so minimal
 * SQL rows preserve their allowlisted MEGA document IDs and preview kinds.
 */
export function enrichCertificationsWithSeed(
  dbCertsRaw: CertificationRecord[]
): CertificationRecord[] {
  const seedCertMap = new Map(
    SEED_PORTFOLIO_DATA.certifications.map((c) => [
      `${c.provider.toLowerCase()}::${c.title.toLowerCase()}`,
      c,
    ])
  );
  const seenCertKeys = new Set<string>();
  const enriched: CertificationRecord[] = dbCertsRaw.map((cert) => {
    const key = `${cert.provider.toLowerCase()}::${cert.title.toLowerCase()}`;
    seenCertKeys.add(key);
    const match = seedCertMap.get(key);
    return {
      ...cert,
      mega_node_id: cert.mega_node_id ?? match?.mega_node_id ?? null,
      preview_kind: cert.preview_kind ?? match?.preview_kind ?? "none",
      file_name: cert.file_name ?? match?.file_name ?? null,
    };
  });
  for (const seedCert of SEED_PORTFOLIO_DATA.certifications) {
    const key = `${seedCert.provider.toLowerCase()}::${seedCert.title.toLowerCase()}`;
    if (!seenCertKeys.has(key)) {
      enriched.push(seedCert);
    }
  }
  return enriched;
}
