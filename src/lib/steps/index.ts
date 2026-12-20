import { addDaysIso } from '#lib/units/convert';
import type { StepLogRecord } from '#lib/cardio/index';

export type StepSourceKind =
  | 'manual'
  | 'health_connect'
  | 'healthkit'
  | 'garmin'
  | 'fitbit'
  | 'apple_watch'
  | 'csv_import';

export const STEP_SOURCE_LABELS: Record<StepSourceKind, string> = {
  manual: 'Manual',
  health_connect: 'Health Connect',
  healthkit: 'Apple Health',
  garmin: 'Garmin',
  fitbit: 'Fitbit',
  apple_watch: 'Apple Watch',
  csv_import: 'CSV Import',
};

export const DEFAULT_STEP_SOURCE_PRIORITY: StepSourceKind[] = [
  'health_connect',
  'healthkit',
  'apple_watch',
  'garmin',
  'fitbit',
  'manual',
  'csv_import',
];

export interface DailyStepSample {
  date: string;
  steps: number;
  source: StepSourceKind;
}

export interface StepSource {
  readonly kind: StepSourceKind;
  readonly label: string;
  isAvailable(): Promise<boolean>;
  fetchDailySteps(startDate: string, endDate: string): Promise<DailyStepSample[]>;
}

/**
 * Dedupe records with the same (date, source), keeping the newest updated_at.
 */
export function dedupeStepRecords(records: StepLogRecord[]): StepLogRecord[] {
  const byKey = new Map<string, StepLogRecord>();
  for (const r of records) {
    if (r.deleted_at) continue;
    const src = r.source ?? 'manual';
    const key = `${r.date}::${src}`;
    const prev = byKey.get(key);
    if (!prev || r.updated_at > prev.updated_at) {
      byKey.set(key, { ...r, source: src });
    }
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Resolve one winning record per date according to source priority.
 * Never sums across sources.
 */
export function resolveDailySteps(
  records: StepLogRecord[],
  priority: StepSourceKind[] = DEFAULT_STEP_SOURCE_PRIORITY,
): StepLogRecord[] {
  const deduped = dedupeStepRecords(records);
  const rank = new Map<StepSourceKind, number>();
  priority.forEach((p, idx) => rank.set(p, idx));

  const bestByDate = new Map<string, StepLogRecord>();
  for (const r of deduped) {
    const src = r.source ?? 'manual';
    const prev = bestByDate.get(r.date);
    if (!prev) {
      bestByDate.set(r.date, r);
      continue;
    }
    const prevRank = rank.get(prev.source ?? 'manual') ?? 999;
    const nextRank = rank.get(src) ?? 999;
    if (nextRank < prevRank || (nextRank === prevRank && r.updated_at > prev.updated_at)) {
      bestByDate.set(r.date, r);
    }
  }
  return [...bestByDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export interface WeeklyStepsSummary {
  weekStart: string;
  totalSteps: number;
  avgDailySteps: number;
  daysLogged: number;
}

export function summarizeWeeklySteps(
  records: StepLogRecord[],
  weeksCount: number,
  asOfDate: string,
  priority: StepSourceKind[] = DEFAULT_STEP_SOURCE_PRIORITY,
): WeeklyStepsSummary[] {
  const resolved = resolveDailySteps(records, priority);
  const [y, m, d] = asOfDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const currentMonday = addDaysIso(asOfDate, mondayOffset);

  const out: WeeklyStepsSummary[] = [];
  for (let i = weeksCount - 1; i >= 0; i--) {
    const weekStart = addDaysIso(currentMonday, -i * 7);
    const weekEnd = addDaysIso(weekStart, 6);
    const rows = resolved.filter((r) => r.date >= weekStart && r.date <= weekEnd);
    const totalSteps = rows.reduce((s, r) => s + r.steps, 0);
    out.push({
      weekStart,
      totalSteps,
      avgDailySteps: rows.length ? Math.round(totalSteps / rows.length) : 0,
      daysLogged: rows.length,
    });
  }
  return out;
}
