import { describe, expect, it } from 'vitest';
import {
  BUILTIN_EXERCISES,
  filterExercises,
  findExerciseByAlias,
  MUSCLE_GROUPS,
  type ExerciseRecord,
  type WorkoutSetRecord,
} from '#lib/exercises/index';
import {
  computeExerciseRecords,
  computeWeeklyHardSetsByMuscle,
  effectiveSetRir,
  effectiveVolumeReps,
  estimate1RmEpley,
  formatPartialHint,
  formatRecordValue,
  formatSetDisplay,
  summarizeExerciseSessions,
} from './pr';

function makeSet(overrides: Partial<WorkoutSetRecord>): WorkoutSetRecord {
  return {
    id: overrides.id ?? 's1',
    user_id: 'u1',
    workout_id: overrides.workout_id ?? 'w1',
    workout_exercise_id: 'we1',
    exercise_id: overrides.exercise_id ?? 'barbell-bench-press',
    set_number: overrides.set_number ?? 1,
    weight_kg: overrides.weight_kg ?? 100,
    reps: overrides.reps ?? 5,
    partial_reps: overrides.partial_reps ?? null,
    partial_type: overrides.partial_type ?? null,
    rir: overrides.rir ?? 2,
    rpe: null,
    set_type: overrides.set_type ?? 'working',
    notes: '',
    superset_id: null,
    completed_at: overrides.completed_at ?? '2026-12-18T10:00:00.000Z',
    updated_at: overrides.updated_at ?? '2026-12-18T10:00:00.000Z',
    deleted_at: overrides.deleted_at ?? null,
  };
}

describe('Exercise catalog & alias lookup', () => {
  it('seeds at least 8 featured exercises for every muscle group', () => {
    for (const mg of MUSCLE_GROUPS) {
      const count = BUILTIN_EXERCISES.filter(
        (e) => e.primary_muscle === mg.slug && e.is_featured,
      ).length;
      expect(count).toBeGreaterThanOrEqual(8);
    }
  });

  it('resolves common aliases for CSV importers and search', () => {
    expect(findExerciseByAlias('BB bench')?.slug).toBe('barbell-bench-press-medium-grip');
    expect(findExerciseByAlias('lat pull-down')?.slug).toBe('wide-grip-lat-pulldown');
    expect(findExerciseByAlias('RDL')?.slug).toBe('romanian-deadlift');
    expect(findExerciseByAlias('Bench Press (Barbell)')?.slug).toBe('barbell-bench-press-medium-grip');
  });

  it('keeps custom exercises private to their owner and filters by My Equipment', () => {
    const customA: ExerciseRecord = {
      ...BUILTIN_EXERCISES[0],
      id: 'custom-1',
      slug: 'custom-1',
      name: 'My Secret Press',
      source: 'custom',
      user_id: 'user-a',
      equipment: ['dumbbell'],
    };
    const combined = [...BUILTIN_EXERCISES, customA];

    const visibleToA = filterExercises(combined, { userId: 'user-a', search: 'Secret' });
    const visibleToB = filterExercises(combined, { userId: 'user-b', search: 'Secret' });
    expect(visibleToA).toHaveLength(1);
    expect(visibleToB).toHaveLength(0);

    const dbOnly = filterExercises(BUILTIN_EXERCISES, {
      myEquipment: ['dumbbell', 'resistance-band'],
      userId: 'user-a',
    });
    expect(dbOnly.length).toBeGreaterThan(10);
    expect(
      dbOnly.every((e) => e.equipment.includes('dumbbell') || e.equipment.includes('resistance-band')),
    ).toBe(true);
  });
});

