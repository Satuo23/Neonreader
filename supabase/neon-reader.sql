begin;
create table if not exists public.read_later (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id uuid not null default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null default '' check (char_length(body) <= 80000),
  url text not null default '' check (char_length(url) <= 2048 and (url = '' or url ~* '^https?://')),
  language text not null check (language in ('en','tr')),
  created_at timestamptz not null default now(),
  primary key (owner_id, id),
  check (btrim(body) <> '' or url <> '')
);
alter table public.read_later enable row level security;
revoke all on public.read_later from public, anon, authenticated;
grant select, insert, delete on public.read_later to authenticated;
drop policy if exists read_later_select on public.read_later;
drop policy if exists read_later_insert on public.read_later;
drop policy if exists read_later_delete on public.read_later;
create policy read_later_select on public.read_later for select to authenticated using ((select auth.uid()) = owner_id);
create policy read_later_insert on public.read_later for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy read_later_delete on public.read_later for delete to authenticated using ((select auth.uid()) = owner_id);
commit;
