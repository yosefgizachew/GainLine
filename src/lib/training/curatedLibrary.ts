import type { EquipmentSlug, MuscleSlug } from '#lib/exercises/types';
import type { ExperienceLevel } from './types';

export interface CuratedExerciseEntry {
  approvedName: string;
  muscle: MuscleSlug;
  region: string;
  rank: number;
  catalogIds: string[];
  minExperience: ExperienceLevel;
  stimulusToFatigue: 'high' | 'moderate';
  overlapGroup: string;
  note?: string;
  unresolvedReason?: string;
}

/**
 * Complete Approved Specialization Exercise Library.
 * Order within each (muscle, region) is the exact preference hierarchy.
 * Specialization workouts may ONLY select exercises from this library.
 */
export const CURATED_SPECIALIZATION_LIBRARY: CuratedExerciseEntry[] = [
  // 1. Neck
  { approvedName: 'Neck extension', muscle: 'neck', region: 'extension', rank: 1, catalogIds: ['isometric-neck-exercise-front-and-back'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'neck_ext' },
  { approvedName: 'Neck curl', muscle: 'neck', region: 'flexion', rank: 2, catalogIds: ['isometric-neck-exercise-front-and-back'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'neck_flex' },
  { approvedName: 'Weighted neck extension', muscle: 'neck', region: 'extension', rank: 3, catalogIds: ['seated-head-harness-neck-resistance'], minExperience: 'intermediate', stimulusToFatigue: 'high', overlapGroup: 'neck_ext' },
  { approvedName: 'Weighted neck curl', muscle: 'neck', region: 'flexion', rank: 4, catalogIds: ['seated-head-harness-neck-resistance'], minExperience: 'intermediate', stimulusToFatigue: 'high', overlapGroup: 'neck_flex' },
  { approvedName: 'Neck bridge', muscle: 'neck', region: 'extension', rank: 5, catalogIds: [], minExperience: 'advanced', stimulusToFatigue: 'moderate', overlapGroup: 'neck_bridge', unresolvedReason: 'No Neck bridge entry in catalog (advanced-only).' },

  // 2. Traps — Upper traps
  { approvedName: 'Barbell shrug', muscle: 'back', region: 'upper_traps', rank: 1, catalogIds: ['barbell-shrug'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'upper_trap_shrug' },
  { approvedName: 'Smith barbell shrug', muscle: 'back', region: 'upper_traps', rank: 2, catalogIds: [], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'upper_trap_shrug', unresolvedReason: 'No Smith barbell shrug in catalog.' },
  { approvedName: 'Dumbbell shrug', muscle: 'back', region: 'upper_traps', rank: 3, catalogIds: ['dumbbell-shrug'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'upper_trap_shrug' },

  // 2. Traps — Mid traps
  { approvedName: 'Chest-supported T-bar row', muscle: 'back', region: 'mid_traps', rank: 1, catalogIds: ['lying-t-bar-row'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'supported_row' },
  { approvedName: 'Chest-supported row', muscle: 'back', region: 'mid_traps', rank: 2, catalogIds: ['chest-supported-row-machine', 'chest-supported-incline-row-dumbbell'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'supported_row' },
  { approvedName: 'Face pulls', muscle: 'back', region: 'mid_traps', rank: 3, catalogIds: ['face-pull'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'face_pull' },
  { approvedName: 'Barbell row', muscle: 'back', region: 'mid_traps', rank: 4, catalogIds: ['bent-over-barbell-row'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'free_row' },

  // 2. Traps — Lower traps
  { approvedName: 'Chest-supported Y raise', muscle: 'back', region: 'lower_traps', rank: 1, catalogIds: ['chest-supported-y-raise-dumbbell'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lower_trap_y', note: 'Raise toward the waist/Y-plane with lower-trap emphasis.' },

  // 3. Upper Back
  { approvedName: 'Chest-supported T-bar row', muscle: 'back', region: 'upper_back', rank: 1, catalogIds: ['lying-t-bar-row'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'supported_row' },
  { approvedName: 'Chest-supported row', muscle: 'back', region: 'upper_back', rank: 2, catalogIds: ['chest-supported-row-machine', 'chest-supported-incline-row-dumbbell'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'supported_row' },
  { approvedName: 'Wide-grip cable row', muscle: 'back', region: 'upper_back', rank: 3, catalogIds: ['seated-cable-row-bar-wide-grip'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'cable_row_wide' },
  { approvedName: 'Barbell row', muscle: 'back', region: 'upper_back', rank: 4, catalogIds: ['bent-over-barbell-row'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'free_row' },

  // 4. Lats
  { approvedName: 'Close-grip chest-supported T-bar row', muscle: 'back', region: 'lats', rank: 1, catalogIds: ['lying-t-bar-row'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lat_row' },
  { approvedName: 'Close-grip cable row', muscle: 'back', region: 'lats', rank: 2, catalogIds: ['seated-cable-row-v-grip-cable', 'seated-cable-rows'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lat_row' },
  { approvedName: 'Pulldowns', muscle: 'back', region: 'lats', rank: 3, catalogIds: ['close-grip-front-lat-pulldown', 'wide-grip-lat-pulldown'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lat_vertical' },
  { approvedName: 'Lat pullover', muscle: 'back', region: 'lats', rank: 4, catalogIds: ['straight-arm-pulldown', 'bent-arm-barbell-pullover'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lat_pullover' },

  // 5. Lower Back
  { approvedName: 'Back extension', muscle: 'back', region: 'lower_back', rank: 1, catalogIds: ['hyperextensions-back-extensions', 'hyperextensions-with-no-hyperextension-bench'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lower_back_ext' },

  // 6. Chest — Clavicular head (upper_chest)
  { approvedName: 'Incline Smith press', muscle: 'chest', region: 'upper_chest', rank: 1, catalogIds: ['incline-bench-press-smith-machine'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'incline_press' },
  { approvedName: 'Incline dumbbell press', muscle: 'chest', region: 'upper_chest', rank: 2, catalogIds: ['incline-dumbbell-press'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'incline_press' },
  { approvedName: 'Incline barbell press', muscle: 'chest', region: 'upper_chest', rank: 3, catalogIds: ['barbell-incline-bench-press-medium-grip'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'incline_press' },
  { approvedName: 'Low-to-high cable fly', muscle: 'chest', region: 'upper_chest', rank: 4, catalogIds: ['low-to-high-cable-fly', 'low-cable-crossover'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'chest_fly_upper' },
  { approvedName: 'Iso-lateral high press', muscle: 'chest', region: 'upper_chest', rank: 5, catalogIds: [], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'incline_press', unresolvedReason: 'No Iso-lateral high press in catalog.' },

  // 6. Chest — Sternocostal head (mid_chest / lower_chest)
  { approvedName: 'Machine chest fly', muscle: 'chest', region: 'mid_chest', rank: 1, catalogIds: ['chest-fly-machine', 'butterfly'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'chest_fly_mid' },
  { approvedName: 'Cable chest press', muscle: 'chest', region: 'mid_chest', rank: 2, catalogIds: ['cable-chest-press'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'flat_press' },
  { approvedName: 'High-to-low cable fly', muscle: 'chest', region: 'mid_chest', rank: 3, catalogIds: ['cable-crossover'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'chest_fly_mid' },
  { approvedName: 'Dumbbell bench press', muscle: 'chest', region: 'mid_chest', rank: 4, catalogIds: ['dumbbell-bench-press'], minExperience: 'beginner', stimulusToFatigue: 'moderate', overlapGroup: 'flat_press' },
  { approvedName: 'Barbell bench press', muscle: 'chest', region: 'mid_chest', rank: 5, catalogIds: ['barbell-bench-press-medium-grip'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'flat_press' },

  // 7. Shoulders — Front delts
  { approvedName: 'Shoulder press machine', muscle: 'shoulders', region: 'front_delt', rank: 1, catalogIds: ['leverage-shoulder-press', 'machine-shoulder-military-press'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'overhead_press' },
  { approvedName: 'Dumbbell shoulder press', muscle: 'shoulders', region: 'front_delt', rank: 2, catalogIds: ['dumbbell-shoulder-press'], minExperience: 'beginner', stimulusToFatigue: 'moderate', overlapGroup: 'overhead_press' },
  { approvedName: 'OSP', muscle: 'shoulders', region: 'front_delt', rank: 3, catalogIds: [], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'overhead_press', unresolvedReason: 'Ambiguous abbreviation "OSP"; omitted until exact exercise identity is confirmed.' },

  // 7. Shoulders — Lateral delts
  { approvedName: 'Cable lateral raise', muscle: 'shoulders', region: 'side_delt', rank: 1, catalogIds: ['lateral-raise-cable', 'cable-seated-lateral-raise'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lateral_raise' },
  { approvedName: 'Machine lateral raise', muscle: 'shoulders', region: 'side_delt', rank: 2, catalogIds: ['lateral-raise-machine'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lateral_raise' },
  { approvedName: 'Dumbbell lateral raise', muscle: 'shoulders', region: 'side_delt', rank: 3, catalogIds: ['side-lateral-raise'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'lateral_raise' },

  // 7. Shoulders — Rear delts
  { approvedName: 'Reverse pec deck', muscle: 'shoulders', region: 'rear_delt', rank: 1, catalogIds: ['reverse-machine-flyes'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'rear_delt_fly' },
  { approvedName: 'High-to-low shoulder adduction', muscle: 'shoulders', region: 'rear_delt', rank: 2, catalogIds: ['cable-rear-delt-fly'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'rear_delt_cable' },
  { approvedName: 'Bent dumbbell rear-delt fly', muscle: 'shoulders', region: 'rear_delt', rank: 3, catalogIds: ['seated-bent-over-rear-delt-raise', 'reverse-flyes'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'rear_delt_fly' },

  // 8. Biceps — Long head
  { approvedName: 'Bayesian cable curl', muscle: 'biceps', region: 'long_head', rank: 1, catalogIds: [], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_long', unresolvedReason: 'No Bayesian cable curl in catalog.' },
  { approvedName: 'Incline dumbbell curl', muscle: 'biceps', region: 'long_head', rank: 2, catalogIds: ['incline-dumbbell-curl'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_long' },

  // 8. Biceps — Short head
  { approvedName: 'Preacher curl', muscle: 'biceps', region: 'short_head', rank: 1, catalogIds: ['machine-preacher-curls', 'preacher-curl', 'cable-preacher-curl'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_preacher' },
  { approvedName: 'Cable curl', muscle: 'biceps', region: 'short_head', rank: 2, catalogIds: ['high-cable-curls', 'overhead-cable-curl'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_cable' },
  { approvedName: 'Dumbbell curl', muscle: 'biceps', region: 'short_head', rank: 3, catalogIds: ['dumbbell-bicep-curl'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_free' },
  { approvedName: 'Barbell curl', muscle: 'biceps', region: 'short_head', rank: 4, catalogIds: ['barbell-curl'], minExperience: 'beginner', stimulusToFatigue: 'moderate', overlapGroup: 'biceps_free' },
  { approvedName: 'Concentration curl', muscle: 'biceps', region: 'short_head', rank: 5, catalogIds: ['concentration-curls'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_conc' },

  // 8. Biceps — Brachialis
  { approvedName: 'Dumbbell hammer curl', muscle: 'biceps', region: 'brachialis', rank: 1, catalogIds: ['hammer-curls'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_hammer' },
  { approvedName: 'Cable hammer curl', muscle: 'biceps', region: 'brachialis', rank: 2, catalogIds: ['cable-hammer-curls-rope-attachment'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'biceps_hammer' },

  // 9. Triceps — Long head
  { approvedName: 'Overhead cable extension', muscle: 'triceps', region: 'long_head_triceps', rank: 1, catalogIds: ['cable-rope-overhead-triceps-extension'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'triceps_overhead' },
  { approvedName: 'Single-arm extension', muscle: 'triceps', region: 'long_head_triceps', rank: 2, catalogIds: ['cable-one-arm-tricep-extension', 'dumbbell-one-arm-triceps-extension'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'triceps_single' },
  { approvedName: 'Katana extension', muscle: 'triceps', region: 'long_head_triceps', rank: 3, catalogIds: [], minExperience: 'intermediate', stimulusToFatigue: 'high', overlapGroup: 'triceps_overhead', unresolvedReason: 'No Katana extension in catalog.' },
  { approvedName: 'Skull crusher', muscle: 'triceps', region: 'long_head_triceps', rank: 4, catalogIds: ['lying-triceps-press', 'decline-close-grip-bench-to-skull-crusher'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'triceps_skull' },

  // 9. Triceps — Lateral & medial heads
  { approvedName: 'Pushdown', muscle: 'triceps', region: 'lateral_head', rank: 1, catalogIds: ['triceps-pushdown', 'triceps-pushdown-rope-attachment'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'triceps_pushdown' },
  { approvedName: 'JM press', muscle: 'triceps', region: 'lateral_head', rank: 2, catalogIds: ['jm-press'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'triceps_press' },
  { approvedName: 'Close-grip bench press', muscle: 'triceps', region: 'lateral_head', rank: 3, catalogIds: ['close-grip-barbell-bench-press'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'triceps_press' },

  // 10. Forearms (wrist flexors / extensors / rotation / brachioradialis)
  { approvedName: 'Dumbbell extension', muscle: 'forearms', region: 'extensors', rank: 1, catalogIds: ['palms-down-dumbbell-wrist-curl-over-a-bench'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'wrist_ext' },
  { approvedName: 'Dumbbell curl', muscle: 'forearms', region: 'flexors', rank: 2, catalogIds: ['palms-up-dumbbell-wrist-curl-over-a-bench'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'wrist_flex' },
  { approvedName: 'Dumbbell wrist rotation', muscle: 'forearms', region: 'flexors', rank: 3, catalogIds: ['dumbbell-lying-pronation', 'dumbbell-lying-supination'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'wrist_rot' },
  { approvedName: 'Hammer curl', muscle: 'forearms', region: 'brachioradialis', rank: 4, catalogIds: ['hammer-curls'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'forearm_hammer' },
  { approvedName: 'Cable curl', muscle: 'forearms', region: 'flexors', rank: 5, catalogIds: ['cable-wrist-curl'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'wrist_flex' },
  { approvedName: 'Cable extension', muscle: 'forearms', region: 'extensors', rank: 6, catalogIds: [], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'wrist_ext', unresolvedReason: 'No cable wrist extension in catalog.' },

  // 11. Glutes
  { approvedName: 'Machine hip drive', muscle: 'glutes', region: 'glute_max', rank: 1, catalogIds: [], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'glute_thrust', unresolvedReason: 'No Machine hip drive in catalog.' },
  { approvedName: 'Hip thrust', muscle: 'glutes', region: 'glute_max', rank: 2, catalogIds: ['barbell-hip-thrust'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'glute_thrust' },

  // 12. Quads
  { approvedName: 'Leg press', muscle: 'quads', region: 'overall_quads', rank: 1, catalogIds: ['leg-press'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'quad_compound' },
  { approvedName: 'Leg extension', muscle: 'quads', region: 'rectus_femoris', rank: 2, catalogIds: ['leg-extensions'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'quad_iso' },
  { approvedName: 'Squat', muscle: 'quads', region: 'overall_quads', rank: 3, catalogIds: ['barbell-full-squat', 'smith-machine-squat', 'hack-squat'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'quad_compound' },
  { approvedName: 'Bulgarian split squat', muscle: 'quads', region: 'vastus_medialis', rank: 4, catalogIds: ['bulgarian-split-squat'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'quad_unilateral' },
  { approvedName: 'Lunges', muscle: 'quads', region: 'overall_quads', rank: 5, catalogIds: ['dumbbell-lunges', 'barbell-walking-lunge'], minExperience: 'beginner', stimulusToFatigue: 'moderate', overlapGroup: 'quad_unilateral' },

  // 13. Hamstrings
  { approvedName: 'Seated leg curl', muscle: 'hamstrings', region: 'knee_flexion', rank: 1, catalogIds: ['seated-leg-curl'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'ham_curl' },
  { approvedName: 'Romanian deadlift', muscle: 'hamstrings', region: 'hip_hinge', rank: 2, catalogIds: ['romanian-deadlift', 'stiff-legged-dumbbell-deadlift'], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'ham_hinge' },
  { approvedName: 'Lying leg curl', muscle: 'hamstrings', region: 'knee_flexion', rank: 3, catalogIds: ['lying-leg-curls'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'ham_curl' },

  // 14. Hip Adductors
  { approvedName: 'Machine hip adductor', muscle: 'adductors', region: 'inner_thigh', rank: 1, catalogIds: ['thigh-adductor'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'adductor_iso' },
  { approvedName: 'Sumo squat', muscle: 'adductors', region: 'inner_thigh', rank: 2, catalogIds: [], minExperience: 'intermediate', stimulusToFatigue: 'moderate', overlapGroup: 'adductor_comp', unresolvedReason: 'No Sumo squat in catalog.' },

  // 15. Hip Abductors
  { approvedName: 'Machine hip abductor', muscle: 'abductors', region: 'outer_hip', rank: 1, catalogIds: ['thigh-abductor'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'abductor_iso' },

  // 16. Calves
  { approvedName: 'Smith calf raise', muscle: 'calves', region: 'gastrocnemius', rank: 1, catalogIds: ['smith-machine-calf-raise'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'calf_straight' },
  { approvedName: 'Machine calf raise', muscle: 'calves', region: 'gastrocnemius', rank: 2, catalogIds: ['standing-calf-raises'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'calf_straight' },
  { approvedName: 'Seated calf raise', muscle: 'calves', region: 'soleus', rank: 3, catalogIds: ['seated-calf-raise'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'calf_seated' },
  { approvedName: 'Donkey calf raise', muscle: 'calves', region: 'gastrocnemius', rank: 4, catalogIds: ['donkey-calf-raises'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'calf_straight' },
  { approvedName: 'Leg press machine calf raise', muscle: 'calves', region: 'gastrocnemius', rank: 5, catalogIds: ['calf-press-on-the-leg-press-machine'], minExperience: 'beginner', stimulusToFatigue: 'high', overlapGroup: 'calf_straight' },
  { approvedName: 'Pendulum squat calf raise', muscle: 'calves', region: 'gastrocnemius', rank: 6, catalogIds: [], minExperience: 'intermediate', stimulusToFatigue: 'high', overlapGroup: 'calf_straight', unresolvedReason: 'No Pendulum squat calf raise in catalog.' },
];

export const UNRESOLVED_LIBRARY_MAPPINGS = CURATED_SPECIALIZATION_LIBRARY.filter(
  (e) => e.catalogIds.length === 0,
).map((e) => ({
  approvedName: e.approvedName,
  muscle: e.muscle,
  region: e.region,
  reason: e.unresolvedReason ?? 'No matching catalog ID',
}));

const EXP_ORDER: Record<ExperienceLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

export function isExperienceAllowed(
  required: ExperienceLevel,
  userLevel: ExperienceLevel,
): boolean {
  return EXP_ORDER[userLevel] >= EXP_ORDER[required];
}

export function isEquipmentCompatible(
  exerciseEquipment: EquipmentSlug[],
  available: Set<string>,
): boolean {
  if (available.size === 0) return true;
  if (exerciseEquipment.includes('bodyweight')) return true;
  return exerciseEquipment.some((eq) => available.has(eq));
}
