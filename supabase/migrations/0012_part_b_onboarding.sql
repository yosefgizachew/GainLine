-- Part B: Extended onboarding profile fields

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS birthday text,
  ADD COLUMN IF NOT EXISTS body_fat_pct numeric(5,2),
  ADD COLUMN IF NOT EXISTS goal_weight_kg numeric(6,2),
  ADD COLUMN IF NOT EXISTS injuries text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS avoided_exercises text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS nutrition_style text NOT NULL DEFAULT 'balanced',
  ADD COLUMN IF NOT EXISTS protein_preference text NOT NULL DEFAULT 'moderate',
  ADD COLUMN IF NOT EXISTS experience_level text NOT NULL DEFAULT 'under_1_year',
  ADD COLUMN IF NOT EXISTS preferred_foods text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz;
