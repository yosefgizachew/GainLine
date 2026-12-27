import {
  type ExerciseRecord,
  MUSCLE_GROUPS,
  type MuscleSlug,
  type WorkoutRecord,
  type WorkoutSetRecord,
} from '#lib/exercises/types';
import { estimate1RmEpley } from '#lib/lifting/pr';
import { DAY_NAMES } from '#lib/training/index';
import { addDaysIso, todayIso } from '#lib/units/convert';
import { computeIntensitySummary } from './intensity';
import type {
  AnalyticsCardConfig,
  AnalyticsFilter,
  AnalyticsInputData,
  AnalyticsSnapshot,
  AnalyticsTrendPoint,
  ConsistencySummary,
  GlobalPeriod,
  MuscleVolumeMetric,
  PerformanceSummary,
  PeriodComparisonSummary,
  PeriodDelta,
  RadarAxisPoint,
  SpecializationAnalyticsSummary,
  TrainingOutputSummary,
} from './types';
import { computeMuscleVolumeBreakdown, isWorkingSet } from './volume';

export const DEFAULT_ANALYTICS_CARDS: AnalyticsCardConfig[] = [
  { id: 'output_kpis', label: 'Training Output', visible: true },
  { id: 'period_comparison', label: 'Period Comparison', visible: true },
  { id: 'muscle_distribution', label: 'Muscle Distribution (Direct & Effective)', visible: true },
  { id: 'radar_profile', label: 'Normalized Muscle Radar', visible: true },
  { id: 'direct_vs_effective_stacked', label: 'Direct vs Indirect Sets', visible: true },
  { id: 'volume_trend', label: 'Volume & Frequency Trend', visible: true },
  { id: 'intensity_analysis', label: 'Intensity & Proximity to Failure', visible: true },
  { id: 'intensity_scatter', label: 'Load (%1RM) vs Reps', visible: true },
  { id: 'rep_range_distribution', label: 'Rep Range Distribution', visible: true },
  { id: 'consistency_heatmap', label: 'Consistency & Adherence', visible: true },
  { id: 'performance_summary', label: 'Performance & PR Summary', visible: true },
  { id: 'specialization_progress', label: 'Specialization Progress', visible: true },
];

export function createEmptyFilter(): AnalyticsFilter {
  return {
    muscles: [],
    exerciseIds: [],
    dateFrom: null,
    dateTo: null,
    routineIds: [],
    blockIds: [],
  };
}

