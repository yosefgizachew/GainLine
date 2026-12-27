import { describe, expect, it } from 'vitest';
import type {
  ExerciseRecord,
  WorkoutRecord,
  WorkoutRoutineRecord,
  WorkoutSetRecord,
} from '#lib/exercises/types';
import {
  getDefaultLandmarks,
  getDefaultWeeklyTargets,
  type SpecializationPlan,
} from '#lib/training/index';
import {
  buildAnalyticsCsv,
  buildAnalyticsPrintHtml,
  computeAnalyticsSnapshot,
  createEmptyFilter,
  evaluateWeeklyReportLifecycle,
  getMondayIso,
  getPreviousEquivalentRange,
  resolveGlobalPeriodRange,
} from './index';

const BENCH: ExerciseRecord = {
  id: 'ex-bench',
  slug: 'barbell-bench-press',
  name: 'Barbell Bench Press',
  primary_muscle: 'chest',
  secondary_muscles: ['triceps', 'shoulders'],
  region_emphasis: 'mid_chest',
  equipment: ['barbell', 'bench'],
  mechanic: 'compound',
  force: 'push',
  level: 'intermediate',
  instructions: [],
  cues: [],
  common_mistakes: [],
  aliases: [],
  popularity_rank: 1,
  is_featured: true,
  source: 'curated',
  user_id: null,
  media: [],
};

const INCLINE_DB: ExerciseRecord = {
  ...BENCH,
  id: 'ex-incline',
  slug: 'incline-db-press',
  name: 'Incline Dumbbell Press',
  region_emphasis: 'upper_chest',
  equipment: ['dumbbell', 'bench'],
};

const CURL_NO_REGION: ExerciseRecord = {
  ...BENCH,
  id: 'ex-curl',
  slug: 'barbell-curl',
  name: 'Barbell Curl',
  primary_muscle: 'biceps',
  secondary_muscles: ['forearms'],
  region_emphasis: '',
  mechanic: 'isolation',
  force: 'pull',
};

function makeWorkout(
  id: string,
  userId: string,
  dateIso: string,
  routineId: string | null = null,
): WorkoutRecord {
  return {
    id,
    user_id: userId,
    name: `Session ${id}`,
    started_at: `${dateIso}T10:00:00.000Z`,
    completed_at: `${dateIso}T10:45:00.000Z`,
    notes: '',
    routine_id: routineId,
    updated_at: `${dateIso}T10:45:00.000Z`,
    deleted_at: null,
  };
}

function makeSet(
  id: string,
  userId: string,
  workoutId: string,
  exerciseId: string,
  dateIso: string,
  overrides: Partial<WorkoutSetRecord> = {},
): WorkoutSetRecord {
  return {
    id,
    user_id: userId,
    workout_id: workoutId,
    workout_exercise_id: `we-${workoutId}-${exerciseId}`,
    exercise_id: exerciseId,
    set_number: 1,
    weight_kg: 100,
    reps: 8,
    partial_reps: null,
    partial_type: null,
    rir: 2,
    rpe: null,
    set_type: 'working',
    notes: '',
    superset_id: null,
    completed_at: `${dateIso}T10:20:00.000Z`,
    updated_at: `${dateIso}T10:20:00.000Z`,
    deleted_at: null,
    ...overrides,
  };
}

