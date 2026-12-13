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

-- A separate, opt-in snapshot. The owner and revision are assigned by the
-- database, and clients have no write privileges on either column.
create table if not exists public.learning_sync (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  payload json not null check (
    json_typeof(payload) = 'object' and
    coalesce(payload ->> 'format', '') = 'neon-reader-learning-backup' and
    octet_length(payload::text) <= 33554432
  )
);
alter table public.learning_sync enable row level security;
revoke all on public.learning_sync from public, anon, authenticated;
grant select, delete, insert(payload), update(payload) on public.learning_sync to authenticated;
drop policy if exists learning_sync_owner on public.learning_sync;
create policy learning_sync_owner on public.learning_sync for all to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create or replace function public.neon_refresh_revision() returns trigger
  language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := gen_random_uuid();
  return new;
end;
$$;
revoke execute on function public.neon_refresh_revision() from public, anon, authenticated;
drop trigger if exists refresh_revision on public.learning_sync;
create trigger refresh_revision before update on public.learning_sync
  for each row execute function public.neon_refresh_revision();
commit;
