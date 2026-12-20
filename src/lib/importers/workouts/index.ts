import {
  BUILTIN_EXERCISES,
  type ExerciseNameStyle,
  type ExerciseRecord,
  formatExerciseName,
  type SetType,
  type WorkoutRecord,
  type WorkoutSetRecord,
} from '#lib/exercises/index';
import { displayToKg, kgToDisplay, type UnitSystem } from '#lib/units/convert';
import {
  type DuplicateStrategy,
  parseCsv,
  type RowIssue,
  type SectionImportPreview,
  toCsv,
} from '../shared/csv';
import { parseWorkoutDateTime } from './dates';
import {
  buildCanonicalIndex,
  type ExerciseMatchResult,
  type FuzzballLike,
  matchExercisePipeline,
} from './matcher';

export * from './dates';
export * from './matcher';

export type WorkoutImportFormat = 'generic' | 'hevy' | 'strong';

export interface ParsedWorkoutSetRow {
  date: string;
  startTimestampIso: string;
  endTimestampIso: string | null;
  workoutName: string;
  workoutDescription: string;
  rawExerciseName: string;
  resolvedExerciseId: string | null;
  matchStatus: 'auto' | 'needs_review' | 'custom';
  muscleGroup: string;
  setIndex: number;
  setNumber: number;
  setType: SetType;
  weight_kg: number;
  reps: number;
  partial_reps: number | null;
  distance_km: number | null;
  duration_seconds: number | null;
  rir: number | null;
  rpe: number | null;
  supersetId: string | null;
  notes: string;
  fingerprint: string;
}

export interface SkippedWorkoutRow {
  rowNumber: number;
  reason: string;
  rawExerciseName: string;
  rawDate: string;
}

export interface WorkoutPreviewResult extends SectionImportPreview<ParsedWorkoutSetRow> {
  rowsRead: number;
  workoutsCount: number;
  exerciseBlocksCount: number;
  autoMatchedCount: number;
  needsReviewCount: number;
  customCount: number;
  unmatchedExercises: string[];
  resolutions: Record<string, ExerciseMatchResult>;
  skippedRows: SkippedWorkoutRow[];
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
      endTime: pick('end_time'),
      workout: pick('title', 'workout_name', 'workout'),
      description: pick('description'),
      exercise: pick('exercise_title', 'exercise_name', 'exercise'),
      setNumber: pick('set_index', 'set_number'),
      setType: pick('set_type'),
      weight: pick('weight_kg', 'weight_lbs', 'weight'),
      reps: pick('reps'),
      partialReps: pick('partial_reps', 'partials'),
      distance: pick('distance_km', 'distance'),
      duration: pick('duration_seconds', 'seconds', 'duration'),
      rpe: pick('rpe'),
      rir: pick('rir'),
      supersetId: pick('superset_id'),
      notes: pick('exercise_notes', 'notes'),
    };
  }

  if (format === 'strong') {
    return {
      date: pick('date'),
      endTime: pick('end_time'),
      workout: pick('workout name', 'workout_name', 'workout'),
      description: pick('workout notes', 'description'),
      exercise: pick('exercise name', 'exercise_name', 'exercise'),
      setNumber: pick('set order', 'set_number'),
      setType: pick('set type', 'set_type'),
      weight: pick('weight'),
      reps: pick('reps'),
      partialReps: pick('partial_reps', 'partials'),
      distance: pick('distance'),
      duration: pick('seconds', 'duration'),
      rpe: pick('rpe'),
      rir: pick('rir'),
      supersetId: pick('superset_id'),
      notes: pick('notes'),
    };
  }

  return {
    date: pick('date', 'start_time'),
    endTime: pick('end_time'),
    workout: pick('workout_name', 'workout', 'title'),
    description: pick('description'),
    exercise: pick('exercise_name', 'exercise_title', 'exercise'),
    setNumber: pick('set_number', 'set_index', 'set order'),
    setType: pick('set_type', 'set type'),
    weight: pick('weight_kg', 'weight_lbs', 'weight'),
    reps: pick('reps'),
    partialReps: pick('partial_reps', 'partials'),
    distance: pick('distance_km', 'distance'),
    duration: pick('duration_seconds', 'duration', 'seconds'),
    rpe: pick('rpe'),
    rir: pick('rir'),
    supersetId: pick('superset_id'),
    notes: pick('notes', 'exercise_notes'),
  };
}

