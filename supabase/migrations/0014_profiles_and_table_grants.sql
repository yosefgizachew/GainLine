-- Fix table-level GRANT privileges for authenticated users across profiles and all app tables.
-- Root cause: 0001-0013 enabled RLS and created policies, but lacked explicit table GRANTs
-- for the `authenticated` role, causing PostgREST error 42501 ("permission denied for table profiles").

grant usage on schema public to authenticated;

-- Profiles: never allow anonymous access; authenticated users may select/insert/update own row via RLS.
revoke all on table public.profiles from anon, public;
grant select, insert, update on table public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "Users select own profile" on public.profiles;
create policy "Users select own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Reference / catalog tables (read-only for authenticated users; RLS still enforces row access)
grant select on table
  public.plans,
  public.entitlements,
  public.muscle_groups,
  public.exercise_media,
  public.exercise_aliases,
  public.foods
to authenticated;

-- User-owned tables (RLS policies on every table enforce auth.uid() = user_id)
grant select, insert, update, delete on table
  public.weight_logs,
  public.custom_foods,
  public.saved_meals,
  public.food_logs,
  public.weekly_checkins,
  public.exercises,
  public.workout_routines,
  public.routine_exercises,
  public.routine_sets,
  public.workouts,
  public.workout_exercises,
  public.sets,
  public.exercise_weekly_summaries,
  public.cardio_logs,
  public.step_logs,
  public.user_muscle_landmarks,
  public.training_blocks,
  public.block_weeks,
  public.block_sessions,
  public.block_session_exercises,
  public.session_feedback,
  public.weekly_muscle_summaries,
  public.home_card_settings,
  public.import_aliases,
  public.user_exercise_preferences,
  public.weekly_plans,
  public.weekly_plan_days,
  public.weekly_targets
to authenticated;
