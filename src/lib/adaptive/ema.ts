import type { TrendWeightPoint, WeightPoint } from './types';

function daysBetweenIso(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const ta = Date.UTC(ay, am - 1, ad);
  const tb = Date.UTC(by, bm - 1, bd);
  return Math.round((tb - ta) / 86_400_000);
}

/**
 * Computes an exponentially moving average (EMA) trend weight series.
 * Handles multiple entries per date (keeps latest/average by using daily mean)
 * and scales alpha gracefully across multi-day gaps so missed weigh-ins don't lag artificially.
 */
export function computeWeightTrend(weights: WeightPoint[], alpha = 0.1): TrendWeightPoint[] {
  if (weights.length === 0) return [];

  // Deduplicate same-day entries by averaging them
  const byDate = new Map<string, number[]>();
  for (const w of weights) {
    if (!Number.isFinite(w.weightKg) || w.weightKg <= 0) continue;
    const list = byDate.get(w.date);
    if (list) list.push(w.weightKg);
    else byDate.set(w.date, [w.weightKg]);
  }

  const daily = [...byDate.entries()]
    .map(([date, values]) => ({
      date,
      rawKg: values.reduce((sum, v) => sum + v, 0) / values.length,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (daily.length === 0) return [];

  const result: TrendWeightPoint[] = [];
  let trend = daily[0].rawKg;
  let prevDate = daily[0].date;

  result.push({
    date: daily[0].date,
    rawKg: Number(daily[0].rawKg.toFixed(3)),
    trendKg: Number(trend.toFixed(3)),
  });

  for (let i = 1; i < daily.length; i += 1) {
    const point = daily[i];
    const gapDays = Math.max(1, daysBetweenIso(prevDate, point.date));
    // Gap-aware EMA factor: equivalent to stepping daily toward the new reading
    const effectiveAlpha = gapDays === 1 ? alpha : 1 - (1 - alpha) ** Math.min(gapDays, 7);
    trend = trend + effectiveAlpha * (point.rawKg - trend);
    prevDate = point.date;

    result.push({
      date: point.date,
      rawKg: Number(point.rawKg.toFixed(3)),
      trendKg: Number(trend.toFixed(3)),
    });
  }

  return result;
}
