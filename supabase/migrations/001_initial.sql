-- Crystal AI v0.1.1: user-owned structure/project metadata.
-- Create a PRIVATE Storage bucket named `crystal-files` in the Supabase dashboard before using Save.

create extension if not exists pgcrypto;

create table if not exists public.structures (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  formula text,
  source_type text not null default 'upload' check (source_type in ('upload','example','external')),
  source_id text,
  source_url text,
  cif_storage_path text not null,
  space_group text,
  crystal_system text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  structure_id uuid references public.structures(id) on delete set null,
  settings_json jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists structures_owner_created_idx on public.structures(owner_id, created_at desc);
create index if not exists projects_owner_updated_idx on public.projects(owner_id, updated_at desc);

alter table public.structures enable row level security;
alter table public.projects enable row level security;

-- Idempotent policy reset: safe to rerun this migration during setup.
drop policy if exists "owners read structures" on public.structures;
drop policy if exists "owners insert structures" on public.structures;
drop policy if exists "owners update structures" on public.structures;
drop policy if exists "owners delete structures" on public.structures;
drop policy if exists "owners read projects" on public.projects;
drop policy if exists "owners insert projects" on public.projects;
drop policy if exists "owners update projects" on public.projects;
drop policy if exists "owners delete projects" on public.projects;
drop policy if exists "users upload own crystal files" on storage.objects;
drop policy if exists "users read own crystal files" on storage.objects;
drop policy if exists "users delete own crystal files" on storage.objects;

create policy "owners read structures" on public.structures for select to authenticated using (auth.uid() = owner_id);
create policy "owners insert structures" on public.structures for insert to authenticated with check (auth.uid() = owner_id);
create policy "owners update structures" on public.structures for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owners delete structures" on public.structures for delete to authenticated using (auth.uid() = owner_id);

create policy "owners read projects" on public.projects for select to authenticated using (auth.uid() = owner_id or is_public);
create policy "owners insert projects" on public.projects for insert to authenticated with check (auth.uid() = owner_id);
create policy "owners update projects" on public.projects for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owners delete projects" on public.projects for delete to authenticated using (auth.uid() = owner_id);

-- Storage RLS for a private bucket named crystal-files.
create policy "users upload own crystal files"
on storage.objects for insert to authenticated
with check (bucket_id = 'crystal-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users read own crystal files"
on storage.objects for select to authenticated
using (bucket_id = 'crystal-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "users delete own crystal files"
on storage.objects for delete to authenticated
using (bucket_id = 'crystal-files' and (storage.foldername(name))[1] = auth.uid()::text);
