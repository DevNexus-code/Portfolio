import { SEED_PORTFOLIO_DATA } from "@/data/seed-portfolio";
import { cleanDocumentTitle } from "@/lib/library-helpers";
import type {
  CertificationRecord,
  ExperienceRecord,
  ProjectImageRecord,
  ProjectRecord,
  SkillRecord,
} from "@/types/portfolio";

const HIDDEN_SKILL_CATEGORIES = new Set(["cybersecurity"]);

const FORBIDDEN_PUBLIC_SKILL_RE =
  /mega\s*cloud|\bmega\b|smtp|resend|sendgrid|mailgun|nodemailer|gmail/i;

export function isPublicSkillAllowed(
  skill: Pick<SkillRecord, "name" | "category">
): boolean {
  const category = skill.category.trim().toLowerCase();
  if (HIDDEN_SKILL_CATEGORIES.has(category)) {
    return false;
  }
  return !FORBIDDEN_PUBLIC_SKILL_RE.test(skill.name);
}

export function getInternshipSlug(
  exp: Pick<ExperienceRecord, "id" | "slug" | "organization" | "role_title">
): string {
  if (exp.slug?.trim()) return exp.slug.trim();
  const base = `${exp.organization} ${exp.role_title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || exp.id;
}

export function getCertificationSlug(
  cert: Pick<CertificationRecord, "id" | "title" | "provider">
): string {
  const base = cleanDocumentTitle(cert.title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || cert.id;
}

export interface ResolvedInternshipDocument {
  id: string;
  title: string;
  subtitle: string;
  nodeId: string;
  fileName: string;
  previewKind: "image" | "pdf" | "none";
  staticImageUrl?: string | null;
  credentialId?: string | null;
  dateLabel?: string | null;
  roleLabel: string;
}

/**
 * Merges stored experience/internship entries with verified seed metadata
 * (slugs, logos, responsibilities, technologies, learning outcomes, and MEGA docs).
 */
export function enrichExperiencesWithSeed(
  experiencesRaw: ExperienceRecord[]
): ExperienceRecord[] {
  const seedByKey = new Map(
    SEED_PORTFOLIO_DATA.experiences.map((e) => [
      `${e.organization.toLowerCase()}::${e.role_title.toLowerCase()}`,
      e,
    ])
  );
  const seedById = new Map(
    SEED_PORTFOLIO_DATA.experiences.map((e) => [e.id, e])
  );

  return experiencesRaw.map((exp) => {
    const match =
      seedById.get(exp.id) ??
      seedByKey.get(
        `${exp.organization.toLowerCase()}::${exp.role_title.toLowerCase()}`
      );

    return {
      ...exp,
      slug: exp.slug?.trim() || match?.slug || getInternshipSlug(exp),
      slot_label: exp.slot_label ?? match?.slot_label ?? null,
      start_date: exp.start_date ?? match?.start_date ?? null,
      end_date: exp.end_date ?? match?.end_date ?? null,
      duration_label: exp.duration_label ?? match?.duration_label ?? null,
      status_label: exp.status_label ?? match?.status_label ?? "Completed",
      logo_url: exp.logo_url ?? match?.logo_url ?? null,
      responsibilities:
        exp.responsibilities && exp.responsibilities.length > 0
          ? exp.responsibilities
          : (match?.responsibilities ?? []),
      technologies:
        exp.technologies && exp.technologies.length > 0
          ? exp.technologies
          : (match?.technologies ?? []),
      skills_gained:
        exp.skills_gained && exp.skills_gained.length > 0
          ? exp.skills_gained
          : (match?.skills_gained ?? []),
      learning_outcomes:
        exp.learning_outcomes && exp.learning_outcomes.length > 0
          ? exp.learning_outcomes
          : (match?.learning_outcomes ?? []),
      certificate_node_id:
        exp.certificate_node_id ?? match?.certificate_node_id ?? null,
      certificate_file_name:
        exp.certificate_file_name ?? match?.certificate_file_name ?? null,
      supporting_docs:
        exp.supporting_docs && exp.supporting_docs.length > 0
          ? exp.supporting_docs
          : (match?.supporting_docs ?? []),
    };
  });
}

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
    const resolvedImages = imagesByProject
      ? (imagesByProject.get(proj.id) ?? proj.images ?? [])
      : (proj.images ?? []);
    return {
      ...proj,
      github_url: proj.github_url?.trim() || match?.github_url || null,
      live_demo_url:
        proj.live_demo_url?.trim() || match?.live_demo_url || null,
      document_url: proj.document_url?.trim() || match?.document_url || null,
      thumbnail_url: proj.thumbnail_url?.trim() || match?.thumbnail_url || null,
      images:
        resolvedImages.length > 0 ? resolvedImages : (match?.images ?? []),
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
      internship_id: cert.internship_id ?? match?.internship_id ?? null,
      is_internship_certificate:
        cert.is_internship_certificate ?? match?.is_internship_certificate ?? false,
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

/**
 * Separates internship-affiliated certificates from regular professional certifications
 * so internship certificates live cleanly inside their respective Internship Details pages.
 */
export function isPublicRegularCertification(
  cert: CertificationRecord,
  experiences: ExperienceRecord[] = []
): boolean {
  if (cert.is_published === false) return false;
  if (cert.is_internship_certificate) return false;
  if (cert.internship_id && cert.internship_id.trim().length > 0) return false;

  if (cert.mega_node_id) {
    const claimedNodeIds = new Set<string>();
    for (const exp of experiences) {
      if (exp.certificate_node_id) claimedNodeIds.add(exp.certificate_node_id);
      for (const doc of exp.supporting_docs ?? []) {
        if (doc.mega_node_id) claimedNodeIds.add(doc.mega_node_id);
      }
    }
    if (claimedNodeIds.has(cert.mega_node_id)) {
      return false;
    }
  }

  return true;
}

export function getRegularCertifications(
  certifications: CertificationRecord[],
  experiences: ExperienceRecord[] = []
): CertificationRecord[] {
  return certifications.filter((cert) =>
    isPublicRegularCertification(cert, experiences)
  );
}

/**
 * Collects every certificate & verified credential belonging to a specific internship
 * (relational certifications linked via internship_id, the primary internship certificate,
 * and supporting documents), deduplicated by MEGA node ID with clean titles.
 */
export function getInternshipRelatedDocuments(
  internship: ExperienceRecord,
  certifications: CertificationRecord[] = []
): ResolvedInternshipDocument[] {
  const docs: ResolvedInternshipDocument[] = [];
  const seenNodes = new Set<string>();

  // 1. Primary Internship Completion Certificate
  if (internship.certificate_node_id) {
    const rawFile =
      internship.certificate_file_name || `${internship.organization} Certificate.pdf`;
    seenNodes.add(internship.certificate_node_id);
    docs.push({
      id: `${internship.id}-primary-cert`,
      title: cleanDocumentTitle(
        `${internship.organization} — Internship Certificate`
      ),
      subtitle: internship.organization,
      nodeId: internship.certificate_node_id,
      fileName: rawFile,
      previewKind: rawFile.toLowerCase().endsWith(".pdf") ? "pdf" : "image",
      dateLabel: internship.period_label,
      roleLabel: "Internship Completion Certificate",
    });
  }

  // 2. Relationally linked certifications (certifications.internship_id === internship.id)
  for (const cert of certifications) {
    if (cert.is_published === false) continue;
    const isLinkedById = cert.internship_id === internship.id;
    const isLinkedByOrgFallback =
      !cert.internship_id &&
      cert.is_internship_certificate &&
      internship.organization.toLowerCase().includes(cert.provider.toLowerCase());

    if (!isLinkedById && !isLinkedByOrgFallback) continue;
    if (cert.mega_node_id && seenNodes.has(cert.mega_node_id)) continue;

    if (cert.mega_node_id) {
      seenNodes.add(cert.mega_node_id);
    }
    const rawFile = cert.file_name || `${cert.title}.pdf`;
    docs.push({
      id: cert.id,
      title: cleanDocumentTitle(cert.title),
      subtitle: cert.provider,
      nodeId: cert.mega_node_id || cert.id,
      fileName: rawFile,
      previewKind:
        cert.preview_kind ||
        (rawFile.toLowerCase().endsWith(".pdf") ? "pdf" : "image"),
      staticImageUrl: cert.certificate_image_url,
      credentialId: cert.credential_id,
      dateLabel: cert.valid_until || cert.issue_date || internship.period_label,
      roleLabel: "Related Certification",
    });
  }

  // 3. Supporting internship credentials & training certificates
  for (const doc of internship.supporting_docs ?? []) {
    if (!doc.mega_node_id || seenNodes.has(doc.mega_node_id)) continue;
    seenNodes.add(doc.mega_node_id);
    docs.push({
      id: `${internship.id}-${doc.mega_node_id}`,
      title: cleanDocumentTitle(doc.title),
      subtitle: internship.organization,
      nodeId: doc.mega_node_id,
      fileName: doc.file_name,
      previewKind: doc.preview_kind,
      dateLabel: internship.period_label,
      roleLabel: cleanDocumentTitle(doc.doc_type, "Credential"),
    });
  }

  return docs;
}
