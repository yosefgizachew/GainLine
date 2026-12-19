import type { ExerciseRecord, MuscleSlug } from '#lib/exercises/types';
import type {
  PlannedExerciseSlot,
  PlannedSession,
  PlannedWeek,
  SpecializationInput,
  SpecializationPlan,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickExercisesForMuscle(
  catalog: ExerciseRecord[],
  muscle: MuscleSlug,
  availableEquipment: Set<string>,
  count: number,
  regionEmphasis?: string,
): ExerciseRecord[] {
  const usable = catalog.filter(
    (ex) =>
      ex.primary_muscle === muscle &&
      (availableEquipment.size === 0 || ex.equipment.some((eq) => availableEquipment.has(eq))),
  );

  // Priority: region match -> compound before fatiguing isolation -> popularity
  const sorted = [...usable].sort((a, b) => {
    if (regionEmphasis) {
      const aMatch = a.region_emphasis === regionEmphasis ? 0 : 1;
      const bMatch = b.region_emphasis === regionEmphasis ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }
    if (a.mechanic !== b.mechanic) return a.mechanic === 'compound' ? -1 : 1;
    return a.popularity_rank - b.popularity_rank;
  });

  if (sorted.length === 0) return [];
  const picked: ExerciseRecord[] = [];
  for (let i = 0; i < count; i += 1) {
    picked.push(sorted[i % sorted.length]);
  }
  return picked;
}

const SYNERGIST_MAP: Partial<Record<MuscleSlug, MuscleSlug[]>> = {
  chest: ['triceps', 'shoulders'],
  back: ['biceps', 'forearms'],
  shoulders: ['triceps', 'chest'],
  quads: ['glutes', 'hamstrings'],
  hamstrings: ['glutes', 'back'],
};

/**
 * Generates a 4–8 week specialization block with:
 * - Target muscle trained first in its sessions, highest-priority compound first.
 * - Week 1 lower set count (default 2 sets/exercise) ramping to 3+ sets, capped at MRV.
 * - Non-target muscles maintained at MV–MEV volume and scheduled to avoid recovery overlap.
 * - Mandatory final deload week (~50% volume, higher RIR).
 */
export function generateSpecializationBlock(input: SpecializationInput): SpecializationPlan {
  const blockWeeks = clamp(Math.round(input.blockWeeks), 4, 8);
  const daysAvailable = clamp(Math.round(input.daysAvailable), 3, 7);
  const targetDaysPerWeek = clamp(Math.round(input.targetDaysPerWeek), 3, Math.min(6, daysAvailable));
  const exercisesPerSession = clamp(Math.round(input.exercisesPerSession), 1, 4);
  const eqSet = new Set(input.availableEquipment);

  const warnings: string[] = [];
  const alternatives: string[] = [];

  const targetLandmarks = input.landmarks[input.targetMuscle];
  const week1TargetSets = targetDaysPerWeek * exercisesPerSession * 2;
  const peakTargetSets = targetDaysPerWeek * exercisesPerSession * 3;

  if (peakTargetSets > targetLandmarks.mrv) {
    warnings.push(
      `Uncapped target volume (${peakTargetSets} sets/wk) exceeds ${input.targetMuscle} MRV (${targetLandmarks.mrv} sets/wk) — sets will be capped at ${targetLandmarks.mrv}.`,
    );
    alternatives.push(
      `Reduce target days from ${targetDaysPerWeek} to ${Math.max(3, targetDaysPerWeek - 1)} or exercises per session to ${Math.max(1, exercisesPerSession - 1)}.`,
    );
  }

  const degradingTarget = input.recentFeedback?.find(
    (f) => f.muscle === input.targetMuscle && (f.jointPain >= 3 || f.missedExercises >= 2),
  );
  if (degradingTarget) {
    warnings.push(
      `Recent recovery signals for ${input.targetMuscle} are degrading (joint pain ${degradingTarget.jointPain}/5). Starting conservatively near MEV.`,
    );
    alternatives.push('Run a 1-week deload or switch to lower-joint-stress machine/cable variations.');
  }

  const targetPool = pickExercisesForMuscle(
    input.catalog,
    input.targetMuscle,
    eqSet,
    Math.max(targetDaysPerWeek, exercisesPerSession * 2),
    input.regionEmphasis,
  );

  const synergists = new Set(SYNERGIST_MAP[input.targetMuscle] ?? []);
  const maintenanceMuscles: MuscleSlug[] = (
    ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'biceps', 'triceps'] as MuscleSlug[]
  ).filter((m) => m !== input.targetMuscle);

  // Spread target days across available days
  const targetDaySet = new Set<number>();
  for (let i = 0; i < targetDaysPerWeek; i += 1) {
    const day = Math.min(daysAvailable, Math.floor((i * daysAvailable) / targetDaysPerWeek) + 1);
    targetDaySet.add(day);
  }
  while (targetDaySet.size < targetDaysPerWeek) {
    for (let d = 1; d <= daysAvailable && targetDaySet.size < targetDaysPerWeek; d += 1) {
      targetDaySet.add(d);
    }
  }

  const weeks: PlannedWeek[] = [];

  for (let w = 1; w <= blockWeeks; w += 1) {
    const isDeload = w === blockWeeks;
    const progressFrac = blockWeeks > 2 ? (w - 1) / (blockWeeks - 2) : 0;
    const targetRir = isDeload ? 4 : Math.max(1, Math.round(3 - progressFrac * 2));
    const baseSetsPerEx = isDeload ? 1 : w === 1 ? 2 : 3;

    // Enforce MRV cap on target muscle
    const rawTotalTargetSets = targetDaysPerWeek * exercisesPerSession * baseSetsPerEx;
    const maxAllowedSets = isDeload ? Math.max(3, Math.round(targetLandmarks.mev * 0.5)) : targetLandmarks.mrv;
    const targetBudget = Math.min(rawTotalTargetSets, maxAllowedSets);

    let remainingTargetSets = targetBudget;
    const weeklySetsByMuscle: Partial<Record<MuscleSlug, number>> = {
      [input.targetMuscle]: 0,
    };

    const sessions: PlannedSession[] = [];
    let targetDayCounter = 0;

    for (let day = 1; day <= daysAvailable; day += 1) {
      const isTargetDay = targetDaySet.has(day);
      const nextDayIsTarget = targetDaySet.has(day + 1);
      const slots: PlannedExerciseSlot[] = [];

      if (isTargetDay && targetPool.length > 0) {
        targetDayCounter += 1;
        const slotsLeftOnRemainingDays = (targetDaysPerWeek - targetDayCounter + 1) * exercisesPerSession;
        for (let eIdx = 0; eIdx < exercisesPerSession; eIdx += 1) {
          const ex = targetPool[(targetDayCounter * exercisesPerSession + eIdx) % targetPool.length];
          const avgRemaining = Math.max(1, Math.round(remainingTargetSets / Math.max(1, slotsLeftOnRemainingDays - eIdx)));
          const sets = Math.min(baseSetsPerEx, avgRemaining, remainingTargetSets);
          if (sets > 0) {
            remainingTargetSets -= sets;
            weeklySetsByMuscle[input.targetMuscle] = (weeklySetsByMuscle[input.targetMuscle] ?? 0) + sets;
            slots.push({
              exerciseId: ex.id,
              exerciseName: ex.name,
              muscle: input.targetMuscle,
              sets,
              repRange: ex.mechanic === 'compound' ? [6, 10] : [10, 15],
              targetRir,
              isTargetMuscle: true,
            });
          }
        }
      }

      // Add 1-2 maintenance exercises avoiding heavy synergist fatigue right before a target day
      const maintCandidates = maintenanceMuscles.filter((m) => !(nextDayIsTarget && synergists.has(m)));
      const maintPick = maintCandidates[(day - 1) % Math.max(1, maintCandidates.length)];
      if (maintPick) {
        const maintEx = pickExercisesForMuscle(input.catalog, maintPick, eqSet, 1)[0];
        if (maintEx) {
          const lm = input.landmarks[maintPick];
          const maintSets = isDeload ? 1 : clamp(Math.round(lm.mv / Math.max(1, input.otherMuscleFrequency)), 2, 3);
          weeklySetsByMuscle[maintPick] = (weeklySetsByMuscle[maintPick] ?? 0) + maintSets;
          slots.push({
            exerciseId: maintEx.id,
            exerciseName: maintEx.name,
            muscle: maintPick,
            sets: maintSets,
            repRange: [8, 12],
            targetRir: isDeload ? 4 : 3,
            isTargetMuscle: false,
          });
        }
      }

      sessions.push({
        dayIndex: day,
        sessionIndex: 1,
        label: isDeload ? `Day ${day} (Deload)` : isTargetDay ? `Day ${day} (${input.targetMuscle} focus)` : `Day ${day} (Maintenance)`,
        exercises: slots,
      });
    }

    weeks.push({
      weekNumber: w,
      isDeload,
      targetRir,
      weeklySetsByMuscle,
      sessions,
    });
  }

  return {
    id: `spec-${input.targetMuscle}-${blockWeeks}w`,
    targetMuscle: input.targetMuscle,
    blockWeeks,
    warnings,
    alternatives,
    weeks,
  };
}
