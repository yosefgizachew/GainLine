import type { CardioActivityType, CardioLogRecord } from '#lib/cardio/index';
import {
  type DuplicateStrategy,
  filterByDateRange,
  normalizeCsvDate,
  parseCsv,
  type RowIssue,
  type SectionImportPreview,
  toCsv,
} from '../shared/csv';

export type DistanceUnit = 'km' | 'mi';
const MI_TO_KM = 1.609344;

export interface ParsedCardioRow {
  date: string;
  activity_type: CardioActivityType;
  duration_min: number;
  distance_km: number | null;
  avg_hr: number | null;
  calories: number | null;
  notes: string;
  fingerprint: string;
}

export const CARDIO_TEMPLATE_CSV =
  'date,activity_type,duration_min,distance,distance_unit,avg_hr,calories,notes\n2026-12-18,run,35,6.2,km,150,390,Easy tempo\n';

export function detectCardioColumns(headers: string[]): Record<string, string> {
  const lower = new Map(headers.map((h) => [h.toLowerCase().trim(), h]));
  const pick = (...keys: string[]) => {
    for (const k of keys) if (lower.has(k)) return lower.get(k) ?? '';
    for (const k of keys) for (const [hk, hv] of lower.entries()) if (hk.includes(k)) return hv;
    return '';
  };
  return {
    date: pick('date', 'day'),
    activity: pick('activity_type', 'activity', 'type'),
    duration: pick('duration_min', 'duration', 'minutes'),
    distance: pick('distance_km', 'distance'),
    avgHr: pick('avg_hr', 'heart rate', 'hr'),
    calories: pick('calories', 'kcal'),
    notes: pick('notes', 'note'),
  };
}

function normalizeActivity(raw: string): CardioActivityType {
  const s = raw.toLowerCase();
  if (s.includes('run')) return 'run';
  if (s.includes('walk')) return 'walk';
  if (s.includes('cyc') || s.includes('bike')) return 'cycle';
  if (s.includes('row')) return 'row';
  if (s.includes('swim')) return 'swim';
  if (s.includes('stair')) return 'stairs';
  return 'other';
}

export function previewCardioImport(
  csvText: string,
  mapping: Record<string, string>,
  distanceUnit: DistanceUnit,
  existingFingerprints: Set<string>,
  duplicateStrategy: DuplicateStrategy = 'skip',
): SectionImportPreview<ParsedCardioRow> {
  const { headers, rows } = parseCsv(csvText);
  const idx = (k: string) => headers.indexOf(mapping[k] ?? '');
  const out: ParsedCardioRow[] = [];
  const issues: RowIssue[] = [];
  let skippedDuplicates = 0;
  let overwrittenDuplicates = 0;

  rows.forEach((r, i) => {
    const rowNumber = i + 2;
    const date = normalizeCsvDate(r[idx('date')] ?? '');
    const duration_min = Number(r[idx('duration')]);
    if (!date || !Number.isFinite(duration_min) || duration_min <= 0) {
      issues.push({ rowNumber, severity: 'error', reason: 'Invalid date or duration' });
      return;
    }

    const activity_type = normalizeActivity(r[idx('activity')] ?? 'other');
    const rawDist = r[idx('distance')];
    const distNum = rawDist !== undefined && rawDist !== '' ? Number(rawDist) : null;
    const distance_km =
      distNum !== null && Number.isFinite(distNum) && distNum >= 0
        ? Number((distanceUnit === 'mi' ? distNum * MI_TO_KM : distNum).toFixed(3))
        : null;

    const rawHr = r[idx('avgHr')];
    const avg_hr = rawHr && Number.isFinite(Number(rawHr)) ? Math.round(Number(rawHr)) : null;
    const rawCal = r[idx('calories')];
    const calories = rawCal && Number.isFinite(Number(rawCal)) ? Math.round(Number(rawCal)) : null;
    const notes = (r[idx('notes')] ?? '').trim();

    const fingerprint = `${date}|${activity_type}|${duration_min}`;
    const isDup = existingFingerprints.has(fingerprint);
    if (isDup && duplicateStrategy === 'skip') {
      skippedDuplicates += 1;
      return;
    }
    if (isDup && duplicateStrategy === 'overwrite') overwrittenDuplicates += 1;
    existingFingerprints.add(fingerprint);

    out.push({ date, activity_type, duration_min, distance_km, avg_hr, calories, notes, fingerprint });
  });

  return { rows: out, skippedDuplicates, overwrittenDuplicates, issues };
}

export function exportCardioCsv(
  cardio: CardioLogRecord[],
  opts?: { fromDate?: string; toDate?: string; distanceUnit?: DistanceUnit },
): string {
  const unit = opts?.distanceUnit ?? 'km';
  const filtered = filterByDateRange(
    cardio.filter((c) => !c.deleted_at),
    opts?.fromDate,
    opts?.toDate,
  );
  return toCsv(
    ['date', 'activity_type', 'duration_min', 'distance', 'distance_unit', 'avg_hr', 'calories', 'notes'],
    filtered.map((c) => [
      c.date,
      c.activity_type,
      c.duration_min,
      c.distance_km === null
        ? ''
        : unit === 'mi'
          ? Number((c.distance_km / MI_TO_KM).toFixed(2))
          : c.distance_km,
      unit,
      c.avg_hr ?? '',
      c.calories ?? '',
      c.notes,
    ]),
  );
}
