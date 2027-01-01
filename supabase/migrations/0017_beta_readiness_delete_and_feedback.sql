-- TrackFuel Pre-Beta Readiness:
-- 1) Fix delete_my_account() so users with 0002/0003 ON DELETE RESTRICT rows can delete their account cleanly.
-- 2) Add beta_feedback table for centralized tester bug/feedback collection with strict per-user RLS.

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

  -- Delete child/restrict-FK tables in dependency order
  delete from public.sets where user_id = v_uid;
  delete from public.workout_exercises where user_id = v_uid;
  delete from public.workouts where user_id = v_uid;
  delete from public.workout_routines where user_id = v_uid;
  delete from public.exercise_weekly_summaries where user_id = v_uid;
  delete from public.cardio_logs where user_id = v_uid;
  delete from public.step_logs where user_id = v_uid;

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

create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('bug', 'sync', 'ui', 'performance', 'other')),
  route text not null default '',
  app_version text not null default '',
  message text not null check (char_length(trim(message)) between 5 and 4000),
  device_info jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_beta_feedback_user_created
  on public.beta_feedback (user_id, created_at desc);

alter table public.beta_feedback enable row level security;

revoke all on table public.beta_feedback from anon, public;
grant select, insert on table public.beta_feedback to authenticated;

drop policy if exists "Users submit own beta feedback" on public.beta_feedback;
create policy "Users submit own beta feedback"
  on public.beta_feedback
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users view own beta feedback" on public.beta_feedback;
create policy "Users view own beta feedback"
  on public.beta_feedback
  for select
  to authenticated
  using (auth.uid() = user_id);

notify pgrst, 'reload schema';
