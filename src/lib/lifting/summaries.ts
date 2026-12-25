import type { FoodLogRecord } from '#lib/db/types';
import type { ExerciseRecord, MuscleSlug, WorkoutRecord, WorkoutSetRecord } from '#lib/exercises/types';
import { addDaysIso, todayIso } from '#lib/units/convert';
import { estimate1RmEpley, summarizeExerciseSessions } from './pr';

export type HomeCardId =
  | 'nutrition_today'
  | 'body_trend'
  | 'active_block'
  | 'next_workout'
  | 'weekly_sets'
  | 'strength_trend'
  | 'workouts_per_week'
  | 'weekly_volume_load'
  | 'recent_prs'
  | 'cardio_steps';

export interface HomeCardSetting {
  id: HomeCardId;
  label: string;
  visible: boolean;
}

export const DEFAULT_HOME_CARDS: HomeCardSetting[] = [
  { id: 'nutrition_today', label: 'Nutrition Today', visible: true },
  { id: 'body_trend', label: 'Body & Adaptive Check-in', visible: true },
  { id: 'active_block', label: 'Active Training Block', visible: true },
  { id: 'next_workout', label: 'Next Workout', visible: true },
  { id: 'weekly_sets', label: 'Weekly Sets per Muscle', visible: true },
  { id: 'strength_trend', label: 'Strength Trend (e1RM)', visible: true },
  { id: 'workouts_per_week', label: 'Workouts per Week & Streak', visible: true },
  { id: 'weekly_volume_load', label: 'Weekly Volume Load', visible: true },
  { id: 'recent_prs', label: 'Recent PRs', visible: true },
  { id: 'cardio_steps', label: 'Cardio & Steps', visible: true },
];

export interface WeeklyWorkoutBucket {
  weekStart: string;
  label: string;
  workouts: number;
  volumeKg: number;
}

export interface RecentPrItem {
  exerciseId: string;
  exerciseName: string;
  dateIso: string;
  weightKg: number;
  e1rmKg: number;
}

export interface ExerciseStrengthSeries {
  exerciseId: string;
  exerciseName: string;
  points: Array<{ date: Date; dateIso: string; raw: number; trend: number }>;
}

function getMondayIso(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return todayIso();
  }
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (!Number.isFinite(dt.getTime())) return todayIso();
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

/**
 * Pre-aggregates last `weeksBack` weeks of workout count and volume load (kg * reps),
 * plus current consecutive-week training streak.
 */
export function computeWeeklyWorkoutSummaries(
  workouts: WorkoutRecord[],
  sets: WorkoutSetRecord[],
  weeksBack = 12,
  refIso = todayIso(),
): { buckets: WeeklyWorkoutBucket[]; currentStreakWeeks: number } {
  const thisMonday = getMondayIso(refIso);
  const weekStarts: string[] = [];
  for (let i = weeksBack - 1; i >= 0; i -= 1) {
    weekStarts.push(addDaysIso(thisMonday, -i * 7));
  }

  const bucketMap = new Map<string, WeeklyWorkoutBucket>();
  for (const ws of weekStarts) {
    bucketMap.set(ws, {
      weekStart: ws,
      label: ws.slice(5),
      workouts: 0,
      volumeKg: 0,
    });
  }

  const workoutWeekById = new Map<string, string>();
  for (const w of workouts) {
    if (w.deleted_at || !w.completed_at) continue;
    const wk = getMondayIso(w.started_at.slice(0, 10));
    workoutWeekById.set(w.id, wk);
    const b = bucketMap.get(wk);
    if (b) b.workouts += 1;
  }

  for (const s of sets) {
    if (s.deleted_at || s.set_type === 'warm-up' || s.weight_kg <= 0 || s.reps <= 0 || !s.completed_at) continue;
    const wk = workoutWeekById.get(s.workout_id) ?? getMondayIso(s.completed_at.slice(0, 10));
    const b = bucketMap.get(wk);
    if (b) {
      b.volumeKg = Math.round(b.volumeKg + s.weight_kg * s.reps);
    }
  }

  const buckets = weekStarts.map((ws) => bucketMap.get(ws)!);
  let streak = 0;
  for (let i = buckets.length - 1; i >= 0; i -= 1) {
    if (buckets[i].workouts > 0) {
      streak += 1;
    } else if (i < buckets.length - 1) {
      // Allow current week to be in-progress; break if an earlier week had 0 workouts
      break;
    }
  }

  return { buckets, currentStreakWeeks: streak };
}

/**
 * Computes e1RM trend series for the user's top N most-trained exercises.
 */
