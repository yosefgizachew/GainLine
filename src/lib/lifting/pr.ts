import type { ExerciseRecord, MuscleSlug, WorkoutSetRecord } from '#lib/exercises/types';
import { addDaysIso, kgToDisplay, todayIso, type UnitSystem } from '#lib/units/convert';

export const REP_BENCHMARKS = [1, 3, 5, 8, 10, 12] as const;

export type ExerciseMetricKey =
  | 'heaviest_weight'
  | 'one_rep_max'
  | 'best_set_volume'
  | 'session_volume'
  | 'total_reps';

export interface ExercisePersonalRecords {
  heaviestWeightKg: number | null;
  bestE1rmKg: number | null;
  bestSetVolumeKg: number | null;
  totalPartialReps: number;
  bestByRepsKg: Record<(typeof REP_BENCHMARKS)[number], number | null>;
}

export function formatSetDisplay(
  weightKg: number,
  reps: number,
  units: UnitSystem,
  partialReps?: number | null,
  partialType?: string | null,
): string {
  const w = Number(kgToDisplay(weightKg, units).toFixed(1));
  const base = `${w} ${units} × ${reps}`;
  if (!partialReps || partialReps <= 0) return base;
  const typeLabel = partialType ? ` (${partialType.replace(/_/g, ' ')})` : '';
  return `${base} + ${partialReps}p${typeLabel}`;
}

export function formatPartialHint(
  reps: number,
  partialReps?: number | null,
  partialType?: string | null,
): string | null {
  if (!partialReps || partialReps <= 0) return null;
  const typeLabel = partialType ? ` (${partialType.replace(/_/g, ' ')})` : '';
  return `last: ${reps} + ${partialReps}p${typeLabel}`;
}

export function effectiveVolumeReps(
  reps: number,
  partialReps: number | null | undefined,
  countPartialsAsHalf = false,
): number {
  const p = partialReps && partialReps > 0 ? partialReps : 0;
  return reps + (countPartialsAsHalf ? p * 0.5 : 0);
}

export function effectiveSetRir(rir: number | null, partialReps?: number | null): number | null {
  if (rir !== null) return rir;
  return partialReps && partialReps > 0 ? 0 : null;
}

export interface ExerciseSessionSummary {
  workoutId: string;
  dateIso: string;
  heaviestWeightKg: number;
  bestE1rmKg: number;
  bestSetVolumeKg: number;
  sessionVolumeKg: number;
  totalReps: number;
  sets: WorkoutSetRecord[];
  prSetIds: Set<string>;
}

/**
 * Epley estimated 1RM formula. Returns weight directly for 1-rep sets.
 */
export function estimate1RmEpley(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(2));
  return Number((weightKg * (1 + reps / 30)).toFixed(2));
}

export function formatRecordValue(
  kg: number | null,
  units: UnitSystem,
  decimals = 1,
): string {
  if (kg === null || !Number.isFinite(kg) || kg <= 0) return '-';
  return `${kgToDisplay(kg, units).toFixed(decimals)} ${units}`;
}

export function computeExerciseRecords(
  sets: WorkoutSetRecord[],
  opts?: { countPartialsAsHalf?: boolean },
): ExercisePersonalRecords {
  const working = sets.filter(
    (s) => !s.deleted_at && s.set_type !== 'warm-up' && s.weight_kg > 0 && s.reps > 0,
  );

  const bestByRepsKg: Record<(typeof REP_BENCHMARKS)[number], number | null> = {
    1: null,
    3: null,
    5: null,
    8: null,
    10: null,
    12: null,
  };

  const totalPartialReps = sets
    .filter((s) => !s.deleted_at && s.set_type !== 'warm-up')
    .reduce((sum, s) => sum + (s.partial_reps && s.partial_reps > 0 ? s.partial_reps : 0), 0);

  if (working.length === 0) {
    return {
      heaviestWeightKg: null,
      bestE1rmKg: null,
      bestSetVolumeKg: null,
      totalPartialReps,
      bestByRepsKg,
    };
  }

  let heaviestWeightKg = 0;
  let bestE1rmKg = 0;
  let bestSetVolumeKg = 0;

  for (const s of working) {
    if (s.weight_kg > heaviestWeightKg) heaviestWeightKg = s.weight_kg;
    const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
    if (e1rm > bestE1rmKg) bestE1rmKg = e1rm;
    const vol = s.weight_kg * effectiveVolumeReps(s.reps, s.partial_reps, opts?.countPartialsAsHalf);
    if (vol > bestSetVolumeKg) bestSetVolumeKg = vol;

    for (const targetRep of REP_BENCHMARKS) {
      if (s.reps >= targetRep) {
        const prev = bestByRepsKg[targetRep];
        if (prev === null || s.weight_kg > prev) {
          bestByRepsKg[targetRep] = Number(s.weight_kg.toFixed(2));
        }
      }
    }
  }

  return {
    heaviestWeightKg: Number(heaviestWeightKg.toFixed(2)),
    bestE1rmKg: Number(bestE1rmKg.toFixed(2)),
    bestSetVolumeKg: Number(bestSetVolumeKg.toFixed(2)),
    totalPartialReps,
    bestByRepsKg,
  };
}

