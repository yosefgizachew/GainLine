import type { MealSlot } from '#lib/db/types';
import { findExerciseByAlias, type SetType } from '#lib/exercises/index';
import { displayToKg, type UnitSystem } from '#lib/units/convert';
import { parseCsv } from './csv';

export type ImportDataset = 'nutrition' | 'weight' | 'lifting';
export type ImportPreset = 'auto' | 'generic_nutrition' | 'mfp' | 'hevy' | 'strong' | 'weight';

export interface RowIssue {
  rowNumber: number;
  reason: string;
}

export interface ParsedNutritionRow {
  date: string;
  meal_slot: MealSlot;
  name: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fingerprint: string;
}

export interface ParsedWeightRow {
  date: string;
  weight_kg: number;
  note: string;
  fingerprint: string;
}

export interface ParsedLiftingRow {
  date: string;
  workoutName: string;
  exerciseName: string;
  exerciseId: string;
  setNumber: number;
  setType: SetType;
  weight_kg: number;
  reps: number;
  rir: number | null;
  fingerprint: string;
}

export interface ImportPreview<T> {
  rows: T[];
  duplicatesSkipped: number;
  issues: RowIssue[];
}

function normalizeDate(raw: string): string | null {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}

function normalizeMeal(raw: string): MealSlot {
  const s = raw.toLowerCase();
  if (s.includes('break')) return 'breakfast';
  if (s.includes('lunch')) return 'lunch';
  if (s.includes('din')) return 'dinner';
  return 'snack';
}

function normalizeSetType(raw: string): SetType {
  const s = raw.toLowerCase();
  if (s.includes('warm') || s === 'w') return 'warm-up';
  if (s.includes('drop') || s === 'd') return 'drop';
  if (s.includes('fail') || s === 'f') return 'failure';
  return 'working';
}

export function detectColumnMapping(
  headers: string[],
  dataset: ImportDataset,
): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  const pick = (...candidates: string[]): string => {
    for (const c of candidates) {
      const exact = lower.get(c);
      if (exact) return exact;
    }
    for (const c of candidates) {
      for (const [k, orig] of lower.entries()) {
        if (k.includes(c)) return orig;
      }
    }
    return '';
  };

  if (dataset === 'weight') {
    return {
      date: pick('date', 'day', 'logged'),
      weight: pick('weight', 'weight_kg', 'weight_lb', 'mass'),
      note: pick('note', 'notes', 'comment'),
    };
  }

  if (dataset === 'nutrition') {
    return {
      date: pick('date', 'day'),
      meal: pick('meal_slot', 'meal', 'slot'),
      name: pick('name', 'food', 'item', 'description'),
      kcal: pick('kcal', 'calories', 'energy'),
      protein: pick('protein_g', 'protein'),
      carbs: pick('carbs_g', 'carbohydrates', 'carbs'),
      fat: pick('fat_g', 'fat'),
    };
  }

  return {
    date: pick('date', 'start_time', 'started'),
    workout: pick('workout_name', 'workout', 'title'),
    exercise: pick('exercise_title', 'exercise name', 'exercise'),
    setNumber: pick('set_index', 'set order', 'set_number', 'set'),
    setType: pick('set_type', 'set type'),
    weight: pick('weight_kg', 'weight_lbs', 'weight'),
    reps: pick('reps', 'rep'),
    rir: pick('rir', 'rpe'),
  };
}

