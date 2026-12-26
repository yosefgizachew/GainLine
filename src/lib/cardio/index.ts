import { resolveDailySteps, type StepSourceKind } from '#lib/steps/index';
import { addDaysIso, todayIso } from '#lib/units/convert';

export type CardioActivityType = 'run' | 'walk' | 'cycle' | 'row' | 'swim' | 'stairs' | 'other';

export interface ZoneMinutes {
  z1?: number;
  z2?: number;
  z3?: number;
  z4?: number;
  z5?: number;
}

export interface CardioLogRecord {
  id: string;
  user_id: string;
  date: string;
  activity_type: CardioActivityType;
  duration_min: number;
  distance_km: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  calories: number | null;
  rpe: number | null;
  zone_minutes: ZoneMinutes;
  notes: string;
  source?: StepSourceKind;
  external_id?: string | null;
  updated_at: string;
  deleted_at: string | null;
}

export type Vo2MaxOrigin = 'device_estimated' | 'lab_measured' | 'manual';

export const VO2_MAX_ORIGIN_LABELS: Record<Vo2MaxOrigin, string> = {
  device_estimated: 'Device-estimated',
  lab_measured: 'Lab-measured',
  manual: 'Manual',
};

export interface Vo2MaxRecord {
  id: string;
  user_id: string;
  date: string;
  vo2_max: number;
  origin: Vo2MaxOrigin;
  source: StepSourceKind;
  source_name?: string | null;
  external_id?: string | null;
  notes?: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface StepLogRecord {
  id: string;
  user_id: string;
  date: string;
  steps: number;
  source?: StepSourceKind;
  updated_at: string;
  deleted_at: string | null;
}

export interface CardioWeeklySummary {
  weekStart: string;
  sessions: number;
  totalMinutes: number;
  totalDistanceKm: number;
  totalZoneMinutes: number;
  avgDailySteps: number;
}

export function sumZoneMinutes(z: ZoneMinutes): number {
  return (z.z1 ?? 0) + (z.z2 ?? 0) + (z.z3 ?? 0) + (z.z4 ?? 0) + (z.z5 ?? 0);
}

export function dedupeCardioSessions(records: CardioLogRecord[]): CardioLogRecord[] {
  const byKey = new Map<string, CardioLogRecord>();
  for (const r of records) {
    if (r.deleted_at) continue;
    const src = r.source ?? 'manual';
    const key = r.external_id
      ? `ext::${src}::${r.external_id}`
      : `${r.date}::${r.activity_type}::${Math.round(Number(r.duration_min))}::${src}::${r.id}`;
    const prev = byKey.get(key);
    if (!prev || r.updated_at > prev.updated_at) {
      byKey.set(key, { ...r, source: src });
    }
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function dedupeVo2MaxRecords(records: Vo2MaxRecord[]): Vo2MaxRecord[] {
  const byKey = new Map<string, Vo2MaxRecord>();
  for (const r of records) {
    if (r.deleted_at) continue;
    const key = r.external_id
      ? `ext::${r.source}::${r.external_id}`
      : `${r.date}::${r.origin}::${r.source}::${r.id}`;
    const prev = byKey.get(key);
    if (!prev || r.updated_at > prev.updated_at) {
      byKey.set(key, r);
    }
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function summarizeVo2MaxTrend(records: Vo2MaxRecord[]): {
  latest: Vo2MaxRecord | null;
  deltaFromPrevious: number | null;
  points: Array<{ date: Date; dateIso: string; raw: number; trend: number }>;
} {
  const sortedAsc = [...dedupeVo2MaxRecords(records)].sort((a, b) => a.date.localeCompare(b.date));
  if (sortedAsc.length === 0) {
    return { latest: null, deltaFromPrevious: null, points: [] };
  }
  const latest = sortedAsc[sortedAsc.length - 1];
  const prev = sortedAsc.length >= 2 ? sortedAsc[sortedAsc.length - 2] : null;
  const deltaFromPrevious = prev ? Number((latest.vo2_max - prev.vo2_max).toFixed(1)) : null;

  let ema = sortedAsc[0].vo2_max;
  const points = sortedAsc.map((r) => {
    ema = ema * 0.7 + r.vo2_max * 0.3;
    const [y, m, d] = r.date.split('-').map(Number);
    return {
      date: new Date(Date.UTC(y, m - 1, d)),
      dateIso: r.date,
      raw: Number(r.vo2_max.toFixed(1)),
      trend: Number(ema.toFixed(1)),
    };
  });

  return { latest, deltaFromPrevious, points };
}

export function summarizeCardioWeeks(
  cardio: CardioLogRecord[],
  steps: StepLogRecord[],
  weeks = 6,
  asOfDate = todayIso(),
): CardioWeeklySummary[] {
  const activeCardio = dedupeCardioSessions(cardio);
  const activeSteps = resolveDailySteps(steps);
  const result: CardioWeeklySummary[] = [];

  for (let w = weeks - 1; w >= 0; w -= 1) {
    const endIso = addDaysIso(asOfDate, -w * 7);
    const startIso = addDaysIso(endIso, -6);
    const weekCardio = activeCardio.filter((c) => c.date >= startIso && c.date <= endIso);
    const weekSteps = activeSteps.filter((s) => s.date >= startIso && s.date <= endIso);

    const totalMinutes = weekCardio.reduce((sum, c) => sum + Number(c.duration_min), 0);
    const totalDistanceKm = weekCardio.reduce((sum, c) => sum + Number(c.distance_km ?? 0), 0);
    const totalZoneMinutes = weekCardio.reduce((sum, c) => sum + sumZoneMinutes(c.zone_minutes), 0);
    const avgDailySteps =
      weekSteps.length > 0
        ? Math.round(weekSteps.reduce((sum, s) => sum + s.steps, 0) / weekSteps.length)
        : 0;

    result.push({
      weekStart: startIso,
      sessions: weekCardio.length,
      totalMinutes: Math.round(totalMinutes),
      totalDistanceKm: Number(totalDistanceKm.toFixed(2)),
      totalZoneMinutes: Math.round(totalZoneMinutes),
      avgDailySteps,
    });
  }

  return result;
}
