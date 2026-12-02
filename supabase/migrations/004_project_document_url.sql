-- ==============================================================================
-- Migration 004: Add project documentation link field (document_url)
-- ==============================================================================

alter table public.projects
  add column if not exists document_url text;