export function normalizeSetType(raw: string): { setType: SetType; unknown: boolean } {
  const s = raw.toLowerCase().trim();
  if (!s || s === 'normal' || s === 'working') return { setType: 'working', unknown: false };
  if (s === 'warmup' || s === 'warm-up' || s === 'warm up' || s === 'w') {
    return { setType: 'warm-up', unknown: false };
  }
  if (s === 'dropset' || s === 'drop' || s === 'drop set' || s === 'd') {
    return { setType: 'drop', unknown: false };
  }
  if (s === 'failure' || s === 'f') return { setType: 'failure', unknown: false };
  return { setType: 'working', unknown: true };
}

export function previewWorkoutsImport(
  csvText: string,
  mapping: Record<string, string>,
  unit: UnitSystem,
  existingFingerprints: Set<string>,
  duplicateStrategy: DuplicateStrategy = 'skip',
  catalog: ExerciseRecord[] = BUILTIN_EXERCISES,
  opts?: {
    source?: WorkoutImportFormat;
    savedAliases?: Map<string, string>;
    fuzzball?: FuzzballLike | null;
    timeZone?: string;
  },
): WorkoutPreviewResult {
  const { headers, rows } = parseCsv(csvText);
  const idx = (k: string) => {
    const col = mapping[k];
    if (!col) return -1;
    const exact = headers.indexOf(col);
    if (exact >= 0) return exact;
    return headers.findIndex((h) => h.toLowerCase().trim() === col.toLowerCase().trim());
  };

  const canonicalIndex = buildCanonicalIndex(catalog);
  const source = opts?.source ?? 'hevy';
  const resolutions: Record<string, ExerciseMatchResult> = {};

  const out: ParsedWorkoutSetRow[] = [];
  const issues: RowIssue[] = [];
  const skippedRows: SkippedWorkoutRow[] = [];
  const unmatchedSet = new Set<string>();
  const workoutKeys = new Set<string>();
  const blockKeys = new Set<string>();
  let skippedDuplicates = 0;
  let overwrittenDuplicates = 0;

  const isZeroBasedSetIndex = (mapping.setNumber ?? '').toLowerCase().includes('set_index');

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const rawDate = r[idx('date')] ?? '';
    const parsedDt = parseWorkoutDateTime(rawDate, opts?.timeZone);
    const rawExerciseName = (r[idx('exercise')] ?? '').trim();

    if (!parsedDt || !rawExerciseName) {
      const reason = !parsedDt ? 'Missing or unparseable start date' : 'Missing exercise name';
      issues.push({ rowNumber, severity: 'error', reason });
      skippedRows.push({ rowNumber, reason, rawExerciseName, rawDate });
      return;
    }

    const rawWCell = (r[idx('weight')] ?? '').trim();
    const rawRepsCell = (r[idx('reps')] ?? '').trim();
    const rawDistCell = (r[idx('distance')] ?? '').trim();
    const rawDurCell = (r[idx('duration')] ?? '').trim();

    const hasWeight = rawWCell !== '' && Number.isFinite(Number(rawWCell));
    const hasReps = rawRepsCell !== '' && Number.isFinite(Number(rawRepsCell));
    const hasDist = rawDistCell !== '' && Number.isFinite(Number(rawDistCell));
    const hasDur = rawDurCell !== '' && Number.isFinite(Number(rawDurCell));

    if (
      (rawWCell !== '' && !hasWeight) ||
      (rawRepsCell !== '' && !hasReps) ||
      (!hasWeight && !hasReps && !hasDist && !hasDur)
    ) {
      const reason = 'Malformed or missing weight, reps, duration, or distance';
      issues.push({ rowNumber, severity: 'error', reason });
      skippedRows.push({ rowNumber, reason, rawExerciseName, rawDate });
      return;
    }

    const rawW = hasWeight ? Math.max(0, Number(rawWCell)) : 0;
    const reps = hasReps ? Math.max(0, Math.round(Number(rawRepsCell))) : 0;
    const rawPartials = (r[idx('partialReps')] ?? '').trim();
    const partial_reps =
      rawPartials !== '' && Number.isFinite(Number(rawPartials)) && Number(rawPartials) > 0
        ? Math.round(Number(rawPartials))
        : null;
    const distance_km = hasDist ? Number(rawDistCell) : null;
    const duration_seconds = hasDur ? Math.round(Number(rawDurCell)) : null;

    let matchRes = resolutions[rawExerciseName];
    if (!matchRes) {
      matchRes = matchExercisePipeline(rawExerciseName, {
        source,
        savedAliases: opts?.savedAliases,
        catalog,
        canonicalIndex,
        fuzzball: opts?.fuzzball,
      });
      resolutions[rawExerciseName] = matchRes;
    }
    if (matchRes.status !== 'auto') unmatchedSet.add(rawExerciseName);

    const workoutName = (r[idx('workout')] ?? '').trim() || 'Imported Workout';
    const workoutDescription = (r[idx('description')] ?? '').trim();
    const endDt = parseWorkoutDateTime(r[idx('endTime')] ?? '', opts?.timeZone);

    const rawSetNum = r[idx('setNumber')];
    const parsedSetIdx =
      rawSetNum !== undefined && rawSetNum !== '' && Number.isFinite(Number(rawSetNum))
        ? Number(rawSetNum)
        : i;
    const setIndex = parsedSetIdx;
    const setNumber = isZeroBasedSetIndex ? parsedSetIdx + 1 : parsedSetIdx || i + 1;

    const { setType, unknown: unknownSetType } = normalizeSetType(r[idx('setType')] ?? 'working');
    if (unknownSetType) {
      issues.push({
        rowNumber,
        severity: 'warning',
        reason: `Unknown set_type "${r[idx('setType')]}" defaulted to working`,
      });
    }

    const weight_kg = Number(displayToKg(rawW, unit).toFixed(2));
    const rirRaw = r[idx('rir')];
    const rpeRaw = r[idx('rpe')];
    const rir =
      rirRaw !== undefined && rirRaw !== '' && Number.isFinite(Number(rirRaw)) ? Number(rirRaw) : null;
    const rpe =
      rpeRaw !== undefined && rpeRaw !== '' && Number.isFinite(Number(rpeRaw)) ? Number(rpeRaw) : null;
    const supersetId = (r[idx('supersetId')] ?? '').trim() || null;
    const notes = (r[idx('notes')] ?? '').trim();

    const fingerprint = `${parsedDt.timestampIso}|${rawExerciseName.toLowerCase()}|${setIndex}|${weight_kg}|${reps}`;
    const isDup = existingFingerprints.has(fingerprint);
    if (isDup && duplicateStrategy === 'skip') {
      skippedDuplicates += 1;
      return;
    }
    if (isDup && duplicateStrategy === 'overwrite') overwrittenDuplicates += 1;
    existingFingerprints.add(fingerprint);

    const wkKey = `${parsedDt.timestampIso}|${workoutName}`;
    workoutKeys.add(wkKey);
    blockKeys.add(`${wkKey}|${rawExerciseName}`);

    out.push({
      date: parsedDt.dateIso,
      startTimestampIso: parsedDt.timestampIso,
      endTimestampIso: endDt?.timestampIso ?? null,
      workoutName,
      workoutDescription,
      rawExerciseName,
      resolvedExerciseId: matchRes.matchedExercise?.id ?? null,
      matchStatus: matchRes.status,
      muscleGroup: matchRes.matchedExercise?.primary_muscle ?? matchRes.guessedMuscle,
      setIndex,
      setNumber,
      setType,
      weight_kg,
      reps,
      partial_reps,
      distance_km,
      duration_seconds,
      rir,
      rpe,
      supersetId,
      notes,
      fingerprint,
    });
  });

  // Sort oldest-first ascending before saving (Hevy exports newest-first; stable within same workout)
  out.sort((a, b) => a.startTimestampIso.localeCompare(b.startTimestampIso));

  const resolutionList = Object.values(resolutions);
  const autoMatchedCount = resolutionList.filter((r) => r.status === 'auto').length;
  const needsReviewCount = resolutionList.filter((r) => r.status === 'needs_review').length;
  const customCount = resolutionList.filter((r) => r.status === 'custom').length;

  return {
    rows: out,
    rowsRead: rows.length,
    workoutsCount: workoutKeys.size,
    exerciseBlocksCount: blockKeys.size,
    autoMatchedCount,
    needsReviewCount,
    customCount,
    skippedDuplicates,
    overwrittenDuplicates,
    issues,
    skippedRows,
    unmatchedExercises: [...unmatchedSet],
    resolutions,
  };
}

