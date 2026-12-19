export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very' | 'extra';
export type Goal = 'lose' | 'maintain' | 'gain';

export const KCAL_PER_KG = 7700;

export interface DailyIntakePoint {
  /** YYYY-MM-DD */
  date: string;
  kcal: number;
}

export interface WeightPoint {
  /** YYYY-MM-DD */
  date: string;
  weightKg: number;
}

export interface TrendWeightPoint {
  date: string;
  rawKg: number;
  trendKg: number;
}

export interface MacroTargets {
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface AdaptiveConfig {
  /** Rolling lookback window in days (14-28). Default 21. */
  windowDays?: number;
  /** EMA smoothing factor for weight trend. Default 0.1. */
  weightEmaAlpha?: number;
  /** Minimum fraction of window days with logged food to update. Default 0.7. */
  minLoggedFraction?: number;
  /** Minimum weigh-ins in the window to update. Default 6. */
  minWeighIns?: number;
  /** Usable logged days below which estimate blends heavily with formula. Default 10. */
  blendFullDays?: number;
  /** Smoothing factor when blending new TDEE estimate with previous estimate. Default 0.35. */
  tdeeSmoothAlpha?: number;
  /** Max allowed weekly calorie target delta (kcal). Default 150. */
  maxWeeklyTargetDelta?: number;
  /** Minimum safe calorie target floor. Default 1200. */
  minTargetKcal?: number;
}

export interface AdaptiveInput {
  /** Evaluation date (YYYY-MM-DD), typically today or check-in date. */
  asOfDate: string;
  intakes: DailyIntakePoint[];
  weights: WeightPoint[];
  formulaTdeeKcal: number;
  previousTdeeKcal: number;
  previousTargetKcal: number;
  /** Signed goal rate: negative for fat loss, 0 maintain, positive gain (kg/week). */
  goalRateKgPerWeek: number;
  config?: AdaptiveConfig;
}

export type AdaptiveStatus = 'updated' | 'blended' | 'not_enough_data';

export interface AdaptiveResult {
  status: AdaptiveStatus;
  windowDays: number;
  usableDays: number;
  weighInCount: number;
  trendStartKg: number | null;
  trendEndKg: number | null;
  trendChangeKg: number | null;
  avgIntakeKcal: number | null;
  rawEstimatedTdeeKcal: number | null;
  formulaTdeeKcal: number;
  estimatedTdeeKcal: number;
  prevTargetKcal: number;
  newTargetKcal: number;
  deltaTargetKcal: number;
  wasClamped: boolean;
  explanation: string;
}
