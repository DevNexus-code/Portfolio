-- ==============================================================================
-- Migration 003: MEGA Cloud Digital Library (Sources & Curated Approved Items)
-- ==============================================================================

alter table public.site_settings
  add column if not exists show_digital_library boolean not null default true;

-- ------------------------------------------------------------------------------
-- 1. MEGA Library Sources (Admin-only visibility; holds approved share URLs or
--    explicitly allowlisted account folder names — never exposed directly to anon)
-- ------------------------------------------------------------------------------
create table if not exists public.mega_library_sources (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  source_type text not null default 'shared_url'
    check (source_type in ('shared_url', 'approved_account_folder')),
  mega_url text,
  folder_name text,
  default_category text
    check (default_category in ('Documents', 'Certificates', 'Projects', 'Images', 'Videos', 'Other Files')),
  is_approved_public boolean not null default false,
  is_published boolean not null default true,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_mega_library_sources_updated_at on public.mega_library_sources;
create trigger set_mega_library_sources_updated_at
  before update on public.mega_library_sources
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 2. MEGA Library Items (Synced read-only file metadata with public approval)
-- ------------------------------------------------------------------------------
create table if not exists public.mega_library_items (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references public.mega_library_sources(id) on delete cascade,
  external_key text not null unique,
  mega_node_id text,
  file_name text not null,
  folder_path text not null default 'Root',
  file_extension text not null default '',
  mime_type text not null default 'application/octet-stream',
  file_size bigint not null default 0,
  category text not null default 'Other Files'
    check (category in ('Documents', 'Certificates', 'Projects', 'Images', 'Videos', 'Other Files')),
  override_category text
    check (override_category in ('Documents', 'Certificates', 'Projects', 'Images', 'Videos', 'Other Files')),
  open_in_mega_url text,
  mega_modified_at timestamptz,
  is_approved_public boolean not null default false,
  is_published boolean not null default true,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_mega_library_items_public
  on public.mega_library_items (is_published, is_approved_public, category, folder_path);

drop trigger if exists set_mega_library_items_updated_at on public.mega_library_items;
create trigger set_mega_library_items_updated_at
  before update on public.mega_library_items
  for each row execute function public.handle_updated_at();

-- ------------------------------------------------------------------------------
-- 3. Row Level Security
-- ------------------------------------------------------------------------------
alter table public.mega_library_sources enable row level security;
alter table public.mega_library_items enable row level security;

-- mega_library_sources: Strictly admin-only (never expose raw source config to anon)
drop policy if exists "mega_library_sources_admin_select" on public.mega_library_sources;
create policy "mega_library_sources_admin_select"
  on public.mega_library_sources
  for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "mega_library_sources_admin_insert" on public.mega_library_sources;
create policy "mega_library_sources_admin_insert"
  on public.mega_library_sources
  for insert
  to authenticated
  with check (public.is_active_admin());

drop policy if exists "mega_library_sources_admin_update" on public.mega_library_sources;
create policy "mega_library_sources_admin_update"
  on public.mega_library_sources
  for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "mega_library_sources_admin_delete" on public.mega_library_sources;
create policy "mega_library_sources_admin_delete"
  on public.mega_library_sources
  for delete
  to authenticated
  using (public.is_active_admin());

-- mega_library_items: Public read ONLY when published AND explicitly approved for public sharing
drop policy if exists "mega_library_items_public_read" on public.mega_library_items;
create policy "mega_library_items_public_read"
  on public.mega_library_items
  for select
  to anon, authenticated
  using (
    (is_published = true and is_approved_public = true)
    or public.is_active_admin()
  );

drop policy if exists "mega_library_items_admin_insert" on public.mega_library_items;
create policy "mega_library_items_admin_insert"
  on public.mega_library_items
  for insert
  to authenticated
  with check (public.is_active_admin());

drop policy if exists "mega_library_items_admin_update" on public.mega_library_items;
create policy "mega_library_items_admin_update"
  on public.mega_library_items
  for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "mega_library_items_admin_delete" on public.mega_library_items;
create policy "mega_library_items_admin_delete"
  on public.mega_library_items
  for delete
  to authenticated
  using (public.is_active_admin());
