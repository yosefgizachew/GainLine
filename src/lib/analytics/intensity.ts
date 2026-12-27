import type { ExerciseRecord, WorkoutSetRecord } from '#lib/exercises/types';
import { effectiveSetRir, estimate1RmEpley } from '#lib/lifting/pr';
import type {
  IntensityBucket,
  IntensityScatterPoint,
  IntensitySummary,
  RepRangeBucket,
} from './types';
import { isWorkingSet } from './volume';

/**
 * Classifies a working set using existing technical-failure semantics:
 * - RIR is the primary proximity-to-failure indicator.
 * - Technical failure (`technical_failure`): `set_type === 'failure'` or `effectiveRir === 0`.
 * - Close to technical failure (`close_to_failure`): `effectiveRir` in [1, 2].
 * - Hard sets: all sets with `effectiveRir <= 3`, `set_type === 'drop' | 'failure'`,
 *   or relative load >= 70% e1RM when RIR/RPE is not logged.
 * - Lower effort (`lower_effort`): `effectiveRir >= 4` (or `rpe <= 6` when RIR missing).
 */
export function classifySetIntensity(
  set: WorkoutSetRecord,
  relativeLoadPct: number | null,
): { bucket: IntensityBucket; isHard: boolean; resolvedRir: number | null } {
  const fromRpe = set.rir === null && set.rpe !== null ? Math.max(0, 10 - set.rpe) : null;
  const resolvedRir = effectiveSetRir(set.rir ?? fromRpe, set.partial_reps);

  if (set.set_type === 'failure' || resolvedRir === 0) {
    return { bucket: 'technical_failure', isHard: true, resolvedRir: resolvedRir ?? 0 };
  }
  if (resolvedRir !== null && resolvedRir >= 1 && resolvedRir <= 2) {
    return { bucket: 'close_to_failure', isHard: true, resolvedRir };
  }
  if (resolvedRir !== null && resolvedRir <= 3) {
    return { bucket: 'hard_rir3', isHard: true, resolvedRir };
  }
  if (resolvedRir !== null && resolvedRir >= 4) {
    return { bucket: 'lower_effort', isHard: false, resolvedRir };
  }
  if (set.set_type === 'drop') {
    return { bucket: 'close_to_failure', isHard: true, resolvedRir: null };
  }
  if (relativeLoadPct !== null && relativeLoadPct >= 70) {
    return { bucket: 'unrated', isHard: true, resolvedRir: null };
  }
  return { bucket: 'unrated', isHard: false, resolvedRir: null };
}

function getRepRangeLabel(reps: number): RepRangeBucket['label'] {
  if (reps <= 5) return '1-5';
  if (reps <= 10) return '6-10';
  if (reps <= 15) return '11-15';
  return '16+';
}

export function computeIntensitySummary(
  sets: WorkoutSetRecord[],
  allSetsForBaseline: WorkoutSetRecord[],
  exById: Map<string, ExerciseRecord>,
): IntensitySummary {
  const bestE1rmByExercise = new Map<string, number>();
  for (const s of allSetsForBaseline) {
    if (!isWorkingSet(s) || s.weight_kg <= 0 || s.reps <= 0) continue;
    const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
    const prev = bestE1rmByExercise.get(s.exercise_id) ?? 0;
    if (e1rm > prev) bestE1rmByExercise.set(s.exercise_id, e1rm);
  }

  let totalWorkingSets = 0;
  let hardSets = 0;
  let closeToFailureSets = 0;
  let technicalFailureSets = 0;
  let lowerEffortSets = 0;
  let unratedSets = 0;

  let rirSum = 0;
  let rirCount = 0;
  let relLoadSum = 0;
  let relLoadCount = 0;

  const repRangeOrder: RepRangeBucket['label'][] = ['1-5', '6-10', '11-15', '16+'];
  const repAcc = new Map<
    RepRangeBucket['label'],
    {
      sets: number;
      volumeKg: number;
      rirSum: number;
      rirCount: number;
      loadSum: number;
      loadCount: number;
    }
  >();
  for (const lbl of repRangeOrder) {
    repAcc.set(lbl, { sets: 0, volumeKg: 0, rirSum: 0, rirCount: 0, loadSum: 0, loadCount: 0 });
  }

  const scatterPoints: IntensityScatterPoint[] = [];

  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    totalWorkingSets += 1;

    const bestE1rm = bestE1rmByExercise.get(s.exercise_id) ?? 0;
    const relativeLoadPct =
      bestE1rm > 0 && s.weight_kg > 0
        ? Math.min(100, Number(((s.weight_kg / bestE1rm) * 100).toFixed(1)))
        : null;

    if (relativeLoadPct !== null) {
      relLoadSum += relativeLoadPct;
      relLoadCount += 1;
    }

    const { bucket, isHard, resolvedRir } = classifySetIntensity(s, relativeLoadPct);
    if (isHard) hardSets += 1;
    if (bucket === 'technical_failure') technicalFailureSets += 1;
    else if (bucket === 'close_to_failure') closeToFailureSets += 1;
    else if (bucket === 'lower_effort') lowerEffortSets += 1;
    else if (bucket === 'unrated') unratedSets += 1;

    if (resolvedRir !== null) {
      rirSum += resolvedRir;
      rirCount += 1;
    }

    const rrLabel = getRepRangeLabel(Math.max(1, s.reps));
    const rr = repAcc.get(rrLabel)!;
    rr.sets += 1;
    rr.volumeKg += s.weight_kg > 0 && s.reps > 0 ? s.weight_kg * s.reps : 0;
    if (resolvedRir !== null) {
      rr.rirSum += resolvedRir;
      rr.rirCount += 1;
    }
    if (relativeLoadPct !== null) {
      rr.loadSum += relativeLoadPct;
      rr.loadCount += 1;
    }

    if (relativeLoadPct !== null && scatterPoints.length < 180) {
      scatterPoints.push({
        exerciseId: s.exercise_id,
        exerciseName: exById.get(s.exercise_id)?.name ?? s.exercise_id,
        reps: s.reps,
        rir: resolvedRir,
        relativeLoadPct,
        bucket,
      });
    }
  }

  const byRepRange: RepRangeBucket[] = repRangeOrder.map((label) => {
    const r = repAcc.get(label)!;
    return {
      label,
      sets: r.sets,
      volumeKg: Math.round(r.volumeKg),
      avgRir: r.rirCount > 0 ? Number((r.rirSum / r.rirCount).toFixed(1)) : null,
      avgRelativeLoadPct: r.loadCount > 0 ? Number((r.loadSum / r.loadCount).toFixed(1)) : null,
    };
  });

  return {
    totalWorkingSets,
    hardSets,
    closeToFailureSets,
    technicalFailureSets,
    lowerEffortSets,
    unratedSets,
    avgRir: rirCount > 0 ? Number((rirSum / rirCount).toFixed(1)) : null,
    avgRelativeLoadPct: relLoadCount > 0 ? Number((relLoadSum / relLoadCount).toFixed(1)) : null,
    byRepRange,
    scatterPoints,
  };
}
