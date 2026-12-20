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

export function summarizeCardioWeeks(
  cardio: CardioLogRecord[],
  steps: StepLogRecord[],
  weeks = 6,
  asOfDate = todayIso(),
): CardioWeeklySummary[] {
  const activeCardio = cardio.filter((c) => !c.deleted_at);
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
