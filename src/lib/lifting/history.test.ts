import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES, type WorkoutRecord, type WorkoutSetRecord } from '#lib/exercises/index';
import {
  buildExerciseSessionComparison,
  buildHistoryCards,
  computeHistoryHeaderStats,
  filterHistoryCards,
  groupHistoryByMonth,
  paginateHistory,
} from './history';

const map = new Map(BUILTIN_EXERCISES.map((e) => [e.id, e]));

function mkWorkout(id: string, date: string, name = 'Push'): WorkoutRecord {
  return {
    id,
    user_id: 'u1',
    name,
    started_at: `${date}T10:00:00Z`,
    completed_at: `${date}T11:00:00Z`,
    notes: '',
    routine_id: null,
    updated_at: `${date}T11:00:00Z`,
    deleted_at: null,
  };
}

function mkSet(id: string, workoutId: string, weightKg = 100, reps = 5): WorkoutSetRecord {
  return {
    id,
    user_id: 'u1',
    workout_id: workoutId,
    workout_exercise_id: `we-${workoutId}`,
    exercise_id: 'barbell-bench-press-medium-grip',
    set_number: 1,
    weight_kg: weightKg,
    reps,
    rir: 2,
    rpe: null,
    set_type: 'working',
    notes: '',
    superset_id: null,
    completed_at: '2026-12-18T10:30:00Z',
    updated_at: '2026-12-18T10:30:00Z',
    deleted_at: null,
  };
}

describe('Workout history grouping, pagination, filtering & stats', () => {
  const workouts = [
    mkWorkout('w1', '2026-11-10', 'Nov Push'),
    mkWorkout('w2', '2026-12-15', 'Dec Upper'),
    mkWorkout('w3', '2026-12-19', 'Dec Push'),
  ];
  const sets = [
    mkSet('s1', 'w1', 90, 5),
    mkSet('s2', 'w2', 95, 5),
    mkSet('s3', 'w3', 100, 5),
  ];

  it('sorts reverse-chronologically, groups by month, and paginates without truncation', () => {
    const cards = buildHistoryCards(workouts, [], sets, map);
    expect(cards.map((c) => c.workout.id)).toEqual(['w3', 'w2', 'w1']);

    const p1 = paginateHistory(cards, 2, 1);
    expect(p1.visible).toHaveLength(2);
    expect(p1.hasMore).toBe(true);

    const p2 = paginateHistory(cards, 2, 2);
    expect(p2.visible).toHaveLength(3);
    expect(p2.hasMore).toBe(false);

    const grouped = groupHistoryByMonth(cards);
    expect(grouped.map((g) => g.monthKey)).toEqual(['2026-12', '2026-11']);
  });

  it('computes header stats and filters by search/day', () => {
    const cards = buildHistoryCards(workouts, [], sets, map);
    const stats = computeHistoryHeaderStats(cards, '2026-12-19');
    expect(stats.workoutsThisWeek).toBe(2);
    expect(stats.workoutsThisMonth).toBe(2);
    expect(stats.totalVolumeKg).toBe(1425);
    expect(stats.currentStreakWeeks).toBe(1);

    const filtered = filterHistoryCards(cards, { search: 'nov' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].workout.id).toBe('w1');
  });

  it('filters by routine, exact exerciseId, date range, tracks partial reps, and computes previous-session comparisons', () => {
    const rWorkouts: WorkoutRecord[] = [
      { ...mkWorkout('w1', '2026-12-01', 'Push A'), routine_id: 'routine-push' },
      { ...mkWorkout('w2', '2026-12-10', 'Pull A'), routine_id: 'routine-pull' },
      { ...mkWorkout('w3', '2026-12-20', 'Push A'), routine_id: 'routine-push' },
    ];
    const rSets: WorkoutSetRecord[] = [
      { ...mkSet('s1', 'w1', 90, 8), completed_at: '2026-12-01T10:30:00Z', partial_reps: 2, partial_type: 'lengthened' },
      { ...mkSet('s2', 'w2', 60, 10), completed_at: '2026-12-10T10:30:00Z', exercise_id: 'barbell-curl' },
      { ...mkSet('s3', 'w3', 100, 8), completed_at: '2026-12-20T10:30:00Z', partial_reps: 3, partial_type: 'lengthened' },
    ];

    const cards = buildHistoryCards(rWorkouts, [], rSets, map);
    expect(cards.find((c) => c.workout.id === 'w3')?.partialRepsCount).toBe(3);

    expect(filterHistoryCards(cards, { routineId: 'routine-push' }).map((c) => c.workout.id)).toEqual(['w3', 'w1']);
    expect(filterHistoryCards(cards, { exerciseId: 'barbell-curl' }).map((c) => c.workout.id)).toEqual(['w2']);
    expect(filterHistoryCards(cards, { fromDate: '2026-12-05', toDate: '2026-12-15' }).map((c) => c.workout.id)).toEqual(['w2']);

    const cmp = buildExerciseSessionComparison(rSets, 'barbell-bench-press-medium-grip', 'w3', 'kg');
    expect(cmp).not.toBeNull();
    expect(cmp?.previousBestSetLabel).toContain('+ 2p (lengthened)');
    expect(cmp?.e1rmDeltaKg).toBeGreaterThan(0);
    expect(cmp?.volumeDeltaKg).toBe(80);
  });
});
