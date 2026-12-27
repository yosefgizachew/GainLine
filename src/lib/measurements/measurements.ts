import type { BodyMeasurementRecord } from '#lib/db/types';

export type MeasurementKey =
  | 'chest_cm'
  | 'waist_cm'
  | 'shoulders_cm'
  | 'left_arm_cm'
  | 'right_arm_cm'
  | 'left_thigh_cm'
  | 'right_thigh_cm'
  | 'left_calf_cm'
  | 'right_calf_cm';

export type MeasurementGroup = 'upper' | 'arms' | 'lower';

export interface MeasurementFieldMeta {
  key: MeasurementKey;
  label: string;
  group: MeasurementGroup;
}

export const MEASUREMENT_FIELDS: readonly MeasurementFieldMeta[] = [
  { key: 'chest_cm', label: 'Chest', group: 'upper' },
  { key: 'shoulders_cm', label: 'Shoulders', group: 'upper' },
  { key: 'waist_cm', label: 'Waist', group: 'upper' },
  { key: 'left_arm_cm', label: 'Left Arm', group: 'arms' },
  { key: 'right_arm_cm', label: 'Right Arm', group: 'arms' },
  { key: 'left_thigh_cm', label: 'Left Thigh', group: 'lower' },
  { key: 'right_thigh_cm', label: 'Right Thigh', group: 'lower' },
  { key: 'left_calf_cm', label: 'Left Calf', group: 'lower' },
  { key: 'right_calf_cm', label: 'Right Calf', group: 'lower' },
] as const;

export const MEASUREMENT_GROUPS: ReadonlyArray<{ id: MeasurementGroup; label: string }> = [
  { id: 'upper', label: 'Upper Body' },
  { id: 'arms', label: 'Arms' },
  { id: 'lower', label: 'Lower Body' },
];

export type MeasurementValues = Partial<Record<MeasurementKey, number | null>>;

export type ComparisonDirection = 'up' | 'down' | 'flat' | 'none';

export interface MeasurementFieldComparison {
  key: MeasurementKey;
  label: string;
  group: MeasurementGroup;
  currentCm: number | null;
  previousCm: number | null;
  deltaCm: number | null;
  pctChange: number | null;
  direction: ComparisonDirection;
}

export interface MeasurementComparisonResult {
  hasPrevious: boolean;
  previousMonthKey: string | null;
  previousRecordedDate: string | null;
  fields: MeasurementFieldComparison[];
}

