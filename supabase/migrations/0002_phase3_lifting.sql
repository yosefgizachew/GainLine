-- TrackFuel — Phase 3 Schema: Lifting Logger, Exercise Library, Media & Pre-Aggregated Summaries
-- RLS enabled on every user table; history never deleted or truncated.

-- ============================================================
-- 1. Muscle Groups Taxonomy
-- ============================================================
create table if not exists public.muscle_groups (
  slug text primary key,
  name text not null,
  sort_order integer not null
);

insert into public.muscle_groups (slug, name, sort_order) values
  ('chest', 'Chest', 1),
  ('back', 'Back', 2),
  ('shoulders', 'Shoulders', 3),
  ('biceps', 'Biceps', 4),
  ('triceps', 'Triceps', 5),
  ('forearms', 'Forearms', 6),
  ('quads', 'Quads', 7),
  ('hamstrings', 'Hamstrings', 8),
  ('glutes', 'Glutes', 9),
  ('calves', 'Calves', 10),
  ('abs', 'Abs / Core', 11),
  ('adductors', 'Adductors', 12),
  ('abductors', 'Abductors', 13),
  ('neck', 'Neck', 14)
on conflict (slug) do nothing;

alter table public.muscle_groups enable row level security;
create policy "Muscle groups readable by authenticated users"
  on public.muscle_groups for select to authenticated using (true);

-- ============================================================
-- 2. Exercises (global user_id IS NULL read-only; custom private to user)
-- ============================================================
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  primary_muscle text not null references public.muscle_groups(slug),
  secondary_muscles text[] not null default '{}',
  region_emphasis text not null default 'general',
  equipment text[] not null default '{}',
  mechanic text not null check (mechanic in ('compound', 'isolation')),
  force text not null check (force in ('push', 'pull', 'legs', 'core')),
  level text not null default 'intermediate' check (level in ('beginner', 'intermediate', 'advanced')),
  instructions text[] not null default '{}',
  cues text[] not null default '{}',
  common_mistakes text[] not null default '{}',
  aliases text[] not null default '{}',
  popularity_rank integer not null default 1000,
  is_featured boolean not null default false,
  source text not null default 'curated' check (source in ('free-exercise-db', 'provider', 'curated', 'custom')),
  user_id uuid references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists idx_exercises_global_slug
  on public.exercises (slug) where user_id is null;
create index if not exists idx_exercises_primary_pop
  on public.exercises (primary_muscle, popularity_rank);
create index if not exists idx_exercises_user
  on public.exercises (user_id);

alter table public.exercises enable row level security;

create policy "Global and own exercises readable"
  on public.exercises for select to authenticated
  using (user_id is null or auth.uid() = user_id);
create policy "Users insert own custom exercises"
  on public.exercises for insert to authenticated
  with check (auth.uid() = user_id and source = 'custom');
create policy "Users update own custom exercises"
  on public.exercises for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 3. Exercise Media (provider-agnostic, commercial_ok gated)
-- ============================================================
create table if not exists public.exercise_media (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  provider text not null,
  type text not null check (type in ('mp4', 'webm', 'gif', 'image')),
  url text not null,
  license_terms_url text not null default '',
  commercial_ok boolean not null default false,
  attribution_text text not null default '',
  verified_at timestamptz,
  sort_order integer not null default 0
);

create index if not exists idx_exercise_media_exercise on public.exercise_media (exercise_id);

alter table public.exercise_media enable row level security;
create policy "Exercise media readable by authenticated users"
  on public.exercise_media for select to authenticated using (true);

