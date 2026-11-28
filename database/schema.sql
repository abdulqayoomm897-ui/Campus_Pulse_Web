-- =====================================================================
-- Civic Connect - Supabase schema
-- Run this whole file once in: Supabase Dashboard -> SQL Editor -> New query
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- PROFILES (one row per auth user) ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  role        text not null default 'student' check (role in ('student','admin')),
  created_at  timestamptz not null default now()
);

-- auto-create a profile whenever someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- helper used by policies
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- ISSUES ----------
create table if not exists public.issues (
  id              uuid primary key default gen_random_uuid(),
  tracking_id     text not null unique default ('CUI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))),
  user_id         uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title           text not null check (char_length(title) between 5 and 120),
  description     text not null check (char_length(description) between 10 and 2000),
  category        text not null check (category in ('electricity','water','cleanliness','infrastructure','classroom_equipment','security','internet','other')),
  location_name   text not null,
  location_details text,
  priority        text not null default 'medium' check (priority in ('low','medium','high')),
  status          text not null default 'pending' check (status in ('pending','in_progress','resolved','rejected')),
  lat             double precision check (lat between -90 and 90),
  lng             double precision check (lng between -180 and 180),
  image_url       text,
  admin_response  text check (char_length(admin_response) <= 1000),
  upvote_count    integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
alter table public.issues add column if not exists tracking_id text;
alter table public.issues add column if not exists location_name text;
alter table public.issues add column if not exists location_details text;
alter table public.issues add column if not exists priority text not null default 'medium';
alter table public.issues add column if not exists admin_response text;
alter table public.issues add column if not exists updated_at timestamptz not null default now();
alter table public.issues drop constraint if exists issues_category_check;
alter table public.issues drop constraint if exists issues_status_check;
alter table public.issues drop constraint if exists issues_description_check;
alter table public.issues drop constraint if exists issues_priority_check;
alter table public.issues drop constraint if exists issues_location_name_check;
alter table public.issues drop constraint if exists issues_location_details_check;
alter table public.issues drop constraint if exists issues_admin_response_check;
alter table public.issues drop constraint if exists issues_tracking_id_check;
alter table public.issues drop constraint if exists issues_lat_lng_pair_check;
update public.issues set category = case category
  when 'lighting' then 'electricity'
  when 'waste' then 'cleanliness'
  when 'road' then 'infrastructure'
  when 'access' then 'infrastructure'
  when 'safety' then 'security'
  when 'transport' then 'other'
  when 'carpool' then 'other'
  else category
end;
update public.issues set status = 'pending' where status = 'open';
update public.issues set location_name = 'Other' where location_name is null or btrim(location_name) = '';
update public.issues set description = 'No additional details provided.' where description is null or btrim(description) = '';
update public.issues set tracking_id = 'CUI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16))
  where tracking_id is null or tracking_id !~ '^CUI-[A-F0-9]{16}$';
alter table public.issues alter column tracking_id set default ('CUI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)));
alter table public.issues alter column tracking_id set not null;
alter table public.issues alter column location_name set not null;
alter table public.issues alter column description set not null;
alter table public.issues alter column status set default 'pending';
alter table public.issues alter column lat drop not null;
alter table public.issues alter column lng drop not null;
alter table public.issues add constraint issues_category_check
  check (category in ('electricity','water','cleanliness','infrastructure','classroom_equipment','security','internet','other'));
alter table public.issues add constraint issues_status_check
  check (status in ('pending','in_progress','resolved','rejected'));
alter table public.issues add constraint issues_description_check check (char_length(description) between 10 and 2000);
alter table public.issues add constraint issues_priority_check check (priority in ('low','medium','high'));
alter table public.issues add constraint issues_location_name_check check (char_length(location_name) between 1 and 120);
alter table public.issues add constraint issues_location_details_check check (location_details is null or char_length(location_details) <= 300);
alter table public.issues add constraint issues_admin_response_check check (admin_response is null or char_length(admin_response) <= 1000);
alter table public.issues add constraint issues_tracking_id_check check (tracking_id ~ '^CUI-[A-F0-9]{16}$');
alter table public.issues add constraint issues_lat_lng_pair_check
  check ((lat is null) = (lng is null));
create index if not exists issues_created_idx on public.issues (created_at desc);
create index if not exists issues_status_idx  on public.issues (status);
create unique index if not exists issues_tracking_id_idx on public.issues (tracking_id);

-- ---------- REPORT STATUS HISTORY ----------
create table if not exists public.issue_status_history (
  id          uuid primary key default gen_random_uuid(),
  issue_id    uuid not null references public.issues(id) on delete cascade,
  status      text not null check (status in ('pending','in_progress','resolved','rejected')),
  response    text check (char_length(response) <= 1000),
  changed_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create or replace function public.record_issue_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.issue_status_history (issue_id, status, response, changed_by)
    values (new.id, new.status, new.admin_response, auth.uid());
  elsif new.status is distinct from old.status or new.admin_response is distinct from old.admin_response then
    insert into public.issue_status_history (issue_id, status, response, changed_by)
    values (new.id, new.status, new.admin_response, auth.uid());
  end if;
  return new;
end $$;
drop trigger if exists issues_status_history_trg on public.issues;
create trigger issues_status_history_trg
  after insert or update of status, admin_response on public.issues
  for each row execute function public.record_issue_status();
create or replace function public.touch_issue_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists issues_updated_at_trg on public.issues;
create trigger issues_updated_at_trg before update on public.issues
  for each row execute function public.touch_issue_updated_at();
insert into public.issue_status_history (issue_id, status, response)
select i.id, i.status, i.admin_response
from public.issues i
where not exists (select 1 from public.issue_status_history h where h.issue_id = i.id);

-- ---------- UPVOTES (one per user per issue) ----------
create table if not exists public.upvotes (
  issue_id   uuid not null references public.issues(id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (issue_id, user_id)
);

-- keep issues.upvote_count in sync
create or replace function public.sync_upvote_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'INSERT') then
    update public.issues set upvote_count = upvote_count + 1 where id = new.issue_id;
  elsif (tg_op = 'DELETE') then
    update public.issues set upvote_count = greatest(upvote_count - 1, 0) where id = old.issue_id;
  end if;
  return null;
end $$;

drop trigger if exists upvotes_count_trg on public.upvotes;
create trigger upvotes_count_trg
  after insert or delete on public.upvotes
  for each row execute function public.sync_upvote_count();

-- ---------- ROW LEVEL SECURITY ----------
alter table public.profiles enable row level security;
alter table public.issues   enable row level security;
alter table public.upvotes  enable row level security;
alter table public.issue_status_history enable row level security;

-- Profiles are visible only to their owner and admins.
drop policy if exists "profiles readable"  on public.profiles;
drop policy if exists "profiles owner read" on public.profiles;
drop policy if exists "profiles self edit" on public.profiles;
create policy "profiles owner read" on public.profiles for select using (auth.uid() = id or public.is_admin());
create policy "profiles self edit" on public.profiles for update using (auth.uid() = id);
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Issue content is public for campus coordination, but ownership identifiers remain private.
drop policy if exists "issues readable"      on public.issues;
drop policy if exists "issues insert own"    on public.issues;
drop policy if exists "issues update status" on public.issues;
drop policy if exists "issues delete"        on public.issues;
create policy "issues readable"      on public.issues for select using (true);
create policy "issues insert own"    on public.issues for insert to authenticated with check (auth.uid() = user_id);
create policy "issues update status" on public.issues for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "issues delete"        on public.issues for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

-- Column grants prevent clients from forging owners, tracking IDs, statuses, and vote totals.
revoke all on public.issues from anon, authenticated;
grant select (id, tracking_id, title, description, category, location_name, location_details, priority,
  status, lat, lng, image_url, admin_response, upvote_count, created_at, updated_at)
  on public.issues to anon, authenticated;
grant insert (title, description, category, location_name, location_details, priority, lat, lng, image_url)
  on public.issues to authenticated;
grant update (status, admin_response) on public.issues to authenticated;
grant delete on public.issues to authenticated;

drop policy if exists "issue status history readable" on public.issue_status_history;
create policy "issue status history readable" on public.issue_status_history for select using (true);
revoke all on public.issue_status_history from anon, authenticated;
grant select (issue_id, status, response, created_at) on public.issue_status_history to anon, authenticated;

-- upvotes
drop policy if exists "upvotes readable"   on public.upvotes;
drop policy if exists "upvotes own read" on public.upvotes;
drop policy if exists "upvotes insert own" on public.upvotes;
drop policy if exists "upvotes delete own" on public.upvotes;
create policy "upvotes own read" on public.upvotes for select to authenticated using (auth.uid() = user_id);
create policy "upvotes insert own" on public.upvotes for insert to authenticated with check (auth.uid() = user_id);
create policy "upvotes delete own" on public.upvotes for delete to authenticated using (auth.uid() = user_id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
revoke all on public.upvotes from anon, authenticated;
grant select (issue_id, user_id, created_at), insert (issue_id), delete on public.upvotes to authenticated;

-- ---------- STORAGE (photo uploads) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('issue-photos', 'issue-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "photos public read" on storage.objects;
drop policy if exists "photos upload own"  on storage.objects;
drop policy if exists "photos delete own" on storage.objects;
create policy "photos public read" on storage.objects for select using (bucket_id = 'issue-photos');
create policy "photos upload own"  on storage.objects for insert to authenticated
  with check (bucket_id = 'issue-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'issue-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- REALTIME (live map updates) ----------
do $$ begin
  alter publication supabase_realtime add table public.issues;
exception when duplicate_object then null; end $$;
