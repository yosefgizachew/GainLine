import {
  BUILTIN_EXERCISES,
  type ExerciseRecord,
  findExerciseByAlias,
  type SetType,
  type WorkoutRecord,
  type WorkoutSetRecord,
} from '#lib/exercises/index';
import { displayToKg, kgToDisplay, type UnitSystem } from '#lib/units/convert';
import {
  type DuplicateStrategy,
  normalizeCsvDate,
  parseCsv,
  type RowIssue,
  type SectionImportPreview,
  toCsv,
} from '../shared/csv';

export type WorkoutImportFormat = 'generic' | 'hevy' | 'strong';

export interface ParsedWorkoutSetRow {
  date: string;
  workoutName: string;
  rawExerciseName: string;
  resolvedExerciseId: string | null;
  muscleGroup: string;
  setNumber: number;
  setType: SetType;
  weight_kg: number;
  reps: number;
  rir: number | null;
  rpe: number | null;
  supersetId: string | null;
  notes: string;
  fingerprint: string;
}

export interface WorkoutPreviewResult extends SectionImportPreview<ParsedWorkoutSetRow> {
  unmatchedExercises: string[];
}

export const WORKOUTS_TEMPLATE_CSV =
  'date,workout_name,exercise_name,muscle_group,set_number,set_type,weight,unit,reps,rir,rpe,superset_id,notes\n2026-12-18,Push A,Bench Press (Barbell),chest,1,working,100,kg,5,2,,\n';

export function detectWorkoutColumns(
  headers: string[],
  format: WorkoutImportFormat = 'generic',
): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  const pick = (...keys: string[]) => {
    for (const k of keys) if (lower.has(k)) return lower.get(k) ?? '';
    for (const k of keys) for (const [hk, hv] of lower.entries()) if (hk.includes(k)) return hv;
    return '';
  };

  if (format === 'hevy') {
    return {
      date: pick('start_time', 'date'),
      workout: pick('title', 'workout_name', 'workout'),
      exercise: pick('exercise_title', 'exercise_name', 'exercise'),
      setNumber: pick('set_index', 'set_number'),
      setType: pick('set_type'),
      weight: pick('weight_kg', 'weight_lbs', 'weight'),
      reps: pick('reps'),
      rpe: pick('rpe'),
      rir: pick('rir'),
      supersetId: pick('superset_id'),
      notes: pick('exercise_notes', 'notes'),
    };
  }

  if (format === 'strong') {
    return {
      date: pick('date'),
      workout: pick('workout name', 'workout_name', 'workout'),
      exercise: pick('exercise name', 'exercise_name', 'exercise'),
      setNumber: pick('set order', 'set_number'),
      setType: pick('set type', 'set_type'),
      weight: pick('weight'),
      reps: pick('reps'),
      rpe: pick('rpe'),
      rir: pick('rir'),
      supersetId: pick('superset_id'),
      notes: pick('notes'),
    };
  }

  return {
    date: pick('date', 'start_time'),
    workout: pick('workout_name', 'workout', 'title'),
    exercise: pick('exercise_name', 'exercise_title', 'exercise'),
    setNumber: pick('set_number', 'set_index', 'set order'),
    setType: pick('set_type', 'set type'),
    weight: pick('weight_kg', 'weight_lbs', 'weight'),
    reps: pick('reps'),
    rir: pick('rir'),
    rpe: pick('rpe'),
    supersetId: pick('superset_id'),
    notes: pick('notes'),
  };
}

function normalizeSetType(raw: string): SetType {
  const s = raw.toLowerCase().trim();
  if (s.includes('warm') || s === 'w') return 'warm-up';
  if (s.includes('drop') || s === 'd') return 'drop';
  if (s.includes('fail') || s === 'f') return 'failure';
  return 'working';
}