-- ============================================================
-- 4. Workouts, Workout Exercises, Sets, Routines
-- ============================================================
create table if not exists public.workout_routines (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_workout_routines_user on public.workout_routines (user_id, updated_at);
alter table public.workout_routines enable row level security;
create policy "Users manage own routines"
  on public.workout_routines for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.workouts (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  notes text not null default '',
  routine_id uuid references public.workout_routines(id) on delete set null,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_workouts_user_started on public.workouts (user_id, started_at);
alter table public.workouts enable row level security;
create policy "Users manage own workouts"
  on public.workouts for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.workout_exercises (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_id text not null,
  sort_order integer not null default 0,
  superset_id text,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_workout_exercises_workout on public.workout_exercises (user_id, workout_id);
alter table public.workout_exercises enable row level security;
create policy "Users manage own workout exercises"
  on public.workout_exercises for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.sets (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  workout_id uuid not null references public.workouts(id) on delete cascade,
  workout_exercise_id uuid not null references public.workout_exercises(id) on delete cascade,
  exercise_id text not null,
  set_number integer not null default 1,
  weight_kg numeric(7,3) not null default 0 check (weight_kg >= 0),
  reps integer not null default 0 check (reps >= 0),
  rir numeric(3,1) check (rir is null or (rir >= 0 and rir <= 10)),
  rpe numeric(3,1) check (rpe is null or (rpe >= 1 and rpe <= 10)),
  set_type text not null default 'working' check (set_type in ('warm-up', 'working', 'drop', 'failure')),
  notes text not null default '',
  superset_id text,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_sets_user_exercise_completed
  on public.sets (user_id, exercise_id, completed_at);
alter table public.sets enable row level security;
create policy "Users manage own sets"
  on public.sets for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 5. Pre-aggregated Weekly Summaries (charts never scan raw sets)
-- ============================================================
create table if not exists public.exercise_weekly_summaries (
  user_id uuid not null references auth.users(id) on delete restrict,
  exercise_id text not null,
  week_start date not null,
  hard_sets integer not null default 0,
  total_reps integer not null default 0,
  total_volume_kg numeric(12,2) not null default 0,
  best_weight_kg numeric(7,3) not null default 0,
  best_e1rm_kg numeric(7,3) not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id, week_start)
);

alter table public.exercise_weekly_summaries enable row level security;
create policy "Users read own exercise summaries"
  on public.exercise_weekly_summaries for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.refresh_exercise_weekly_summary()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := coalesce(new.user_id, old.user_id);
  v_ex text := coalesce(new.exercise_id, old.exercise_id);
  v_ts timestamptz := coalesce(new.completed_at, old.completed_at, now());
  v_week date := date_trunc('week', v_ts)::date;
begin
  if coalesce(new.completed_at, old.completed_at) is null then
    return coalesce(new, old);
  end if;

  insert into public.exercise_weekly_summaries (
    user_id, exercise_id, week_start, hard_sets, total_reps, total_volume_kg, best_weight_kg, best_e1rm_kg, updated_at
  )
  select
    v_uid,
    v_ex,
    v_week,
    count(*) filter (where set_type <> 'warm-up'),
    coalesce(sum(reps) filter (where set_type <> 'warm-up'), 0),
    coalesce(sum(weight_kg * reps) filter (where set_type <> 'warm-up'), 0),
    coalesce(max(weight_kg) filter (where set_type <> 'warm-up'), 0),
    coalesce(max(weight_kg * (1 + reps / 30.0)) filter (where set_type <> 'warm-up' and reps > 0), 0),
    now()
  from public.sets
  where user_id = v_uid
    and exercise_id = v_ex
    and deleted_at is null
    and completed_at is not null
    and date_trunc('week', completed_at)::date = v_week
  on conflict (user_id, exercise_id, week_start) do update set
    hard_sets = excluded.hard_sets,
    total_reps = excluded.total_reps,
    total_volume_kg = excluded.total_volume_kg,
    best_weight_kg = excluded.best_weight_kg,
    best_e1rm_kg = excluded.best_e1rm_kg,
    updated_at = now();

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_sets_weekly_summary on public.sets;
create trigger trg_sets_weekly_summary
  after insert or update on public.sets
  for each row execute function public.refresh_exercise_weekly_summary();
