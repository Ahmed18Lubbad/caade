-- Applied to the caade-content Supabase project.
-- The single CMS admin Auth user must use this email.
create table if not exists public.site_content (
  id smallint primary key check (id = 1),
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
  on public.site_content for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert site content" on public.site_content;
create policy "Admin can insert site content"
  on public.site_content for insert
  to authenticated
  with check (((select auth.jwt()) ->> 'email') = 'ahmedlubbad920@gmail.com');

drop policy if exists "Admin can update site content" on public.site_content;
create policy "Admin can update site content"
  on public.site_content for update
  to authenticated
    using (((select auth.jwt()) ->> 'email') = 'ahmedlubbad920@gmail.com')
    with check (((select auth.jwt()) ->> 'email') = 'ahmedlubbad920@gmail.com');

grant select on public.site_content to anon, authenticated;
grant insert, update on public.site_content to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view site media" on storage.objects;
create policy "Public can view site media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'site-media');

drop policy if exists "Admin can upload site media" on storage.objects;
create policy "Admin can upload site media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'site-media'
    and ((select auth.jwt()) ->> 'email') = 'ahmedlubbad920@gmail.com'
  );
