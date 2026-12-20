-- Non-destructive exercise identity restructure + exercise_aliases + user preferences
-- Existing workouts, sets, PRs, and routines keep their exercise_id/slug references unchanged.

alter table public.exercises
  add column if not exists movement text,
  add column if not exists variant text default '',
  add column if not exists laterality text default 'bilateral' check (laterality in ('bilateral', 'unilateral')),
  add column if not exists implied_equipment boolean not null default false,
  add column if not exists display_name_override text,
  add column if not exists canonical_key text;

create index if not exists idx_exercises_canonical_key on public.exercises (canonical_key);

create table if not exists public.exercise_aliases (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  alias text not null,
  alias_normalized text not null,
  kind text not null default 'generated' check (kind in ('generated', 'curated', 'source_name', 'user')),
  created_at timestamptz not null default now(),
  unique (exercise_id, alias_normalized)
);
alter table public.exercise_aliases enable row level security;
create policy "exercise_aliases_read_all" on public.exercise_aliases for select using (true);
create index if not exists idx_exercise_aliases_norm on public.exercise_aliases (alias_normalized);

create table if not exists public.user_exercise_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  custom_name text,
  note text,
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_id)
);
alter table public.user_exercise_preferences enable row level security;
create policy "user_exercise_prefs_owner" on public.user_exercise_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
