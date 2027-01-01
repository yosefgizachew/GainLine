import type { DailyIntakePoint, Goal, MacroTargets, WeightPoint } from './types';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export interface NumericRange {
  min: number;
  max: number;
  preferred: number;
}

export interface NutritionRanges {
  confidence: ConfidenceLevel;
  confidenceLabel: string;
  usableDays: number;
  weighInCount: number;
  tdee: NumericRange;
  calories: NumericRange;
  protein: NumericRange;
  carbs: NumericRange;
  fat: NumericRange;
}

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function shiftIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function countAdaptiveWindowData(
  intakes: DailyIntakePoint[],
  weights: WeightPoint[],
  asOfDate: string,
  windowDays = 21,
): { usableDays: number; weighInCount: number } {
  const startDate = shiftIso(asOfDate, -(windowDays - 1));
  const intakeDays = new Set<string>();
  for (const row of intakes) {
    if (row.date >= startDate && row.date <= asOfDate && Number.isFinite(row.kcal) && row.kcal > 0) {
      intakeDays.add(row.date);
    }
  }
  const weightDays = new Set<string>();
  for (const w of weights) {
    if (w.date >= startDate && w.date <= asOfDate && Number.isFinite(w.weightKg) && w.weightKg > 0) {
      weightDays.add(w.date);
    }
  }
  return { usableDays: intakeDays.size, weighInCount: weightDays.size };
}

export function evaluateConfidence(usableDays: number, weighInCount: number): {
  level: ConfidenceLevel;
  label: string;
} {
  if (usableDays >= 14 && weighInCount >= 6) {
    return { level: 'high', label: 'High confidence · Trend-calibrated' };
  }
  if (usableDays >= 7 && weighInCount >= 3) {
    return { level: 'medium', label: 'Medium confidence · Early trend' };
  }
  return { level: 'low', label: 'Low confidence · Formula estimate' };
}

export function computeNutritionRanges(input: {
  tdeeKcal: number;
  targetKcal: number;
  weightKg: number;
  goal: Goal;
  preferredMacros: MacroTargets;
  usableDays?: number;
  weighInCount?: number;
}): NutritionRanges {
  const usableDays = Math.max(0, Math.round(input.usableDays ?? 0));
  const weighInCount = Math.max(0, Math.round(input.weighInCount ?? 0));
  const { level: confidence, label: confidenceLabel } = evaluateConfidence(usableDays, weighInCount);

  const tdeePreferred = Math.max(1000, Math.round(input.tdeeKcal));
  const tdeePct = confidence === 'high' ? 0.04 : confidence === 'medium' ? 0.06 : 0.1;
  const tdeeMinHalf = confidence === 'high' ? 75 : confidence === 'medium' ? 100 : 150;
  const tdeeMaxHalf = confidence === 'high' ? 150 : confidence === 'medium' ? 225 : 350;
  const tdeeHalf = Math.min(tdeeMaxHalf, Math.max(tdeeMinHalf, roundToStep(tdeePreferred * tdeePct, 25)));

  const tdee: NumericRange = {
    min: Math.max(1000, roundToStep(tdeePreferred - tdeeHalf, 25)),
    max: Math.min(7000, roundToStep(tdeePreferred + tdeeHalf, 25)),
    preferred: tdeePreferred,
  };
  if (tdee.min > tdee.preferred) tdee.min = tdee.preferred;
  if (tdee.max < tdee.preferred) tdee.max = tdee.preferred;

  const calPreferred = Math.max(1200, Math.round(input.targetKcal));
  const calHalf =
    confidence === 'high' ? 75 : confidence === 'medium' ? 100 : calPreferred < 1600 ? 100 : 125;
  const calories: NumericRange = {
    min: Math.max(1200, Math.min(calPreferred, roundToStep(calPreferred - calHalf, 25))),
    max: Math.max(calPreferred, roundToStep(calPreferred + calHalf, 25)),
    preferred: calPreferred,
  };

  // Protein: protect minimum requirement (~1.6 g/kg loss, ~1.4 g/kg maintain/gain, >= 50g)
  const proteinPreferred = Math.max(50, Math.round(input.preferredMacros.proteinG));
  const proteinFloor = Math.max(50, Math.round(input.weightKg * (input.goal === 'lose' ? 1.6 : 1.4)));
  const proteinMin = Math.max(Math.min(proteinPreferred, proteinFloor), proteinPreferred - 15);
  const proteinMaxCap = Math.max(proteinPreferred, Math.round((calories.max * 0.42) / 4));
  const protein: NumericRange = {
    min: Math.min(proteinPreferred, proteinMin),
    max: Math.min(proteinMaxCap, proteinPreferred + 20),
    preferred: proteinPreferred,
  };

  // Fat: respect 40g minimum hormonal floor
  const fatPreferred = Math.max(40, Math.round(input.preferredMacros.fatG));
  const fat: NumericRange = {
    min: Math.max(40, Math.min(fatPreferred, fatPreferred - 10)),
    max: Math.max(fatPreferred, fatPreferred + 15),
    preferred: fatPreferred,
  };

  // Carbs: absorb remaining daily energy flexibility
  const carbsPreferred = Math.max(0, Math.round(input.preferredMacros.carbsG));
  const carbs: NumericRange = {
    min: Math.max(0, Math.min(carbsPreferred, carbsPreferred - 25)),
    max: Math.max(carbsPreferred, carbsPreferred + 30),
    preferred: carbsPreferred,
  };

  return {
    confidence,
    confidenceLabel,
    usableDays,
    weighInCount,
    tdee,
    calories,
    protein,
    carbs,
    fat,
  };
}

export function formatRange(range: NumericRange, unit = ''): string {
  const base = `${range.min.toLocaleString()}–${range.max.toLocaleString()}`;
  return unit ? `${base} ${unit}` : base;
}
