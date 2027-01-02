-- TrackFuel Qwen Food Photo Estimation Usage Tracking (per-user daily rate limit)

create table if not exists public.photo_estimation_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  count integer not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  unique (user_id, usage_date)
);

create index if not exists idx_photo_estimation_usage_user_date
  on public.photo_estimation_usage (user_id, usage_date desc);

alter table public.photo_estimation_usage enable row level security;

revoke all on table public.photo_estimation_usage from anon, public;
grant select on table public.photo_estimation_usage to authenticated;

drop policy if exists "Users view own photo usage" on public.photo_estimation_usage;
create policy "Users view own photo usage"
  on public.photo_estimation_usage
  for select
  to authenticated
  using (auth.uid() = user_id);

notify pgrst, 'reload schema';
