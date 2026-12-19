import * as fuzzball from 'fuzzball';
import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '#lib/exercises/index';
import hevyCsv from '../../../../tests/fixtures/workouts/hevy_workout_data.csv?raw';
import sampleCsv from '../../../../tests/fixtures/workouts/sample.csv?raw';
import { parseCsv } from '../shared/csv';
import {
  buildCanonicalIndex,
  canonicalExerciseKey,
  CURATED_HEVY_SEED_MAP,
  detectWorkoutColumns,
  exportWorkoutsCsv,
  matchExercisePipeline,
  normalizeExerciseText,
  normalizeSetType,
  parseWorkoutDateTime,
  previewWorkoutsImport,
} from './index';

describe('Workout CSV normalization, canonical key, and guard rails', () => {
  it('produces identical canonical keys regardless of word order, case, dashes, or spaces', () => {
    const k1 = canonicalExerciseKey('Lateral Raise (Cable)');
    const k2 = canonicalExerciseKey('Cable Lateral Raise');
    const k3 = canonicalExerciseKey('lateral raise - cable');
    const k4 = canonicalExerciseKey('LATERAL  RAISE (CABLE) ');
    expect(k1).toBe(k2);
    expect(k2).toBe(k3);
    expect(k3).toBe(k4);
  });

  it('normalizes unicode, emoji, dashes, ampersands, and whitespace', () => {
    expect(normalizeExerciseText('Afternoon workout 💪 — Push & Pull')).toBe(
      'afternoon workout push and pull',
    );
  });

  it('enforces equipment and distinguishing-word vetoes on fuzzy/key matching', () => {
    const idx = buildCanonicalIndex(BUILTIN_EXERCISES);
    const check = (name: string) =>
      matchExercisePipeline(name, {
        source: 'hevy',
        catalog: BUILTIN_EXERCISES,
        canonicalIndex: idx,
        fuzzball,
      });

    expect(check('Squat (Smith Machine)').matchedExercise?.name).not.toBe('Hack Squat');
    expect(check('Shrug (Barbell)').matchedExercise?.name).not.toBe('Clean Shrug');
    expect(check('Lat Pulldown (Cable)').matchedExercise?.name).not.toBe('One Arm Lat Pulldown');
    expect(check('Preacher Curl (Dumbbell)').matchedExercise?.name).not.toBe('Zottman Preacher Curl');
    expect(check('Triceps Kickback (Cable)').matchedExercise?.name).not.toBe('Tricep Dumbbell Kickback');
    expect(check('Chest Press (Machine)').status).toBe('custom');
    expect(check('Lying Neck Curls (Weighted)').matchedExercise?.primary_muscle).not.toBe('triceps');
    expect(check('Lying Neck Extension (Weighted)').matchedExercise?.primary_muscle).not.toBe('triceps');
    expect(check('Cable Seated Lateral Raise').matchedExercise?.name).not.toBe('Lateral Raise (Cable)');
  });

  it('parses 1-digit and 2-digit Hevy dates and set types', () => {
    expect(parseWorkoutDateTime('3 Nov 2026, 19:01')?.dateIso).toBe('2026-11-03');
    expect(parseWorkoutDateTime('18 Dec 2026, 13:00')?.dateIso).toBe('2026-12-18');
    expect(normalizeSetType('normal')).toEqual({ setType: 'working', unknown: false });
    expect(normalizeSetType('warmup')).toEqual({ setType: 'warm-up', unknown: false });
    expect(normalizeSetType('dropset')).toEqual({ setType: 'drop', unknown: false });
    expect(normalizeSetType('mystery').unknown).toBe(true);
  });
});

