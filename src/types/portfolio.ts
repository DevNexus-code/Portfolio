export type AvailabilityStatus =
  | "available"
  | "open_to_opportunities"
  | "busy"
  | "unavailable";

export type VerificationStatus =
  | "verified"
  | "pending_verification"
  | "self_reported";

export type ExperienceEntryType =
  | "internship"
  | "training"
  | "additional_training";

export type ProjectFilterCategory =
  | "All"
  | "Full Stack"
  | "Python"
  | "MERN"
  | "AI / Data"
  | "E-Commerce";

export interface ProfileRecord {
  id: string;
  slug: string;
  brand_name: string;
  full_name: string;
  designation: string;
  hero_headline: string;
  hero_description: string;
  bio: string;
  location: string;
  secondary_location?: string | null;
  email: string;
  phone: string;
  availability_status: AvailabilityStatus;
  availability_label: string;
  hero_portrait_url: string | null;
  hero_portrait_alt: string;
  resume_url: string | null;
  resume_filename: string | null;
  github_username: string | null;
  github_profile_url: string | null;
  github_verified: boolean;
  linkedin_url: string | null;
  instagram_username?: string | null;
  instagram_url?: string | null;
  is_published: boolean;
  updated_at?: string;
}

export interface ProjectImageRecord {
  id: string;
  project_id: string;
  image_url: string;
  caption: string | null;
  alt_text: string;
  display_order: number;
  is_published: boolean;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  title: string;
  category: string;
  categories: string[];
  short_summary: string;
  overview: string;
  problem_statement: string;
  solution: string;
  features: string[];
  tech_stack: string[];
  role_contribution: string | null;
  ownership_note: string | null;
  dev_status: string;
  github_url: string | null;
  live_demo_url: string | null;
  document_url?: string | null;
  thumbnail_url: string | null;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  images?: ProjectImageRecord[];
  updated_at?: string;
}

export interface SkillRecord {
  id: string;
  name: string;
  category: string;
  display_order: number;
  is_published: boolean;
}

export interface InternshipSupportingDoc {
  title: string;
  doc_type: string;
  file_name: string;
  mega_node_id: string;
  preview_kind: "image" | "pdf" | "none";
}

export interface ExperienceRecord {
  id: string;
  slug?: string;
  organization: string;
  role_title: string;
  entry_type: ExperienceEntryType;
  location_mode: string | null;
  period_label: string;
  start_date?: string | null;
  end_date?: string | null;
  duration_label?: string | null;
  status_label?: string | null;
  logo_url?: string | null;
  description: string | null;
  project_reference: string | null;
  responsibilities?: string[];
  technologies?: string[];
  skills_gained?: string[];
  learning_outcomes?: string[];
  slot_label?: string | null;
  certificate_node_id?: string | null;
  certificate_file_name?: string | null;
  supporting_docs?: InternshipSupportingDoc[];
  display_order: number;
  is_published: boolean;
}

export interface CertificationRecord {
  id: string;
  title: string;
  provider: string;
  issue_date: string | null;
  valid_until: string | null;
  credential_id: string | null;
  credential_url: string | null;
  certificate_image_url: string | null;
  mega_node_id?: string | null;
  preview_kind?: "image" | "pdf" | "none";
  file_name?: string | null;
  internship_id?: string | null;
  is_internship_certificate?: boolean;
  verification_status: VerificationStatus;
  category: string;
  display_order: number;
  is_published: boolean;
}

export interface EducationRecord {
  id: string;
  institution: string;
  degree_or_program: string;
  university_or_board: string | null;
  duration_label?: string | null;
  status_label?: string | null;
  completion_label: string | null;
  grade_or_cgpa: string | null;
  verification_status: VerificationStatus;
  notes: string | null;
  display_order: number;
  is_published: boolean;
}

export interface SocialLinkRecord {
  id: string;
  platform: string;
  label: string;
  url: string;
  is_verified: boolean;
  is_published: boolean;
  display_order: number;
}

export interface SiteSettingsRecord {
  id: string;
  site_key: string;
  site_title: string;
  site_description: string;
  canonical_url: string;
  og_image_url: string | null;
  seo_keywords: string[];
  hero_badge_text: string;
  show_availability_badge: boolean;
  show_github_section: boolean;
  show_digital_library?: boolean;
  github_sync_enabled: boolean;
  github_cache_ttl_minutes: number;
  footer_note: string;
  is_published: boolean;
}

export type DigitalLibraryCategory =
  | "Documents"
  | "Certificates"
  | "Projects"
  | "Images"
  | "Videos"
  | "Other Files";

export type LibraryPreviewKind =
  | "image"
  | "pdf"
  | "video"
  | "audio"
  | "text"
  | "none";

export interface MegaLibrarySourceRecord {
  id: string;
  label: string;
  source_type: "shared_url" | "approved_account_folder";
  mega_url: string | null;
  folder_name: string | null;
  default_category: DigitalLibraryCategory | null;
  is_approved_public: boolean;
  is_published: boolean;
  last_synced_at: string | null;
}

export interface MegaLibraryItemRecord {
  id: string;
  source_id: string | null;
  external_key: string;
  mega_node_id: string | null;
  file_name: string;
  folder_path: string;
  file_extension: string;
  mime_type: string;
  file_size: number;
  category: DigitalLibraryCategory;
  override_category: DigitalLibraryCategory | null;
  open_in_mega_url: string | null;
  mega_modified_at: string | null;
  is_approved_public: boolean;
  is_published: boolean;
  synced_at: string;
}

export interface PublicLibraryItem {
  id: string;
  fileName: string;
  folderPath: string;
  fileExtension: string;
  mimeType: string;
  fileSize: number;
  category: DigitalLibraryCategory;
  previewKind: LibraryPreviewKind;
  openInMegaUrl: string | null;
  modifiedAt: string | null;
}

export interface GitHubRepoRecord {
  id: string;
  github_id: number | null;
  owner_username: string;
  repo_name: string;
  full_name: string;
  description: string | null;
  override_description: string | null;
  html_url: string;
  homepage_url: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  is_fork: boolean;
  is_visible: boolean;
  is_featured: boolean;
  ownership_verified: boolean;
  linked_project_id: string | null;
  pushed_at: string | null;
  synced_at: string;
}

export interface ContactMessageRecord {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  status: "new" | "read" | "archived";
  ip_hash: string | null;
  created_at: string;
}

export interface PortfolioDataBundle {
  profile: ProfileRecord;
  siteSettings: SiteSettingsRecord;
  projects: ProjectRecord[];
  skills: SkillRecord[];
  experiences: ExperienceRecord[];
  certifications: CertificationRecord[];
  education: EducationRecord[];
  socialLinks: SocialLinkRecord[];
  githubRepos: GitHubRepoRecord[];
  dataSource: "supabase" | "seed";
}
