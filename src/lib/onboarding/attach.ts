import { authState } from '#lib/auth/auth.svelte';
import { idbGet, idbPut } from '#lib/db/idb';
import { BUILTIN_EXERCISES } from '#lib/exercises/catalog';
import { appState } from '#lib/state/app.svelte';
import { liftingState } from '#lib/state/lifting.svelte';
import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
import { type BeginnerGoal, generateBeginnerPlan } from '#lib/training/index';
import {
  computeOnboardingNutritionPreview,
  createDefaultOnboardingDraft,
  type OnboardingDraft,
} from './plan';

export const ONBOARDING_DRAFT_KEY = 'onboarding_draft_v1';

export async function loadOnboardingDraft(): Promise<OnboardingDraft | null> {
  const saved = await idbGet<OnboardingDraft>('meta', ONBOARDING_DRAFT_KEY);
  if (!saved) return null;
  return { ...createDefaultOnboardingDraft(), ...saved };
}

export async function saveOnboardingDraft(draft: OnboardingDraft): Promise<void> {
  await idbPut('meta', { key: ONBOARDING_DRAFT_KEY, ...draft });
}

export async function clearOnboardingDraft(): Promise<void> {
  await idbPut('meta', { key: ONBOARDING_DRAFT_KEY, ...createDefaultOnboardingDraft() });
}

/**
 * Attaches a saved onboarding draft (with pendingAttach=true) to the authenticated user's profile.
 * Returns true if a draft was attached and onboarding is now complete.
 */
export async function attachPendingOnboardingDraft(): Promise<boolean> {
  if (!authState.user || authState.user.isLocalOnly) return false;
  if (appState.profile?.onboarding_completed) return false;

  const draft = await loadOnboardingDraft();
  if (!draft || !draft.pendingAttach) return false;

  const preview = computeOnboardingNutritionPreview(draft);
  if (preview.safety.tooYoung) return false;

  const effectiveKcal = draft.customKcal ?? preview.targetKcal;
  const effectiveMacros = {
    proteinG: draft.customProtein ?? preview.macros.proteinG,
    carbsG: draft.customCarbs ?? preview.macros.carbsG,
    fatG: draft.customFat ?? preview.macros.fatG,
  };

  await appState.completeOnboarding({
    sex: preview.profileSex,
    age: Math.max(13, preview.safety.age),
    height_cm: Number(draft.heightCm) || 175,
    weight_kg: Number(draft.weightKg) || 75,
    activity_level: draft.activityLevel,
    goal: preview.safety.effectiveGoal,
    rate_magnitude_kg_per_week: Math.abs(preview.safety.effectiveWeeklyRateKg),
    units: draft.units,
    target_kcal_override: effectiveKcal,
    estimated_tdee_override: preview.tdee,
    macros_override: effectiveMacros,
    birthday: draft.birthday,
    body_fat_pct: draft.bodyFatPct,
    goal_weight_kg: Number(draft.goalWeightKg) || Number(draft.weightKg) || 75,
    injuries: [...(draft.injuries ?? [])],
    nutrition_style: draft.nutritionStyle,
    protein_preference: draft.proteinPreference,
    experience_level: draft.experience,
    preferred_foods: [...(draft.preferredFoods ?? [])],
    theme: draft.theme,
  });

  await liftingState.ensureLoaded();
  await liftingState.setNameStyle(draft.nameStyle);
  await appState.setCuisinePacks(draft.enabledCuisinePacks ?? []);

  if (draft.applyTrainingPlan !== false) {
    const beginnerGoal: BeginnerGoal =
      draft.mainGoal === 'get_stronger'
        ? 'get_stronger'
        : draft.mainGoal === 'gain_muscle'
          ? 'build_muscle'
          : draft.mainGoal === 'lose_fat'
            ? 'lose_fat'
            : 'general_fitness';

    const trainingPreview = generateBeginnerPlan(BUILTIN_EXERCISES, {
      experience: draft.experience,
      goal: beginnerGoal,
      daysPerWeek: draft.daysPerWeek,
      sessionMinutes: draft.sessionMinutes,
      equipmentProfile: draft.equipmentProfile,
      injuries: draft.injuries,
      focusMuscles: draft.focusMuscles,
    });

    await weeklyPlanState.ensureLoaded();
    for (const d of [1, 2, 3, 4, 5, 6, 7] as const) {
      await weeklyPlanState.setDayAssignment(d, 'rest', null, 'Rest');
    }
    for (const day of trainingPreview.days) {
      const routine = await liftingState.saveRoutine({
        name: day.name,
        notes: trainingPreview.splitName,
        folder: 'Starter Plan',
        items: day.exercises.map((slot) => ({
          exercise_id: slot.exercise.id,
          target_sets: slot.sets,
          target_rep_range: [slot.repMin, slot.repMax],
          rest_seconds: slot.restSeconds,
          notes: slot.firstSessionNote,
        })),
      });
      await weeklyPlanState.setDayAssignment(day.dayOfWeek, 'routine', routine.id, routine.name);
    }
    await weeklyPlanState.setTargets({
      workoutsPerWeek: trainingPreview.usedDaysPerWeek,
      avgKcalTarget: effectiveKcal,
      weightRateKgPerWeek: preview.safety.effectiveWeeklyRateKg,
    });
  }

  await clearOnboardingDraft();
  return true;
}