const MONTH_KEY_RE = /^\d{4}-\d{2}$/;
const DATE_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function toMonthKey(dateIso: string): string {
  if (!DATE_ISO_RE.test(dateIso) && !MONTH_KEY_RE.test(dateIso)) {
    throw new Error(`Invalid date for month key: ${dateIso}`);
  }
  return dateIso.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  if (!MONTH_KEY_RE.test(monthKey)) {
    throw new Error(`Invalid month key: ${monthKey}`);
  }
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${yy}-${mm}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (!MONTH_KEY_RE.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function normalizeMeasurementCm(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) {
    return null;
  }
  if (value <= 0 || value > 400) return null;
  return Number(value.toFixed(2));
}

export function hasAtLeastOneMeasurement(values: MeasurementValues): boolean {
  return MEASUREMENT_FIELDS.some((f) => normalizeMeasurementCm(values[f.key]) !== null);
}

export function countCompletedFields(record: BodyMeasurementRecord | null): number {
  if (!record) return 0;
  return MEASUREMENT_FIELDS.reduce((acc, f) => acc + (record[f.key] != null ? 1 : 0), 0);
}

export function getUserMeasurements(
  entries: BodyMeasurementRecord[],
  userId: string,
): BodyMeasurementRecord[] {
  if (!userId) return [];
  return entries
    .filter((e) => e.user_id === userId && !e.deleted_at)
    .sort((a, b) => b.month_key.localeCompare(a.month_key) || b.recorded_date.localeCompare(a.recorded_date));
}

export function findEntryForMonth(
  entries: BodyMeasurementRecord[],
  userId: string,
  monthKey: string,
): BodyMeasurementRecord | null {
  if (!userId || !MONTH_KEY_RE.test(monthKey)) return null;
  return (
    entries.find((e) => e.user_id === userId && !e.deleted_at && e.month_key === monthKey) ?? null
  );
}

export function findPreviousMonthEntry(
  entries: BodyMeasurementRecord[],
  userId: string,
  targetMonthKey: string,
): BodyMeasurementRecord | null {
  if (!userId || !MONTH_KEY_RE.test(targetMonthKey)) return null;
  const earlier = getUserMeasurements(entries, userId).filter((e) => e.month_key < targetMonthKey);
  return earlier[0] ?? null;
}

export function buildMeasurementRecord(input: {
  entries: BodyMeasurementRecord[];
  userId: string;
  recordedDate: string;
  values: MeasurementValues;
  id: string;
  nowIso: string;
}): BodyMeasurementRecord {
  if (!input.userId) {
    throw new Error('Authenticated user ID is required to save measurements.');
  }
  if (!DATE_ISO_RE.test(input.recordedDate)) {
    throw new Error('Recording date must be in YYYY-MM-DD format.');
  }
  if (!hasAtLeastOneMeasurement(input.values)) {
    throw new Error('Enter at least one measurement before saving.');
  }

  const monthKey = toMonthKey(input.recordedDate);
  const existing = findEntryForMonth(input.entries, input.userId, monthKey);

  return {
    id: existing?.id ?? input.id,
    user_id: input.userId,
    month_key: monthKey,
    recorded_date: input.recordedDate,
    chest_cm: normalizeMeasurementCm(input.values.chest_cm),
    waist_cm: normalizeMeasurementCm(input.values.waist_cm),
    shoulders_cm: normalizeMeasurementCm(input.values.shoulders_cm),
    left_arm_cm: normalizeMeasurementCm(input.values.left_arm_cm),
    right_arm_cm: normalizeMeasurementCm(input.values.right_arm_cm),
    left_thigh_cm: normalizeMeasurementCm(input.values.left_thigh_cm),
    right_thigh_cm: normalizeMeasurementCm(input.values.right_thigh_cm),
    left_calf_cm: normalizeMeasurementCm(input.values.left_calf_cm),
    right_calf_cm: normalizeMeasurementCm(input.values.right_calf_cm),
    updated_at: input.nowIso,
    deleted_at: null,
  };
}

export function computeMeasurementComparison(
  current: BodyMeasurementRecord | null,
  previous: BodyMeasurementRecord | null,
): MeasurementComparisonResult {
  const hasPrevious = previous !== null;

  const fields: MeasurementFieldComparison[] = MEASUREMENT_FIELDS.map((meta) => {
    const curVal = current ? normalizeMeasurementCm(current[meta.key]) : null;
    const prevVal = previous ? normalizeMeasurementCm(previous[meta.key]) : null;

    if (curVal === null || prevVal === null) {
      return {
        key: meta.key,
        label: meta.label,
        group: meta.group,
        currentCm: curVal,
        previousCm: prevVal,
        deltaCm: null,
        pctChange: null,
        direction: 'none',
      };
    }

    const deltaCm = Number((curVal - prevVal).toFixed(2));
    const pctChange = prevVal > 0 ? Number((((curVal - prevVal) / prevVal) * 100).toFixed(1)) : null;
    const direction: ComparisonDirection = deltaCm > 0 ? 'up' : deltaCm < 0 ? 'down' : 'flat';

    return {
      key: meta.key,
      label: meta.label,
      group: meta.group,
      currentCm: curVal,
      previousCm: prevVal,
      deltaCm,
      pctChange,
      direction,
    };
  });

  return {
    hasPrevious,
    previousMonthKey: previous?.month_key ?? null,
    previousRecordedDate: previous?.recorded_date ?? null,
    fields,
  };
}
