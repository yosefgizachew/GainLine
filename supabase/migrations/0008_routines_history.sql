-- Routines hierarchy (folders, archive, sort_order, routine_exercises, routine_sets) with strict RLS
alter table public.workout_routines
  add column if not exists notes text not null default '',
  add column if not exists folder text not null default 'General',
  add column if not exists is_archived boolean not null default false,
  add column if not exists sort_order integer not null default 0,
  add column if not exists source_block_id uuid;

create table if not exists public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_id uuid not null references public.workout_routines(id) on delete cascade,
  exercise_id text not null,
  sort_order integer not null default 0,
  superset_id text,
  rest_seconds integer not null default 90,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.routine_exercises enable row level security;
create policy "routine_exercises_owner" on public.routine_exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_routine_exercises_user on public.routine_exercises (user_id, routine_id, sort_order);

create table if not exists public.routine_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_exercise_id uuid not null references public.routine_exercises(id) on delete cascade,
  set_number integer not null,
  set_type text not null default 'working' check (set_type in ('warm-up', 'working', 'drop', 'failure')),
  target_weight_kg numeric(7,2),
  target_reps integer,
  rep_min integer,
  rep_max integer,
  target_rir integer,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.routine_sets enable row level security;
create policy "routine_sets_owner" on public.routine_sets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_routine_sets_user on public.routine_sets (user_id, routine_exercise_id, set_number);
