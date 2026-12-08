-- LIFEVERSE save storage. Profiles are managed by the existing application schema;
-- this migration deliberately does not modify public.profiles.
create extension if not exists pgcrypto;

create table if not exists public.lives (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  origin text not null default 'Ghana',
  age integer not null default 0 check (age between 0 and 120),
  birth_year integer not null,
  current_year integer not null,
  occupation text not null default 'Baby',
  education text not null default 'Not started',
  money numeric(14,2) not null default 0 check (money >= 0),
  stats jsonb not null default '{"health":85,"happiness":75,"intelligence":50,"looks":50,"discipline":45}'::jsonb,
  relationships integer not null default 65 check (relationships between 0 and 100),
  reputation integer not null default 50 check (reputation between 0 and 100),
  history jsonb not null default '[]'::jsonb,
  is_alive boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lives_user_id_updated_at_idx on public.lives(user_id, updated_at desc);
alter table public.lives enable row level security;

drop policy if exists "Users can read their own lives" on public.lives;
drop policy if exists "Users can create their own lives" on public.lives;
drop policy if exists "Users can update their own lives" on public.lives;
drop policy if exists "Users can delete their own lives" on public.lives;

create policy "Users can read their own lives" on public.lives for select using (auth.uid() = user_id);
create policy "Users can create their own lives" on public.lives for insert with check (auth.uid() = user_id);
create policy "Users can update their own lives" on public.lives for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete their own lives" on public.lives for delete using (auth.uid() = user_id);

create or replace function public.set_life_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists lives_set_updated_at on public.lives;
create trigger lives_set_updated_at before update on public.lives
for each row execute function public.set_life_updated_at();
