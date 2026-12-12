create table if not exists public.entries (
  id uuid primary key,
  name text not null,
  maps_url text not null default '',
  date date not null,
  rating numeric(3, 1) not null check (rating >= 0 and rating <= 10),
  review text not null default '',
  photos jsonb not null default '[]'::jsonb,
  cuisine text not null default '',
  dishes jsonb not null default '[]'::jsonb,
  created_at bigint not null
);

alter table public.entries enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.entries to authenticated;

drop policy if exists "journal entries read" on public.entries;
create policy "journal entries read" on public.entries
  for select to authenticated using (true);

drop policy if exists "journal entries insert" on public.entries;
create policy "journal entries insert" on public.entries
  for insert to authenticated with check (true);

drop policy if exists "journal entries update" on public.entries;
create policy "journal entries update" on public.entries
  for update to authenticated using (true) with check (true);

drop policy if exists "journal entries delete" on public.entries;
create policy "journal entries delete" on public.entries
  for delete to authenticated using (true);

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do update set public = false;

drop policy if exists "journal photos read" on storage.objects;
create policy "journal photos read" on storage.objects
  for select to authenticated using (bucket_id = 'photos');

drop policy if exists "journal photos insert" on storage.objects;
create policy "journal photos insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos');

drop policy if exists "journal photos update" on storage.objects;
create policy "journal photos update" on storage.objects
  for update to authenticated using (bucket_id = 'photos') with check (bucket_id = 'photos');

drop policy if exists "journal photos delete" on storage.objects;
create policy "journal photos delete" on storage.objects
  for delete to authenticated using (bucket_id = 'photos');
