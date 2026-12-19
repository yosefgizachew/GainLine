import type { FoodLogRecord, MealSlot } from '#lib/db/types';
import {
  type DuplicateStrategy,
  filterByDateRange,
  normalizeCsvDate,
  parseCsv,
  type RowIssue,
  type SectionImportPreview,
  toCsv,
} from '../shared/csv';

export type FoodFormat = 'generic';

export interface ParsedFoodRow {
  date: string;
  meal_slot: MealSlot;
  name: string;
  kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  servings: number;
  fingerprint: string;
}

export const FOOD_TEMPLATE_CSV =
  'date,meal_slot,name,kcal,protein_g,carbs_g,fat_g,servings\n2026-12-18,lunch,Chicken & Rice,620,48,65,16,1\n';

export function detectFoodColumns(headers: string[]): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  const pick = (...keys: string[]) => {
    for (const k of keys) if (lower.has(k)) return lower.get(k) ?? '';
    for (const k of keys) for (const [hk, hv] of lower.entries()) if (hk.includes(k)) return hv;
    return '';
  };
  return {
    date: pick('date', 'day'),
    meal: pick('meal_slot', 'meal', 'slot'),
    name: pick('name', 'food', 'item'),
    kcal: pick('kcal', 'calories', 'energy'),
    protein: pick('protein_g', 'protein'),
    carbs: pick('carbs_g', 'carbohydrates', 'carbs'),
    fat: pick('fat_g', 'fat'),
    servings: pick('servings', 'quantity', 'qty'),
  };
}

function normalizeMeal(raw: string): MealSlot {
  const s = raw.toLowerCase();
  if (s.includes('break')) return 'breakfast';
  if (s.includes('lunch')) return 'lunch';
  if (s.includes('din')) return 'dinner';
  return 'snack';
}

export function previewFoodImport(
  csvText: string,
  mapping: Record<string, string>,
  existingFingerprints: Set<string>,
  duplicateStrategy: DuplicateStrategy = 'skip',
): SectionImportPreview<ParsedFoodRow> {
  const { headers, rows } = parseCsv(csvText);
  const idx = (k: string) => headers.indexOf(mapping[k] ?? '');
  const out: ParsedFoodRow[] = [];
  const issues: RowIssue[] = [];
  let skippedDuplicates = 0;
  let overwrittenDuplicates = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeCsvDate(r[idx('date')] ?? '');
    const name = (r[idx('name')] ?? '').trim();
    const kcal = Number(r[idx('kcal')]);
    const protein_g = Number(r[idx('protein')] || 0);
    const carbs_g = Number(r[idx('carbs')] || 0);
    const fat_g = Number(r[idx('fat')] || 0);
    const servings = Math.max(0.1, Number(r[idx('servings')] || 1) || 1);

    if (!date || !name || !Number.isFinite(kcal) || kcal < 0) {
      issues.push({ rowNumber, severity: 'error', reason: 'Missing valid date, food name, or kcal' });
      return;
    }

    const meal_slot = normalizeMeal(r[idx('meal')] ?? 'snack');
    const fingerprint = `${date}|${meal_slot}|${name.toLowerCase()}|${Math.round(kcal)}`;
    const isDup = existingFingerprints.has(fingerprint);

    if (isDup && duplicateStrategy === 'skip') {
      skippedDuplicates += 1;
      return;
    }
    if (isDup && duplicateStrategy === 'overwrite') {
      overwrittenDuplicates += 1;
    }
    existingFingerprints.add(fingerprint);

    out.push({ date, meal_slot, name, kcal, protein_g, carbs_g, fat_g, servings, fingerprint });
  });

  return { rows: out, skippedDuplicates, overwrittenDuplicates, issues };
}

export function exportFoodCsv(
  foods: FoodLogRecord[],
  opts?: { fromDate?: string; toDate?: string },
): string {
  const filtered = filterByDateRange(
    foods.filter((f) => !f.deleted_at),
    opts?.fromDate,
    opts?.toDate,
  );
  return toCsv(
    ['date', 'meal_slot', 'name', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'servings'],
    filtered.map((f) => [
      f.date,
      f.meal_slot,
      f.name,
      f.kcal,
      f.protein_g,
      f.carbs_g,
      f.fat_g,
      f.servings,
    ]),
  );
}
