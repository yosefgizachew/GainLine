import type { ExerciseRecord, MuscleSlug } from '#lib/exercises/types';
import type {
  BlockEndSummary,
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
  preferredIds?: Set<string>,
): ExerciseRecord[] {
  const usable = catalog.filter(
    (ex) =>
      ex.primary_muscle === muscle &&
      (availableEquipment.size === 0 || ex.equipment.some((eq) => availableEquipment.has(eq))),
  );

  // Priority: region match -> compound before fatiguing isolation -> user's preferred/logged lifts -> popularity
  const sorted = [...usable].sort((a, b) => {
    if (regionEmphasis) {
      const aMatch = a.region_emphasis === regionEmphasis ? 0 : 1;
      const bMatch = b.region_emphasis === regionEmphasis ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }
    if (a.mechanic !== b.mechanic) return a.mechanic === 'compound' ? -1 : 1;
    if (preferredIds && preferredIds.size > 0) {
      const aPref = preferredIds.has(a.id) ? 0 : 1;
      const bPref = preferredIds.has(b.id) ? 0 : 1;
      if (aPref !== bPref) return aPref - bPref;
    }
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
 * - Week 1 lower set count (default 2 sets/exercise) ramping to 3+ sets, capped at MRV unless overridden.
 * - Non-target muscles maintained at MV–MEV volume (excluding dropped muscles) and scheduled to avoid recovery overlap.
 * - AM / PM 2-sessions-a-day scheduling when sessionsPerDay === 2.
 * - Optional final deload week (~50% volume, higher RIR).
 */
export function generateSpecializationBlock(input: SpecializationInput): SpecializationPlan {
  const blockWeeks = clamp(Math.round(input.blockWeeks), 4, 8);
  const deloadEnabled = input.deloadEnabled ?? true;
  const daysAvailable = clamp(Math.round(input.daysAvailable), 3, 7);
  const targetDaysPerWeek = clamp(Math.round(input.targetDaysPerWeek), 3, Math.min(6, daysAvailable));
  const exercisesPerSession = clamp(Math.round(input.exercisesPerSession), 1, 4);
  const startSets = clamp(Math.round(input.startingSetsPerExercise ?? 2), 1, 5);
  const progSets = clamp(Math.round(input.progressionSetsPerExercise ?? 3), 1, 6);
  const allowOverMrv = input.allowOverMrvOverride ?? false;
  const eqSet = new Set(input.availableEquipment);
  const prefSet = new Set(input.preferredExerciseIds ?? []);
  const dropSet = new Set(input.dropMuscles ?? []);

  const rawPriority: MuscleSlug[] =
    input.priorityMuscles && input.priorityMuscles.length > 0
      ? input.priorityMuscles
      : input.secondaryMuscle && input.secondaryMuscle !== input.targetMuscle
        ? [input.targetMuscle, input.secondaryMuscle]
        : [input.targetMuscle];
  // Enforce max 2 priority muscles per mesocycle (1 primary + optional 1 secondary)
  const priorityMuscles: MuscleSlug[] = [...new Set(rawPriority)].slice(0, 2);
  const primaryTarget = priorityMuscles[0];
  const secondaryTarget = priorityMuscles[1] ?? null;

  const warnings: string[] = [];
  const alternatives: string[] = [];

  const targetLandmarks = input.landmarks[primaryTarget];
  const peakTargetSets = targetDaysPerWeek * exercisesPerSession * progSets;

  if (peakTargetSets > targetLandmarks.mrv) {
    warnings.push(
      allowOverMrv
        ? `Over-MRV override active: ${priorityMuscles.join(', ')} reaches ${peakTargetSets} sets/wk (MRV ${targetLandmarks.mrv}). Stricter autoregulation & earlier deload triggers apply.`
        : `Uncapped priority volume (${peakTargetSets} sets/wk) exceeds ${primaryTarget} MRV (${targetLandmarks.mrv} sets/wk) — sets will be capped at MRV.`,
    );
    alternatives.push(
      `Reduce priority days from ${targetDaysPerWeek} to ${Math.max(3, targetDaysPerWeek - 1)} or exercises per session to ${Math.max(1, exercisesPerSession - 1)}.`,
    );
  }

  if (input.minutesPerSession && exercisesPerSession * progSets * 3 + 12 > input.minutesPerSession) {
    warnings.push(
      `Session duration (~${exercisesPerSession * progSets * 3 + 12} min) may exceed your ${input.minutesPerSession} min budget.`,
    );
    alternatives.push('Enable 2 sessions/day (AM/PM) or reduce exercises per session.');
  }

  const degradingTarget = input.recentFeedback?.find(
    (f) => priorityMuscles.includes(f.muscle) && (f.jointPain >= 3 || f.missedExercises >= 2),
  );
  if (degradingTarget) {
    warnings.push(
      `Recent recovery signals for ${degradingTarget.muscle} are degrading (joint pain ${degradingTarget.jointPain}/5). Starting conservatively near MEV.`,
    );
    alternatives.push('Run a 1-week deload or switch to lower-joint-stress machine/cable variations.');
  }

  const priorityPools = new Map<MuscleSlug, ExerciseRecord[]>();
  for (const pm of priorityMuscles) {
    const region =
      pm === primaryTarget
        ? input.regionEmphasis
        : pm === secondaryTarget
          ? input.secondaryRegionEmphasis
          : undefined;
    priorityPools.set(
      pm,
      pickExercisesForMuscle(
        input.catalog,
        pm,
        eqSet,
        Math.max(targetDaysPerWeek * exercisesPerSession, 6),
        region,
        prefSet,
      ),
    );
  }

  const prioritySet = new Set<MuscleSlug>(priorityMuscles);
  const synergists = new Set<MuscleSlug>();
  for (const pm of priorityMuscles) {
    for (const syn of SYNERGIST_MAP[pm] ?? []) {
      if (!prioritySet.has(syn)) synergists.add(syn);
    }
  }
  const ALL_MAINTENANCE_MUSCLES: MuscleSlug[] = [
    'chest',
    'back',
    'shoulders',
    'quads',
    'hamstrings',
    'glutes',
    'biceps',
    'triceps',
    'calves',
    'abs',
  ];
  const maintenanceMuscles: MuscleSlug[] = ALL_MAINTENANCE_MUSCLES.filter(
    (m) => !prioritySet.has(m) && !dropSet.has(m),
  );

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
    const isDeload = deloadEnabled && w === blockWeeks;
    const denom = deloadEnabled ? Math.max(1, blockWeeks - 2) : Math.max(1, blockWeeks - 1);
    const progressFrac = (w - 1) / denom;
    const targetRir = isDeload ? 4 : Math.max(1, Math.round(3 - progressFrac * 2));
    const baseSetsPerEx = isDeload ? 1 : w === 1 ? startSets : progSets;

    const rawTotalTargetSets = targetDaysPerWeek * exercisesPerSession * baseSetsPerEx;
    const combinedMrv = priorityMuscles.reduce((sum, m) => sum + input.landmarks[m].mrv, 0);
    const maxAllowedSets = isDeload
      ? Math.max(3, Math.round(targetLandmarks.mev * 0.5))
      : allowOverMrv
        ? rawTotalTargetSets
        : combinedMrv;
    const targetBudget = Math.min(rawTotalTargetSets, maxAllowedSets);

    let remainingTargetSets = targetBudget;
    const weeklySetsByMuscle: Partial<Record<MuscleSlug, number>> = {};
    for (const pm of priorityMuscles) weeklySetsByMuscle[pm] = 0;

    const sessions: PlannedSession[] = [];
    let targetDayCounter = 0;

    for (let day = 1; day <= daysAvailable; day += 1) {
      const isTargetDay = targetDaySet.has(day);
      const nextDayIsTarget = targetDaySet.has(day + 1);
      const targetSlots: PlannedExerciseSlot[] = [];
      const maintSlots: PlannedExerciseSlot[] = [];

      if (isTargetDay) {
        targetDayCounter += 1;
        const slotsLeftOnRemainingDays = (targetDaysPerWeek - targetDayCounter + 1) * exercisesPerSession;
        for (let eIdx = 0; eIdx < exercisesPerSession; eIdx += 1) {
          const pm = priorityMuscles[(targetDayCounter + eIdx - 1) % priorityMuscles.length];
          const pool = priorityPools.get(pm) ?? [];
          if (pool.length === 0) continue;
          const ex = pool[(targetDayCounter * exercisesPerSession + eIdx) % pool.length];
          const avgRemaining = Math.max(
            1,
            Math.round(remainingTargetSets / Math.max(1, slotsLeftOnRemainingDays - eIdx)),
          );
          const sets = Math.min(baseSetsPerEx, avgRemaining, remainingTargetSets);
          if (sets > 0) {
            remainingTargetSets -= sets;
            weeklySetsByMuscle[pm] = (weeklySetsByMuscle[pm] ?? 0) + sets;
            targetSlots.push({
              exerciseId: ex.id,
              exerciseName: ex.name,
              muscle: pm,
              sets,
              repRange: ex.mechanic === 'compound' ? [6, 10] : [10, 15],
              targetRir,
              isTargetMuscle: true,
            });
          }
        }
        // Guarantee highest-priority compound first in session
        targetSlots.sort((a, b) => {
          const exA = input.catalog.find((c) => c.id === a.exerciseId);
          const exB = input.catalog.find((c) => c.id === b.exerciseId);
          if (exA && exB && exA.mechanic !== exB.mechanic) {
            return exA.mechanic === 'compound' ? -1 : 1;
          }
          return 0;
        });
      }

      // Distribute ALL non-priority maintenance muscles across the week so none are omitted
      const maintPerDay = Math.max(1, Math.ceil(maintenanceMuscles.length / daysAvailable));
      const dayMaintStart = (day - 1) * maintPerDay;
      for (let mOffset = 0; mOffset < maintPerDay; mOffset += 1) {
        const idx = dayMaintStart + mOffset;
        if (idx >= maintenanceMuscles.length) break;
        const maintPick = maintenanceMuscles[idx];
        const maintEx = pickExercisesForMuscle(input.catalog, maintPick, eqSet, 1, undefined, prefSet)[0];
        if (maintEx) {
          const lm = input.landmarks[maintPick];
          const maintSets = isDeload
            ? 1
            : clamp(Math.round(lm.mv), 2, 4);
          weeklySetsByMuscle[maintPick] = (weeklySetsByMuscle[maintPick] ?? 0) + maintSets;
          maintSlots.push({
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

      if (input.sessionsPerDay === 2 && targetSlots.length > 0 && maintSlots.length > 0) {
        sessions.push({
          dayIndex: day,
          sessionIndex: 1,
          label: isDeload ? `Day ${day} AM (Deload)` : `Day ${day} AM (${input.targetMuscle})`,
          exercises: targetSlots,
        });
        sessions.push({
          dayIndex: day,
          sessionIndex: 2,
          label: `Day ${day} PM (Maintenance)`,
          exercises: maintSlots,
        });
      } else {
        const combined = [...targetSlots, ...maintSlots];
        if (combined.length > 0) {
          sessions.push({
            dayIndex: day,
            sessionIndex: 1,
            label: isDeload
              ? `Day ${day} (Deload)`
              : isTargetDay
                ? `Day ${day} (${input.targetMuscle} focus)`
                : `Day ${day} (Maintenance)`,
            exercises: combined,
          });
        }
      }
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
    id: `spec-${priorityMuscles.join('-')}-${blockWeeks}w`,
    targetMuscle: primaryTarget,
    secondaryMuscle: secondaryTarget,
    priorityMuscles,
    regionEmphasis: input.regionEmphasis,
    secondaryRegionEmphasis: input.secondaryRegionEmphasis,
    startDate: input.startDate,
    blockWeeks,
    overMrvOverrideActive: allowOverMrv && peakTargetSets > targetLandmarks.mrv,
    warnings,
    alternatives,
    weeks,
  };
}

export function buildBlockEndSummary(plan: SpecializationPlan): BlockEndSummary {
  const prioritySet = new Set(
    plan.priorityMuscles && plan.priorityMuscles.length > 0 ? plan.priorityMuscles : [plan.targetMuscle],
  );
  const priorityLabel = [...prioritySet].join(' + ');
  let totalPlannedSets = 0;
  let targetMuscleTotalSets = 0;
  for (const wk of plan.weeks) {
    for (const [m, count] of Object.entries(wk.weeklySetsByMuscle)) {
      const n = count ?? 0;
      totalPlannedSets += n;
      if (prioritySet.has(m as MuscleSlug)) targetMuscleTotalSets += n;
    }
  }
  const hasDeload = plan.weeks.some((w) => w.isDeload);
  const recommendation: BlockEndSummary['recommendation'] = plan.overMrvOverrideActive || !hasDeload
    ? 'deload'
    : plan.blockWeeks >= 6
      ? 'rotate'
      : 'extend';
  const recommendationText =
    recommendation === 'deload'
      ? `Run a 1-week deload before starting your next block to clear ${priorityLabel} fatigue.`
      : recommendation === 'rotate'
        ? `Rotate to a new priority muscle group while keeping ${priorityLabel} at MV–MEV.`
        : `Recovery looks sustainable — you can extend ${priorityLabel} specialization for 2 more weeks or rotate.`;

  return {
    totalPlannedSets,
    targetMuscleTotalSets,
    recommendation,
    recommendationText,
  };
}
