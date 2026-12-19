import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '#lib/exercises/index';
import csv from '../../../../tests/fixtures/workouts/sample.csv?raw';
import { parseCsv } from '../shared/csv';
import { detectWorkoutColumns, exportWorkoutsCsv, previewWorkoutsImport } from './index';

describe('Workouts CSV importer & exporter', () => {
  it('resolves aliases, flags unmatched exercises, converts lb->kg, and round-trips identically', () => {
    const { headers } = parseCsv(csv);
    const map = detectWorkoutColumns(headers, 'generic');
    const preview = previewWorkoutsImport(csv, map, 'lb', new Set(), 'skip');

    expect(preview.rows).toHaveLength(3);
    expect(preview.issues).toHaveLength(1);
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
