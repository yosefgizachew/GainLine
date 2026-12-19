-- TrackFuel — Phase 1 Schema
-- Postgres + Auth + Row Level Security (RLS)
-- Note: History is preserved across log tables via soft-delete (deleted_at) and
-- indexes on (user_id, date). Hard deletion of user data only happens via the
-- explicit delete_my_account() RPC requested by the user in Settings.

create extension if not exists pgcrypto;

-- ============================================================
-- 1. Plans & Entitlements (future monetization; all unlocked now)
-- ============================================================
create table if not exists public.plans (
  id text primary key,
  name text not null,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  plan_id text not null references public.plans(id) on delete restrict,
  feature text not null,
  enabled boolean not null default true,
  limits jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (plan_id, feature)
);

insert into public.plans (id, name, description)
values
  ('free', 'Free', 'TrackFuel base plan (all Phase 1 features currently unlocked).'),
  ('pro', 'Pro', 'Future full adaptive nutrition and training engine plan.')
on conflict (id) do nothing;

insert into public.entitlements (plan_id, feature, enabled)
values
  ('free', 'adaptive_calories', true),
  ('free', 'photo_prompt_logger', true),
  ('free', 'lifting_logger', true),
  ('free', 'cardio_logger', true),
  ('free', 'csv_import_export', true),
  ('free', 'adaptive_training_engine', true),
  ('free', 'specialization_blocks', true),
  ('free', 'cloud_sync', true),
  ('pro', 'adaptive_calories', true),
  ('pro', 'photo_prompt_logger', true),
  ('pro', 'lifting_logger', true),
  ('pro', 'cardio_logger', true),
  ('pro', 'csv_import_export', true),
  ('pro', 'adaptive_training_engine', true),
  ('pro', 'specialization_blocks', true),
  ('pro', 'cloud_sync', true)
on conflict (plan_id, feature) do nothing;

alter table public.plans enable row level security;
alter table public.entitlements enable row level security;

create policy "Plans are readable by authenticated users"
  on public.plans for select to authenticated using (true);

create policy "Entitlements are readable by authenticated users"
  on public.entitlements for select to authenticated using (true);

-- ============================================================
-- 2. Profiles (metric storage: kg, cm)
-- ============================================================
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id text not null default 'free' references public.plans(id) on delete restrict,
  sex text not null check (sex in ('male', 'female')),
  age integer not null check (age between 13 and 120),
  height_cm numeric(6,2) not null check (height_cm between 80 and 260),
  activity_level text not null check (activity_level in ('sedentary', 'light', 'moderate', 'very', 'extra')),
  goal text not null check (goal in ('lose', 'maintain', 'gain')),
  target_rate_kg_per_week numeric(4,2) not null default 0,
  units text not null default 'kg' check (units in ('kg', 'lb')),
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  target_kcal integer not null check (target_kcal between 1000 and 10000),
  protein_g integer not null check (protein_g >= 0),
  carbs_g integer not null check (carbs_g >= 0),
  fat_g integer not null check (fat_g >= 0),
  estimated_tdee_kcal integer not null check (estimated_tdee_kcal between 1000 and 10000),
  onboarding_completed boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users select own profile"
  on public.profiles for select using (auth.uid() = user_id);
create policy "Users insert own profile"
  on public.profiles for insert with check (auth.uid() = user_id);
create policy "Users update own profile"
  on public.profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 3. Weight logs (history preserved via deleted_at)
-- ============================================================
create table if not exists public.weight_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  date date not null,
  weight_kg numeric(6,3) not null check (weight_kg between 20 and 400),
  note text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_weight_logs_user_date on public.weight_logs (user_id, date);
create index if not exists idx_weight_logs_user_updated on public.weight_logs (user_id, updated_at);

alter table public.weight_logs enable row level security;

create policy "Users select own weight logs"
  on public.weight_logs for select using (auth.uid() = user_id);
create policy "Users insert own weight logs"
  on public.weight_logs for insert with check (auth.uid() = user_id);
create policy "Users update own weight logs"
  on public.weight_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 4. Custom foods & saved meals (history preserved via deleted_at)
