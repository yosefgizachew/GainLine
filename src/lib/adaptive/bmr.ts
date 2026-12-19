import { type ActivityLevel, type Goal, KCAL_PER_KG, type MacroTargets, type Sex } from './types';

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { label: string; detail: string }> = {
  sedentary: { label: 'Sedentary', detail: 'Desk job, little structured exercise' },
  light: { label: 'Lightly active', detail: 'Light training 1–3 days/week' },
  moderate: { label: 'Moderately active', detail: 'Training 3–5 days/week' },
  very: { label: 'Very active', detail: 'Hard training 6–7 days/week' },
  extra: { label: 'Extra active', detail: 'Physical job + daily intense training' },
};

/**
 * Mifflin-St Jeor equation for Basal Metabolic Rate (kcal/day).
 */
export function calculateBmr(sex: Sex, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(sex === 'male' ? base + 5 : base - 161);
}

export function calculateFormulaTdee(
  sex: Sex,
  weightKg: number,
  heightCm: number,
  age: number,
  activityLevel: ActivityLevel,
): number {
  return Math.round(
    calculateBmr(sex, weightKg, heightCm, age) * ACTIVITY_MULTIPLIERS[activityLevel],
  );
}

/**
 * Signed weekly rate: negative for lose, 0 for maintain, positive for gain.
 */
export function normalizeGoalRate(goal: Goal, magnitudeKgPerWeek: number): number {
  const mag = Math.abs(magnitudeKgPerWeek);
  if (goal === 'maintain') return 0;
  return goal === 'lose' ? -mag : mag;
}

export function calculateTargetFromTdee(
  tdeeKcal: number,
  goalRateKgPerWeek: number,
  minFloorKcal = 1200,
): number {
  const dailyAdjustment = (goalRateKgPerWeek * KCAL_PER_KG) / 7;
  return Math.max(minFloorKcal, Math.round(tdeeKcal + dailyAdjustment));
}

/**
 * Evidence-based balanced macro split:
 * - Protein: ~2.0 g/kg (loss) or ~1.8 g/kg (maintain/gain), clamped to reasonable share.
 * - Fat: ~25% of calories (minimum 40g for hormonal health).
 * - Carbs: remainder of calories.
 */
export function calculateDefaultMacros(
  targetKcal: number,
  weightKg: number,
  goal: Goal,
): MacroTargets {
  const proteinPerKg = goal === 'lose' ? 2.0 : 1.8;
  const maxProteinKcal = targetKcal * 0.4;
  const rawProteinG = Math.round(weightKg * proteinPerKg);
  const proteinG = Math.max(50, Math.min(rawProteinG, Math.round(maxProteinKcal / 4)));

  const minFatG = 40;
  const fatG = Math.max(minFatG, Math.round((targetKcal * 0.25) / 9));

  const remainingKcal = Math.max(0, targetKcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingKcal / 4);

  return { proteinG, carbsG, fatG };
}
