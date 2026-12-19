-- TrackFuel Adaptive Training Engine, Specialization Blocks, and Home Card Settings
-- Every table is strictly user-scoped with Row Level Security and indexed for fast lookups.

create table if not exists public.user_muscle_landmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  muscle text not null,
  mv integer not null default 4,
  mev integer not null default 8,
  mav integer not null default 14,
  mrv integer not null default 20,
  experience_level text not null default 'intermediate',
  updated_at timestamptz not null default now(),
  unique (user_id, muscle)
);
alter table public.user_muscle_landmarks enable row level security;
create policy "user_muscle_landmarks_owner" on public.user_muscle_landmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_user_muscle_landmarks_user on public.user_muscle_landmarks (user_id, muscle);

create table if not exists public.training_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_muscle text not null,
  region_emphasis text,
  block_weeks integer not null default 4,
  deload_enabled boolean not null default true,
  start_date date not null default current_date,
  status text not null default 'active' check (status in ('draft', 'active', 'completed', 'archived')),
  allow_over_mrv boolean not null default false,
  config_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.training_blocks enable row level security;
create policy "training_blocks_owner" on public.training_blocks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_training_blocks_user on public.training_blocks (user_id, start_date desc);

create table if not exists public.block_weeks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  block_id uuid not null references public.training_blocks(id) on delete cascade,
  week_number integer not null,
  is_deload boolean not null default false,
  target_rir integer not null default 2,
  weekly_sets_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.block_weeks enable row level security;
create policy "block_weeks_owner" on public.block_weeks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_block_weeks_user on public.block_weeks (user_id, block_id, week_number);

create table if not exists public.block_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  block_week_id uuid not null references public.block_weeks(id) on delete cascade,
  day_index integer not null,
  session_index integer not null default 1,
  slot_label text not null default 'Session',
  completed_workout_id uuid,
  updated_at timestamptz not null default now()
);
alter table public.block_sessions enable row level security;
create policy "block_sessions_owner" on public.block_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_block_sessions_user on public.block_sessions (user_id, block_week_id, day_index);

create table if not exists public.block_session_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  block_session_id uuid not null references public.block_sessions(id) on delete cascade,
  exercise_id text not null,
  sort_order integer not null default 0,
  sets integer not null default 3,
  rep_min integer not null default 8,
  rep_max integer not null default 12,
  target_rir integer not null default 2,
  suggested_weight numeric(7,2),
  updated_at timestamptz not null default now()
);
alter table public.block_session_exercises enable row level security;
create policy "block_session_exercises_owner" on public.block_session_exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_block_session_exercises_user on public.block_session_exercises (user_id, block_session_id, sort_order);

create table if not exists public.session_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id uuid not null,
  date date not null default current_date,
  muscle text not null,
  pump text not null check (pump in ('low', 'ok', 'great')),
  soreness text not null check (soreness in ('none', 'mild', 'still_sore', 'too_sore')),
  joint_pain text not null check (joint_pain in ('none', 'mild', 'limiting')),
  difficulty text not null check (difficulty in ('easy', 'moderate', 'hard', 'max')),
  updated_at timestamptz not null default now()
);
alter table public.session_feedback enable row level security;
create policy "session_feedback_owner" on public.session_feedback
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_session_feedback_user_date on public.session_feedback (user_id, date desc);

create table if not exists public.weekly_muscle_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  muscle text not null,
  hard_sets numeric(6,1) not null default 0,
  volume_load_kg numeric(10,1) not null default 0,
  updated_at timestamptz not null default now(),
  unique (user_id, week_start, muscle)
);
alter table public.weekly_muscle_summaries enable row level security;
create policy "weekly_muscle_summaries_owner" on public.weekly_muscle_summaries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_weekly_muscle_summaries_user on public.weekly_muscle_summaries (user_id, week_start desc);

create table if not exists public.home_card_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  cards_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.home_card_settings enable row level security;
create policy "home_card_settings_owner" on public.home_card_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