describe('PR math & weekly hard sets', () => {
  it('computes Epley 1RM, best set volume, per-rep bests, and unit formatting', () => {
    expect(estimate1RmEpley(100, 1)).toBe(100);
    expect(estimate1RmEpley(100, 5)).toBeCloseTo(116.67, 1);

    const sets = [
      makeSet({ id: 'w', set_type: 'warm-up', weight_kg: 60, reps: 10 }),
      makeSet({ id: 's1', weight_kg: 100, reps: 5 }),
      makeSet({ id: 's2', weight_kg: 80, reps: 12 }),
    ];
    const records = computeExerciseRecords(sets);
    expect(records.heaviestWeightKg).toBe(100);
    expect(records.bestSetVolumeKg).toBe(960);
    expect(records.bestByRepsKg[1]).toBe(100);
    expect(records.bestByRepsKg[5]).toBe(100);
    expect(records.bestByRepsKg[8]).toBe(80);
    expect(records.bestByRepsKg[12]).toBe(80);
    expect(formatRecordValue(records.heaviestWeightKg, 'lb', 1)).toContain('lb');
  });

  it('returns "-" for empty records and updates when sets are edited or deleted', () => {
    const empty = computeExerciseRecords([]);
    expect(empty.heaviestWeightKg).toBeNull();
    expect(formatRecordValue(empty.bestE1rmKg, 'kg')).toBe('-');

    const sets = [
      makeSet({ id: 's1', weight_kg: 100, reps: 5 }),
      makeSet({ id: 's2', weight_kg: 120, reps: 3, deleted_at: '2026-12-19T00:00:00.000Z' }),
    ];
    const recs = computeExerciseRecords(sets);
    expect(recs.heaviestWeightKg).toBe(100);
  });

  it('ignores ties for new PR badges and excludes warm-ups', () => {
    const sets = [
      makeSet({ id: 's1', workout_id: 'w1', weight_kg: 100, reps: 5, completed_at: '2026-12-10T10:00:00Z' }),
      makeSet({ id: 's2', workout_id: 'w2', weight_kg: 100, reps: 5, completed_at: '2026-12-14T10:00:00Z' }),
      makeSet({ id: 's3', workout_id: 'w3', weight_kg: 102.5, reps: 5, completed_at: '2026-12-18T10:00:00Z' }),
    ];
    const sessions = summarizeExerciseSessions(sets);
    expect(sessions[0].prSetIds.has('s1')).toBe(true);
    expect(sessions[1].prSetIds.size).toBe(0); // tie does not trigger PR
    expect(sessions[2].prSetIds.has('s3')).toBe(true);
  });

  it('counts primary = 1 and secondary = 0.5 weekly hard sets', () => {
    const map = new Map(BUILTIN_EXERCISES.map((e) => [e.id, e]));
    const sets = [
      makeSet({ id: 's1', exercise_id: 'barbell-bench-press-medium-grip', completed_at: '2026-12-18T10:00:00Z' }),
      makeSet({ id: 's2', exercise_id: 'barbell-bench-press-medium-grip', completed_at: '2026-12-18T10:05:00Z' }),
      makeSet({ id: 's3', exercise_id: 'barbell-bench-press-medium-grip', set_type: 'warm-up', completed_at: '2026-12-18T09:55:00Z' }),
    ];
    const counts = computeWeeklyHardSetsByMuscle(sets, map, '2026-12-19');
    expect(counts.chest).toBe(2);
    expect(counts.triceps).toBe(1);
    expect(counts.shoulders).toBe(1);
  });

  it('computes PRs over 2,000 sets in under 25ms (performance)', () => {
    const big: WorkoutSetRecord[] = Array.from({ length: 2000 }, (_, i) =>
      makeSet({
        id: `s-${i}`,
        workout_id: `w-${Math.floor(i / 4)}`,
        weight_kg: 60 + (i % 50),
        reps: 5 + (i % 8),
        completed_at: '2026-12-18T10:00:00.000Z',
      }),
    );
    const t0 = performance.now();
    const res = computeExerciseRecords(big);
    const dt = performance.now() - t0;
    expect(res.heaviestWeightKg).toBe(109);
    expect(dt).toBeLessThan(25);
  });

  it('handles partial reps: display "100 kg × 10 + 3p", ignores partials in e1RM/PRs, defaults RIR to 0, optional half-rep volume', () => {
    expect(formatSetDisplay(100, 10, 'kg')).toBe('100 kg × 10');
    expect(formatSetDisplay(100, 10, 'kg', null)).toBe('100 kg × 10');
    expect(formatSetDisplay(100, 10, 'kg', 3)).toBe('100 kg × 10 + 3p');
    expect(formatSetDisplay(100, 10, 'kg', 3, 'lengthened')).toBe('100 kg × 10 + 3p (lengthened)');
    expect(effectiveSetRir(null, 3)).toBe(0);
    expect(effectiveSetRir(2, 3)).toBe(2);
    expect(effectiveVolumeReps(10, 4, false)).toBe(10);
    expect(effectiveVolumeReps(10, 4, true)).toBe(12);

    const setWithPartials = makeSet({ id: 'p1', weight_kg: 100, reps: 10, partial_reps: 3, rir: null });
    const recDefault = computeExerciseRecords([setWithPartials], { countPartialsAsHalf: false });
    expect(recDefault.bestE1rmKg).toBe(estimate1RmEpley(100, 10));
    expect(recDefault.bestSetVolumeKg).toBe(1000);
    expect(recDefault.totalPartialReps).toBe(3);

    const recHalf = computeExerciseRecords([setWithPartials], { countPartialsAsHalf: true });
    expect(recHalf.bestSetVolumeKg).toBe(1150);

    expect(formatPartialHint(10, 3, 'lengthened')).toBe('last: 10 + 3p (lengthened)');
    expect(formatPartialHint(10, 0, null)).toBeNull();
  });

  it('shows previous partial hint on later sets even when set 1 has no partials', () => {
    const prevSets = [
      makeSet({ id: 's1', set_number: 1, weight_kg: 100, reps: 10, partial_reps: null }),
      makeSet({ id: 's2', set_number: 2, weight_kg: 100, reps: 8, partial_reps: 4, partial_type: 'lengthened' }),
    ];
    expect(formatSetDisplay(prevSets[0].weight_kg, prevSets[0].reps, 'kg', prevSets[0].partial_reps, prevSets[0].partial_type)).toBe('100 kg × 10');
    expect(formatPartialHint(prevSets[0].reps, prevSets[0].partial_reps, prevSets[0].partial_type)).toBeNull();
    expect(formatPartialHint(prevSets[1].reps, prevSets[1].partial_reps, prevSets[1].partial_type)).toBe('last: 8 + 4p (lengthened)');
  });

  it('does not throw on malformed workout or set dates in summary calculations', async () => {
    const { computeWeeklyWorkoutSummaries } = await import('./summaries');
    const badWorkout = {
      id: 'w-bad',
      user_id: 'u-1',
      routine_id: null,
      name: 'Bad Date Workout',
      started_at: 'invalid-date',
      completed_at: '2026-12-25T10:00:00Z',
      notes: '',
      updated_at: '2026-12-25T10:00:00Z',
      deleted_at: null,
    };
    const badSet = makeSet({ id: 's-bad', workout_id: 'w-bad', completed_at: 'not-a-date' });
    const res = computeWeeklyWorkoutSummaries([badWorkout], [badSet], 4, '2026-12-25');
    expect(res.buckets).toHaveLength(4);
  });

  it('resolves self-hosted exercise media with MuscleMap fallback when missing', async () => {
    const { resolveExerciseMedia } = await import('../media/index');
    const { BUILTIN_EXERCISES } = await import('../exercises/catalog');

    const withMedia = BUILTIN_EXERCISES.filter((e) => e.media.length > 0);
    expect(withMedia.length).toBeGreaterThan(850);

    const samplePlan = resolveExerciseMedia(withMedia[0]);
    expect(samplePlan.mode).toBe('frames');
    expect(samplePlan.frames.length).toBeGreaterThanOrEqual(2);

    const emptyPlan = resolveExerciseMedia({ media: [] });
    expect(emptyPlan.mode).toBe('muscle-map');
    expect(emptyPlan.frames).toEqual([]);
  });
});
