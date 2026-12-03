-- Safe to re-run: creates tables only if missing; never drops or alters data.
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  age int not null check (age between 1 and 120),
  weight numeric not null check (weight > 0),
  unit text not null default 'kg' check (unit in ('kg','lbs')),
  updated_at timestamptz not null default now()
);
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ts timestamptz not null default now(),
  title text not null,
  items jsonb not null default '[]',   -- [{name, portion, protein}]
  total numeric not null default 0,
  note text not null default '',
  uncertainty text not null default '',
  source text not null default 'manual' check (source in ('ai','manual')),
  created_at timestamptz not null default now()
);
create index if not exists meals_user_ts on public.meals (user_id, ts desc);
alter table public.profiles enable row level security;
alter table public.meals enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own meals" on public.meals;
create policy "own meals" on public.meals for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
