-- Run this once in Supabase SQL Editor.
create table if not exists public.dream_metropolis_rankings (
  id text primary key check (id ~ '^[a-f0-9]{32}$'),
  player text not null check (char_length(player) between 1 and 30),
  city text not null check (char_length(city) between 1 and 40),
  level integer not null check (level between 1 and 5),
  complete boolean not null default false,
  score integer not null check (score between 0 and 100),
  seconds integer not null check (seconds between 1 and 86400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists dream_metropolis_rankings_order_idx
  on public.dream_metropolis_rankings (complete desc, level desc, score desc, seconds asc);

alter table public.dream_metropolis_rankings enable row level security;
revoke all on table public.dream_metropolis_rankings from anon, authenticated;
grant select, insert, update on table public.dream_metropolis_rankings to service_role;

-- The current Supabase secret-key format is evaluated as the `anon` role by
-- PostgREST. These policies expose only this leaderboard table; no other
-- project tables are affected. The Vercel API still validates every record.
grant select, insert, update on table public.dream_metropolis_rankings to anon;
drop policy if exists dream_metropolis_public_read on public.dream_metropolis_rankings;
drop policy if exists dream_metropolis_public_insert on public.dream_metropolis_rankings;
drop policy if exists dream_metropolis_public_update on public.dream_metropolis_rankings;
create policy dream_metropolis_public_read on public.dream_metropolis_rankings
  for select to anon using (true);
create policy dream_metropolis_public_insert on public.dream_metropolis_rankings
  for insert to anon with check (true);
create policy dream_metropolis_public_update on public.dream_metropolis_rankings
  for update to anon using (true) with check (true);
