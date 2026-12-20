-- Part 3: Multi-source steps support on step_logs

ALTER TABLE public.step_logs
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'manual';

CREATE INDEX IF NOT EXISTS idx_step_logs_user_date_source
  ON public.step_logs (user_id, date, source);
