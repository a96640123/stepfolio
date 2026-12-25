begin;

create type public.activity_category as enum (
  'school', 'club', 'competition', 'award', 'volunteer', 'leadership',
  'project', 'reading', 'personal', 'career'
);
create type public.visibility as enum ('private', 'public');

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null,
  bio text,
  avatar_path text,
  created_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 150),
  activity_date date not null default current_date,
  category public.activity_category not null,
  description text,
  role text,
  process text,
  learning text,
  memorable_moment text,
  next_step text,
  visibility public.visibility not null default 'private',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index activities_user_date_idx on public.activities (user_id, activity_date desc);

alter table public.profiles enable row level security;
alter table public.activities enable row level security;

revoke all on table public.profiles, public.activities from public, anon, authenticated;
grant select, insert, update, delete on table public.profiles, public.activities to authenticated;

create policy "own profiles"
  on public.profiles for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "own activities"
  on public.activities for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
