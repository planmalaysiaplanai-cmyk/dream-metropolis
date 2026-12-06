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