/**
 * Groups sets by workout in chronological order, computes session metrics,
 * and marks sets that achieved a strict new all-time PR (heaviest weight or e1RM).
 * Ties do NOT re-trigger a new PR badge.
 */
export function summarizeExerciseSessions(
  sets: WorkoutSetRecord[],
  opts?: { countPartialsAsHalf?: boolean },
): ExerciseSessionSummary[] {
  const active = sets
    .filter((s) => !s.deleted_at)
    .sort((a, b) => {
      const ta = a.completed_at ?? a.updated_at;
      const tb = b.completed_at ?? b.updated_at;
      return ta.localeCompare(tb) || a.set_number - b.set_number;
    });

  const byWorkout = new Map<string, WorkoutSetRecord[]>();
  for (const s of active) {
    const arr = byWorkout.get(s.workout_id);
    if (arr) arr.push(s);
    else byWorkout.set(s.workout_id, [s]);
  }

  let runningMaxWeight = 0;
  let runningMaxE1rm = 0;
  const sessions: ExerciseSessionSummary[] = [];

  for (const [workoutId, wSets] of byWorkout.entries()) {
    const firstTs = wSets[0].completed_at ?? wSets[0].updated_at;
    const dateIso = firstTs.slice(0, 10);

    let heaviestWeightKg = 0;
    let bestE1rmKg = 0;
    let bestSetVolumeKg = 0;
    let sessionVolumeKg = 0;
    let totalReps = 0;
    const prSetIds = new Set<string>();

    for (const s of wSets) {
      if (s.set_type === 'warm-up' || s.reps <= 0) continue;
      totalReps += s.reps;
      const vol = s.weight_kg * effectiveVolumeReps(s.reps, s.partial_reps, opts?.countPartialsAsHalf);
      sessionVolumeKg += vol;
      if (vol > bestSetVolumeKg) bestSetVolumeKg = vol;

      if (s.weight_kg > heaviestWeightKg) heaviestWeightKg = s.weight_kg;
      const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
      if (e1rm > bestE1rmKg) bestE1rmKg = e1rm;

      if (s.weight_kg > runningMaxWeight || e1rm > runningMaxE1rm) {
        prSetIds.add(s.id);
        if (s.weight_kg > runningMaxWeight) runningMaxWeight = s.weight_kg;
        if (e1rm > runningMaxE1rm) runningMaxE1rm = e1rm;
      }
    }

    sessions.push({
      workoutId,
      dateIso,
      heaviestWeightKg: Number(heaviestWeightKg.toFixed(2)),
      bestE1rmKg: Number(bestE1rmKg.toFixed(2)),
      bestSetVolumeKg: Number(bestSetVolumeKg.toFixed(2)),
      sessionVolumeKg: Number(sessionVolumeKg.toFixed(2)),
      totalReps,
      sets: wSets,
      prSetIds,
    });
  }

  return sessions;
}

/**
 * Counts weekly hard sets per muscle (primary = 1.0, secondary = 0.5).
 * Warm-up sets are excluded.
 */
export function computeWeeklyHardSetsByMuscle(
  sets: WorkoutSetRecord[],
  catalogById: Map<string, ExerciseRecord>,
  asOfDate = todayIso(),
): Record<MuscleSlug, number> {
  const counts: Record<MuscleSlug, number> = {
    chest: 0,
    back: 0,
    shoulders: 0,
    biceps: 0,
    triceps: 0,
    forearms: 0,
    quads: 0,
    hamstrings: 0,
    glutes: 0,
    calves: 0,
    abs: 0,
    adductors: 0,
    abductors: 0,
    neck: 0,
  };

  const cutoff = addDaysIso(asOfDate, -6);

  for (const s of sets) {
    if (s.deleted_at || s.set_type === 'warm-up') continue;
    const dateIso = (s.completed_at ?? s.updated_at).slice(0, 10);
    if (dateIso < cutoff || dateIso > asOfDate) continue;
    const ex = catalogById.get(s.exercise_id);
    if (!ex) continue;

    counts[ex.primary_muscle] += 1;
    for (const sec of ex.secondary_muscles) {
      counts[sec] += 0.5;
    }
  }

  return counts;
}
