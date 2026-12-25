begin;

create table public.private_portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  record_ids uuid[] not null check (cardinality(record_ids) > 0),
  extra_photos jsonb not null default '{}' check (jsonb_typeof(extra_photos) = 'object'),
  revision integer not null default 0,
  updated_at timestamptz not null default now()
);

create index private_portfolios_user_updated_idx on public.private_portfolios (user_id, updated_at desc);
alter table public.private_portfolios enable row level security;
revoke all on public.private_portfolios from public, anon, authenticated;
grant select, insert, update on public.private_portfolios to authenticated;

create policy "read own portfolios" on public.private_portfolios
  for select to authenticated using (user_id = (select auth.uid()));
create policy "insert own portfolios" on public.private_portfolios
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "update own portfolios" on public.private_portfolios
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;
