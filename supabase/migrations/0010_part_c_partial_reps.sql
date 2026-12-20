-- Part C: Partial reps on sets & routine_sets
alter table public.sets
  add column if not exists partial_reps integer,
  add column if not exists partial_type text check (partial_type in ('lengthened', 'top_range', 'bottom_range', 'other'));

alter table public.routine_sets
  add column if not exists partial_reps integer,
  add column if not exists partial_type text check (partial_type in ('lengthened', 'top_range', 'bottom_range', 'other'));
