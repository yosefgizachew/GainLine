-- TrackFuel — Phase 4 Schema: Cardio & Daily Steps
-- RLS enabled, indexed on (user_id, date), history preserved via deleted_at.

create table if not exists public.cardio_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  date date not null,
  activity_type text not null check (activity_type in ('run', 'walk', 'cycle', 'row', 'swim', 'stairs', 'other')),
  duration_min numeric(6,1) not null check (duration_min > 0),
  distance_km numeric(7,3) check (distance_km is null or distance_km >= 0),
  avg_hr integer check (avg_hr is null or (avg_hr between 30 and 250)),
  max_hr integer check (max_hr is null or (max_hr between 30 and 250)),
  calories integer check (calories is null or calories >= 0),
  rpe numeric(3,1) check (rpe is null or (rpe between 1 and 10)),
  zone_minutes jsonb not null default '{}'::jsonb,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_cardio_logs_user_date on public.cardio_logs (user_id, date);
alter table public.cardio_logs enable row level security;
create policy "Users manage own cardio logs"
  on public.cardio_logs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.step_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  date date not null,
  steps integer not null check (steps >= 0),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_step_logs_user_date on public.step_logs (user_id, date);
alter table public.step_logs enable row level security;
create policy "Users manage own step logs"
  on public.step_logs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
