-- TrackFuel Advanced Analytics: weekly report lifecycle + per-user layout/notification preferences

create table if not exists public.weekly_analytics_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  week_end date not null,
  status text not null check (status in ('early', 'finalized')),
  workout_count integer not null default 0,
  snapshot_json jsonb not null default '{}'::jsonb,
  early_notified_at timestamptz,
  final_notified_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, week_start)
);

create index if not exists idx_weekly_analytics_reports_user_week
  on public.weekly_analytics_reports (user_id, week_start desc);

alter table public.weekly_analytics_reports enable row level security;

revoke all on table public.weekly_analytics_reports from anon, public;
grant select, insert, update, delete on table public.weekly_analytics_reports to authenticated;

drop policy if exists "Users manage own weekly analytics reports" on public.weekly_analytics_reports;
create policy "Users manage own weekly analytics reports"
  on public.weekly_analytics_reports
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.analytics_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  layout_json jsonb not null default '[]'::jsonb,
  push_enabled boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.analytics_preferences enable row level security;

revoke all on table public.analytics_preferences from anon, public;
grant select, insert, update, delete on table public.analytics_preferences to authenticated;

drop policy if exists "Users manage own analytics preferences" on public.analytics_preferences;
create policy "Users manage own analytics preferences"
  on public.analytics_preferences
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
