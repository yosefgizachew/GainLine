import { normalizeName } from '#lib/exercises/naming';
import type {
  ExerciseRecord,
  MuscleSlug,
  WorkoutExerciseRecord,
  WorkoutRecord,
  WorkoutSetRecord,
} from '#lib/exercises/types';
import { addDaysIso, todayIso, type UnitSystem } from '#lib/units/convert';
import { formatSetDisplay, summarizeExerciseSessions } from './pr';

export interface HistoryCardData {
  workout: WorkoutRecord;
  dateIso: string;
  monthKey: string;
  durationMin: number | null;
  exerciseCount: number;
  setCount: number;
  partialRepsCount: number;
  volumeKg: number;
  prCount: number;
  muscles: MuscleSlug[];
  exerciseIds: string[];
  exerciseNames: string[];
}

export interface HistoryFilterOptions {
  search?: string;
  fromDate?: string;
  toDate?: string;
  muscle?: MuscleSlug | 'all';
  exerciseId?: string | 'all';
  routineId?: string | 'all';
  dayIso?: string | null;
  userNames?: Record<string, string>;
}

export interface ExerciseSessionComparison {
  workoutId: string;
  dateIso: string;
  currentBestE1rmKg: number;
  previousBestE1rmKg: number | null;
  e1rmDeltaKg: number | null;
  currentVolumeKg: number;
  previousVolumeKg: number | null;
  volumeDeltaKg: number | null;
  previousBestSetLabel: string | null;
}

export interface HistoryHeaderStats {
  workoutsThisWeek: number;
  workoutsThisMonth: number;
  totalVolumeKg: number;
  currentStreakWeeks: number;
}