export function previewWorkoutsImport(
  csvText: string,
  mapping: Record<string, string>,
  unit: UnitSystem,
  existingFingerprints: Set<string>,
  duplicateStrategy: DuplicateStrategy = 'skip',
  catalog: ExerciseRecord[] = BUILTIN_EXERCISES,
): WorkoutPreviewResult {
  const { headers, rows } = parseCsv(csvText);
  const idx = (k: string) => headers.indexOf(mapping[k] ?? '');
  const out: ParsedWorkoutSetRow[] = [];
  const issues: RowIssue[] = [];
  const unmatchedSet = new Set<string>();
  let skippedDuplicates = 0;
  let overwrittenDuplicates = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeCsvDate(r[idx('date')] ?? '');
    const rawExerciseName = (r[idx('exercise')] ?? '').trim();
    const rawW = Number(r[idx('weight')] || 0);
    const reps = Number(r[idx('reps')]);

    if (!date || !rawExerciseName || !Number.isFinite(reps) || reps < 0 || !Number.isFinite(rawW) || rawW < 0) {
      issues.push({ rowNumber, severity: 'error', reason: 'Invalid date, exercise name, weight, or reps' });
      return;
    }

    const matched = findExerciseByAlias(rawExerciseName, catalog);
    if (!matched) unmatchedSet.add(rawExerciseName);

    const workoutName = (r[idx('workout')] ?? '').trim() || 'Imported Workout';
    const setNumber = Number(r[idx('setNumber')]) || i + 1;
    const setType = normalizeSetType(r[idx('setType')] ?? 'working');
    const weight_kg = Number(displayToKg(rawW, unit).toFixed(2));
    const rirRaw = r[idx('rir')];
    const rpeRaw = r[idx('rpe')];
    const rir = rirRaw !== undefined && rirRaw !== '' && Number.isFinite(Number(rirRaw)) ? Number(rirRaw) : null;
    const rpe = rpeRaw !== undefined && rpeRaw !== '' && Number.isFinite(Number(rpeRaw)) ? Number(rpeRaw) : null;
    const supersetId = (r[idx('supersetId')] ?? '').trim() || null;
    const notes = (r[idx('notes')] ?? '').trim();

    const fingerprint = `${date}|${rawExerciseName.toLowerCase()}|${setNumber}|${weight_kg}|${reps}`;
    const isDup = existingFingerprints.has(fingerprint);
    if (isDup && duplicateStrategy === 'skip') {
      skippedDuplicates += 1;
      return;
    }
    if (isDup && duplicateStrategy === 'overwrite') overwrittenDuplicates += 1;
    existingFingerprints.add(fingerprint);

    out.push({
      date,
      workoutName,
      rawExerciseName,
      resolvedExerciseId: matched?.id ?? null,
      muscleGroup: matched?.primary_muscle ?? 'other',
      setNumber,
      setType,
      weight_kg,
      reps,
      rir,
      rpe,
      supersetId,
      notes,
      fingerprint,
    });
  });

  return {
    rows: out,
    skippedDuplicates,
    overwrittenDuplicates,
    issues,
    unmatchedExercises: [...unmatchedSet],
  };
}

export function exportWorkoutsCsv(
  workouts: WorkoutRecord[],
  sets: WorkoutSetRecord[],
  catalogById: Map<string, ExerciseRecord>,
  opts?: { fromDate?: string; toDate?: string; unit?: UnitSystem },
): string {
  const unit = opts?.unit ?? 'kg';
  const workoutMap = new Map(workouts.map((w) => [w.id, w]));

  const rows = sets
    .filter((s) => !s.deleted_at)
    .map((s) => {
      const w = workoutMap.get(s.workout_id);
      const date = (s.completed_at ?? w?.started_at ?? s.updated_at).slice(0, 10);
      return { s, w, date };
    })
    .filter(({ date }) => {
      if (opts?.fromDate && date < opts.fromDate) return false;
      if (opts?.toDate && date > opts.toDate) return false;
      return true;
    })
    .map(({ s, w, date }) => {
      const ex = catalogById.get(s.exercise_id);
      return [
        date,
        w?.name ?? 'Workout',
        ex?.name ?? s.exercise_id,
        ex?.primary_muscle ?? 'other',
        s.set_number,
        s.set_type,
        Number(kgToDisplay(s.weight_kg, unit).toFixed(2)),
        unit,
        s.reps,
        s.rir ?? '',
        s.rpe ?? '',
        s.superset_id ?? '',
        s.notes,
      ];
    });

  return toCsv(
    [
      'date',
      'workout_name',
      'exercise_name',
      'muscle_group',
      'set_number',
      'set_type',
      'weight',
      'unit',
      'reps',
      'rir',
      'rpe',
      'superset_id',
      'notes',
    ],
    rows,
  );
}