export function exportSkippedRowsCsv(skipped: SkippedWorkoutRow[]): string {
  return toCsv(
    ['row_number', 'reason', 'exercise_name', 'date'],
    skipped.map((s) => [s.rowNumber, s.reason, s.rawExerciseName, s.rawDate]),
  );
}

export function exportWorkoutsCsv(
  workouts: WorkoutRecord[],
  sets: WorkoutSetRecord[],
  catalogById: Map<string, ExerciseRecord>,
  opts?: {
    fromDate?: string;
    toDate?: string;
    unit?: UnitSystem;
    format?: 'trackfuel' | 'hevy';
    nameStyle?: ExerciseNameStyle;
    userNames?: Record<string, string>;
  },
): string {
  const unit = opts?.unit ?? 'kg';
  const format = opts?.format ?? 'trackfuel';
  const workoutMap = new Map(workouts.map((w) => [w.id, w]));

  const filtered = sets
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
    });

  if (format === 'hevy') {
    const hevyRows = filtered.map(({ s, w }) => {
      const ex = catalogById.get(s.exercise_id);
      const name = ex
        ? formatExerciseName(ex, 'movement_paren', opts?.userNames?.[ex.id])
        : s.exercise_id;
      return [
        w?.name ?? 'Workout',
        w?.started_at ?? s.completed_at ?? s.updated_at,
        w?.completed_at ?? w?.started_at ?? s.updated_at,
        w?.notes ?? '',
        name,
        s.superset_id ?? '',
        s.notes,
        Math.max(0, s.set_number - 1),
        s.set_type === 'working' ? 'normal' : s.set_type === 'warm-up' ? 'warmup' : s.set_type === 'drop' ? 'dropset' : s.set_type,
        Number(kgToDisplay(s.weight_kg, unit).toFixed(2)),
        s.reps,
        '',
        '',
        s.rpe ?? '',
      ];
    });
    return toCsv(
      [
        'title',
        'start_time',
        'end_time',
        'description',
        'exercise_title',
        'superset_id',
        'exercise_notes',
        'set_index',
        'set_type',
        unit === 'lb' ? 'weight_lbs' : 'weight_kg',
        'reps',
        'distance_km',
        'duration_seconds',
        'rpe',
      ],
      hevyRows,
    );
  }

  const rows = filtered.map(({ s, w, date }) => {
    const ex = catalogById.get(s.exercise_id);
    const displayName = ex
      ? formatExerciseName(ex, opts?.nameStyle ?? 'movement_paren', opts?.userNames?.[ex.id])
      : s.exercise_id;
    return [
      date,
      w?.name ?? 'Workout',
      displayName,
      ex?.primary_muscle ?? 'other',
      s.set_number,
      s.set_type,
      Number(kgToDisplay(s.weight_kg, unit).toFixed(2)),
      unit,
      s.reps,
      s.partial_reps ?? '',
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
      'partial_reps',
      'rir',
      'rpe',
      'superset_id',
      'notes',
    ],
    rows,
  );
}