export function previewNutritionImport(
  csvText: string,
  mapping: Record<string, string>,
  existingFingerprints: Set<string>,
): ImportPreview<ParsedNutritionRow> {
  const { headers, rows } = parseCsv(csvText);
  const idx = (field: string) => headers.indexOf(mapping[field] ?? '');
  const out: ParsedNutritionRow[] = [];
  const issues: RowIssue[] = [];
  let duplicatesSkipped = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeDate(r[idx('date')] ?? '');
    const name = (r[idx('name')] ?? '').trim();
    const kcal = Number(r[idx('kcal')]);
    const protein = Number(r[idx('protein')] || 0);
    const carbs = Number(r[idx('carbs')] || 0);
    const fat = Number(r[idx('fat')] || 0);

    if (!date || !name || !Number.isFinite(kcal) || kcal < 0) {
      issues.push({ rowNumber, reason: 'Missing valid date, name, or calories' });
      return;
    }

    const meal_slot = normalizeMeal(r[idx('meal')] ?? 'snack');
    const fingerprint = `${date}|${meal_slot}|${name.toLowerCase()}|${Math.round(kcal)}`;
    if (existingFingerprints.has(fingerprint)) {
      duplicatesSkipped += 1;
      return;
    }
    existingFingerprints.add(fingerprint);
    out.push({ date, meal_slot, name, kcal, protein_g: protein, carbs_g: carbs, fat_g: fat, fingerprint });
  });

  return { rows: out, duplicatesSkipped, issues };
}

export function previewWeightImport(
  csvText: string,
  mapping: Record<string, string>,
  unit: UnitSystem,
  existingDates: Set<string>,
): ImportPreview<ParsedWeightRow> {
  const { headers, rows } = parseCsv(csvText);
  const idx = (field: string) => headers.indexOf(mapping[field] ?? '');
  const out: ParsedWeightRow[] = [];
  const issues: RowIssue[] = [];
  let duplicatesSkipped = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeDate(r[idx('date')] ?? '');
    const rawW = Number(r[idx('weight')]);
    if (!date || !Number.isFinite(rawW) || rawW <= 0) {
      issues.push({ rowNumber, reason: 'Invalid date or weight' });
      return;
    }
    const weight_kg = Number(displayToKg(rawW, unit).toFixed(3));
    if (weight_kg < 20 || weight_kg > 400) {
      issues.push({ rowNumber, reason: 'Weight out of valid range (20–400 kg)' });
      return;
    }
    if (existingDates.has(date)) {
      duplicatesSkipped += 1;
      return;
    }
    existingDates.add(date);
    out.push({
      date,
      weight_kg,
      note: (r[idx('note')] ?? '').trim(),
      fingerprint: date,
    });
  });

  return { rows: out, duplicatesSkipped, issues };
}

export function previewLiftingImport(
  csvText: string,
  mapping: Record<string, string>,
  unit: UnitSystem,
  existingFingerprints: Set<string>,
): ImportPreview<ParsedLiftingRow> {
  const { headers, rows } = parseCsv(csvText);
  const idx = (field: string) => headers.indexOf(mapping[field] ?? '');
  const out: ParsedLiftingRow[] = [];
  const issues: RowIssue[] = [];
  let duplicatesSkipped = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeDate(r[idx('date')] ?? '');
    const exerciseName = (r[idx('exercise')] ?? '').trim();
    const rawW = Number(r[idx('weight')] || 0);
    const reps = Number(r[idx('reps')]);

    if (!date || !exerciseName || !Number.isFinite(reps) || reps < 0 || !Number.isFinite(rawW) || rawW < 0) {
      issues.push({ rowNumber, reason: 'Invalid date, exercise, weight, or reps' });
      return;
    }

    const matched = findExerciseByAlias(exerciseName);
    const exerciseId = matched?.id ?? exerciseName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const workoutName = (r[idx('workout')] ?? '').trim() || 'Imported Workout';
    const setNumber = Number(r[idx('setNumber')]) || i + 1;
    const setType = normalizeSetType(r[idx('setType')] ?? 'working');
    const weight_kg = Number(displayToKg(rawW, unit).toFixed(2));
    const rirRaw = r[idx('rir')];
    const rir = rirRaw !== undefined && rirRaw !== '' && Number.isFinite(Number(rirRaw)) ? Number(rirRaw) : null;

    const fingerprint = `${date}|${workoutName}|${exerciseId}|${setNumber}|${weight_kg}|${reps}`;
    if (existingFingerprints.has(fingerprint)) {
      duplicatesSkipped += 1;
      return;
    }
    existingFingerprints.add(fingerprint);

    out.push({
      date,
      workoutName,
      exerciseName,
      exerciseId,
      setNumber,
      setType,
      weight_kg,
      reps,
      rir,
      fingerprint,
    });
  });

  return { rows: out, duplicatesSkipped, issues };
}
