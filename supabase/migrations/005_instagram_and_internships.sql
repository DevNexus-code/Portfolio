-- ==============================================================================
-- Migration 005: Add Instagram profile fields, structured Internship details,
-- and relational internship_id association on certifications
-- ==============================================================================

alter table public.profiles
  add column if not exists instagram_username text,
  add column if not exists instagram_url text;

alter table public.experiences
  add column if not exists slug text,
  add column if not exists start_date text,
  add column if not exists end_date text,
  add column if not exists duration_label text,
  add column if not exists status_label text default 'Completed',
  add column if not exists logo_url text,
  add column if not exists responsibilities text[] not null default '{}',
  add column if not exists technologies text[] not null default '{}',
  add column if not exists skills_gained text[] not null default '{}',
  add column if not exists learning_outcomes text[] not null default '{}';

alter table public.certifications
  add column if not exists internship_id uuid references public.experiences(id) on delete set null,
  add column if not exists is_internship_certificate boolean not null default false;

create index if not exists idx_certifications_internship_id
  on public.certifications (internship_id) where internship_id is not null;