function getMondayIso(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

export function getWorkoutDurationMinutes(w: WorkoutRecord): number | null {
  if (!w.started_at || !w.completed_at) return null;
  const start = new Date(w.started_at).getTime();
  const end = new Date(w.completed_at).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return Math.max(1, Math.round((end - start) / 60000));
}

export function buildHistoryCards(
  workouts: WorkoutRecord[],
  workoutExercises: WorkoutExerciseRecord[],
  sets: WorkoutSetRecord[],
  exerciseById: Map<string, ExerciseRecord>,
  userNames?: Record<string, string>,
): HistoryCardData[] {
  const weByWorkout = new Map<string, WorkoutExerciseRecord[]>();
  for (const we of workoutExercises) {
    if (we.deleted_at) continue;
    const arr = weByWorkout.get(we.workout_id) ?? [];
    arr.push(we);
    weByWorkout.set(we.workout_id, arr);
  }

  const setsByWorkout = new Map<string, WorkoutSetRecord[]>();
  for (const s of sets) {
    if (s.deleted_at) continue;
    const arr = setsByWorkout.get(s.workout_id) ?? [];
    arr.push(s);
    setsByWorkout.set(s.workout_id, arr);
  }

  // Precompute PR workout IDs per exercise
  const prCountByWorkout = new Map<string, number>();
  const setsByExercise = new Map<string, WorkoutSetRecord[]>();
  for (const s of sets) {
    if (s.deleted_at) continue;
    const arr = setsByExercise.get(s.exercise_id) ?? [];
    arr.push(s);
    setsByExercise.set(s.exercise_id, arr);
  }
  for (const exSets of setsByExercise.values()) {
    const sessions = summarizeExerciseSessions(exSets);
    for (const sess of sessions) {
      if (sess.prSetIds.size > 0) {
        prCountByWorkout.set(
          sess.workoutId,
          (prCountByWorkout.get(sess.workoutId) ?? 0) + sess.prSetIds.size,
        );
      }
    }
  }

  return workouts
    .filter((w) => !w.deleted_at && w.completed_at !== null)
    .map((w) => {
      const wSets = setsByWorkout.get(w.id) ?? [];
      const wExs = weByWorkout.get(w.id) ?? [];
      const exIds = new Set<string>([
        ...wExs.map((we) => we.exercise_id),
        ...wSets.map((s) => s.exercise_id),
      ]);
      const muscles = new Set<MuscleSlug>();
      const exerciseNames: string[] = [];
      for (const id of exIds) {
        const ex = exerciseById.get(id);
        if (ex) {
          muscles.add(ex.primary_muscle);
          exerciseNames.push(userNames?.[id] ?? ex.display_name_override ?? ex.name);
        } else {
          exerciseNames.push(id);
        }
      }
      const volumeKg = Math.round(
        wSets
          .filter((s) => s.set_type !== 'warm-up' && s.weight_kg > 0 && s.reps > 0)
          .reduce((sum, s) => sum + s.weight_kg * s.reps, 0),
      );
      const partialRepsCount = wSets
        .filter((s) => !s.deleted_at && s.set_type !== 'warm-up')
        .reduce((sum, s) => sum + (s.partial_reps && s.partial_reps > 0 ? s.partial_reps : 0), 0);
      const dateIso = w.started_at.slice(0, 10);
      return {
        workout: w,
        dateIso,
        monthKey: dateIso.slice(0, 7),
        durationMin: getWorkoutDurationMinutes(w),
        exerciseCount: exIds.size,
        setCount: wSets.length,
        partialRepsCount,
        volumeKg,
        prCount: prCountByWorkout.get(w.id) ?? 0,
        muscles: [...muscles],
        exerciseIds: [...exIds],
        exerciseNames,
      };
    })
    .sort((a, b) => b.workout.started_at.localeCompare(a.workout.started_at));
}

export function filterHistoryCards(
  cards: HistoryCardData[],
  opts: HistoryFilterOptions,
): HistoryCardData[] {
  const q = normalizeName(opts.search ?? '');
  const tokens = q.split(' ').filter(Boolean);

  return cards.filter((c) => {
    if (opts.dayIso && c.dateIso !== opts.dayIso) return false;
    if (opts.fromDate && c.dateIso < opts.fromDate) return false;
    if (opts.toDate && c.dateIso > opts.toDate) return false;
    if (opts.routineId && opts.routineId !== 'all' && c.workout.routine_id !== opts.routineId) {
      return false;
    }
    if (opts.muscle && opts.muscle !== 'all' && !c.muscles.includes(opts.muscle)) return false;
    if (opts.exerciseId && opts.exerciseId !== 'all') {
      const exactId = c.exerciseIds.includes(opts.exerciseId);
      const hasEx =
        exactId ||
        c.exerciseNames.some((n) => normalizeName(n).includes(normalizeName(opts.exerciseId!)));
      if (!hasEx) return false;
    }
    if (tokens.length > 0) {
      const hay = normalizeName([c.workout.name, ...c.exerciseNames].join(' '));
      if (!tokens.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
}

export function paginateHistory(
  cards: HistoryCardData[],
  pageSize: number,
  pageCount: number,
): { visible: HistoryCardData[]; hasMore: boolean } {
  const limit = Math.max(1, pageSize) * Math.max(1, pageCount);
  return {
    visible: cards.slice(0, limit),
    hasMore: cards.length > limit,
  };
}

export function groupHistoryByMonth(
  cards: HistoryCardData[],
): Array<{ monthKey: string; label: string; items: HistoryCardData[] }> {
  const groups = new Map<string, HistoryCardData[]>();
  for (const c of cards) {
    const list = groups.get(c.monthKey) ?? [];
    list.push(c);
    groups.set(c.monthKey, list);
  }
  return [...groups.entries()].map(([monthKey, items]) => {
    const [y, m] = monthKey.split('-').map(Number);
    const label = new Date(Date.UTC(y, (m || 1) - 1, 1)).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    return { monthKey, label, items };
  });
}

export function computeHistoryHeaderStats(
  cards: HistoryCardData[],
  refIso = todayIso(),
): HistoryHeaderStats {
  const weekStart = getMondayIso(refIso);
  const monthPrefix = refIso.slice(0, 7);

  let workoutsThisWeek = 0;
  let workoutsThisMonth = 0;
  let totalVolumeKg = 0;
  const activeWeeks = new Set<string>();

  for (const c of cards) {
    totalVolumeKg += c.volumeKg;
    if (c.dateIso >= weekStart && c.dateIso <= refIso) workoutsThisWeek += 1;
    if (c.monthKey === monthPrefix) workoutsThisMonth += 1;
    activeWeeks.add(getMondayIso(c.dateIso));
  }

  let streak = 0;
  for (let i = 0; i < 104; i += 1) {
    const wk = addDaysIso(weekStart, -i * 7);
    if (activeWeeks.has(wk)) streak += 1;
    else if (i > 0) break;
  }

  return {
    workoutsThisWeek,
    workoutsThisMonth,
    totalVolumeKg,
    currentStreakWeeks: streak,
  };
}

/**
 * Compares an exercise's performance in `workoutId` against the immediately preceding
 * completed session for that exercise (estimated 1RM & session volume, including partial-rep display).
 */
export function buildExerciseSessionComparison(
  allSets: WorkoutSetRecord[],
  exerciseId: string,
  workoutId: string,
  units: UnitSystem,
): ExerciseSessionComparison | null {
  const exSets = allSets.filter((s) => s.exercise_id === exerciseId && !s.deleted_at);
  const sessions = summarizeExerciseSessions(exSets); // oldest first
  const idx = sessions.findIndex((s) => s.workoutId === workoutId);
  if (idx < 0) return null;

  const cur = sessions[idx];
  const prev = idx > 0 ? sessions[idx - 1] : null;
  let previousBestSetLabel: string | null = null;
  if (prev && prev.sets.length > 0) {
    const working = prev.sets.filter((s) => s.set_type !== 'warm-up' && (s.reps > 0 || s.weight_kg > 0));
    const best = (working.length > 0 ? working : prev.sets).reduce((a, b) =>
      b.weight_kg * Math.max(1, b.reps) > a.weight_kg * Math.max(1, a.reps) ? b : a,
    );
    previousBestSetLabel = formatSetDisplay(
      best.weight_kg,
      best.reps,
      units,
      best.partial_reps,
      best.partial_type,
    );
  }

  return {
    workoutId: cur.workoutId,
    dateIso: cur.dateIso,
    currentBestE1rmKg: Number(cur.bestE1rmKg.toFixed(1)),
    previousBestE1rmKg: prev ? Number(prev.bestE1rmKg.toFixed(1)) : null,
    e1rmDeltaKg: prev ? Number((cur.bestE1rmKg - prev.bestE1rmKg).toFixed(1)) : null,
    currentVolumeKg: Math.round(cur.sessionVolumeKg),
    previousVolumeKg: prev ? Math.round(prev.sessionVolumeKg) : null,
    volumeDeltaKg: prev ? Math.round(cur.sessionVolumeKg - prev.sessionVolumeKg) : null,
    previousBestSetLabel,
  };
}
