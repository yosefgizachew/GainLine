import type { ActivityLevel, Goal, Sex } from '#lib/adaptive/types';
import type { UnitSystem } from '#lib/units/convert';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type ThemeMode = 'dark' | 'light';

export interface ProfileRecord {
  user_id: string;
  plan_id: string;
  sex: Sex;
  age: number;
  height_cm: number;
  activity_level: ActivityLevel;
  goal: Goal;
  target_rate_kg_per_week: number;
  units: UnitSystem;
  theme: ThemeMode;
  target_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  estimated_tdee_kcal: number;
  onboarding_completed: boolean;
  display_name?: string | null;
  avatar_url?: string | null;
  birthday?: string | null;
  body_fat_pct?: number | null;
  goal_weight_kg?: number | null;
  injuries?: string[];
  avoided_exercises?: string[];
  nutrition_style?: string;
  protein_preference?: string;
  experience_level?: string;
  preferred_foods?: string[];
  onboarding_completed_at?: string | null;
  updated_at: string;
}

export interface WeightLogRecord {
  id: string;
  user_id: string;
  date: string;
  weight_kg: number;
  note: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface FoodLogRecord {
  id: string;
  user_id: string;
  date: string;
  meal_slot: MealSlot;
  name: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  servings: number;
  source_food_id: string | null;
  updated_at: string;
  deleted_at: string | null;
}

export interface CustomFoodRecord {
  id: string;
  user_id: string;
  name: string;
  serving_desc: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  is_favorite: boolean;
  updated_at: string;
  deleted_at: string | null;
}

export interface SavedMealItem {
  name: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  servings: number;
}

export interface SavedMealRecord {
  id: string;
  user_id: string;
  name: string;
  items: SavedMealItem[];
  is_favorite: boolean;
  updated_at: string;
  deleted_at: string | null;
}

export interface CheckinRecord {
  id: string;
  user_id: string;
  date: string;
  window_days: number;
  usable_days: number;
  weigh_in_count: number;
  trend_start_kg: number | null;
  trend_end_kg: number | null;
  trend_change_kg: number | null;
  avg_intake_kcal: number | null;
  formula_tdee_kcal: number;
  estimated_tdee_kcal: number;
  prev_target_kcal: number;
  new_target_kcal: number;
  status: 'updated' | 'not_enough_data' | 'blended';
  explanation: string;
  applied: boolean;
  updated_at: string;
}

export interface BodyMeasurementRecord {
  id: string;
  user_id: string;
  month_key: string; // YYYY-MM
  recorded_date: string; // YYYY-MM-DD
  chest_cm: number | null;
  waist_cm: number | null;
  shoulders_cm: number | null;
  left_arm_cm: number | null;
  right_arm_cm: number | null;
  left_thigh_cm: number | null;
  right_thigh_cm: number | null;
  left_calf_cm: number | null;
  right_calf_cm: number | null;
  updated_at: string;
  deleted_at: string | null;
}

export type SyncTable =
  | 'profiles'
  | 'weight_logs'
  | 'food_logs'
  | 'custom_foods'
  | 'saved_meals'
  | 'weekly_checkins'
  | 'body_measurements'
  | 'workouts'
  | 'workout_exercises'
  | 'sets';

export interface OutboxItem {
  id: string;
  table: SyncTable;
  recordId: string;
  payload: Record<string, unknown>;
  updatedAt: string;
}
