import { z } from "zod";

const optionalHttpUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with https:// or http://" }
  );

const optionalHttpOrLocalPath = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null))
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith("/") && !val.startsWith("//")) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with https://, http://, or /" }
  );

const optionalRecordId = z.string().trim().min(1).max(120).optional();

export const contactSubmissionSchema = z.object({
  sender_name: z
    .string()
    .trim()
    .min(2, "Please provide your name (at least 2 characters).")
    .max(100, "Name must be 100 characters or fewer."),
  sender_email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(160, "Email address is too long."),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(150, "Subject must be 150 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(3000, "Message must be 3000 characters or fewer."),
  // Honeypot field — must stay empty for real users
  company_website: z.string().max(0).optional().default(""),
  // Client render timestamp for basic bot timing guard
  form_started_at: z.number().optional(),
});

export type ContactSubmissionInput = z.infer<typeof contactSubmissionSchema>;

export const profileUpdateSchema = z.object({
  brand_name: z.string().trim().min(2).max(40),
  full_name: z.string().trim().min(2).max(120),
  designation: z.string().trim().min(3).max(200),
  hero_headline: z.string().trim().min(5).max(220),
  hero_description: z.string().trim().min(10).max(500),
  bio: z.string().trim().min(20).max(2500),
  location: z.string().trim().min(2).max(120),
  secondary_location: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(5).max(40),
  availability_status: z.enum([
    "available",
    "open_to_opportunities",
    "busy",
    "unavailable",
  ]),
  availability_label: z.string().trim().min(2).max(120),
  hero_portrait_url: optionalHttpOrLocalPath,
  hero_portrait_alt: z.string().trim().min(4).max(200),
  resume_url: optionalHttpOrLocalPath,
  resume_filename: z.string().trim().max(180).optional().nullable(),
  github_username: z
    .string()
    .trim()
    .max(60)
    .regex(/^[a-zA-Z0-9-]*$/, "Invalid GitHub username format.")
    .optional()
    .nullable(),
  github_profile_url: optionalHttpUrl,
  github_verified: z.boolean().default(false),
  linkedin_url: optionalHttpUrl,
  instagram_username: z
    .string()
    .trim()
    .max(80)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
  instagram_url: optionalHttpUrl,
  is_published: z.boolean().default(true),
});

export const projectUpsertSchema = z.object({
  id: optionalRecordId,
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens."),
  title: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(60),
  categories: z.array(z.string().trim().min(1).max(60)).min(1),
  short_summary: z.string().trim().min(10).max(400),
  overview: z.string().trim().min(10).max(2500),
  problem_statement: z.string().trim().min(10).max(2000),
  solution: z.string().trim().min(10).max(2000),
  features: z.array(z.string().trim().min(1).max(220)),
  tech_stack: z.array(z.string().trim().min(1).max(80)).min(1),
  role_contribution: z.string().trim().max(240).optional().nullable(),
  ownership_note: z.string().trim().max(320).optional().nullable(),
  dev_status: z.string().trim().min(2).max(60),
  github_url: optionalHttpUrl,
  live_demo_url: optionalHttpUrl,
  document_url: optionalHttpOrLocalPath,
  thumbnail_url: optionalHttpOrLocalPath,
  is_featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
  display_order: z.number().int().min(0).max(999).default(0),
});

export const skillUpsertSchema = z.object({
  id: optionalRecordId,
  name: z.string().trim().min(1).max(80),
  category: z.string().trim().min(2).max(80),
  display_order: z.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export const experienceUpsertSchema = z.object({
  id: optionalRecordId,
  slug: z.string().trim().max(160).optional(),
  organization: z.string().trim().min(2).max(160),
  role_title: z.string().trim().min(2).max(180),
  entry_type: z.enum(["internship", "training", "additional_training"]),
  location_mode: z.string().trim().max(100).optional().nullable(),
  period_label: z.string().trim().min(2).max(120),
  start_date: z.string().trim().max(80).optional().nullable(),
  end_date: z.string().trim().max(80).optional().nullable(),
  duration_label: z.string().trim().max(120).optional().nullable(),
  status_label: z.string().trim().max(60).optional().nullable(),
  logo_url: optionalHttpOrLocalPath,
  description: z.string().trim().max(2000).optional().nullable(),
  project_reference: z.string().trim().max(200).optional().nullable(),
  responsibilities: z.array(z.string().trim().min(1).max(320)).optional(),
  technologies: z.array(z.string().trim().min(1).max(80)).optional(),
  skills_gained: z.array(z.string().trim().min(1).max(200)).optional(),
  learning_outcomes: z.array(z.string().trim().min(1).max(320)).optional(),
  display_order: z.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export const certificationUpsertSchema = z.object({
  id: optionalRecordId,
  title: z.string().trim().min(2).max(220),
  provider: z.string().trim().min(2).max(120),
  issue_date: z.string().trim().max(80).optional().nullable(),
  valid_until: z.string().trim().max(100).optional().nullable(),
  credential_id: z.string().trim().max(120).optional().nullable(),
  credential_url: optionalHttpUrl,
  certificate_image_url: optionalHttpOrLocalPath,
  internship_id: z.string().trim().max(120).optional().nullable(),
  is_internship_certificate: z.boolean().optional().default(false),
  verification_status: z.enum(["verified", "pending_verification", "self_reported"]),
  category: z.string().trim().min(2).max(80).default("Technical"),
  display_order: z.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export const educationUpsertSchema = z.object({
  id: optionalRecordId,
  institution: z.string().trim().min(2).max(200),
  degree_or_program: z.string().trim().min(2).max(180),
  university_or_board: z.string().trim().max(160).optional().nullable(),
  completion_label: z.string().trim().max(100).optional().nullable(),
  grade_or_cgpa: z.string().trim().max(100).optional().nullable(),
  verification_status: z.enum(["verified", "pending_verification", "self_reported"]),
  notes: z.string().trim().max(500).optional().nullable(),
  display_order: z.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export const siteSettingsUpdateSchema = z.object({
  site_title: z.string().trim().min(5).max(160),
  site_description: z.string().trim().min(10).max(320),
  canonical_url: z.string().trim().url(),
  og_image_url: optionalHttpOrLocalPath,
  seo_keywords: z.array(z.string().trim().min(1).max(60)),
  hero_badge_text: z.string().trim().min(2).max(120),
  show_availability_badge: z.boolean(),
  show_github_section: z.boolean(),
  show_digital_library: z.boolean().optional().default(true),
  github_sync_enabled: z.boolean(),
  github_cache_ttl_minutes: z.number().int().min(5).max(1440),
  footer_note: z.string().trim().min(3).max(240),
  is_published: z.boolean().default(true),
});

export const DIGITAL_LIBRARY_CATEGORIES = [
  "Documents",
  "Certificates",
  "Projects",
  "Images",
  "Videos",
  "Other Files",
] as const;

export function isValidMegaShareUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    const validHost =
      parsed.hostname === "mega.nz" ||
      parsed.hostname === "www.mega.nz" ||
      parsed.hostname === "mega.co.nz";
    if (parsed.protocol !== "https:" || !validHost) return false;
    return (
      parsed.pathname.startsWith("/folder/") ||
      parsed.pathname.startsWith("/file/") ||
      parsed.hash.startsWith("#!") ||
      parsed.hash.startsWith("#F!")
    );
  } catch {
    return false;
  }
}

export const megaSourceUpsertSchema = z
  .object({
    id: optionalRecordId,
    label: z.string().trim().min(2).max(120),
    source_type: z.enum(["shared_url", "approved_account_folder"]),
    mega_url: z.string().trim().optional().nullable(),
    folder_name: z.string().trim().max(120).optional().nullable(),
    default_category: z
      .enum(DIGITAL_LIBRARY_CATEGORIES)
      .optional()
      .nullable(),
    is_approved_public: z.boolean().default(false),
    is_published: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.source_type === "shared_url") {
      if (!data.mega_url || !isValidMegaShareUrl(data.mega_url)) {
        ctx.addIssue({
          code: "custom",
          path: ["mega_url"],
          message:
            "Provide a valid public MEGA share URL (https://mega.nz/folder/... or /file/...).",
        });
      }
    } else if (!data.folder_name || data.folder_name.trim().length < 1) {
      ctx.addIssue({
        code: "custom",
        path: ["folder_name"],
        message: "Provide the exact approved MEGA folder name.",
      });
    }
  });

export const megaItemUpdateSchema = z.object({
  id: z.string().trim().min(1).max(120),
  override_category: z.enum(DIGITAL_LIBRARY_CATEGORIES).optional().nullable(),
  is_approved_public: z.boolean(),
  is_published: z.boolean(),
});

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
]);

export const ALLOWED_RESUME_MIME_TYPES = new Set(["application/pdf"]);

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type UploadKind = "portrait" | "project" | "certificate" | "resume" | "og";

export function validateUploadMagicBytes(
  bytes: Uint8Array,
  mimeType: string
): { valid: boolean; reason?: string } {
  if (bytes.length < 12) {
    return { valid: false, reason: "File is too small or corrupted." };
  }

  if (mimeType === "image/png") {
    const isPng =
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47;
    return isPng
      ? { valid: true }
      : { valid: false, reason: "File header does not match PNG signature." };
  }

  if (mimeType === "image/jpeg") {
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    return isJpeg
      ? { valid: true }
      : { valid: false, reason: "File header does not match JPEG signature." };
  }

  if (mimeType === "image/webp") {
    const riff =
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46;
    const webp =
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;
    return riff && webp
      ? { valid: true }
      : { valid: false, reason: "File header does not match WebP signature." };
  }

  if (mimeType === "image/avif") {
    const ftyp =
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70;
    return ftyp
      ? { valid: true }
      : { valid: false, reason: "File header does not match AVIF signature." };
  }

  if (mimeType === "application/pdf") {
    const isPdf =
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d;
    return isPdf
      ? { valid: true }
      : { valid: false, reason: "File header does not match PDF signature." };
  }

  return { valid: false, reason: "Unsupported MIME type." };
}

export function sanitizeUploadFilename(originalName: string): string {
  const leaf = originalName.split(/[\\/]/).pop() ?? "asset";
  const base = leaf
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/-+/g, "-")
    .replace(/-+\./g, ".")
    .replace(/^[.-]+|[.-]+$/g, "");
  return base.slice(0, 80) || "asset";
}

export function isAllowedHref(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    );
  } catch {
    return url.startsWith("/") && !url.startsWith("//");
  }
}
