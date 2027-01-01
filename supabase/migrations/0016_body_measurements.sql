-- TrackFuel Monthly Body Measurements: one entry per user per month, partial entries supported

create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key text not null check (month_key ~ '^\d{4}-\d{2}$'),
  recorded_date date not null,
  chest_cm numeric(6,2) check (chest_cm is null or (chest_cm > 0 and chest_cm <= 400)),
  waist_cm numeric(6,2) check (waist_cm is null or (waist_cm > 0 and waist_cm <= 400)),
  shoulders_cm numeric(6,2) check (shoulders_cm is null or (shoulders_cm > 0 and shoulders_cm <= 400)),
  left_arm_cm numeric(6,2) check (left_arm_cm is null or (left_arm_cm > 0 and left_arm_cm <= 400)),
  right_arm_cm numeric(6,2) check (right_arm_cm is null or (right_arm_cm > 0 and right_arm_cm <= 400)),
  left_thigh_cm numeric(6,2) check (left_thigh_cm is null or (left_thigh_cm > 0 and left_thigh_cm <= 400)),
  right_thigh_cm numeric(6,2) check (right_thigh_cm is null or (right_thigh_cm > 0 and right_thigh_cm <= 400)),
  left_calf_cm numeric(6,2) check (left_calf_cm is null or (left_calf_cm > 0 and left_calf_cm <= 400)),
  right_calf_cm numeric(6,2) check (right_calf_cm is null or (right_calf_cm > 0 and right_calf_cm <= 400)),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, month_key)
);

create index if not exists idx_body_measurements_user_month
  on public.body_measurements (user_id, month_key desc);

alter table public.body_measurements enable row level security;

revoke all on table public.body_measurements from anon, public;
grant select, insert, update, delete on table public.body_measurements to authenticated;

drop policy if exists "Users manage own body measurements" on public.body_measurements;
create policy "Users manage own body measurements"
  on public.body_measurements
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

notify pgrst, 'reload schema';