-- ============================================================
create table if not exists public.custom_foods (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  serving_desc text not null default '1 serving',
  kcal numeric(7,2) not null check (kcal >= 0),
  protein_g numeric(6,2) not null default 0 check (protein_g >= 0),
  carbs_g numeric(6,2) not null default 0 check (carbs_g >= 0),
  fat_g numeric(6,2) not null default 0 check (fat_g >= 0),
  is_favorite boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_custom_foods_user_updated on public.custom_foods (user_id, updated_at);

alter table public.custom_foods enable row level security;

create policy "Users select own custom foods"
  on public.custom_foods for select using (auth.uid() = user_id);
create policy "Users insert own custom foods"
  on public.custom_foods for insert with check (auth.uid() = user_id);
create policy "Users update own custom foods"
  on public.custom_foods for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.saved_meals (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  items jsonb not null default '[]'::jsonb,
  is_favorite boolean not null default false,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_saved_meals_user_updated on public.saved_meals (user_id, updated_at);

alter table public.saved_meals enable row level security;

create policy "Users select own saved meals"
  on public.saved_meals for select using (auth.uid() = user_id);
create policy "Users insert own saved meals"
  on public.saved_meals for insert with check (auth.uid() = user_id);
create policy "Users update own saved meals"
  on public.saved_meals for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 5. Food logs (history preserved via deleted_at)
-- ============================================================
create table if not exists public.food_logs (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  date date not null,
  meal_slot text not null check (meal_slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  name text not null,
  kcal numeric(7,2) not null check (kcal >= 0),
  protein_g numeric(6,2) not null default 0 check (protein_g >= 0),
  carbs_g numeric(6,2) not null default 0 check (carbs_g >= 0),
  fat_g numeric(6,2) not null default 0 check (fat_g >= 0),
  servings numeric(6,2) not null default 1 check (servings > 0),
  source_food_id uuid,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists idx_food_logs_user_date on public.food_logs (user_id, date);
create index if not exists idx_food_logs_user_updated on public.food_logs (user_id, updated_at);

alter table public.food_logs enable row level security;

create policy "Users select own food logs"
  on public.food_logs for select using (auth.uid() = user_id);
create policy "Users insert own food logs"
  on public.food_logs for insert with check (auth.uid() = user_id);
create policy "Users update own food logs"
  on public.food_logs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 6. Weekly adaptive check-ins (append-only history)
-- ============================================================
create table if not exists public.weekly_checkins (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  date date not null,
  window_days integer not null check (window_days between 7 and 60),
  usable_days integer not null check (usable_days >= 0),
  weigh_in_count integer not null check (weigh_in_count >= 0),
  trend_start_kg numeric(6,3),
  trend_end_kg numeric(6,3),
  trend_change_kg numeric(6,3),
  avg_intake_kcal integer,
  formula_tdee_kcal integer not null,
  estimated_tdee_kcal integer not null,
  prev_target_kcal integer not null,
  new_target_kcal integer not null,
  status text not null check (status in ('updated', 'not_enough_data', 'blended')),
  explanation text not null,
  applied boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_weekly_checkins_user_date on public.weekly_checkins (user_id, date);
create index if not exists idx_weekly_checkins_user_updated on public.weekly_checkins (user_id, updated_at);

alter table public.weekly_checkins enable row level security;

create policy "Users select own checkins"
  on public.weekly_checkins for select using (auth.uid() = user_id);
create policy "Users insert own checkins"
  on public.weekly_checkins for insert with check (auth.uid() = user_id);
create policy "Users update own checkins"
  on public.weekly_checkins for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- 7. Explicit account deletion RPC (user-initiated from Settings)
-- ============================================================
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.weekly_checkins where user_id = v_uid;
  delete from public.food_logs where user_id = v_uid;
  delete from public.saved_meals where user_id = v_uid;
  delete from public.custom_foods where user_id = v_uid;
  delete from public.weight_logs where user_id = v_uid;
  delete from public.profiles where user_id = v_uid;
  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
