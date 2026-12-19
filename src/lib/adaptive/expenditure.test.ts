import { describe, expect, it } from 'vitest';
import {
  calculateBmr,
  calculateDefaultMacros,
  calculateFormulaTdee,
  calculateTargetFromTdee,
  computeWeightTrend,
  type DailyIntakePoint,
  evaluateAdaptiveExpenditure,
  KCAL_PER_KG,
  type WeightPoint,
} from './index';

function makeDate(offset: number, start = '2026-11-01'): string {
  const [y, m, d] = start.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
}

function generateSynthetic(opts: {
  days: number;
  startWeightKg: number;
  dailyIntake: number;
  trueTdee: number;
  noiseFn?: (day: number) => number;
  skipFoodDay?: (day: number) => boolean;
  skipWeightDay?: (day: number) => boolean;
}): { intakes: DailyIntakePoint[]; weights: WeightPoint[]; asOfDate: string } {
  const intakes: DailyIntakePoint[] = [];
  const weights: WeightPoint[] = [];
  let trueWeight = opts.startWeightKg;

  for (let i = 0; i < opts.days; i += 1) {
    const date = makeDate(i);
    if (!opts.skipFoodDay?.(i)) {
      intakes.push({ date, kcal: opts.dailyIntake });
    }
    const noise = opts.noiseFn?.(i) ?? 0;
    if (!opts.skipWeightDay?.(i)) {
      weights.push({ date, weightKg: Number((trueWeight + noise).toFixed(3)) });
    }
    trueWeight += (opts.dailyIntake - opts.trueTdee) / KCAL_PER_KG;
  }

  return { intakes, weights, asOfDate: makeDate(opts.days - 1) };
}

describe('BMR and target calculations', () => {
  it('computes Mifflin-St Jeor accurately', () => {
    expect(calculateBmr('male', 80, 180, 30)).toBe(1780);
    expect(calculateBmr('female', 65, 165, 28)).toBe(1380);
  });

  it('applies activity multiplier and goal rate', () => {
    const tdee = calculateFormulaTdee('male', 80, 180, 30, 'moderate');
    expect(tdee).toBe(Math.round(1780 * 1.55));
    expect(calculateTargetFromTdee(tdee, -0.5)).toBe(tdee - 550);
    expect(calculateTargetFromTdee(tdee, 0.25)).toBe(tdee + 275);
  });

  it('produces sane macro splits matching target kcal', () => {
    const macros = calculateDefaultMacros(2200, 80, 'lose');
    const total = macros.proteinG * 4 + macros.carbsG * 4 + macros.fatG * 9;
    expect(Math.abs(total - 2200)).toBeLessThanOrEqual(15);
    expect(macros.proteinG).toBeGreaterThanOrEqual(140);
  });
});

describe('EMA trend weight', () => {
  it('smooths a single water-weight spike without jumping wildly', () => {
    const weights: WeightPoint[] = Array.from({ length: 14 }, (_, i) => ({
      date: makeDate(i),
      weightKg: i === 10 ? 82.8 : 80.0,
    }));
    const trend = computeWeightTrend(weights, 0.1);
    const spikePoint = trend[10];
    expect(spikePoint.rawKg).toBe(82.8);
    expect(spikePoint.trendKg).toBeLessThan(80.35);
    expect(trend[13].trendKg).toBeLessThan(80.25);
  });
});

