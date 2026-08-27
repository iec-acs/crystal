-- Crystal AI v0.2: opt-in public read-only project sharing.
-- Safe to run after 001_initial.sql.
-- The crystal-files bucket stays PRIVATE. This migration only permits an
-- anonymous/authenticated GET for the exact CIF path attached to a structure
-- whose owner explicitly marked it public.

alter table public.structures
  add column if not exists is_public boolean not null default false;

create index if not exists structures_public_idx
  on public.structures(is_public) where is_public = true;
create index if not exists projects_public_idx
  on public.projects(is_public) where is_public = true;
create index if not exists structures_public_path_idx
  on public.structures(cif_storage_path) where is_public = true;

alter table public.structures enable row level security;
alter table public.projects enable row level security;

-- SELECT grants are still constrained by RLS.
grant select on public.structures, public.projects to anon, authenticated;

-- Owner policies remain explicit.
drop policy if exists "owners read structures" on public.structures;
create policy "owners read structures" on public.structures
for select to authenticated
using ((select auth.uid()) = owner_id);

drop policy if exists "owners read projects" on public.projects;
create policy "owners read projects" on public.projects
for select to authenticated
using ((select auth.uid()) = owner_id);

-- Public sharing is opt-in and read-only.
drop policy if exists "public read shared structures" on public.structures;
create policy "public read shared structures" on public.structures
for select to anon, authenticated
using (is_public = true);

drop policy if exists "public read shared projects" on public.projects;
create policy "public read shared projects" on public.projects
for select to anon, authenticated
using (is_public = true);

-- Cross-table Storage policy helper. It lives outside the exposed public
-- schema, runs with a pinned empty search_path, and exposes only a boolean.
create schema if not exists crystal_private;
revoke all on schema crystal_private from public;
grant usage on schema crystal_private to anon, authenticated;

create or replace function crystal_private.is_public_crystal_path(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.structures as s
    where s.cif_storage_path = object_name
      and s.is_public = true
  );
$$;

revoke all on function crystal_private.is_public_crystal_path(text) from public;
grant execute on function crystal_private.is_public_crystal_path(text) to anon, authenticated;

-- The bucket remains private. Do not permit anonymous object listing.
-- Supabase Storage uses SELECT for both listing and object download, so the
-- operation helper narrows this policy to authenticated-object GET/info only.
drop policy if exists "public read shared crystal files" on storage.objects;
create policy "public read shared crystal files" on storage.objects
for select to anon, authenticated
using (
  bucket_id = 'crystal-files'
  and storage.allow_any_operation(array[
    'object.get_authenticated_info',
    'object.get_authenticated'
  ])
  and crystal_private.is_public_crystal_path(name)
);