export function getMondayIso(iso = todayIso()): string {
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

export function getSundayIso(mondayIso: string): string {
  return addDaysIso(mondayIso, 6);
}

function diffDaysInclusive(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00Z`).getTime();
  const b = new Date(`${toIso}T00:00:00Z`).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 1;
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

export function resolveGlobalPeriodRange(
  period: GlobalPeriod,
  refIso = todayIso(),
  earliestWorkoutIso?: string | null,
  customFrom?: string | null,
  customTo?: string | null,
): { dateFrom: string; dateTo: string; label: string; prevLabel: string } {
  if (period === 'custom' && customFrom && customTo && customFrom <= customTo) {
    return {
      dateFrom: customFrom,
      dateTo: customTo,
      label: `${customFrom} – ${customTo}`,
      prevLabel: 'Previous period',
    };
  }
  if (period === 'month') {
    return {
      dateFrom: addDaysIso(refIso, -29),
      dateTo: refIso,
      label: 'Last 30 days',
      prevLabel: 'Previous 30 days',
    };
  }
  if (period === 'year') {
    return {
      dateFrom: addDaysIso(refIso, -364),
      dateTo: refIso,
      label: 'Last 12 months',
      prevLabel: 'Previous 12 months',
    };
  }
  if (period === '3y') {
    return {
      dateFrom: addDaysIso(refIso, -1094),
      dateTo: refIso,
      label: 'Last 3 years',
      prevLabel: 'Previous 3 years',
    };
  }
  const earliest =
    earliestWorkoutIso && earliestWorkoutIso <= refIso
      ? earliestWorkoutIso
      : addDaysIso(refIso, -89);
  return {
    dateFrom: earliest,
    dateTo: refIso,
    label: 'All time',
    prevLabel: 'Prior baseline',
  };
}

export function getPreviousEquivalentRange(
  dateFrom: string,
  dateTo: string,
): { dateFrom: string; dateTo: string } {
  const days = diffDaysInclusive(dateFrom, dateTo);
  const prevTo = addDaysIso(dateFrom, -1);
  const prevFrom = addDaysIso(prevTo, -(days - 1));
  return { dateFrom: prevFrom, dateTo: prevTo };
}

function workoutDateIso(w: WorkoutRecord): string {
  return (w.completed_at ?? w.started_at).slice(0, 10);
}

function workoutDurationMinutes(w: WorkoutRecord): number {
  if (!w.completed_at) return 0;
  const start = new Date(w.started_at).getTime();
  const end = new Date(w.completed_at).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.min(240, Math.round((end - start) / 60_000));
}

export interface FilteredAnalyticsSlice {
  workouts: WorkoutRecord[];
  sets: WorkoutSetRecord[];
  exById: Map<string, ExerciseRecord>;
  effectiveFrom: string;
  effectiveTo: string;
}

export function filterAnalyticsData(
  input: AnalyticsInputData,
  filter: AnalyticsFilter,
  rangeFrom: string,
  rangeTo: string,
): FilteredAnalyticsSlice {
  const exById = new Map(input.exercises.map((e) => [e.id, e]));
  const effectiveFrom =
    filter.dateFrom && filter.dateFrom > rangeFrom ? filter.dateFrom : rangeFrom;
  const effectiveTo = filter.dateTo && filter.dateTo < rangeTo ? filter.dateTo : rangeTo;

  const muscleSet = new Set(filter.muscles);
  const exerciseSet = new Set(filter.exerciseIds);
  const routineSet = new Set(filter.routineIds);
  const blockSet = new Set(filter.blockIds);

  // Routines belonging to selected specialization blocks
  const blockRoutineIds = new Set<string>();
  if (blockSet.size > 0) {
    for (const r of input.routines) {
      if (r.source_block_id && blockSet.has(r.source_block_id)) {
        blockRoutineIds.add(r.id);
      }
    }
  }
  const blockExerciseIds = new Set<string>();
  if (blockSet.size > 0 && input.activeBlock && blockSet.has(input.activeBlock.id)) {
    for (const wk of input.activeBlock.weeks) {
      for (const s of wk.sessions) {
        for (const slot of s.exercises) blockExerciseIds.add(slot.exerciseId);
      }
    }
  }

  const userWorkouts = input.workouts.filter((w) => {
    if (w.user_id !== input.userId || w.deleted_at || !w.completed_at) return false;
    const d = workoutDateIso(w);
    if (d < effectiveFrom || d > effectiveTo) return false;
    if (routineSet.size > 0 && (!w.routine_id || !routineSet.has(w.routine_id))) return false;
    if (blockSet.size > 0) {
      const matchesBlockRoutine = Boolean(w.routine_id && blockRoutineIds.has(w.routine_id));
      const matchesActiveDates =
        input.activeBlock?.startDate &&
        blockSet.has(input.activeBlock.id) &&
        d >= input.activeBlock.startDate &&
        d <= addDaysIso(input.activeBlock.startDate, input.activeBlock.blockWeeks * 7 - 1);
      if (!matchesBlockRoutine && !matchesActiveDates) return false;
    }
    return true;
  });

  const allowedWorkoutIds = new Set(userWorkouts.map((w) => w.id));

  const filteredSets = input.sets.filter((s) => {
    if (s.user_id !== input.userId || s.deleted_at) return false;
    if (!allowedWorkoutIds.has(s.workout_id)) return false;
    if (exerciseSet.size > 0 && !exerciseSet.has(s.exercise_id)) return false;
    const ex = exById.get(s.exercise_id);
    if (!ex) return false;
    if (muscleSet.size > 0) {
      const hitsPrimary = muscleSet.has(ex.primary_muscle);
      const hitsSecondary = (ex.secondary_muscles ?? []).some((m) => muscleSet.has(m));
      if (!hitsPrimary && !hitsSecondary) return false;
    }
    if (
      blockSet.size > 0 &&
      blockExerciseIds.size > 0 &&
      blockRoutineIds.size === 0 &&
      !blockExerciseIds.has(s.exercise_id)
    ) {
      return false;
    }
    return true;
  });

  // If exercise/muscle filter is active, keep only workouts that still have matching sets
  const finalWorkouts =
    muscleSet.size > 0 || exerciseSet.size > 0
      ? userWorkouts.filter((w) => filteredSets.some((s) => s.workout_id === w.id))
      : userWorkouts;

  return {
    workouts: finalWorkouts,
    sets: filteredSets,
    exById,
    effectiveFrom,
    effectiveTo,
  };
}

function makeDelta(current: number, previous: number | null): PeriodDelta {
  if (previous === null) {
    return { current, previous: null, absDelta: null, pctDelta: null };
  }
  const absDelta = Number((current - previous).toFixed(1));
  const pctDelta =
    previous > 0 ? Number((((current - previous) / previous) * 100).toFixed(1)) : null;
  return { current, previous, absDelta, pctDelta };
}

function buildOutputSummary(
  slice: FilteredAnalyticsSlice,
  muscles: MuscleVolumeMetric[],
): TrainingOutputSummary {
  const days = diffDaysInclusive(slice.effectiveFrom, slice.effectiveTo);
  const weeks = Math.max(1, days / 7);

  let totalReps = 0;
  let totalPartialReps = 0;
  let totalVolumeKg = 0;
  let totalDirectSets = 0;

  for (const s of slice.sets) {
    if (!isWorkingSet(s)) continue;
    totalDirectSets += 1;
    if (s.reps > 0) totalReps += s.reps;
    if (s.partial_reps && s.partial_reps > 0) totalPartialReps += s.partial_reps;
    if (s.weight_kg > 0 && s.reps > 0) {
      totalVolumeKg += s.weight_kg * s.reps;
    }
  }

  const totalEffectiveSets = Number(
    muscles.reduce((sum, m) => sum + m.effectiveSets, 0).toFixed(1),
  );
  const totalDurationMinutes = slice.workouts.reduce(
    (sum, w) => sum + workoutDurationMinutes(w),
    0,
  );

  return {
    totalWorkouts: slice.workouts.length,
    totalDirectSets,
    totalEffectiveSets,
    totalReps,
    totalPartialReps,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalDurationMinutes,
    frequencyPerWeek: Number((slice.workouts.length / weeks).toFixed(1)),
  };
}

function buildPerformanceSummary(
  slice: FilteredAnalyticsSlice,
  prevSlice: FilteredAnalyticsSlice,
): PerformanceSummary {
  const curBest = new Map<string, number>();
  for (const s of slice.sets) {
    if (!isWorkingSet(s) || s.weight_kg <= 0 || s.reps <= 0) continue;
    const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
    if (e1rm > (curBest.get(s.exercise_id) ?? 0)) {
      curBest.set(s.exercise_id, e1rm);
    }
  }

  const prevBest = new Map<string, number>();
  for (const s of prevSlice.sets) {
    if (!isWorkingSet(s) || s.weight_kg <= 0 || s.reps <= 0) continue;
    const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
    if (e1rm > (prevBest.get(s.exercise_id) ?? 0)) {
      prevBest.set(s.exercise_id, e1rm);
    }
  }

  let prCount = 0;
  let progressionPositiveCount = 0;
  let progressionTrackedCount = 0;
  const gains: PerformanceSummary['topE1rmGains'] = [];

  for (const [exerciseId, currentBestE1rmKg] of curBest.entries()) {
    const previousBestE1rmKg = prevBest.get(exerciseId) ?? null;
    const deltaKg =
      previousBestE1rmKg !== null
        ? Number((currentBestE1rmKg - previousBestE1rmKg).toFixed(1))
        : null;
    if (deltaKg !== null) {
      progressionTrackedCount += 1;
      if (deltaKg > 0) {
        progressionPositiveCount += 1;
        prCount += 1;
      }
    }
    gains.push({
      exerciseId,
      exerciseName: slice.exById.get(exerciseId)?.name ?? exerciseId,
      currentBestE1rmKg: Number(currentBestE1rmKg.toFixed(1)),
      previousBestE1rmKg:
        previousBestE1rmKg !== null ? Number(previousBestE1rmKg.toFixed(1)) : null,
      deltaKg,
    });
  }

  gains.sort((a, b) => (b.deltaKg ?? -999) - (a.deltaKg ?? -999));

  return {
    prCount,
    topE1rmGains: gains.slice(0, 6),
    progressionPositiveCount,
    progressionTrackedCount,
  };
}

function buildConsistencySummary(
  slice: FilteredAnalyticsSlice,
  input: AnalyticsInputData,
  isSingleWeek: boolean,
): ConsistencySummary {
  const weekdayMap = new Map<number, number>();
  for (let d = 1; d <= 7; d += 1) weekdayMap.set(d, 0);

  const dayVolumes = new Map<string, { count: number; volumeKg: number }>();
  const workoutDateById = new Map<string, string>();

  for (const w of slice.workouts) {
    const dIso = workoutDateIso(w);
    workoutDateById.set(w.id, dIso);
    const dt = new Date(`${dIso}T00:00:00Z`);
    const jsDay = dt.getUTCDay();
    const dow = (jsDay === 0 ? 7 : jsDay) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    weekdayMap.set(dow, (weekdayMap.get(dow) ?? 0) + 1);

    const prev = dayVolumes.get(dIso) ?? { count: 0, volumeKg: 0 };
    prev.count += 1;
    dayVolumes.set(dIso, prev);
  }

  for (const s of slice.sets) {
    if (!isWorkingSet(s) || s.weight_kg <= 0 || s.reps <= 0) continue;
    const dIso = workoutDateById.get(s.workout_id) ?? s.completed_at?.slice(0, 10);
    if (!dIso) continue;
    const prev = dayVolumes.get(dIso) ?? { count: 0, volumeKg: 0 };
    prev.volumeKg += s.weight_kg * s.reps;
    dayVolumes.set(dIso, prev);
  }

  let plannedWorkouts: number | null = null;
  let missedScheduledCount: number | null = null;
  const plan = input.weeklyPlan;
  if (isSingleWeek && plan) {
    const scheduledDays = plan.days.filter((d) => d.slotType !== 'rest');
    plannedWorkouts =
      plan.mode === 'flexible'
        ? plan.flexibleTargetWorkouts
        : scheduledDays.length > 0
          ? scheduledDays.length
          : (input.weeklyTargets?.workoutsPerWeek ?? null);

    if (
      plan.mode === 'fixed' &&
      scheduledDays.length > 0 &&
      plan.weekStartIso === slice.effectiveFrom
    ) {
      const today = todayIso();
      let missed = 0;
      for (const d of scheduledDays) {
        const dayIso = addDaysIso(plan.weekStartIso, d.dayOfWeek - 1);
        const hasWorkoutOnDay = (dayVolumes.get(dayIso)?.count ?? 0) > 0;
        if (
          (d.status === 'missed' || (dayIso < today && !hasWorkoutOnDay)) &&
          d.status !== 'completed'
        ) {
          missed += 1;
        }
      }
      missedScheduledCount = missed;
    }
  } else if (input.weeklyTargets?.workoutsPerWeek) {
    const weeks = Math.max(1, diffDaysInclusive(slice.effectiveFrom, slice.effectiveTo) / 7);
    plannedWorkouts = Math.round(input.weeklyTargets.workoutsPerWeek * weeks);
  }

  const adherencePct =
    plannedWorkouts && plannedWorkouts > 0
      ? Math.min(100, Math.round((slice.workouts.length / plannedWorkouts) * 100))
      : null;

  const weekdayCounts = ([1, 2, 3, 4, 5, 6, 7] as const).map((dayIndex) => ({
    dayIndex,
    label: DAY_NAMES[dayIndex - 1],
    count: weekdayMap.get(dayIndex) ?? 0,
  }));

  const heatmapDays = [...dayVolumes.entries()]
    .map(([dateIso, v]) => ({ dateIso, count: v.count, volumeKg: Math.round(v.volumeKg) }))
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));

  return {
    plannedWorkouts,
    completedWorkouts: slice.workouts.length,
    adherencePct,
    missedScheduledCount,
    weekdayCounts,
    heatmapDays,
  };
}

function buildSpecializationSummary(
  block: AnalyticsInputData['activeBlock'],
  muscles: MuscleVolumeMetric[],
  weeksInPeriod: number,
): SpecializationAnalyticsSummary | null {
  if (!block) return null;
  const priorityMuscles =
    block.priorityMuscles && block.priorityMuscles.length > 0
      ? block.priorityMuscles
      : [block.targetMuscle];
  const pSet = new Set(priorityMuscles);

  const week0 = block.weeks[0];
  const weeklyTarget = priorityMuscles.reduce((s, m) => s + (week0?.weeklySetsByMuscle[m] ?? 0), 0);
  const plannedTargetSets = Math.round(weeklyTarget * Math.max(1, weeksInPeriod));

  let completedDirectSets = 0;
  let completedEffectiveSets = 0;
  for (const m of muscles) {
    if (pSet.has(m.muscle)) {
      completedDirectSets += m.directSets;
      completedEffectiveSets += m.effectiveSets;
    }
  }

  const startMs = block.startDate ? new Date(`${block.startDate}T00:00:00Z`).getTime() : Date.now();
  const elapsedWeeks = Math.max(
    1,
    Math.min(block.blockWeeks, Math.floor((Date.now() - startMs) / (7 * 86_400_000)) + 1),
  );

  return {
    blockId: block.id,
    priorityMuscles,
    plannedTargetSets,
    completedDirectSets,
    completedEffectiveSets: Number(completedEffectiveSets.toFixed(1)),
    adherencePct:
      plannedTargetSets > 0
        ? Math.min(100, Math.round((completedDirectSets / plannedTargetSets) * 100))
        : null,
    weeksCompleted: elapsedWeeks,
    totalWeeks: block.blockWeeks,
  };
}

function buildNormalizedMuscleRadar(
  currentMuscles: MuscleVolumeMetric[],
  prevMuscles: MuscleVolumeMetric[],
  hasPreviousData: boolean,
  mode: 'direct' | 'effective',
): RadarAxisPoint[] {
  const prevBySlug = new Map(prevMuscles.map((m) => [m.muscle, m]));
  // Core 8-axis muscle profile so radar chart stays readable & uncluttered
  const radarSlugs: MuscleSlug[] = [
    'chest',
    'back',
    'shoulders',
    'biceps',
    'triceps',
    'quads',
    'hamstrings',
    'glutes',
  ];

  const maxObserved = Math.max(
    1,
    ...currentMuscles
      .filter((m) => radarSlugs.includes(m.muscle))
      .map((m) => (mode === 'direct' ? m.directSets : m.effectiveSets)),
  );

  return radarSlugs.map((slug) => {
    const cur = currentMuscles.find((m) => m.muscle === slug);
    const prev = prevBySlug.get(slug);
    const rawCurrent = cur ? (mode === 'direct' ? cur.directSets : cur.effectiveSets) : 0;
    const rawPrevious =
      hasPreviousData && prev ? (mode === 'direct' ? prev.directSets : prev.effectiveSets) : null;
    const target =
      cur?.targetDirectSets && cur.targetDirectSets > 0 ? cur.targetDirectSets : maxObserved;
    const currentNormalized = Math.min(150, Math.round((rawCurrent / target) * 100));
    const previousNormalized =
      rawPrevious !== null ? Math.min(150, Math.round((rawPrevious / target) * 100)) : null;

    return {
      muscle: slug,
      label: MUSCLE_GROUPS.find((g) => g.slug === slug)?.name ?? slug,
      currentNormalized,
      previousNormalized,
      rawCurrent,
      rawPrevious,
    };
  });
}

function buildTrendSeries(
  slice: FilteredAnalyticsSlice,
  useDailyBuckets: boolean,
): AnalyticsTrendPoint[] {
  const buckets = new Map<string, AnalyticsTrendPoint>();
  const workoutBucketById = new Map<string, string>();

  for (const w of slice.workouts) {
    const dIso = workoutDateIso(w);
    const key = useDailyBuckets ? dIso : getMondayIso(dIso);
    workoutBucketById.set(w.id, key);
    const b = buckets.get(key) ?? {
      bucketKey: key,
      label: key.slice(5),
      workouts: 0,
      directSets: 0,
      effectiveSets: 0,
      volumeKg: 0,
      hardSets: 0,
    };
    b.workouts += 1;
    buckets.set(key, b);
  }

  for (const s of slice.sets) {
    if (!isWorkingSet(s)) continue;
    const dIso = s.completed_at?.slice(0, 10) ?? slice.effectiveTo;
    const key =
      workoutBucketById.get(s.workout_id) ?? (useDailyBuckets ? dIso : getMondayIso(dIso));
    const b = buckets.get(key) ?? {
      bucketKey: key,
      label: key.slice(5),
      workouts: 0,
      directSets: 0,
      effectiveSets: 0,
      volumeKg: 0,
      hardSets: 0,
    };
    b.directSets += 1;
    const ex = slice.exById.get(s.exercise_id);
    const secCount = ex
      ? new Set(ex.secondary_muscles.filter((m) => m !== ex.primary_muscle)).size
      : 0;
    b.effectiveSets = Number((b.effectiveSets + 1 + secCount * 0.5).toFixed(1));
    if (s.weight_kg > 0 && s.reps > 0) {
      b.volumeKg = Math.round(b.volumeKg + s.weight_kg * s.reps);
    }
    if (s.set_type === 'failure' || s.set_type === 'drop' || (s.rir !== null && s.rir <= 3)) {
      b.hardSets += 1;
    }
    buckets.set(key, b);
  }

  return [...buckets.values()].sort((a, b) => a.bucketKey.localeCompare(b.bucketKey));
}

export function computeAnalyticsSnapshot(
  input: AnalyticsInputData,
  opts: {
    dateFrom: string;
    dateTo: string;
    periodLabel: string;
    previousLabel: string;
    filter: AnalyticsFilter;
    isSingleWeek?: boolean;
  },
): AnalyticsSnapshot {
  const slice = filterAnalyticsData(input, opts.filter, opts.dateFrom, opts.dateTo);
  const days = diffDaysInclusive(slice.effectiveFrom, slice.effectiveTo);
  const weeksInPeriod = Math.max(1, days / 7);
  const muscleFilterSet = opts.filter.muscles.length > 0 ? new Set(opts.filter.muscles) : undefined;

  const muscles = computeMuscleVolumeBreakdown(
    slice.workouts,
    slice.sets,
    slice.exById,
    input.weeklyTargets,
    input.activeBlock,
    weeksInPeriod,
    muscleFilterSet,
  );
  const output = buildOutputSummary(slice, muscles);
  const allUserSets = input.sets.filter((s) => s.user_id === input.userId && !s.deleted_at);
  const intensity = computeIntensitySummary(slice.sets, allUserSets, slice.exById);

  const prevRange = getPreviousEquivalentRange(slice.effectiveFrom, slice.effectiveTo);
  const prevSlice = filterAnalyticsData(
    input,
    { ...opts.filter, dateFrom: null, dateTo: null },
    prevRange.dateFrom,
    prevRange.dateTo,
  );
  const hasPreviousData = prevSlice.workouts.length > 0 || prevSlice.sets.length > 0;
  const prevMuscles = hasPreviousData
    ? computeMuscleVolumeBreakdown(
        prevSlice.workouts,
        prevSlice.sets,
        prevSlice.exById,
        input.weeklyTargets,
        input.activeBlock,
        weeksInPeriod,
        muscleFilterSet,
      )
    : [];
  const prevOutput = hasPreviousData ? buildOutputSummary(prevSlice, prevMuscles) : null;
  const prevIntensity = hasPreviousData
    ? computeIntensitySummary(prevSlice.sets, allUserSets, prevSlice.exById)
    : null;

  const comparison: PeriodComparisonSummary = {
    periodLabel: opts.periodLabel,
    previousLabel: opts.previousLabel,
    hasPreviousData,
    workouts: makeDelta(output.totalWorkouts, prevOutput ? prevOutput.totalWorkouts : null),
    directSets: makeDelta(output.totalDirectSets, prevOutput ? prevOutput.totalDirectSets : null),
    effectiveSets: makeDelta(
      output.totalEffectiveSets,
      prevOutput ? prevOutput.totalEffectiveSets : null,
    ),
    volumeKg: makeDelta(output.totalVolumeKg, prevOutput ? prevOutput.totalVolumeKg : null),
    durationMinutes: makeDelta(
      output.totalDurationMinutes,
      prevOutput ? prevOutput.totalDurationMinutes : null,
    ),
    hardSets: makeDelta(intensity.hardSets, prevIntensity ? prevIntensity.hardSets : null),
  };

  const performance = buildPerformanceSummary(slice, prevSlice);
  const consistency = buildConsistencySummary(slice, input, Boolean(opts.isSingleWeek));
  const specialization = buildSpecializationSummary(input.activeBlock, muscles, weeksInPeriod);
  const radarDirect = buildNormalizedMuscleRadar(muscles, prevMuscles, hasPreviousData, 'direct');
  const radarEffective = buildNormalizedMuscleRadar(
    muscles,
    prevMuscles,
    hasPreviousData,
    'effective',
  );
  const trendSeries = buildTrendSeries(slice, days <= 35);

  return {
    dateFrom: slice.effectiveFrom,
    dateTo: slice.effectiveTo,
    output,
    muscles,
    intensity,
    performance,
    consistency,
    specialization,
    comparison,
    radarDirect,
    radarEffective,
    trendSeries,
  };
}

const snapshotCache = new Map<string, AnalyticsSnapshot>();

export function computeCachedAnalyticsSnapshot(
  input: AnalyticsInputData,
  opts: {
    dateFrom: string;
    dateTo: string;
    periodLabel: string;
    previousLabel: string;
    filter: AnalyticsFilter;
    isSingleWeek?: boolean;
  },
): AnalyticsSnapshot {
  const signature = [
    input.userId,
    input.workouts.length,
    input.sets.length,
    opts.dateFrom,
    opts.dateTo,
    JSON.stringify(opts.filter),
  ].join('|');
  const cached = snapshotCache.get(signature);
  if (cached) return cached;
  const computed = computeAnalyticsSnapshot(input, opts);
  if (snapshotCache.size > 40) snapshotCache.clear();
  snapshotCache.set(signature, computed);
  return computed;
}
