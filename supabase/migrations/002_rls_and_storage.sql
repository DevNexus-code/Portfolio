-- ==============================================================================
-- Migration 002: Row Level Security (RLS) & Supabase Storage Policies
-- ==============================================================================

-- Helper: checks whether current authenticated Supabase Auth user is an active admin
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where id = auth.uid()
      and is_active = true
  );
$$;

revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to authenticated, anon;

-- Enable RLS on all tables
alter table public.admin_users enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_images enable row level security;
alter table public.skills enable row level security;
alter table public.experiences enable row level security;
alter table public.certifications enable row level security;
alter table public.education enable row level security;
alter table public.social_links enable row level security;
alter table public.site_settings enable row level security;
alter table public.contact_messages enable row level security;
alter table public.github_repos enable row level security;

-- ------------------------------------------------------------------------------
-- Admin Users: Authenticated user can read only their own row; no client writes
-- ------------------------------------------------------------------------------
drop policy if exists "admin_users_self_select" on public.admin_users;
create policy "admin_users_self_select"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = id);

-- ------------------------------------------------------------------------------
-- Public read for published records; active admin full CRUD
-- ------------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'projects',
    'skills',
    'experiences',
    'certifications',
    'education',
    'social_links',
    'site_settings'
  ]
  loop
    execute format('drop policy if exists "%1$s_public_read" on public.%1$I;', tbl);
    execute format(
      'create policy "%1$s_public_read" on public.%1$I for select to anon, authenticated using (is_published = true or public.is_active_admin());',
      tbl
    );

    execute format('drop policy if exists "%1$s_admin_insert" on public.%1$I;', tbl);
    execute format(
      'create policy "%1$s_admin_insert" on public.%1$I for insert to authenticated with check (public.is_active_admin());',
      tbl
    );

    execute format('drop policy if exists "%1$s_admin_update" on public.%1$I;', tbl);
    execute format(
      'create policy "%1$s_admin_update" on public.%1$I for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());',
      tbl
    );

    execute format('drop policy if exists "%1$s_admin_delete" on public.%1$I;', tbl);
    execute format(
      'create policy "%1$s_admin_delete" on public.%1$I for delete to authenticated using (public.is_active_admin());',
      tbl
    );
  end loop;
end $$;

-- ------------------------------------------------------------------------------
-- Project Images: Public read only if image AND parent project are published
-- ------------------------------------------------------------------------------
drop policy if exists "project_images_public_read" on public.project_images;
create policy "project_images_public_read"
  on public.project_images
  for select
  to anon, authenticated
  using (
    (
      is_published = true
      and exists (
        select 1 from public.projects p
        where p.id = project_id
          and p.is_published = true
      )
    )
    or public.is_active_admin()
  );

drop policy if exists "project_images_admin_insert" on public.project_images;
create policy "project_images_admin_insert"
  on public.project_images
  for insert
  to authenticated
  with check (public.is_active_admin());

drop policy if exists "project_images_admin_update" on public.project_images;
create policy "project_images_admin_update"
  on public.project_images
  for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "project_images_admin_delete" on public.project_images;
create policy "project_images_admin_delete"
  on public.project_images
  for delete
  to authenticated
  using (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- GitHub Repos: Public read when visible AND ownership verified (or admin)
-- ------------------------------------------------------------------------------
drop policy if exists "github_repos_public_read" on public.github_repos;
create policy "github_repos_public_read"
  on public.github_repos
  for select
  to anon, authenticated
  using (
    (is_visible = true and ownership_verified = true)
    or public.is_active_admin()
  );

drop policy if exists "github_repos_admin_insert" on public.github_repos;
create policy "github_repos_admin_insert"
  on public.github_repos
  for insert
  to authenticated
  with check (public.is_active_admin());

drop policy if exists "github_repos_admin_update" on public.github_repos;
create policy "github_repos_admin_update"
  on public.github_repos
  for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "github_repos_admin_delete" on public.github_repos;
create policy "github_repos_admin_delete"
  on public.github_repos
  for delete
  to authenticated
  using (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- Contact Messages: Strictly admin-only read/update/delete.
-- Public submissions must pass server-side validation, honeypot, and rate limit
-- via /api/contact using server-only SUPABASE_SERVICE_ROLE_KEY.
-- ------------------------------------------------------------------------------
drop policy if exists "contact_messages_admin_select" on public.contact_messages;
create policy "contact_messages_admin_select"
  on public.contact_messages
  for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "contact_messages_admin_update" on public.contact_messages;
create policy "contact_messages_admin_update"
  on public.contact_messages
  for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "contact_messages_admin_delete" on public.contact_messages;
create policy "contact_messages_admin_delete"
  on public.contact_messages
  for delete
  to authenticated
  using (public.is_active_admin());

-- ------------------------------------------------------------------------------
-- Supabase Storage Bucket & Policies: portfolio-media
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-media',
  'portfolio-media',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio_media_public_read" on storage.objects;
create policy "portfolio_media_public_read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'portfolio-media');

drop policy if exists "portfolio_media_admin_insert" on storage.objects;
create policy "portfolio_media_admin_insert"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'portfolio-media' and public.is_active_admin());

drop policy if exists "portfolio_media_admin_update" on storage.objects;
create policy "portfolio_media_admin_update"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_active_admin())
  with check (bucket_id = 'portfolio-media' and public.is_active_admin());

drop policy if exists "portfolio_media_admin_delete" on storage.objects;
create policy "portfolio_media_admin_delete"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'portfolio-media' and public.is_active_admin());