describe('Real Hevy workout export fixture', () => {
  it('imports all rows with 0 dropped, resolves 21 curated seeds, keeps 19 custom/review, and deduplicates on re-import', () => {
    const { headers } = parseCsv(hevyCsv);
    const map = detectWorkoutColumns(headers, 'hevy');
    const seen = new Set<string>();
    const preview = previewWorkoutsImport(
      hevyCsv,
      map,
      'kg',
      seen,
      'skip',
      BUILTIN_EXERCISES,
      { source: 'hevy', fuzzball },
    );

    expect(preview.skippedRows).toHaveLength(0);
    expect(preview.rowsRead).toBe(606);
    expect(preview.rows).toHaveLength(606);
    expect(preview.workoutsCount).toBe(31);
    expect(preview.exerciseBlocksCount).toBe(239);
    expect(Object.keys(preview.resolutions)).toHaveLength(40);
    expect(preview.rows.filter((r) => r.setType === 'drop')).toHaveLength(4);
    expect(preview.rows.filter((r) => r.rpe === null)).toHaveLength(96);
    expect(preview.rows.filter((r) => r.weight_kg === 0)).toHaveLength(1);

    // Every curated seed-mapped exercise is auto-matched
    for (const seedKey of Object.keys(CURATED_HEVY_SEED_MAP)) {
      expect(preview.resolutions[seedKey]?.status).toBe('auto');
    }
    expect(preview.autoMatchedCount).toBe(21);
    expect(preview.needsReviewCount + preview.customCount).toBe(19);

    // Sorted ascending oldest -> newest
    expect(preview.rows[0].startTimestampIso <= preview.rows[preview.rows.length - 1].startTimestampIso).toBe(true);

    // Re-importing the exact same file skips all 606 rows as duplicates
    const reimport = previewWorkoutsImport(
      hevyCsv,
      map,
      'kg',
      seen,
      'skip',
      BUILTIN_EXERCISES,
      { source: 'hevy', fuzzball },
    );
    expect(reimport.rows).toHaveLength(0);
    expect(reimport.skippedDuplicates).toBe(606);
  });
});

describe('Workouts CSV generic importer & round-trip exporter', () => {
  it('resolves aliases, flags unmatched exercises, converts lb->kg, and round-trips identically', () => {
    const { headers } = parseCsv(sampleCsv);
    const map = detectWorkoutColumns(headers, 'generic');
    const preview = previewWorkoutsImport(sampleCsv, map, 'lb', new Set(), 'skip');

    expect(preview.rows).toHaveLength(3);
    expect(preview.rows[0].setType).toBe('warm-up');
    expect(preview.rows[1].resolvedExerciseId).toBe('barbell-bench-press-medium-grip');
    expect(preview.rows[1].weight_kg).toBeCloseTo(102.06, 1);
    expect(preview.unmatchedExercises).toEqual(['Mystery Lift']);

    const catalogById = new Map(BUILTIN_EXERCISES.map((e) => [e.id, e]));
    const exported = exportWorkoutsCsv(
      [
        {
          id: 'w1',
          user_id: 'u1',
          name: 'Push A',
          started_at: '2026-12-18T12:00:00Z',
          completed_at: '2026-12-18T13:00:00Z',
          notes: '',
          routine_id: null,
          updated_at: '2026-12-18T13:00:00Z',
          deleted_at: null,
        },
      ],
      [
        {
          id: 's1',
          user_id: 'u1',
          workout_id: 'w1',
          workout_exercise_id: 'we1',
          exercise_id: 'barbell-bench-press-medium-grip',
          set_number: 1,
          weight_kg: 100,
          reps: 5,
          rir: 2,
          rpe: null,
          set_type: 'working',
          notes: 'Clean',
          superset_id: null,
          completed_at: '2026-12-18T12:30:00Z',
          updated_at: '2026-12-18T12:30:00Z',
          deleted_at: null,
        },
      ],
      catalogById,
    );

    const reParsed = parseCsv(exported);
    const reimport = previewWorkoutsImport(
      exported,
      detectWorkoutColumns(reParsed.headers, 'generic'),
      'kg',
      new Set(),
    );
    expect(reimport.rows).toHaveLength(1);
    expect(reimport.rows[0].resolvedExerciseId).toBe('barbell-bench-press-medium-grip');
    expect(reimport.rows[0].weight_kg).toBe(100);
    expect(reimport.rows[0].reps).toBe(5);
  });
});
