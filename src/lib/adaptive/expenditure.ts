import { computeWeightTrend } from './ema';
import { type AdaptiveConfig, type AdaptiveInput, type AdaptiveResult, KCAL_PER_KG } from './types';

function shiftIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

function daysBetween(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  return Math.round((Date.UTC(ey, em - 1, ed) - Date.UTC(sy, sm - 1, sd)) / 86_400_000);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

const DEFAULTS: Required<AdaptiveConfig> = {
  windowDays: 21,
  weightEmaAlpha: 0.1,
  minLoggedFraction: 0.7,
  minWeighIns: 6,
  blendFullDays: 10,
  tdeeSmoothAlpha: 0.35,
  maxWeeklyTargetDelta: 150,
  minTargetKcal: 1200,
};

/**
 * Pure adaptive expenditure engine.
 *
 * Core identity (over a rolling 14–28 day window):
 *   TDEE_estimate = avg_daily_intake - (Δ trend_weight_kg × 7700) / days
 *
 * Notes:
 * - Only logged food days count toward avg intake (unlogged days are NOT treated as 0 kcal).
 * - Cardio and step counts are intentionally excluded because their energy cost is already
 *   captured by observed intake and trend weight change (no double counting).
 * - Early on (< ~10 usable days) or with limited history, the estimate blends with the
 *   formula estimate and shifts smoothly toward observed data.
 * - Requires ~70% logged days and a minimum number of weigh-ins; otherwise returns
 *   `not_enough_data` and preserves the previous estimate and target.
 */
export function evaluateAdaptiveExpenditure(input: AdaptiveInput): AdaptiveResult {
  const cfg = { ...DEFAULTS, ...input.config };
  const windowDays = clamp(Math.round(cfg.windowDays), 14, 28);
  const startDate = shiftIso(input.asOfDate, -(windowDays - 1));

  // Filter valid logged food days inside the rolling window (ignore 0/blank days)
  const intakeByDate = new Map<string, number>();
  for (const row of input.intakes) {
    if (row.date < startDate || row.date > input.asOfDate) continue;
    if (!Number.isFinite(row.kcal) || row.kcal <= 0) continue;
    intakeByDate.set(row.date, (intakeByDate.get(row.date) ?? 0) + row.kcal);
  }
  const usableDays = intakeByDate.size;

  // Compute full trend series up through asOfDate so early history stabilizes EMA
  const validWeights = input.weights.filter((w) => w.date <= input.asOfDate);
  const trendSeries = computeWeightTrend(validWeights, cfg.weightEmaAlpha);
  const windowTrend = trendSeries.filter((p) => p.date >= startDate && p.date <= input.asOfDate);
  const weighInCount = windowTrend.length;

  const minRequiredDays = Math.ceil(windowDays * cfg.minLoggedFraction);
  const baseResult = {
    windowDays,
    usableDays,
    weighInCount,
    formulaTdeeKcal: Math.round(input.formulaTdeeKcal),
    prevTargetKcal: Math.round(input.previousTargetKcal),
  };

  if (usableDays < minRequiredDays || weighInCount < cfg.minWeighIns || windowTrend.length < 2) {
    const missing: string[] = [];
    if (usableDays < minRequiredDays) {
      missing.push(`${usableDays}/${minRequiredDays} logged food days`);
    }
    if (weighInCount < cfg.minWeighIns) {
      missing.push(`${weighInCount}/${cfg.minWeighIns} weigh-ins`);
    }
    return {
      ...baseResult,
      status: 'not_enough_data',
      trendStartKg: windowTrend[0]?.trendKg ?? null,
      trendEndKg: windowTrend[windowTrend.length - 1]?.trendKg ?? null,
      trendChangeKg: null,
      avgIntakeKcal:
        usableDays > 0
          ? Math.round([...intakeByDate.values()].reduce((s, v) => s + v, 0) / usableDays)
          : null,
      rawEstimatedTdeeKcal: null,
      estimatedTdeeKcal: Math.round(input.previousTdeeKcal),
      newTargetKcal: Math.round(input.previousTargetKcal),
      deltaTargetKcal: 0,
      wasClamped: false,
      explanation: `Not enough data yet for an adaptive update (need at least ${minRequiredDays} logged days and ${cfg.minWeighIns} weigh-ins over ${windowDays} days; currently at ${missing.join(' and ')}). Keeping your previous target of ${Math.round(input.previousTargetKcal)} kcal.`,
    };
  }

  const avgIntake = [...intakeByDate.values()].reduce((sum, v) => sum + v, 0) / usableDays;
  const firstTrend = windowTrend[0];
  const lastTrend = windowTrend[windowTrend.length - 1];
  const spanDays = Math.max(1, daysBetween(firstTrend.date, lastTrend.date));

  const trendChangeKg = lastTrend.trendKg - firstTrend.trendKg;
  // Energy balance identity: positive trendChange means surplus (intake > TDEE)
  const rawEstimatedTdee = avgIntake - (trendChangeKg * KCAL_PER_KG) / spanDays;
  // Guard against extreme transient spikes (e.g., illness/binge week)
  const saneRawTdee = clamp(rawEstimatedTdee, 1000, 6500);

  // Early-data blending: shifts smoothly from formula TDEE toward observed TDEE
  const dataWeight = clamp(
    (usableDays - (cfg.blendFullDays - 5)) / Math.max(1, cfg.blendFullDays),
    0.25,
    1,
  );
  // If we have less than blendFullDays OR short span (< 10 days), explicitly blend with formula
  const isBlended = usableDays < cfg.blendFullDays || spanDays < 10;
  const blendedWeight = isBlended ? Math.min(dataWeight, spanDays / 14) : 1;
  const candidateTdee = blendedWeight * saneRawTdee + (1 - blendedWeight) * input.formulaTdeeKcal;

  // Smooth toward previous estimate to prevent target whipsawing
  const smoothedTdee = Math.round(
    input.previousTdeeKcal + cfg.tdeeSmoothAlpha * (candidateTdee - input.previousTdeeKcal),
  );

  // Target = TDEE_estimate + goal rate (kg/week) * 7700 / 7
  const dailyGoalAdjustment = (input.goalRateKgPerWeek * KCAL_PER_KG) / 7;
  const uncappedTarget = Math.round(smoothedTdee + dailyGoalAdjustment);

  const minAllowed = Math.max(
    cfg.minTargetKcal,
    Math.round(input.previousTargetKcal - cfg.maxWeeklyTargetDelta),
  );
  const maxAllowed = Math.round(input.previousTargetKcal + cfg.maxWeeklyTargetDelta);
  const newTargetKcal = clamp(uncappedTarget, minAllowed, maxAllowed);
  const wasClamped = newTargetKcal !== uncappedTarget;
  const deltaTargetKcal = newTargetKcal - Math.round(input.previousTargetKcal);

  const direction =
    Math.abs(trendChangeKg) < 0.05
      ? 'held steady'
      : trendChangeKg < 0
        ? `dropped ${Math.abs(trendChangeKg).toFixed(2)} kg`
        : `rose ${trendChangeKg.toFixed(2)} kg`;

  const targetSummary =
    deltaTargetKcal === 0
      ? `keeping your target at ${newTargetKcal} kcal/day`
      : `${deltaTargetKcal > 0 ? 'raising' : 'lowering'} your target by ${Math.abs(deltaTargetKcal)} kcal to ${newTargetKcal} kcal/day${wasClamped ? ` (capped at ±${cfg.maxWeeklyTargetDelta} kcal/week)` : ''}`;

  const blendNote = isBlended
    ? ` Since you're still early (${usableDays} logged days across ${spanDays} days of trend), this blends your data with your formula baseline.`
    : '';

  return {
    ...baseResult,
    status: isBlended ? 'blended' : 'updated',
    trendStartKg: Number(firstTrend.trendKg.toFixed(3)),
    trendEndKg: Number(lastTrend.trendKg.toFixed(3)),
    trendChangeKg: Number(trendChangeKg.toFixed(3)),
    avgIntakeKcal: Math.round(avgIntake),
    rawEstimatedTdeeKcal: Math.round(saneRawTdee),
    estimatedTdeeKcal: smoothedTdee,
    newTargetKcal,
    deltaTargetKcal,
    wasClamped,
    explanation: `Over the last ${windowDays} days (${usableDays} logged days, ${weighInCount} weigh-ins), you averaged ${Math.round(avgIntake)} kcal/day and your trend weight ${direction} over ${spanDays} days. Your estimated expenditure is ~${smoothedTdee} kcal/day, so I'm ${targetSummary}.${blendNote}`,
  };
}
