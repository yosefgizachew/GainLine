import type { StepLogRecord } from '#lib/cardio/index';
import type { StepSourceKind } from '#lib/steps/index';
import {
  type DuplicateStrategy,
  normalizeCsvDate,
  parseCsv,
  toCsv,
} from '../shared/csv';

export interface StepsColumnMap {
  date: number;
  steps: number;
  source: number;
}

export interface StepsPreviewRow {
  rowNumber: number;
  date: string;
  steps: number;
  source: StepSourceKind;
  isDuplicate: boolean;
  error?: string;
}

export interface StepsImportPreview {
  rows: StepsPreviewRow[];
  okCount: number;
  errorCount: number;
  duplicateCount: number;
}

export const STEPS_TEMPLATE_CSV = `date,steps,source
2026-12-19,10450,manual
2026-12-20,8920,health_connect`;

const VALID_SOURCES = new Set<StepSourceKind>([
  'manual',
  'health_connect',
  'healthkit',
  'garmin',
  'fitbit',
  'apple_watch',
  'csv_import',
]);

export function detectStepsColumns(headers: string[]): StepsColumnMap {
  const low = headers.map((h) => h.toLowerCase().trim());
  const find = (keys: string[]) => low.findIndex((h) => keys.some((k) => h === k || h.includes(k)));
  return {
    date: Math.max(0, find(['date', 'day'])),
    steps: find(['steps', 'step', 'count']),
    source: find(['source', 'provider']),
  };
}

export function previewStepsImport(
  text: string,
  map: StepsColumnMap,
  existing: StepLogRecord[],
  strategy: DuplicateStrategy,
  dateFormat: 'auto' | 'ymd' | 'mdy' | 'dmy' = 'auto',
): StepsImportPreview {
  const parsed = parseCsv(text);
  const existingKeys = new Set(
    existing
      .filter((r) => !r.deleted_at)
      .map((r) => `${r.date}::${r.source ?? 'manual'}`),
  );

  const rows: StepsPreviewRow[] = [];
  let okCount = 0;
  let errorCount = 0;
  let duplicateCount = 0;

  for (let i = 0; i < parsed.rows.length; i++) {
    const raw = parsed.rows[i];
    const rowNumber = i + 2;
    const date = normalizeCsvDate(raw[map.date] ?? '');
    const stepsNum = Number(String(raw[map.steps] ?? '').replace(/,/g, '').trim());
    const rawSrc = (map.source >= 0 ? raw[map.source] : '').trim().toLowerCase() as StepSourceKind;
    const source: StepSourceKind = VALID_SOURCES.has(rawSrc) ? rawSrc : 'csv_import';

    if (!date) {
      errorCount++;
      rows.push({ rowNumber, date: raw[map.date] ?? '', steps: 0, source, isDuplicate: false, error: 'Invalid date' });
      continue;
    }
    if (!Number.isFinite(stepsNum) || stepsNum < 0) {
      errorCount++;
      rows.push({ rowNumber, date, steps: 0, source, isDuplicate: false, error: 'Invalid steps count' });
      continue;
    }

    const isDuplicate = existingKeys.has(`${date}::${source}`);
    if (isDuplicate) duplicateCount++;
    if (!isDuplicate || strategy !== 'skip') {
      okCount++;
    }
    rows.push({ rowNumber, date, steps: Math.round(stepsNum), source, isDuplicate });
  }

  return { rows, okCount, errorCount, duplicateCount };
}

export function exportStepsCsv(
  rows: StepLogRecord[],
  fromDate?: string,
  toDate?: string,
): string {
  const filtered = rows
    .filter((r) => !r.deleted_at && (!fromDate || r.date >= fromDate) && (!toDate || r.date <= toDate))
    .sort((a, b) => a.date.localeCompare(b.date));

  return toCsv(
    ['date', 'steps', 'source'],
    filtered.map((r) => [r.date, r.steps, r.source ?? 'manual']),
  );
}