describe('adaptive expenditure engine', () => {
  it('converges upward toward true TDEE during steady weight loss', () => {
    // True TDEE is 2700, intake is 2150 -> losing ~0.5 kg/week. Previous estimate underestimated at 2400.
    const data = generateSynthetic({
      days: 28,
      startWeightKg: 82,
      dailyIntake: 2150,
      trueTdee: 2700,
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2400,
      previousTdeeKcal: 2400,
      previousTargetKcal: 1850,
      goalRateKgPerWeek: -0.5,
      config: { windowDays: 21, tdeeSmoothAlpha: 0.5 },
    });
    expect(res.status).toBe('updated');
    expect(res.rawEstimatedTdeeKcal!).toBeGreaterThan(2550);
    expect(res.estimatedTdeeKcal).toBeGreaterThan(2450);
    expect(res.newTargetKcal).toBeGreaterThan(1850);
    expect(res.deltaTargetKcal).toBeGreaterThan(0);
    expect(res.deltaTargetKcal).toBeLessThanOrEqual(150);
  });

  it('tracks steady weight gain accurately', () => {
    // Eating 2900 with true TDEE 2500 -> gaining ~0.36 kg/week
    const data = generateSynthetic({
      days: 28,
      startWeightKg: 70,
      dailyIntake: 2900,
      trueTdee: 2500,
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2500,
      previousTdeeKcal: 2500,
      previousTargetKcal: 2775,
      goalRateKgPerWeek: 0.25,
      config: { windowDays: 21 },
    });
    expect(res.status).toBe('updated');
    expect(res.trendChangeKg!).toBeGreaterThan(0.5);
    expect(res.rawEstimatedTdeeKcal!).toBeGreaterThan(2380);
    expect(res.rawEstimatedTdeeKcal!).toBeLessThan(2680);
  });

  it('stays stable on flat maintenance data', () => {
    const data = generateSynthetic({
      days: 28,
      startWeightKg: 75,
      dailyIntake: 2400,
      trueTdee: 2400,
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2400,
      previousTdeeKcal: 2400,
      previousTargetKcal: 2400,
      goalRateKgPerWeek: 0,
      config: { windowDays: 21 },
    });
    expect(res.status).toBe('updated');
    expect(Math.abs(res.trendChangeKg!)).toBeLessThan(0.05);
    expect(Math.abs(res.estimatedTdeeKcal - 2400)).toBeLessThan(25);
    expect(Math.abs(res.deltaTargetKcal)).toBeLessThan(25);
  });

  it('returns not_enough_data when fewer than ~70% of days are logged', () => {
    const data = generateSynthetic({
      days: 21,
      startWeightKg: 80,
      dailyIntake: 2000,
      trueTdee: 2500,
      skipFoodDay: (i) => i % 2 === 0, // ~48% logged
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2500,
      previousTdeeKcal: 2480,
      previousTargetKcal: 1980,
      goalRateKgPerWeek: -0.5,
      config: { windowDays: 21 },
    });
    expect(res.status).toBe('not_enough_data');
    expect(res.estimatedTdeeKcal).toBe(2480);
    expect(res.newTargetKcal).toBe(1980);
    expect(res.explanation.toLowerCase()).toContain('not enough data');
  });

  it('ignores missing days without treating them as 0 kcal', () => {
    // Skip 4 days out of 21 (~81% logged, still valid!)
    const data = generateSynthetic({
      days: 21,
      startWeightKg: 75,
      dailyIntake: 2400,
      trueTdee: 2400,
      skipFoodDay: (i) => i === 3 || i === 8 || i === 12 || i === 17,
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2400,
      previousTdeeKcal: 2400,
      previousTargetKcal: 2400,
      goalRateKgPerWeek: 0,
      config: { windowDays: 21 },
    });
    expect(res.status).toBe('updated');
    expect(res.avgIntakeKcal).toBe(2400);
    expect(Math.abs(res.estimatedTdeeKcal - 2400)).toBeLessThan(30);
  });

  it('handles noisy daily weigh-ins and water-weight spikes calmly', () => {
    const data = generateSynthetic({
      days: 28,
      startWeightKg: 80,
      dailyIntake: 2500,
      trueTdee: 2500,
      noiseFn: (i) => {
        if (i === 24) return 2.1; // big salty-meal water spike
        return Math.sin(i * 1.7) * 0.45;
      },
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2500,
      previousTdeeKcal: 2500,
      previousTargetKcal: 2500,
      goalRateKgPerWeek: 0,
      config: { windowDays: 21 },
    });
    expect(res.status).toBe('updated');
    // Water spike should not collapse estimated TDEE by >200 kcal
    expect(Math.abs(res.estimatedTdeeKcal - 2500)).toBeLessThan(160);
    expect(Math.abs(res.deltaTargetKcal)).toBeLessThanOrEqual(150);
  });

  it('clamps weekly target change to maxWeeklyTargetDelta', () => {
    const data = generateSynthetic({
      days: 28,
      startWeightKg: 90,
      dailyIntake: 2000,
      trueTdee: 3200,
    });
    const res = evaluateAdaptiveExpenditure({
      asOfDate: data.asOfDate,
      intakes: data.intakes,
      weights: data.weights,
      formulaTdeeKcal: 2400,
      previousTdeeKcal: 2400,
      previousTargetKcal: 1900,
      goalRateKgPerWeek: -0.5,
      config: { windowDays: 21, maxWeeklyTargetDelta: 150, tdeeSmoothAlpha: 0.8 },
    });
    expect(res.wasClamped).toBe(true);
    expect(res.deltaTargetKcal).toBe(150);
    expect(res.newTargetKcal).toBe(2050);
  });
});
