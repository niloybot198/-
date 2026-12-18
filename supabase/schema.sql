-- Run this file in Supabase SQL Editor.
-- 1) Create your admin user in Supabase Authentication first.
-- 2) Replace YOUR_AUTH_USER_UUID below with that user's UUID and run the INSERT.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  title text,
  redirect_url text not null,
  image_path text not null,
  created_at timestamptz not null default now(),
  constraint valid_redirect_url check (redirect_url ~* '^https?://')
);

alter table public.admin_users enable row level security;
alter table public.photos enable row level security;

-- An authenticated user can see only their own admin membership row.
drop policy if exists "Admin can read own membership" on public.admin_users;
create policy "Admin can read own membership" on public.admin_users
for select to authenticated using (user_id = auth.uid());

-- Only listed admins may read/manage photo records (redirect_url stays private).
drop policy if exists "Admins manage photos" on public.photos;
create policy "Admins manage photos" on public.photos
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Public gallery RPC returns only safe fields, never the destination URL.
create or replace function public.public_gallery()
returns table(id uuid, title text, image_path text, created_at timestamptz)
language sql
security definer
set search_path = public
stable
as $$
  select p.id, p.title, p.image_path, p.created_at
  from public.photos p
  order by p.created_at desc;
$$;
revoke all on function public.public_gallery() from public;
grant execute on function public.public_gallery() to anon, authenticated;

-- Public image bucket. Upload/delete are restricted to admin membership.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gallery','gallery',true,8388608,array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 8388608,
allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "Admins upload gallery images" on storage.objects;
create policy "Admins upload gallery images" on storage.objects
for insert to authenticated with check (
  bucket_id = 'gallery' and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);
drop policy if exists "Admins update gallery images" on storage.objects;
create policy "Admins update gallery images" on storage.objects
for update to authenticated using (
  bucket_id = 'gallery' and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
) with check (
  bucket_id = 'gallery' and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);
drop policy if exists "Admins delete gallery images" on storage.objects;
create policy "Admins delete gallery images" on storage.objects
for delete to authenticated using (
  bucket_id = 'gallery' and exists (select 1 from public.admin_users a where a.user_id = auth.uid())
);

-- IMPORTANT: insert your admin membership after creating the Auth user:
-- insert into public.admin_users (user_id) values ('YOUR_AUTH_USER_UUID');
