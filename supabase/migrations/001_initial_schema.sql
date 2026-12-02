-- ==============================================================================
-- Migration 001: NEXUS Portfolio & Admin Platform Core Schema
-- Target: Supabase PostgreSQL
-- ==============================================================================

create extension if not exists pgcrypto;

-- Automatic updated_at timestamp trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 1. Admin Users (Allowlist tied strictly to Supabase Auth users)
-- ------------------------------------------------------------------------------
create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('owner', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_users_active_email
  on public.admin_users (email) where is_active = true;

drop trigger if exists set_admin_users_updated_at on public.admin_users;
create trigger set_admin_users_updated_at
  before update on public.admin_users
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Profiles (Editable owner details, availability, hero portrait, resume)
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default 'primary',
  brand_name text not null default 'NEXUS',
  full_name text not null,
  designation text not null,
  hero_headline text not null,
  hero_description text not null,
  bio text not null,
  location text not null,
  email text not null,
  phone text not null,
  availability_status text not null default 'open_to_opportunities'
    check (availability_status in ('available', 'open_to_opportunities', 'busy', 'unavailable')),
  availability_label text not null default 'Open to Full Stack Opportunities',
  hero_portrait_url text,
  hero_portrait_alt text not null default 'Stylized 3D developer portrait placeholder for GOKULPRASANTH S',
  resume_url text,
  resume_filename text,
  github_username text,
  github_profile_url text,
  github_verified boolean not null default false,
  linkedin_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 3. Projects & Project Images
-- ------------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  categories text[] not null default '{}',
  short_summary text not null,
  overview text not null,
  problem_statement text not null,
  solution text not null,
  features text[] not null default '{}',
  tech_stack text[] not null default '{}',
  role_contribution text,
  ownership_note text,
  dev_status text not null default 'Completed',
  github_url text,
  live_demo_url text,
  thumbnail_url text,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_published_order
  on public.projects (is_published, display_order, created_at desc);

create index if not exists idx_projects_featured
  on public.projects (is_featured) where is_published = true;

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

create table if not exists public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  image_url text not null,
  caption text,
  alt_text text not null,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_images_project_order
  on public.project_images (project_id, display_order);

drop trigger if exists set_project_images_updated_at on public.project_images;
create trigger set_project_images_updated_at
  before update on public.project_images
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Skills
-- ------------------------------------------------------------------------------
create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category, name)
);

create index if not exists idx_skills_category_order
  on public.skills (is_published, category, display_order);

drop trigger if exists set_skills_updated_at on public.skills;
create trigger set_skills_updated_at
  before update on public.skills
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Experiences & Training
-- ------------------------------------------------------------------------------
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  role_title text not null,
  entry_type text not null default 'internship'
    check (entry_type in ('internship', 'training', 'additional_training')),
  location_mode text,
  period_label text not null,
  description text,
  project_reference text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization, role_title, period_label)
);

create index if not exists idx_experiences_order
  on public.experiences (is_published, entry_type, display_order);

drop trigger if exists set_experiences_updated_at on public.experiences;
create trigger set_experiences_updated_at
  before update on public.experiences
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 6. Certifications
-- ------------------------------------------------------------------------------
create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  provider text not null,
  issue_date text,
  valid_until text,
  credential_id text,
  credential_url text,
  certificate_image_url text,
  verification_status text not null default 'self_reported'
    check (verification_status in ('verified', 'pending_verification', 'self_reported')),
  category text not null default 'Technical',
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, title)
);

create index if not exists idx_certifications_provider_order
  on public.certifications (is_published, provider, display_order);

drop trigger if exists set_certifications_updated_at on public.certifications;
create trigger set_certifications_updated_at
  before update on public.certifications
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 7. Education
-- ------------------------------------------------------------------------------
create table if not exists public.education (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  degree_or_program text not null,
  university_or_board text,
  completion_label text,
  grade_or_cgpa text,
  verification_status text not null default 'pending_verification'
    check (verification_status in ('verified', 'pending_verification', 'self_reported')),
  notes text,
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution, degree_or_program)
);

create index if not exists idx_education_order
  on public.education (is_published, display_order);

drop trigger if exists set_education_updated_at on public.education;
create trigger set_education_updated_at
  before update on public.education
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 8. Social Links
-- ------------------------------------------------------------------------------
create table if not exists public.social_links (
  id uuid primary key default gen_random_uuid(),
  platform text not null unique,
  label text not null,
  url text not null,
  is_verified boolean not null default true,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_social_links_updated_at on public.social_links;
create trigger set_social_links_updated_at
  before update on public.social_links
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 9. Site Settings & SEO Configuration
-- ------------------------------------------------------------------------------
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(),
  site_key text not null unique default 'global',
  site_title text not null,
  site_description text not null,
  canonical_url text not null,
  og_image_url text,
  seo_keywords text[] not null default '{}',
  hero_badge_text text not null default 'NEXUS // FULL STACK ENGINEERING',
  show_availability_badge boolean not null default true,
  show_github_section boolean not null default true,
  github_sync_enabled boolean not null default true,
  github_cache_ttl_minutes integer not null default 30,
  footer_note text not null default 'Engineered with Next.js, TypeScript, Three.js, and Supabase.',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_site_settings_updated_at on public.site_settings;
create trigger set_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 10. Contact Messages (Protected inbox — server-validated submissions only)
-- ------------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  subject text not null,
  message text not null,
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_status_created
  on public.contact_messages (status, created_at desc);

drop trigger if exists set_contact_messages_updated_at on public.contact_messages;
create trigger set_contact_messages_updated_at
  before update on public.contact_messages
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 11. GitHub Repositories (Synced cache + admin curation & description overrides)
-- ------------------------------------------------------------------------------
create table if not exists public.github_repos (
  id uuid primary key default gen_random_uuid(),
  github_id bigint unique,
  owner_username text not null,
  repo_name text not null,
  full_name text not null unique,
  description text,
  override_description text,
  html_url text not null,
  homepage_url text,
  language text,
  stargazers_count integer not null default 0,
  forks_count integer not null default 0,
  topics text[] not null default '{}',
  is_fork boolean not null default false,
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  ownership_verified boolean not null default false,
  linked_project_id uuid references public.projects(id) on delete set null,
  pushed_at timestamptz,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_github_repos_visible_stars
  on public.github_repos (is_visible, is_featured desc, stargazers_count desc);

drop trigger if exists set_github_repos_updated_at on public.github_repos;
create trigger set_github_repos_updated_at
  before update on public.github_repos
  for each row execute function public.handle_updated_at();
