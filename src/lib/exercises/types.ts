export type MuscleSlug =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'abs'
  | 'adductors'
  | 'abductors'
  | 'neck';

export type EquipmentSlug =
  | 'barbell'
  | 'ez-bar'
  | 'trap-bar'
  | 'dumbbell'
  | 'kettlebell'
  | 'cable'
  | 'selectorized-machine'
  | 'plate-loaded-machine'
  | 'smith-machine'
  | 'resistance-band'
  | 'bodyweight'
  | 'trx'
  | 'medicine-ball'
  | 'exercise-ball'
  | 'foam-roll'
  | 'bench'
  | 'pull-up-bar'
  | 'dip-station'
  | 'other';

export type Mechanic = 'compound' | 'isolation';
export type ForceType = 'push' | 'pull' | 'legs' | 'core';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type ExerciseSource = 'free-exercise-db' | 'provider' | 'curated' | 'custom';
export type SetType = 'warm-up' | 'working' | 'drop' | 'failure';

export type PartialRepType = 'lengthened' | 'top_range' | 'bottom_range' | 'other';

export interface MuscleGroupMeta {
  slug: MuscleSlug;
  name: string;
  regions: string[];
  sortOrder: number;
}

export const MUSCLE_GROUPS: MuscleGroupMeta[] = [
  { slug: 'chest', name: 'Chest', regions: ['upper_chest', 'mid_chest', 'lower_chest'], sortOrder: 1 },
  {
    slug: 'back',
    name: 'Back',
    regions: [
      'lats',
      'upper_back',
      'mid_back',
      'traps',
      'upper_traps',
      'mid_traps',
      'lower_traps',
      'lower_back',
      'teres_major',
    ],
    sortOrder: 2,
  },
  { slug: 'shoulders', name: 'Shoulders', regions: ['front_delt', 'side_delt', 'rear_delt'], sortOrder: 3 },
  { slug: 'biceps', name: 'Biceps', regions: ['long_head', 'short_head', 'brachialis'], sortOrder: 4 },
  { slug: 'triceps', name: 'Triceps', regions: ['long_head_triceps', 'lateral_head', 'medial_head'], sortOrder: 5 },
  {
    slug: 'forearms',
    name: 'Forearms',
    regions: ['flexors', 'extensors', 'brachioradialis', 'pronators', 'supinators'],
    sortOrder: 6,
  },
  {
    slug: 'quads',
    name: 'Quads',
    regions: ['overall_quads', 'rectus_femoris', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius'],
    sortOrder: 7,
  },
  {
    slug: 'hamstrings',
    name: 'Hamstrings',
    regions: ['hip_hinge', 'knee_flexion', 'biceps_femoris', 'semitendinosus', 'semimembranosus'],
    sortOrder: 8,
  },
  { slug: 'glutes', name: 'Glutes', regions: ['glute_max', 'glute_med', 'glute_min'], sortOrder: 9 },
  { slug: 'calves', name: 'Calves', regions: ['gastrocnemius', 'soleus'], sortOrder: 10 },
  {
    slug: 'abs',
    name: 'Abs / Core',
    regions: ['abs', 'obliques', 'transverse_abdominis', 'spinal_erectors'],
    sortOrder: 11,
  },
  { slug: 'adductors', name: 'Adductors', regions: ['inner_thigh'], sortOrder: 12 },
  { slug: 'abductors', name: 'Abductors', regions: ['outer_hip'], sortOrder: 13 },
  { slug: 'neck', name: 'Neck', regions: ['flexion', 'extension'], sortOrder: 14 },
];

export const EQUIPMENT_LABELS: Record<EquipmentSlug, string> = {
  barbell: 'Barbell',
  'ez-bar': 'EZ-Bar',
  'trap-bar': 'Trap Bar',
  dumbbell: 'Dumbbell',
  kettlebell: 'Kettlebell',
  cable: 'Cable',
  'selectorized-machine': 'Machine (Pin)',
  'plate-loaded-machine': 'Machine (Plate)',
  'smith-machine': 'Smith Machine',
  'resistance-band': 'Band',
  bodyweight: 'Bodyweight',
  trx: 'TRX',
  'medicine-ball': 'Med Ball',
  'exercise-ball': 'Exercise Ball',
  'foam-roll': 'Foam Roll',
  bench: 'Bench',
  'pull-up-bar': 'Pull-up Bar',
  'dip-station': 'Dip Station',
  other: 'Other',
};

export interface ExerciseMediaItem {
  provider: string;
  type: 'mp4' | 'webm' | 'gif' | 'image';
  url: string;
  posterUrl?: string;
  endFrameUrl?: string;
  licenseTermsUrl: string;
  commercialOk: boolean;
  attributionText: string;
}

export type ExerciseNameStyle = 'movement_paren' | 'equipment_first' | 'movement_dash';

export type Laterality = 'bilateral' | 'unilateral';

export interface ExerciseRecord {
  id: string;
  slug: string;
  name: string;
  movement?: string;
  variant?: string;
  laterality?: Laterality;
  implied_equipment?: boolean;
  display_name_override?: string | null;
  canonical_key?: string;
  primary_muscle: MuscleSlug;
  secondary_muscles: MuscleSlug[];
  region_emphasis: string;
  equipment: EquipmentSlug[];
  mechanic: Mechanic;
  force: ForceType;
  level: DifficultyLevel;
  instructions: string[];
  cues: string[];
  common_mistakes: string[];
  aliases: string[];
  popularity_rank: number;
  is_featured: boolean;
  approximate_demo?: boolean;
  source_id?: string;
  source: ExerciseSource;
  user_id: string | null;
  media: ExerciseMediaItem[];
}

export interface WorkoutRecord {
  id: string;
  user_id: string;
  name: string;
  started_at: string;
  completed_at: string | null;
  notes: string;
  routine_id: string | null;
  updated_at: string;
  deleted_at: string | null;
}

export interface WorkoutExerciseRecord {
  id: string;
  user_id: string;
  workout_id: string;
  exercise_id: string;
  sort_order: number;
  superset_id: string | null;
  notes: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface WorkoutSetRecord {
  id: string;
  user_id: string;
  workout_id: string;
  workout_exercise_id: string;
  exercise_id: string;
  set_number: number;
  weight_kg: number;
  reps: number;
  partial_reps?: number | null;
  partial_type?: PartialRepType | null;
  rir: number | null;
  rpe: number | null;
  set_type: SetType;
  notes: string;
  superset_id: string | null;
  completed_at: string | null;
  updated_at: string;
  deleted_at: string | null;
}

export interface WorkoutRoutineItem {
  exercise_id: string;
  target_sets: number;
  target_rep_range?: [number, number];
  target_reps?: number;
  target_weight_kg?: number | null;
  partial_reps?: number | null;
  partial_type?: PartialRepType | null;
  set_type?: SetType;
  rest_seconds?: number;
  superset_id?: string | null;
  notes?: string;
}

export interface WorkoutRoutineRecord {
  id: string;
  user_id: string;
  name: string;
  notes?: string;
  folder?: string;
  is_archived?: boolean;
  sort_order?: number;
  source_block_id?: string | null;
  allowed_muscles?: MuscleSlug[];
  items: WorkoutRoutineItem[];
  updated_at: string;
  deleted_at: string | null;
}
