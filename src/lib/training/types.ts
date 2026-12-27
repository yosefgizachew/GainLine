import type { EquipmentSlug, ExerciseRecord, MuscleSlug } from '#lib/exercises/types';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export interface VolumeLandmarks {
  mv: number;
  mev: number;
  mav: number;
  mrv: number;
}

export type VolumeLandmarkMap = Record<MuscleSlug, VolumeLandmarks>;

export interface MuscleFeedbackInput {
  muscle: MuscleSlug;
  /** 1 (none) to 5 (severe) */
  soreness: number;
  /** 1 (none) to 5 (great) */
  pump: number;
  /** 1 (none) to 5 (sharp/limiting) */
  jointPain: number;
  /** Avg rep change vs previous session */
  repDelta: number;
  /** Avg load change vs previous session (kg) */
  loadDeltaKg: number;
  /** Count of exercises where target reps were missed */
  missedExercises: number;
  /** Actual RIR minus target RIR (negative = harder than planned) */
  rirDrift: number;
}

export type AutoregulationAction = 'add_set' | 'hold' | 'reduce_set' | 'early_deload';

export interface AutoregulationOptions {
  isSpecializationTarget?: boolean;
  currentWeeklySets?: number;
  mrv?: number;
}

export interface AutoregulationDecision {
  muscle: MuscleSlug;
  action: AutoregulationAction;
  setDelta: number;
  reason: string;
  overMrvWarning?: string;
}

export interface LoadProgressionInput {
  lastWeightKg: number;
  lastReps: number;
  repRange: [number, number];
  targetRir: number;
  actualRir: number;
  incrementKg?: number;
  equipment?: EquipmentSlug[];
}

export interface SessionFeedbackRecord {
  id: string;
  user_id: string;
  workout_id: string;
  date: string;
  muscle: MuscleSlug;
  pump: 'low' | 'ok' | 'great';
  soreness: 'none' | 'mild' | 'still_sore' | 'too_sore';
  joint_pain: 'none' | 'mild' | 'limiting';
  difficulty: 'easy' | 'moderate' | 'hard' | 'max';
  updated_at: string;
}

export interface LoadSuggestion {
  nextWeightKg: number;
  nextTargetReps: number;
  rationale: string;
}

export type RoutineCreationMode = 'manual' | 'auto_split_premium';

/**
 * Architecture contract for deferred future premium Automatic Routine Mode:
 * GainLine recommends the split from a questionnaire, while users manually
 * populate each workout day with exercises restricted to `allowedMuscles`.
 */
export interface AutoSplitDayConstraint {
  dayLabel: string;
  allowedMuscles: MuscleSlug[];
  targetSetsPerMuscle?: Partial<Record<MuscleSlug, number>>;
}

export interface SpecializationInput {
  targetMuscle: MuscleSlug;
  secondaryMuscle?: MuscleSlug | null;
  /** Up to 2 priority muscles: [primary, secondary?]. */
  priorityMuscles?: MuscleSlug[];
  regionEmphasis?: string;
  secondaryRegionEmphasis?: string;
  blockWeeks: number; // 4-8
  deloadEnabled?: boolean;
  startDate?: string;
  targetDaysPerWeek: number; // 3-6
  exercisesPerSession: number;
  sessionsPerDay: 1 | 2;
  startingSetsPerExercise?: number; // default 2
  progressionSetsPerExercise?: number; // default 3
  allowOverMrvOverride?: boolean;
  availableEquipment: EquipmentSlug[];
  currentWeeklyVolume: Partial<Record<MuscleSlug, number>>;
  otherMuscleFrequency: number; // default 2
  dropMuscles?: MuscleSlug[];
  daysAvailable: number; // 3-7
  minutesPerSession?: number;
  preferredExerciseIds?: string[];
  weakPointNotes?: string;
  experienceLevel?: ExperienceLevel;
  landmarks: VolumeLandmarkMap;
  catalog: ExerciseRecord[];
  recentFeedback?: MuscleFeedbackInput[];
}

export interface PlannedExerciseSlot {
  exerciseId: string;
  exerciseName: string;
  muscle: MuscleSlug;
  sets: number;
  repRange: [number, number];
  targetRir: number;
  isTargetMuscle: boolean;
}

export interface PlannedSession {
  dayIndex: number; // 1..daysAvailable
  sessionIndex: number; // 1 or 2
  label: string;
  exercises: PlannedExerciseSlot[];
}

export interface PlannedWeek {
  weekNumber: number;
  isDeload: boolean;
  targetRir: number;
  weeklySetsByMuscle: Partial<Record<MuscleSlug, number>>;
  sessions: PlannedSession[];
}

export interface SpecializationPlan {
  id: string;
  targetMuscle: MuscleSlug;
  secondaryMuscle?: MuscleSlug | null;
  priorityMuscles?: MuscleSlug[];
  regionEmphasis?: string;
  secondaryRegionEmphasis?: string;
  startDate?: string;
  blockWeeks: number;
  overMrvOverrideActive: boolean;
  warnings: string[];
  alternatives: string[];
  weeks: PlannedWeek[];
}

export interface BlockEndSummary {
  totalPlannedSets: number;
  targetMuscleTotalSets: number;
  recommendation: 'extend' | 'deload' | 'rotate';
  recommendationText: string;
}