describe('TrackFuel Advanced Analytics Engine', () => {
  it('computes direct sets, 0.5x indirect effective sets, excludes warm-ups, and keeps partial reps separate', async () => {
    const userId = 'u1';
    const w1 = makeWorkout('w1', userId, '2026-12-22');
    const sets: WorkoutSetRecord[] = [
      // Warm-up must be excluded
      makeSet('s0', userId, 'w1', 'ex-bench', '2026-12-22', {
        set_type: 'warm-up',
        weight_kg: 60,
        reps: 10,
      }),
      // 2 working sets of Bench (primary=chest, secondary=triceps, shoulders)
      makeSet('s1', userId, 'w1', 'ex-bench', '2026-12-22', {
        weight_kg: 100,
        reps: 8,
        partial_reps: 3,
        partial_type: 'lengthened',
        rir: 1,
      }),
      makeSet('s2', userId, 'w1', 'ex-bench', '2026-12-22', { weight_kg: 100, reps: 8, rir: 2 }),
      // 1 working set of Incline DB (region=upper_chest)
      makeSet('s3', userId, 'w1', 'ex-incline', '2026-12-22', {
        weight_kg: 36,
        reps: 10,
        rir: 0,
        set_type: 'failure',
      }),
      // 1 working set of Curl (no region_emphasis -> no regional fabrication)
      makeSet('s4', userId, 'w1', 'ex-curl', '2026-12-22', { weight_kg: 40, reps: 12, rir: 4 }),
    ];

    const snap = computeAnalyticsSnapshot(
      {
        userId,
        workouts: [w1],
        sets,
        exercises: [BENCH, INCLINE_DB, CURL_NO_REGION],
        routines: [],
        weeklyPlan: null,
        weeklyTargets: getDefaultWeeklyTargets('intermediate'),
        activeBlock: null,
      },
      {
        dateFrom: '2026-12-21',
        dateTo: '2026-12-27',
        periodLabel: 'This week',
        previousLabel: 'Previous week',
        filter: createEmptyFilter(),
        isSingleWeek: true,
      },
    );

    const chest = snap.muscles.find((m) => m.muscle === 'chest')!;
    const triceps = snap.muscles.find((m) => m.muscle === 'triceps')!;
    const shoulders = snap.muscles.find((m) => m.muscle === 'shoulders')!;
    const biceps = snap.muscles.find((m) => m.muscle === 'biceps')!;
    const forearms = snap.muscles.find((m) => m.muscle === 'forearms')!;

    expect(chest.directSets).toBe(3);
    expect(chest.effectiveSets).toBe(3);
    expect(triceps.directSets).toBe(0);
    expect(triceps.indirectSets).toBe(1.5);
    expect(triceps.effectiveSets).toBe(1.5);
    expect(shoulders.effectiveSets).toBe(1.5);
    expect(biceps.directSets).toBe(1);
    expect(forearms.effectiveSets).toBe(0.5);

    // Partial reps tracked separately, never inflating full reps or direct sets
    expect(snap.output.totalDirectSets).toBe(4);
    expect(snap.output.totalReps).toBe(8 + 8 + 10 + 12);
    expect(snap.output.totalPartialReps).toBe(3);

    // Weighted regional attribution: co-active heads receive non-zero weights and reconcile with muscle totals
    const midChest = chest.regions.find((r) => r.region === 'mid_chest')?.directSets ?? 0;
    const upperChest = chest.regions.find((r) => r.region === 'upper_chest')?.directSets ?? 0;
    const lowerChest = chest.regions.find((r) => r.region === 'lower_chest')?.directSets ?? 0;
    expect(midChest).toBeGreaterThan(upperChest);
    expect(upperChest).toBeGreaterThan(0);
    expect(lowerChest).toBeGreaterThan(0);
    expect(Number((midChest + upperChest + lowerChest).toFixed(1))).toBe(chest.directSets);

    // Standard barbell curl without specific head bias distributes across active biceps heads
    expect(biceps.regions.find((r) => r.region === 'long_head')?.directSets).toBe(0.45);
    expect(biceps.regions.find((r) => r.region === 'short_head')?.directSets).toBe(0.45);
    expect(biceps.regions.find((r) => r.region === 'brachialis')?.directSets).toBe(0.1);

    // Curated & anatomical attribution across exact regional groupings + behind-the-back cable curl
    const { BUILTIN_EXERCISES } = await import('#lib/exercises/index');
    const exIds = [
      'behind-the-back-curl-cable', // biceps -> long_head
      'incline-dumbbell-curl', // biceps -> long_head
      'hammer-curls', // biceps -> brachialis
      'cable-rope-overhead-triceps-extension', // triceps -> long_head_triceps
      'triceps-pushdown', // triceps -> lateral_medial_head
      'seated-calf-raise', // calves -> overall_calves
      'dumbbell-lying-pronation', // forearms -> pronators
      'barbell-shrug', // back -> traps (Overall Traps)
      'dumbbell-shoulder-press', // shoulders -> front_delt
      'barbell-hip-thrust', // glutes -> overall_glutes
    ];
    const pickedExs = BUILTIN_EXERCISES.filter((e) => exIds.includes(e.id));
    const w2 = makeWorkout('w2', userId, '2026-12-23');
    const multiRegionSets = exIds.map((id, i) =>
      makeSet(`mr-${i}`, userId, 'w2', id, '2026-12-23', { weight_kg: 30, reps: 10 }),
    );
    const snapRegions = computeAnalyticsSnapshot(
      {
        userId,
        workouts: [w2],
        sets: multiRegionSets,
        exercises: pickedExs,
        routines: [],
        weeklyPlan: null,
        weeklyTargets: getDefaultWeeklyTargets('intermediate'),
        activeBlock: null,
      },
      {
        dateFrom: '2026-12-21',
        dateTo: '2026-12-27',
        periodLabel: 'This week',
        previousLabel: 'Previous week',
        filter: createEmptyFilter(),
        isSingleWeek: true,
      },
    );
    const bic2 = snapRegions.muscles.find((m) => m.muscle === 'biceps');
    expect(bic2?.directSets).toBe(3);
    const bicLong = bic2?.regions.find((r) => r.region === 'long_head')?.directSets ?? 0;
    const bicShort = bic2?.regions.find((r) => r.region === 'short_head')?.directSets ?? 0;
    const bicBrach = bic2?.regions.find((r) => r.region === 'brachialis')?.directSets ?? 0;
    // Behind-the-back + incline curls emphasize long head, while short head & brachialis remain non-zero
    expect(bicLong).toBeGreaterThan(bicShort);
    expect(bicShort).toBeGreaterThan(0);
    expect(bicBrach).toBeGreaterThan(0);

    const tri2 = snapRegions.muscles.find((m) => m.muscle === 'triceps');
    expect(tri2?.directSets).toBe(2);
    const triLong = tri2?.regions.find((r) => r.region === 'long_head_triceps')?.directSets ?? 0;
    const triLatMed = tri2?.regions.find((r) => r.region === 'lateral_medial_head')?.directSets ?? 0;
    expect(triLong).toBeGreaterThan(0);
    expect(triLatMed).toBeGreaterThan(0);
    expect(Number((triLong + triLatMed).toFixed(1))).toBe(2);

    expect(snapRegions.muscles.find((m) => m.muscle === 'calves')?.regions[0]?.region).toBe('overall_calves');
    expect(snapRegions.muscles.find((m) => m.muscle === 'forearms')?.regions[0]?.region).toBe('pronators');
    expect(snapRegions.muscles.find((m) => m.muscle === 'back')?.regions.find((r) => r.region === 'traps')?.directSets).toBe(0.75);
    expect(snapRegions.muscles.find((m) => m.muscle === 'shoulders')?.regions.find((r) => r.region === 'front_delt')?.directSets).toBe(0.65);
    expect(snapRegions.muscles.find((m) => m.muscle === 'glutes')?.regions[0]?.region).toBe('overall_glutes');

    // Verify weighted attribution & primary emphasis for representative exercises
    const { resolveExerciseRegion, resolveExerciseRegionalWeights } = await import('./volume');
    const rearDelt = BUILTIN_EXERCISES.find((e) => e.id === 'seated-bent-over-rear-delt-raise')!;
    const frontDelt = BUILTIN_EXERCISES.find((e) => e.id === 'standing-military-press')!;
    const sideDelt = BUILTIN_EXERCISES.find((e) => e.id === 'side-lateral-raise')!;
    const behindBackCurl = BUILTIN_EXERCISES.find((e) => e.id === 'behind-the-back-curl-cable')!;
    expect(resolveExerciseRegion(rearDelt)).toBe('rear_delt');
    expect(resolveExerciseRegion(frontDelt)).toBe('front_delt');
    expect(resolveExerciseRegion(sideDelt)).toBe('side_delt');
    expect(resolveExerciseRegion(behindBackCurl)).toBe('long_head');

    const behindWeights = resolveExerciseRegionalWeights(behindBackCurl)!;
    expect(behindWeights.long_head).toBeGreaterThan(behindWeights.short_head);
    expect(behindWeights.short_head).toBeGreaterThan(0);
    expect(behindWeights.brachialis).toBeGreaterThan(0);

    const gluteMedEx = { ...BENCH, id: 'band-clamshell', name: 'Band Clamshell', primary_muscle: 'glutes' as const, region_emphasis: 'glute_max' };
    expect(resolveExerciseRegion(gluteMedEx)).toBe('overall_glutes');

    // Intensity semantics
    expect(snap.intensity.technicalFailureSets).toBe(1);
    expect(snap.intensity.closeToFailureSets).toBe(2);
    expect(snap.intensity.lowerEffortSets).toBe(1);
    expect(snap.intensity.hardSets).toBe(3);
  });

  it('computes equivalent-period comparisons, respects filters, and isolates user data', () => {
    const userA = 'user-a';
    const userB = 'user-b';
    const routineR1: WorkoutRoutineRecord = {
      id: 'r1',
      user_id: userA,
      name: 'Push A',
      items: [],
      updated_at: '2026-12-01T00:00:00.000Z',
      deleted_at: null,
    };

    const workouts = [
      makeWorkout('w-prev', userA, '2026-12-15', 'r1'),
      makeWorkout('w-cur-1', userA, '2026-12-22', 'r1'),
      makeWorkout('w-cur-2', userA, '2026-12-24', null),
      makeWorkout('w-other-user', userB, '2026-12-23', null),
    ];
    const sets = [
      makeSet('sp1', userA, 'w-prev', 'ex-bench', '2026-12-15', { weight_kg: 90, reps: 8, rir: 2 }),
      makeSet('sc1', userA, 'w-cur-1', 'ex-bench', '2026-12-22', {
        weight_kg: 100,
        reps: 8,
        rir: 1,
      }),
      makeSet('sc2', userA, 'w-cur-2', 'ex-curl', '2026-12-24', {
        weight_kg: 40,
        reps: 10,
        rir: 2,
      }),
      makeSet('sb1', userB, 'w-other-user', 'ex-bench', '2026-12-23', {
        weight_kg: 200,
        reps: 10,
        rir: 0,
      }),
    ];

    const snap = computeAnalyticsSnapshot(
      {
        userId: userA,
        workouts,
        sets,
        exercises: [BENCH, INCLINE_DB, CURL_NO_REGION],
        routines: [routineR1],
        weeklyPlan: null,
        weeklyTargets: getDefaultWeeklyTargets('intermediate'),
        activeBlock: null,
      },
      {
        dateFrom: '2026-12-21',
        dateTo: '2026-12-27',
        periodLabel: 'Week of 2026-12-21',
        previousLabel: 'Previous week',
        filter: { ...createEmptyFilter(), routineIds: ['r1'] },
        isSingleWeek: true,
      },
    );

    // Filtered to routine r1: excludes w-cur-2 and strictly excludes userB
    expect(snap.output.totalWorkouts).toBe(1);
    expect(snap.output.totalDirectSets).toBe(1);
    expect(snap.output.totalVolumeKg).toBe(800);
    expect(snap.comparison.hasPreviousData).toBe(true);
    expect(snap.comparison.volumeKg.previous).toBe(720);
    expect(snap.comparison.volumeKg.absDelta).toBe(80);
    expect(snap.radarDirect).toHaveLength(8);
  });

  it('handles early living weekly reports, updates without duplicate notifications, and finalizes when week ends', () => {
    const userId = 'u1';
    const weekStart = '2026-12-21';
    const targets = { ...getDefaultWeeklyTargets('intermediate'), workoutsPerWeek: 2 };
    const w1 = makeWorkout('w1', userId, '2026-12-22');
    const w2 = makeWorkout('w2', userId, '2026-12-24');
    const w3 = makeWorkout('w3', userId, '2026-12-26');
    const baseInput = {
      userId,
      workouts: [w1],
      sets: [makeSet('s1', userId, 'w1', 'ex-bench', '2026-12-22')],
      exercises: [BENCH],
      routines: [],
      weeklyPlan: null,
      weeklyTargets: targets,
      activeBlock: null,
    };

    // Only 1 of 2 scheduled workouts -> no early report yet
    expect(evaluateWeeklyReportLifecycle(baseInput, weekStart, null, '2026-12-23')).toBeNull();

    // 2nd workout completes final scheduled workout -> early report + 1 notification
    const earlyOutcome = evaluateWeeklyReportLifecycle(
      {
        ...baseInput,
        workouts: [w1, w2],
        sets: [
          makeSet('s1', userId, 'w1', 'ex-bench', '2026-12-22'),
          makeSet('s2', userId, 'w2', 'ex-bench', '2026-12-24'),
        ],
      },
      weekStart,
      null,
      '2026-12-24',
    )!;
    expect(earlyOutcome.report.status).toBe('early');
    expect(earlyOutcome.notification).not.toBeNull();
    expect(earlyOutcome.report.workoutCount).toBe(2);

    // 3rd workout logged in same week -> living report updates, NO duplicate notification
    const updatedOutcome = evaluateWeeklyReportLifecycle(
      {
        ...baseInput,
        workouts: [w1, w2, w3],
        sets: [
          makeSet('s1', userId, 'w1', 'ex-bench', '2026-12-22'),
          makeSet('s2', userId, 'w2', 'ex-bench', '2026-12-24'),
          makeSet('s3', userId, 'w3', 'ex-bench', '2026-12-26'),
        ],
      },
      weekStart,
      earlyOutcome.report,
      '2026-12-26',
    )!;
    expect(updatedOutcome.changed).toBe(true);
    expect(updatedOutcome.report.status).toBe('early');
    expect(updatedOutcome.report.workoutCount).toBe(3);
    expect(updatedOutcome.notification).toBeNull();

    // Week ends (Monday after) -> finalized report + 1 finalized notification
    const finalOutcome = evaluateWeeklyReportLifecycle(
      {
        ...baseInput,
        workouts: [w1, w2, w3],
        sets: [
          makeSet('s1', userId, 'w1', 'ex-bench', '2026-12-22'),
          makeSet('s2', userId, 'w2', 'ex-bench', '2026-12-24'),
          makeSet('s3', userId, 'w3', 'ex-bench', '2026-12-26'),
        ],
      },
      weekStart,
      updatedOutcome.report,
      '2026-12-28',
    )!;
    expect(finalOutcome.report.status).toBe('finalized');
    expect(finalOutcome.notification?.status).toBe('finalized');
  });

  it('exports separate direct & effective sets in CSV and generates printable PDF HTML without fabricated baselines', () => {
    const userId = 'u1';
    const w1 = makeWorkout('w1', userId, '2026-12-22');
    const sets = [makeSet('s1', userId, 'w1', 'ex-bench', '2026-12-22', { partial_reps: 2 })];
    const lm = getDefaultLandmarks('intermediate');
    const activeBlock: SpecializationPlan = {
      id: 'spec-chest-4w',
      targetMuscle: 'chest',
      priorityMuscles: ['chest'],
      startDate: '2026-12-21',
      blockWeeks: 4,
      overMrvOverrideActive: false,
      warnings: [],
      alternatives: [],
      weeks: [
        {
          weekNumber: 1,
          isDeload: false,
          targetRir: 2,
          weeklySetsByMuscle: { chest: lm.chest.mav },
          sessions: [],
        },
      ],
    };

    const snap = computeAnalyticsSnapshot(
      {
        userId,
        workouts: [w1],
        sets,
        exercises: [BENCH],
        routines: [],
        weeklyPlan: null,
        weeklyTargets: getDefaultWeeklyTargets('intermediate'),
        activeBlock,
      },
      {
        dateFrom: '2026-12-21',
        dateTo: '2026-12-27',
        periodLabel: 'Week of 2026-12-21',
        previousLabel: 'Previous week',
        filter: createEmptyFilter(),
        isSingleWeek: true,
      },
    );

    expect(snap.comparison.hasPreviousData).toBe(false);
    expect(snap.specialization?.plannedTargetSets).toBe(lm.chest.mav);

    const csv = buildAnalyticsCsv(snap, createEmptyFilter());
    expect(csv).toContain('Muscle,Direct Sets,Indirect Sets,Effective Sets');
    expect(csv).toContain('Chest,1,0,1');
    expect(csv).toContain('Triceps,0,0.5,0.5');
    expect(csv).toContain('Output,Workouts,1,,,');

    const html = buildAnalyticsPrintHtml(snap, 'TrackFuel Weekly Report');
    expect(html).toContain('TrackFuel Weekly Report');
    expect(html).toContain('<svg');

    // Period helper sanity
    expect(getMondayIso('2026-12-27')).toBe('2026-12-21');
    expect(getPreviousEquivalentRange('2026-12-21', '2026-12-27')).toEqual({
      dateFrom: '2026-12-14',
      dateTo: '2026-12-20',
    });
    expect(resolveGlobalPeriodRange('3y', '2026-12-27').dateFrom).toBe('2023-12-29');
  });
});
