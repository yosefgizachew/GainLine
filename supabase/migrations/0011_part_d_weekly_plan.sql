-- Part D: Weekly program schedule & targets (user-scoped RLS)
create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  mode text not null default 'fixed' check (mode in ('fixed', 'flexible')),
  flexible_target_workouts integer not null default 4,
  missed_policy text not null default 'shift' check (missed_policy in ('skip', 'shift', 'reschedule')),
  repeat_weekly boolean not null default true,
  reminder_enabled boolean not null default false,
  reminder_time text not null default '18:00',
  updated_at timestamptz not null default now(),
  unique (user_id, week_start)
);
alter table public.weekly_plans enable row level security;
create policy "weekly_plans_owner" on public.weekly_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_weekly_plans_user on public.weekly_plans (user_id, week_start desc);

create table if not exists public.weekly_plan_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weekly_plan_id uuid not null references public.weekly_plans(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 1 and 7),
  slot_type text not null default 'rest' check (slot_type in ('rest', 'routine', 'block_session')),
  routine_id uuid,
  block_session_id uuid,
  label text not null default 'Rest',
  status text not null default 'planned' check (status in ('planned', 'completed', 'missed', 'shifted')),
  updated_at timestamptz not null default now(),
  unique (weekly_plan_id, day_of_week)
);
alter table public.weekly_plan_days enable row level security;
create policy "weekly_plan_days_owner" on public.weekly_plan_days
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists idx_weekly_plan_days_user on public.weekly_plan_days (user_id, weekly_plan_id);

create table if not exists public.weekly_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  workouts_per_week integer not null default 4,
  cardio_minutes_per_week integer not null default 90,
  daily_steps_target integer not null default 8000,
  protein_days_target integer not null default 6,
  avg_kcal_target integer not null default 2200,
  weight_rate_kg_per_week numeric(4,2) not null default 0,
  muscle_set_targets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.weekly_targets enable row level security;
create policy "weekly_targets_owner" on public.weekly_targets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
