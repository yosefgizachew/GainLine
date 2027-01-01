import {
  calculateBmr,
  calculateDefaultMacros,
  calculateTargetFromTdee,
  ACTIVITY_MULTIPLIERS,
} from '../adaptive/bmr';
import { computeNutritionRanges } from '../adaptive/ranges';
import type { ActivityLevel, Goal, MacroTargets, Sex } from '../adaptive/types';
import type { ExerciseNameStyle, MuscleSlug } from '../exercises/types';
import type { CuisinePackId } from '../foodPresets/packs';
import type { BeginnerEquipmentProfile, BeginnerExperience } from '../training/beginner';
import type { UnitSystem } from '../units/convert';

export type OnboardingSex = 'male' | 'female' | 'prefer_not_to_say';
export type OnboardingMainGoal = 'lose_fat' | 'maintain' | 'gain_muscle' | 'get_stronger';
export type NutritionStyle =
  | 'balanced'
  | 'high_protein'
  | 'low_carb'
  | 'low_fat'
  | 'vegetarian'
  | 'vegan';
export type ProteinPreference = 'low' | 'moderate' | 'high' | 'extra_high';

export interface OnboardingDraft {
  step: number; // 0 = intro, 1..16 = steps
  pendingAttach?: boolean;
  customKcal?: number | null;
  customProtein?: number | null;
  customCarbs?: number | null;
  customFat?: number | null;
  applyTrainingPlan?: boolean;
  mainGoal: OnboardingMainGoal;
  bmrSex: OnboardingSex;
  birthday: string; // YYYY-MM-DD
  units: UnitSystem;
  heightCm: number;
  weightKg: number;
  bodyFatPct: number | null;
  goalWeightKg: number;
  weeklyRateKg: number; // magnitude
  activityLevel: ActivityLevel;
  experience: BeginnerExperience;
  focusMuscles: MuscleSlug[];
  daysPerWeek: number;
  sessionMinutes: 30 | 45 | 60 | 75;
  equipmentProfile: BeginnerEquipmentProfile;
  injuries: string[];
  nutritionStyle: NutritionStyle;
  proteinPreference: ProteinPreference;
  preferredFoods: string[];
  enabledCuisinePacks: CuisinePackId[];
  theme: 'dark' | 'light';
  nameStyle: ExerciseNameStyle;
}

export function createDefaultOnboardingDraft(): OnboardingDraft {
  return {
    step: 0,
    mainGoal: 'lose_fat',
    bmrSex: 'male',
    birthday: '1997-01-01',
    units: 'kg',
    heightCm: 175,
    weightKg: 78,
    bodyFatPct: null,
    goalWeightKg: 72,
    weeklyRateKg: 0.4,
    activityLevel: 'moderate',
    experience: 'under_1_year',
    focusMuscles: [],
    daysPerWeek: 3,
    sessionMinutes: 45,
    equipmentProfile: 'full_gym',
    injuries: [],
    nutritionStyle: 'balanced',
    proteinPreference: 'moderate',
    preferredFoods: [],
    enabledCuisinePacks: [],
    theme: 'dark',
    nameStyle: 'movement_paren',
  };
}

export function computeAgeFromBirthday(birthdayIso: string, today = new Date()): number {
  const parts = birthdayIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return 25;
  const [y, m, d] = parts;
  let age = today.getUTCFullYear() - y;
  const monthDiff = today.getUTCMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < d)) {
    age--;
  }
  return age;
}

export function mapMainGoalToAdaptiveGoal(mainGoal: OnboardingMainGoal): Goal {
  if (mainGoal === 'lose_fat') return 'lose';
  if (mainGoal === 'maintain') return 'maintain';
  return 'gain';
}

export function calculateOnboardingTdee(
  sex: OnboardingSex,
  weightKg: number,
  heightCm: number,
  age: number,
  activityLevel: ActivityLevel,
): number {
  if (sex === 'prefer_not_to_say') {
    const maleBmr = calculateBmr('male', weightKg, heightCm, age);
    const femaleBmr = calculateBmr('female', weightKg, heightCm, age);
    const avgBmr = (maleBmr + femaleBmr) / 2;
    return Math.round(avgBmr * ACTIVITY_MULTIPLIERS[activityLevel]);
  }
  const bmr = calculateBmr(sex, weightKg, heightCm, age);
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activityLevel]);
}

export interface OnboardingSafetyCheck {
  age: number;
  tooYoung: boolean; // < 13
  isMinor: boolean; // 13..17
  effectiveGoal: Goal;
  effectiveWeeklyRateKg: number; // signed
  aggressiveLossWarning: string | null;
  minorSafetyNote: string | null;
}