export function computeStrengthTrends(
  exercises: ExerciseRecord[],
  sets: WorkoutSetRecord[],
  range: '4w' | '12w' | '1y' | 'all',
  topN = 5,
  refIso = todayIso(),
): ExerciseStrengthSeries[] {
  const counts = new Map<string, number>();
  for (const s of sets) {
    if (s.deleted_at || s.set_type === 'warm-up' || s.weight_kg <= 0 || s.reps <= 0) continue;
    counts.set(s.exercise_id, (counts.get(s.exercise_id) ?? 0) + 1);
  }

  const exById = new Map(exercises.map((e) => [e.id, e]));
  const topIds = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([id]) => id);

  const cutoff =
    range === '4w'
      ? addDaysIso(refIso, -28)
      : range === '12w'
        ? addDaysIso(refIso, -84)
        : range === '1y'
          ? addDaysIso(refIso, -365)
          : '0000-01-01';

  const out: ExerciseStrengthSeries[] = [];
  for (const id of topIds) {
    const ex = exById.get(id);
    if (!ex) continue;
    const exSets = sets.filter((s) => s.exercise_id === id && !s.deleted_at);
    const sessions = summarizeExerciseSessions(exSets)
      .filter((s) => s.dateIso >= cutoff)
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
    if (sessions.length === 0) continue;
    let ema = sessions[0].bestE1rmKg;
    const points = sessions.map((s) => {
      ema = ema * 0.65 + s.bestE1rmKg * 0.35;
      const [y, m, d] = s.dateIso.split('-').map(Number);
      return {
        date: new Date(Date.UTC(y, m - 1, d)),
        dateIso: s.dateIso,
        raw: Number(s.bestE1rmKg.toFixed(1)),
        trend: Number(ema.toFixed(1)),
      };
    });
    out.push({ exerciseId: id, exerciseName: ex.name, points });
  }
  return out;
}

/**
 * Returns the latest N PRs across all exercises.
 */
export function computeRecentPrs(
  exercises: ExerciseRecord[],
  sets: WorkoutSetRecord[],
  limit = 5,
): RecentPrItem[] {
  const exById = new Map(exercises.map((e) => [e.id, e]));
  const items: RecentPrItem[] = [];
  for (const [id, ex] of exById.entries()) {
    const exSets = sets.filter((s) => s.exercise_id === id && !s.deleted_at);
    if (exSets.length === 0) continue;
    const sessions = summarizeExerciseSessions(exSets);
    for (const s of sessions) {
      if (s.prSetIds.size > 0) {
        const bestSet = s.sets.find((st) => s.prSetIds.has(st.id));
        const e1rm = bestSet ? estimate1RmEpley(bestSet.weight_kg, bestSet.reps) : s.bestE1rmKg;
        items.push({
          exerciseId: id,
          exerciseName: ex.name,
          dateIso: s.dateIso,
          weightKg: s.heaviestWeightKg,
          e1rmKg: e1rm,
        });
      }
    }
  }
  return items.sort((a, b) => b.dateIso.localeCompare(a.dateIso)).slice(0, limit);
}

/**
 * Computes 7-day intake bars and consecutive protein-goal streak (>= 85% of protein target).
 */
export function computeNutritionConsistency(
  foods: FoodLogRecord[],
  proteinTarget: number,
  refIso = todayIso(),
): {
  weeklyIntake: Array<{ label: string; value: number }>;
  avgIntake: number;
  proteinStreakDays: number;
} {
  const byDate = new Map<string, { kcal: number; protein: number }>();
  for (const f of foods) {
    if (f.deleted_at) continue;
    const s = Number(f.servings) || 1;
    const prev = byDate.get(f.date) ?? { kcal: 0, protein: 0 };
    prev.kcal += Number(f.kcal) * s;
    prev.protein += Number(f.protein_g) * s;
    byDate.set(f.date, prev);
  }

  const weeklyIntake: Array<{ label: string; value: number }> = [];
  let sum = 0;
  let loggedDays = 0;
  for (let i = 6; i >= 0; i -= 1) {
    const d = addDaysIso(refIso, -i);
    const k = Math.round(byDate.get(d)?.kcal ?? 0);
    if (k > 0) {
      sum += k;
      loggedDays += 1;
    }
    weeklyIntake.push({ label: d.slice(5), value: k });
  }

  const threshold = Math.max(40, proteinTarget * 0.85);
  let streak = 0;
  for (let i = 0; i < 60; i += 1) {
    const d = addDaysIso(refIso, -i);
    const p = byDate.get(d)?.protein ?? 0;
    if (p >= threshold) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
  }

  return {
    weeklyIntake,
    avgIntake: loggedDays > 0 ? Math.round(sum / loggedDays) : 0,
    proteinStreakDays: streak,
  };
}

export function buildMuscleSetBars(
  weeklyHardSets: Record<MuscleSlug, number>,
  muscles: ReadonlyArray<{ slug: MuscleSlug; name: string }>,
): Array<{ slug: MuscleSlug; name: string; sets: number }> {
  return muscles
    .map((m) => ({ slug: m.slug, name: m.name, sets: weeklyHardSets[m.slug] ?? 0 }))
    .filter((m) => m.sets > 0)
    .sort((a, b) => b.sets - a.sets);
}
