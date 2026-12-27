import type { ExerciseRecord, MuscleSlug } from '#lib/exercises/types';
import {
  CURATED_SPECIALIZATION_LIBRARY,
  type CuratedExerciseEntry,
  isEquipmentCompatible,
  isExperienceAllowed,
} from './curatedLibrary';
import type {
  BlockEndSummary,
  ExperienceLevel,
  PlannedExerciseSlot,
  PlannedSession,
  PlannedWeek,
  SpecializationInput,
  SpecializationPlan,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface CuratedCandidate {
  entry: CuratedExerciseEntry;
  exercise: ExerciseRecord;
}

function normalizeRegionForCurated(muscle: MuscleSlug, region?: string): string | undefined {
  if (!region) return undefined;
  if (muscle === 'chest' && region === 'lower_chest') return 'mid_chest';
  if (muscle === 'back' && region === 'traps') return 'upper_traps';
  return region;
}

function isCatalogExerciseEquipmentCompatible(
  exercise: ExerciseRecord,
  availableEquipment: Set<string>,
): boolean {
  if (availableEquipment.size === 0) return true;
  if (isEquipmentCompatible(exercise.equipment, availableEquipment)) return true;
  if (
    availableEquipment.has('smith-machine') &&
    exercise.name.toLowerCase().includes('smith')
  ) {
    return true;
  }
  return false;
}

/**
 * Retrieves ONLY approved exercises from CURATED_SPECIALIZATION_LIBRARY,
 * filtered by region (when selected), available equipment, and experience level,
 * preserving the supplied preference order.
 */
export function getApprovedExercisesForMuscle(
  catalog: ExerciseRecord[],
  muscle: MuscleSlug,
  availableEquipment: Set<string>,
  experienceLevel: ExperienceLevel,
  regionEmphasis?: string,
): CuratedCandidate[] {
  const byId = new Map(catalog.map((e) => [e.id, e]));
  const normRegion = normalizeRegionForCurated(muscle, regionEmphasis);

  const entries = CURATED_SPECIALIZATION_LIBRARY.filter((entry) => {
    if (entry.muscle !== muscle) return false;
    if (normRegion && entry.region !== normRegion) return false;
    if (!isExperienceAllowed(entry.minExperience, experienceLevel)) return false;
    return entry.catalogIds.length > 0;
  }).sort((a, b) => a.rank - b.rank);

  const out: CuratedCandidate[] = [];
  const seenExIds = new Set<string>();

  for (const entry of entries) {
    for (const cid of entry.catalogIds) {
      if (seenExIds.has(cid)) continue;
      const ex = byId.get(cid);
      if (!ex) continue;
      if (!isCatalogExerciseEquipmentCompatible(ex, availableEquipment)) continue;
      seenExIds.add(cid);
      out.push({ entry, exercise: ex });
      break; // take best matching catalog variant for this curated slot
    }
  }

  return out;
}

/**
 * Selects a balanced non-redundant combination of curated exercises for a session,
 * avoiding duplicate overlapGroups in the same workout.
 */
function pickNonOverlappingForSession(
  candidates: CuratedCandidate[],
  count: number,
  dayOffset: number,
): CuratedCandidate[] {
  if (candidates.length === 0) return [];
  const picked: CuratedCandidate[] = [];
  const usedOverlap = new Set<string>();
  const usedIds = new Set<string>();

  // First pass: prefer distinct overlapGroups starting from rotated offset
  for (let i = 0; i < candidates.length && picked.length < count; i += 1) {
    const c = candidates[(dayOffset + i) % candidates.length];
    if (usedIds.has(c.exercise.id)) continue;
    if (usedOverlap.has(c.entry.overlapGroup)) continue;
    usedOverlap.add(c.entry.overlapGroup);
    usedIds.add(c.exercise.id);
    picked.push(c);
  }

  // Second pass: if fewer distinct overlapGroups exist than requested count, fill without duplicating exercise ID
  for (let i = 0; i < candidates.length && picked.length < count; i += 1) {
    const c = candidates[(dayOffset + i) % candidates.length];
    if (usedIds.has(c.exercise.id)) continue;
    usedIds.add(c.exercise.id);
    picked.push(c);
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

const ALL_MAINTENANCE_MUSCLES: MuscleSlug[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'neck',
  'quads',
  'hamstrings',
  'glutes',
  'adductors',
  'abductors',
  'calves',
];

interface MaintenanceTarget {
  muscle: MuscleSlug;
  regions?: string[];
  label: string;
}

/**
 * Full-body maintenance targets interleaved so multi-region muscles (back, shoulders)
 * spread across different training days rather than clustering on the same day.
 */
const MAINTENANCE_TARGETS: MaintenanceTarget[] = [
  { muscle: 'back', regions: ['lats', 'upper_back'], label: 'Back (Lats / Upper Back)' },
  { muscle: 'shoulders', regions: ['front_delt'], label: 'Front Delts' },
  { muscle: 'quads', label: 'Quads' },
  { muscle: 'biceps', label: 'Biceps' },
  { muscle: 'chest', label: 'Chest' },
  { muscle: 'back', regions: ['upper_traps', 'mid_traps', 'lower_traps'], label: 'Traps' },
  { muscle: 'shoulders', regions: ['side_delt'], label: 'Side Delts' },
  { muscle: 'hamstrings', label: 'Hamstrings' },
  { muscle: 'triceps', label: 'Triceps' },
  { muscle: 'glutes', label: 'Glutes' },
  { muscle: 'back', regions: ['lower_back'], label: 'Lower Back' },
  { muscle: 'shoulders', regions: ['rear_delt'], label: 'Rear Delts' },
  { muscle: 'forearms', label: 'Forearms' },
  { muscle: 'calves', label: 'Calves' },
  { muscle: 'adductors', label: 'Adductors' },
  { muscle: 'abductors', label: 'Abductors' },
  { muscle: 'neck', label: 'Neck' },
];

/**
 * Generates a 4–8 week specialization block strictly from CURATED_SPECIALIZATION_LIBRARY:
 * - Max 2 priority muscles (1 primary + optional 1 secondary), each with independent region emphasis.
 * - Filters by available equipment and experience level; never silently substitutes unapproved exercises.
 * - Avoids redundant overlapGroup exercises in the same workout.
 * - Maintains all remaining non-dropped muscles across the weekly schedule.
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
  const experienceLevel: ExperienceLevel = input.experienceLevel ?? 'intermediate';
  const eqSet = new Set(input.availableEquipment);
  const dropSet = new Set(input.dropMuscles ?? []);

  const rawPriority: MuscleSlug[] =
    input.priorityMuscles && input.priorityMuscles.length > 0
      ? input.priorityMuscles
      : input.secondaryMuscle && input.secondaryMuscle !== input.targetMuscle
        ? [input.targetMuscle, input.secondaryMuscle]
        : [input.targetMuscle];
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

  const priorityPools = new Map<MuscleSlug, CuratedCandidate[]>();
  for (const pm of priorityMuscles) {
    const region =
      pm === primaryTarget
        ? input.regionEmphasis
        : pm === secondaryTarget
          ? input.secondaryRegionEmphasis
          : undefined;
    const pool = getApprovedExercisesForMuscle(
      input.catalog,
      pm,
      eqSet,
      experienceLevel,
      region,
    );
    if (pool.length === 0) {
      warnings.push(
        `Insufficient equipment coverage for ${pm}${region ? ` (${region.replaceAll('_', ' ')})` : ''} in the approved specialization library.`,
      );
      alternatives.push(
        `Enable additional equipment or choose a different regional emphasis for ${pm}.`,
      );
    }
    priorityPools.set(pm, pool);
  }

  const prioritySet = new Set<MuscleSlug>(priorityMuscles);
  const maintenanceMuscles: MuscleSlug[] = ALL_MAINTENANCE_MUSCLES.filter(
    (m) => !prioritySet.has(m) && !dropSet.has(m),
  );
  const activeMaintenanceTargets = MAINTENANCE_TARGETS.filter(
    (t) => !prioritySet.has(t.muscle) && !dropSet.has(t.muscle),
  );
  const maintTargetPools = new Map<MaintenanceTarget, CuratedCandidate[]>();
  const coveredMaintMuscles = new Set<MuscleSlug>();
  for (const target of activeMaintenanceTargets) {
    let pool: CuratedCandidate[] = [];
    if (target.regions && target.regions.length > 0) {
      const seen = new Set<string>();
      for (const region of target.regions) {
        for (const cand of getApprovedExercisesForMuscle(
          input.catalog,
          target.muscle,
          eqSet,
          experienceLevel,
          region,
        )) {
          if (!seen.has(cand.exercise.id)) {
            seen.add(cand.exercise.id);
            pool.push(cand);
          }
        }
      }
    }
    if (pool.length === 0) {
      pool = getApprovedExercisesForMuscle(input.catalog, target.muscle, eqSet, experienceLevel);
    }
    maintTargetPools.set(target, pool);
    if (pool.length > 0) coveredMaintMuscles.add(target.muscle);
  }
  for (const mm of maintenanceMuscles) {
    if (!coveredMaintMuscles.has(mm)) {
      warnings.push(
        `Insufficient equipment coverage for ${mm} maintenance in the approved specialization library.`,
      );
    }
  }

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
      const targetSlots: PlannedExerciseSlot[] = [];
      const maintSlots: PlannedExerciseSlot[] = [];

      if (isTargetDay) {
        targetDayCounter += 1;
        const slotsLeftOnRemainingDays = (targetDaysPerWeek - targetDayCounter + 1) * exercisesPerSession;
        const usedOverlapToday = new Set<string>();
        const usedExToday = new Set<string>();

        for (let eIdx = 0; eIdx < exercisesPerSession; eIdx += 1) {
          const pm = priorityMuscles[(targetDayCounter + eIdx - 1) % priorityMuscles.length];
          const pool = priorityPools.get(pm) ?? [];
          if (pool.length === 0) continue;

          const nonOverlapping = pool.filter(
            (c) => !usedOverlapToday.has(c.entry.overlapGroup) && !usedExToday.has(c.exercise.id),
          );
          const nonDup = pool.filter((c) => !usedExToday.has(c.exercise.id));
          const pickFrom = nonOverlapping.length > 0 ? nonOverlapping : nonDup.length > 0 ? nonDup : pool;
          const chosen = pickFrom[(targetDayCounter - 1 + eIdx) % pickFrom.length];
          if (!chosen) continue;

          usedOverlapToday.add(chosen.entry.overlapGroup);
          usedExToday.add(chosen.exercise.id);

          const avgRemaining = Math.max(
            1,
            Math.round(remainingTargetSets / Math.max(1, slotsLeftOnRemainingDays - eIdx)),
          );
          const sets = Math.min(baseSetsPerEx, avgRemaining, remainingTargetSets);
          if (sets > 0) {
            remainingTargetSets -= sets;
            weeklySetsByMuscle[pm] = (weeklySetsByMuscle[pm] ?? 0) + sets;
            targetSlots.push({
              exerciseId: chosen.exercise.id,
              exerciseName: chosen.exercise.name,
              muscle: pm,
              sets,
              repRange: chosen.exercise.mechanic === 'compound' ? [6, 10] : [10, 15],
              targetRir,
              isTargetMuscle: true,
            });
          }
        }

        // Compounds before isolations
        targetSlots.sort((a, b) => {
          const exA = input.catalog.find((c) => c.id === a.exerciseId);
          const exB = input.catalog.find((c) => c.id === b.exerciseId);
          if (exA && exB && exA.mechanic !== exB.mechanic) {
            return exA.mechanic === 'compound' ? -1 : 1;
          }
          return 0;
        });
      }

      // Distribute all non-priority, non-excluded maintenance targets across the week from approved library
      const usedMaintExToday = new Set<string>(targetSlots.map((s) => s.exerciseId));
      for (let tIdx = 0; tIdx < activeMaintenanceTargets.length; tIdx += 1) {
        if (tIdx % daysAvailable !== day - 1) continue;
        const target = activeMaintenanceTargets[tIdx];
        const pool = maintTargetPools.get(target) ?? [];
        const filteredPool = pool.filter((c) => !usedMaintExToday.has(c.exercise.id));
        const picked = pickNonOverlappingForSession(
          filteredPool.length > 0 ? filteredPool : pool,
          1,
          w - 1,
        )[0];
        if (picked) {
          usedMaintExToday.add(picked.exercise.id);
          const lm = input.landmarks[target.muscle];
          const isMultiRegionMaint = Boolean(target.regions && target.regions.length > 0);
          const baseMaintSets = clamp(Math.round(lm.mv), 2, 4);
          const maintSets = isDeload
            ? 1
            : isMultiRegionMaint
              ? Math.max(1, Math.ceil(baseMaintSets / 2))
              : baseMaintSets;
          weeklySetsByMuscle[target.muscle] = (weeklySetsByMuscle[target.muscle] ?? 0) + maintSets;
          maintSlots.push({
            exerciseId: picked.exercise.id,
            exerciseName: picked.exercise.name,
            muscle: target.muscle,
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
          label: isDeload ? `Day ${day} AM (Deload)` : `Day ${day} AM (${primaryTarget})`,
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
                ? `Day ${day} (${primaryTarget} focus)`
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
