import type { WeightLogRecord } from '#lib/db/types';
import { displayToKg, kgToDisplay, type UnitSystem } from '#lib/units/convert';
import {
  type DuplicateStrategy,
  filterByDateRange,
  normalizeCsvDate,
  parseCsv,
  type RowIssue,
  type SectionImportPreview,
  toCsv,
} from '../shared/csv';

export interface ParsedWeightRow {
  date: string;
  weight_kg: number;
  body_fat_pct: number | null;
  note: string;
}

export const WEIGHT_TEMPLATE_CSV =
  'date,weight,unit,body_fat_pct,note\n2026-12-18,78.4,kg,14.5,Morning fasted\n';

export function detectWeightColumns(headers: string[]): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  const pick = (...keys: string[]) => {
    for (const k of keys) if (lower.has(k)) return lower.get(k) ?? '';
    for (const k of keys) for (const [hk, hv] of lower.entries()) if (hk.includes(k)) return hv;
    return '';
  };
  return {
    date: pick('date', 'day', 'logged'),
    weight: pick('weight_kg', 'weight_lb', 'weight', 'mass'),
    bodyFat: pick('body_fat_pct', 'body fat', 'bf'),
    note: pick('note', 'notes', 'comment'),
  };
}

export function previewWeightImport(
  csvText: string,
  mapping: Record<string, string>,
  unit: UnitSystem,
  existingDates: Set<string>,
  duplicateStrategy: DuplicateStrategy = 'skip',
): SectionImportPreview<ParsedWeightRow> {
  const { headers, rows } = parseCsv(csvText);
  const idx = (k: string) => headers.indexOf(mapping[k] ?? '');
  const out: ParsedWeightRow[] = [];
  const issues: RowIssue[] = [];
  let skippedDuplicates = 0;
  let overwrittenDuplicates = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeCsvDate(r[idx('date')] ?? '');
    const rawW = Number(r[idx('weight')]);
    if (!date || !Number.isFinite(rawW) || rawW <= 0) {
      issues.push({ rowNumber, severity: 'error', reason: 'Invalid date or weight' });
      return;
    }
    const weight_kg = Number(displayToKg(rawW, unit).toFixed(3));
    if (weight_kg < 20 || weight_kg > 400) {
      issues.push({ rowNumber, severity: 'error', reason: 'Weight out of valid range (20–400 kg)' });
      return;
    }
    const rawBf = r[idx('bodyFat')];
    const body_fat_pct = rawBf && Number.isFinite(Number(rawBf)) ? Number(rawBf) : null;
    const note = (r[idx('note')] ?? '').trim();

    const isDup = existingDates.has(date);
    if (isDup && duplicateStrategy === 'skip') {
      skippedDuplicates += 1;
      return;
    }
    if (isDup && duplicateStrategy === 'overwrite') overwrittenDuplicates += 1;
    existingDates.add(date);

    out.push({ date, weight_kg, body_fat_pct, note });
  });

  return { rows: out, skippedDuplicates, overwrittenDuplicates, issues };
}

export function exportWeightCsv(
  weights: WeightLogRecord[],
  opts?: { fromDate?: string; toDate?: string; unit?: UnitSystem },
): string {
  const unit = opts?.unit ?? 'kg';
  const filtered = filterByDateRange(
    weights.filter((w) => !w.deleted_at),
    opts?.fromDate,
    opts?.toDate,
  );
  return toCsv(
    ['date', 'weight', 'unit', 'note'],
    filtered.map((w) => [
      w.date,
      Number(kgToDisplay(Number(w.weight_kg), unit).toFixed(2)),
      unit,
      w.note,
    ]),
  );
}
