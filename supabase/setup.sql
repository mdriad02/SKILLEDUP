-- Skilled Up website: one-time Supabase setup.
-- Paste this whole file into Supabase → SQL Editor → New query, then click Run.
-- Safe to run more than once.

-- 1. All site content lives in one JSON row (id = 'main'), created by the app on first start.
create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Only the website server (service role key) may read or write it.
-- RLS on with no policies = no access through the public/anon API key.
alter table public.site_content enable row level security;
revoke all on table public.site_content from anon, authenticated;

-- 2. Public bucket for uploaded images and documents (website visitors need to see them).
-- 5 MB per file; uploads go through the server, which allows up to 4 MB.
insert into storage.buckets (id, name, public, file_size_limit)
values ('uploads', 'uploads', true, 5242880)
on conflict (id) do update set public = true, file_size_limit = 5242880;

-- 3. Make the new table visible to the API straight away.
notify pgrst, 'reload schema';
