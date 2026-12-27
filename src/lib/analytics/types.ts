import type {
  ExerciseRecord,
  MuscleSlug,
  WorkoutRecord,
  WorkoutRoutineRecord,
  WorkoutSetRecord,
} from '#lib/exercises/types';
import type { SpecializationPlan, WeeklyPlan, WeeklyTargets } from '#lib/training/index';

export type AnalyticsTab = 'weekly' | 'global';
export type GlobalPeriod = 'month' | 'year' | '3y' | 'all' | 'custom';

export interface AnalyticsFilter {
  muscles: MuscleSlug[];
  exerciseIds: string[];
  dateFrom: string | null;
  dateTo: string | null;
  routineIds: string[];
  blockIds: string[];
}

export interface RegionVolumeMetric {
  region: string;
  label: string;
  directSets: number;
  effectiveSets: number;
  volumeKg: number;
}

export interface MuscleVolumeMetric {
  muscle: MuscleSlug;
  label: string;
  directSets: number;
  indirectSets: number;
  effectiveSets: number;
  frequency: number;
  volumeKg: number;
  targetDirectSets: number | null;
  targetEffectiveSets: number | null;
  targetFrequency: number | null;
  regions: RegionVolumeMetric[];
}

export type IntensityBucket =
  'technical_failure' | 'close_to_failure' | 'hard_rir3' | 'lower_effort' | 'unrated';

export interface RepRangeBucket {
  label: '1-5' | '6-10' | '11-15' | '16+';
  sets: number;
  volumeKg: number;
  avgRir: number | null;
  avgRelativeLoadPct: number | null;
}

export interface IntensityScatterPoint {
  exerciseId: string;
  exerciseName: string;
  reps: number;
  rir: number | null;
  relativeLoadPct: number;
  bucket: IntensityBucket;
}

export interface IntensitySummary {
  totalWorkingSets: number;
  hardSets: number;
  closeToFailureSets: number;
  technicalFailureSets: number;
  lowerEffortSets: number;
  unratedSets: number;
  avgRir: number | null;
  avgRelativeLoadPct: number | null;
  byRepRange: RepRangeBucket[];
  scatterPoints: IntensityScatterPoint[];
}

export interface TrainingOutputSummary {
  totalWorkouts: number;
  totalDirectSets: number;
  totalEffectiveSets: number;
  totalReps: number;
  totalPartialReps: number;
  totalVolumeKg: number;
  totalDurationMinutes: number;
  frequencyPerWeek: number;
}

export interface PerformanceSummary {
  prCount: number;
  topE1rmGains: Array<{
    exerciseId: string;
    exerciseName: string;
    currentBestE1rmKg: number;
    previousBestE1rmKg: number | null;
    deltaKg: number | null;
  }>;
  progressionPositiveCount: number;
  progressionTrackedCount: number;
}

export interface ConsistencySummary {
  plannedWorkouts: number | null;
  completedWorkouts: number;
  adherencePct: number | null;
  missedScheduledCount: number | null;
  weekdayCounts: Array<{ dayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7; label: string; count: number }>;
  heatmapDays: Array<{ dateIso: string; count: number; volumeKg: number }>;
}

export interface SpecializationAnalyticsSummary {
  blockId: string;
  priorityMuscles: MuscleSlug[];
  plannedTargetSets: number;
  completedDirectSets: number;
  completedEffectiveSets: number;
  adherencePct: number | null;
  weeksCompleted: number;
  totalWeeks: number;
}

export interface PeriodDelta<T extends number | null = number | null> {
  current: number;
  previous: T;
  absDelta: number | null;
  pctDelta: number | null;
}

export interface PeriodComparisonSummary {
  periodLabel: string;
  previousLabel: string;
  hasPreviousData: boolean;
  workouts: PeriodDelta;
  directSets: PeriodDelta;
  effectiveSets: PeriodDelta;
  volumeKg: PeriodDelta;
  durationMinutes: PeriodDelta;
  hardSets: PeriodDelta;
}

export interface RadarAxisPoint {
  muscle: MuscleSlug;
  label: string;
  currentNormalized: number; // 0..150 (% of target or relative max)
  previousNormalized: number | null;
  rawCurrent: number;
  rawPrevious: number | null;
}

export interface AnalyticsTrendPoint {
  bucketKey: string;
  label: string;
  workouts: number;
  directSets: number;
  effectiveSets: number;
  volumeKg: number;
  hardSets: number;
}

export interface AnalyticsSnapshot {
  dateFrom: string;
  dateTo: string;
  output: TrainingOutputSummary;
  muscles: MuscleVolumeMetric[];
  intensity: IntensitySummary;
  performance: PerformanceSummary;
  consistency: ConsistencySummary;
  specialization: SpecializationAnalyticsSummary | null;
  comparison: PeriodComparisonSummary;
  radarDirect: RadarAxisPoint[];
  radarEffective: RadarAxisPoint[];
  trendSeries: AnalyticsTrendPoint[];
}

export type WeeklyReportStatus = 'early' | 'finalized';

export interface WeeklyReportRecord {
  id: string;
  userId: string;
  weekStart: string;
  weekEnd: string;
  status: WeeklyReportStatus;
  workoutCount: number;
  workoutIds: string[];
  snapshot: AnalyticsSnapshot;
  earlyNotifiedAt: string | null;
  finalNotifiedAt: string | null;
  generatedAt: string;
  updatedAt: string;
}

export interface AnalyticsNotification {
  id: string;
  weekStart: string;
  status: WeeklyReportStatus;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export type AnalyticsCardId =
  | 'output_kpis'
  | 'period_comparison'
  | 'muscle_distribution'
  | 'radar_profile'
  | 'direct_vs_effective_stacked'
  | 'volume_trend'
  | 'intensity_analysis'
  | 'intensity_scatter'
  | 'rep_range_distribution'
  | 'consistency_heatmap'
  | 'performance_summary'
  | 'specialization_progress';

export interface AnalyticsCardConfig {
  id: AnalyticsCardId;
  label: string;
  visible: boolean;
}

export interface AnalyticsInputData {
  userId: string;
  workouts: WorkoutRecord[];
  sets: WorkoutSetRecord[];
  exercises: ExerciseRecord[];
  routines: WorkoutRoutineRecord[];
  weeklyPlan: WeeklyPlan | null;
  weeklyTargets: WeeklyTargets | null;
  activeBlock: SpecializationPlan | null;
}
