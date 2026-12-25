begin;

create table public.year_plans (
  user_id uuid not null references auth.users(id) on delete cascade,
  year integer not null check (year between 1900 and 2200),
  goal text not null default '' check (char_length(goal) <= 600),
  achieved boolean not null default false,
  tasks jsonb not null default '[]' check (jsonb_typeof(tasks) = 'array'),
  revision integer not null default 0 check (revision >= 0),
  primary key (user_id, year),
  check (not achieved or length(btrim(goal)) > 0)
);

alter table public.year_plans enable row level security;
revoke all on public.year_plans from public, anon, authenticated;
grant select, insert, update on public.year_plans to authenticated;

create policy "read own year plans" on public.year_plans
  for select to authenticated using (user_id = (select auth.uid()));
create policy "insert own year plans" on public.year_plans
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "update own year plans" on public.year_plans
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
