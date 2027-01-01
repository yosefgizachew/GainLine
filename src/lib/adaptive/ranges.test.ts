import { describe, expect, it } from 'vitest';
import { computeNutritionRanges, countAdaptiveWindowData, evaluateConfidence, formatRange } from './ranges';

describe('Flexible nutrition target ranges', () => {
  it('assigns low confidence and wider ranges for new users without history', () => {
    const res = computeNutritionRanges({
      tdeeKcal: 2500,
      targetKcal: 2000,
      weightKg: 80,
      goal: 'lose',
      preferredMacros: { proteinG: 160, carbsG: 215, fatG: 56 },
      usableDays: 0,
      weighInCount: 0,
    });

    expect(res.confidence).toBe('low');
    expect(res.confidenceLabel).toContain('Formula estimate');
    expect(res.tdee.preferred).toBe(2500);
    expect(res.tdee.min).toBe(2250);
    expect(res.tdee.max).toBe(2750);
    expect(res.calories.preferred).toBe(2000);
    expect(res.calories.min).toBe(1875);
    expect(res.calories.max).toBe(2125);
    expect(formatRange(res.calories, 'kcal')).toBe('1,875–2,125 kcal');
  });

  it('narrows uncertainty as logged intake and weight trend data accumulate', () => {
    const low = computeNutritionRanges({
      tdeeKcal: 2500,
      targetKcal: 2100,
      weightKg: 80,
      goal: 'lose',
      preferredMacros: { proteinG: 160, carbsG: 230, fatG: 58 },
      usableDays: 2,
      weighInCount: 1,
    });
    const med = computeNutritionRanges({
      tdeeKcal: 2500,
      targetKcal: 2100,
      weightKg: 80,
      goal: 'lose',
      preferredMacros: { proteinG: 160, carbsG: 230, fatG: 58 },
      usableDays: 9,
      weighInCount: 4,
    });
    const high = computeNutritionRanges({
      tdeeKcal: 2500,
      targetKcal: 2100,
      weightKg: 80,
      goal: 'lose',
      preferredMacros: { proteinG: 160, carbsG: 230, fatG: 58 },
      usableDays: 18,
      weighInCount: 10,
    });

    expect(low.confidence).toBe('low');
    expect(med.confidence).toBe('medium');
    expect(high.confidence).toBe('high');

    const width = (r: { min: number; max: number }) => r.max - r.min;
    expect(width(high.tdee)).toBeLessThan(width(med.tdee));
    expect(width(med.tdee)).toBeLessThan(width(low.tdee));
    expect(width(high.calories)).toBeLessThan(width(low.calories));
  });

  it('respects minimum protein, minimum fat (40g), and 1200 kcal floor', () => {
    const res = computeNutritionRanges({
      tdeeKcal: 1500,
      targetKcal: 1200,
      weightKg: 60,
      goal: 'lose',
      preferredMacros: { proteinG: 120, carbsG: 90, fatG: 40 },
      usableDays: 15,
      weighInCount: 7,
    });

    expect(res.calories.min).toBeGreaterThanOrEqual(1200);
    expect(res.calories.preferred).toBe(1200);
    expect(res.protein.min).toBeGreaterThanOrEqual(96); // 60 * 1.6
    expect(res.fat.min).toBeGreaterThanOrEqual(40);
    expect(res.protein.min).toBeLessThanOrEqual(res.protein.preferred);
    expect(res.protein.preferred).toBeLessThanOrEqual(res.protein.max);
    expect(res.fat.min).toBeLessThanOrEqual(res.fat.preferred);
    expect(res.fat.preferred).toBeLessThanOrEqual(res.fat.max);
    expect(res.carbs.min).toBeLessThanOrEqual(res.carbs.preferred);
    expect(res.carbs.preferred).toBeLessThanOrEqual(res.carbs.max);
  });

  it('counts usable logged food days and weigh-ins within the rolling window', () => {
    const counts = countAdaptiveWindowData(
      [
        { date: '2026-12-20', kcal: 2100 },
        { date: '2026-12-20', kcal: 300 }, // same day
        { date: '2026-12-21', kcal: 0 }, // 0 kcal ignored
        { date: '2026-12-01', kcal: 2000 }, // outside 21d window
      ],
      [
        { date: '2026-12-19', weightKg: 80.2 },
        { date: '2026-12-26', weightKg: 79.8 },
      ],
      '2026-12-27',
      21,
    );

    expect(counts.usableDays).toBe(1);
    expect(counts.weighInCount).toBe(2);
    expect(evaluateConfidence(counts.usableDays, counts.weighInCount).level).toBe('low');
  });
});