export function evaluateOnboardingSafety(
  draft: Pick<OnboardingDraft, 'birthday' | 'mainGoal' | 'weightKg' | 'weeklyRateKg'>,
  today = new Date(),
): OnboardingSafetyCheck {
  const age = computeAgeFromBirthday(draft.birthday, today);
  const tooYoung = age < 13;
  const isMinor = age >= 13 && age < 18;
  const rawGoal = mapMainGoalToAdaptiveGoal(draft.mainGoal);

  // Under 18: do not prescribe weight-loss deficits; hold at maintenance
  const effectiveGoal: Goal = isMinor && rawGoal === 'lose' ? 'maintain' : rawGoal;
  let mag = Math.abs(draft.weeklyRateKg);
  if (effectiveGoal === 'maintain') mag = 0;

  let aggressiveLossWarning: string | null = null;
  if (effectiveGoal === 'lose' && draft.weightKg > 0 && mag > draft.weightKg * 0.01) {
    aggressiveLossWarning =
      'Losing more than 1% of body weight per week increases muscle loss and fatigue. Consider a gentler pace.';
  }

  const minorSafetyNote = isMinor
    ? 'Because you are under 18, TrackFuel keeps your calorie target at maintenance instead of prescribing a weight-loss deficit.'
    : null;

  return {
    age,
    tooYoung,
    isMinor,
    effectiveGoal,
    effectiveWeeklyRateKg: effectiveGoal === 'lose' ? -mag : effectiveGoal === 'gain' ? mag : 0,
    aggressiveLossWarning,
    minorSafetyNote,
  };
}

export function calculateStyleMacros(
  targetKcal: number,
  weightKg: number,
  goal: Goal,
  style: NutritionStyle,
  proteinPref: ProteinPreference,
): MacroTargets {
  const base = calculateDefaultMacros(targetKcal, weightKg, goal);
  const prefMult =
    proteinPref === 'low' ? 0.85 : proteinPref === 'high' ? 1.1 : proteinPref === 'extra_high' ? 1.2 : 1.0;

  let proteinG = Math.round(base.proteinG * prefMult);
  if (style === 'high_protein') proteinG = Math.round(proteinG * 1.1);
  proteinG = Math.max(50, Math.min(proteinG, Math.round((targetKcal * 0.45) / 4)));

  let fatShare = 0.25;
  if (style === 'low_carb') fatShare = 0.35;
  if (style === 'low_fat') fatShare = 0.2;

  const fatG = Math.max(35, Math.round((targetKcal * fatShare) / 9));
  const remainingKcal = Math.max(0, targetKcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(remainingKcal / 4);
  return { proteinG, carbsG, fatG };
}

export function estimateGoalDateIso(
  currentWeightKg: number,
  goalWeightKg: number,
  signedWeeklyRateKg: number,
  fromDate = new Date(),
): string | null {
  if (signedWeeklyRateKg === 0) return null;
  const diff = goalWeightKg - currentWeightKg;
  if (diff === 0) return fromDate.toISOString().slice(0, 10);
  // Rate must point toward goal
  if (Math.sign(diff) !== Math.sign(signedWeeklyRateKg)) return null;
  const weeks = Math.abs(diff / signedWeeklyRateKg);
  const days = Math.min(365 * 3, Math.round(weeks * 7));
  const target = new Date(fromDate.getTime() + days * 86_400_000);
  return target.toISOString().slice(0, 10);
}

export function computeOnboardingNutritionPreview(draft: OnboardingDraft, today = new Date()) {
  const safety = evaluateOnboardingSafety(draft, today);
  const tdee = calculateOnboardingTdee(
    draft.bmrSex,
    draft.weightKg,
    draft.heightCm,
    Math.max(13, safety.age),
    draft.activityLevel,
  );
  const targetKcal = calculateTargetFromTdee(tdee, safety.effectiveWeeklyRateKg);
  const macros = calculateStyleMacros(
    targetKcal,
    draft.weightKg,
    safety.effectiveGoal,
    draft.nutritionStyle,
    draft.proteinPreference,
  );
  const goalDate = estimateGoalDateIso(
    draft.weightKg,
    draft.goalWeightKg,
    safety.effectiveWeeklyRateKg,
    today,
  );
  const profileSex: Sex = draft.bmrSex === 'prefer_not_to_say' ? 'male' : draft.bmrSex;
  const ranges = computeNutritionRanges({
    tdeeKcal: tdee,
    targetKcal,
    weightKg: draft.weightKg,
    goal: safety.effectiveGoal,
    preferredMacros: macros,
    usableDays: 0,
    weighInCount: 0,
  });
  return { safety, tdee, targetKcal, macros, ranges, goalDate, profileSex };
}
