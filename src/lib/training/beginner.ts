import type { EquipmentSlug, ExerciseRecord, MuscleSlug } from '../exercises/types';

export type BeginnerExperience = 'never_trained' | 'under_1_year' | '1_to_3_years' | '3_plus_years';
export type BeginnerGoal = 'general_fitness' | 'build_muscle' | 'get_stronger' | 'lose_fat';
export type BeginnerEquipmentProfile = 'full_gym' | 'dumbbells_only' | 'bands_bodyweight';

export interface BeginnerPlanInput {
  experience: BeginnerExperience;
  goal: BeginnerGoal;
  daysPerWeek: number; // 2..6
  allowOverFourDays?: boolean;
  sessionMinutes: 30 | 45 | 60 | 75;
  equipmentProfile: BeginnerEquipmentProfile;
  customEquipment?: EquipmentSlug[];
  avoidedExercises?: string[]; // exercise IDs or slugs
  injuries?: string[]; // e.g. ['lower_back', 'knee', 'shoulder']
  focusMuscles?: MuscleSlug[];
}

export type MovementPattern =
  | 'squat'
  | 'hinge'
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'core'
  | 'arms_calves';

export interface BeginnerExerciseSlot {
  pattern: MovementPattern;
  exercise: ExerciseRecord;
  sets: number;
  repMin: number;
  repMax: number;
  targetRir: number;
  restSeconds: number;
  firstSessionNote: string;
}

export interface BeginnerDayPlan {
  dayIndex: number; // 0-based within training days
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string; // e.g., "Full Body A", "Upper A"
  exercises: BeginnerExerciseSlot[];
  estimatedMinutes: number;
}

export interface BeginnerPlanResult {
  splitName: string;
  recommendedDaysPerWeek: number;
  usedDaysPerWeek: number;
  overFourDaysWarning: string | null;
  deloadFrequencyWeeks: number;
  safetyNote: string;
  days: BeginnerDayPlan[];
  weeklyHardSetsByMuscle: Record<string, number>;
}

const INJURY_RULES: Record<string, { keywords: string[]; muscles?: MuscleSlug[] }> = {
  lower_back: { keywords: ['deadlift', 'good morning', 'bent over row', 'bent-over row', 'barbell row'] },
  knee: { keywords: ['squat', 'lunge', 'split squat', 'leg extension', 'hack squat'] },
  shoulder: { keywords: ['overhead press', 'behind the neck', 'upright row', 'dip'] },
  elbow: { keywords: ['skullcrusher', 'preacher', 'triceps extension'] },
  wrist: { keywords: ['barbell curl', 'push-up', 'front squat'] },
};

const EQUIPMENT_PROFILE_MAP: Record<BeginnerEquipmentProfile, EquipmentSlug[]> = {
  full_gym: [
    'barbell',
    'ez-bar',
    'trap-bar',
    'dumbbell',
    'kettlebell',
    'cable',
    'selectorized-machine',
    'plate-loaded-machine',
    'smith-machine',
    'resistance-band',
    'bodyweight',
    'bench',
    'pull-up-bar',
    'dip-station',
  ],
  dumbbells_only: ['dumbbell', 'bench', 'bodyweight'],
  bands_bodyweight: ['resistance-band', 'bodyweight', 'pull-up-bar'],
};

const DEFAULT_DAY_SLOTS: Record<number, Array<1 | 2 | 3 | 4 | 5 | 6 | 7>> = {
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
};

function matchesEquipment(ex: ExerciseRecord, allowed: Set<EquipmentSlug>): boolean {
  if (!ex.equipment.length) return true;
  return ex.equipment.every((eq) => allowed.has(eq) || eq === 'bench' || eq === 'other');
}

function isBlockedByInjury(ex: ExerciseRecord, injuries: string[], avoidedSet: Set<string>): boolean {
  if (avoidedSet.has(ex.id) || avoidedSet.has(ex.slug)) return true;
  const hay = `${ex.name} ${ex.slug} ${ex.movement ?? ''}`.toLowerCase();
  for (const inj of injuries) {
    const rule = INJURY_RULES[inj.toLowerCase()];
    if (rule && rule.keywords.some((kw) => hay.includes(kw))) {
      return true;
    }
  }
  return false;
}

function matchesPattern(ex: ExerciseRecord, pattern: MovementPattern): boolean {
  const hay = `${ex.name} ${ex.slug} ${ex.movement ?? ''}`.toLowerCase();
  switch (pattern) {
    case 'squat':
      return (
        ex.primary_muscle === 'quads' &&
        (ex.mechanic === 'compound' ||
          hay.includes('squat') ||
          hay.includes('leg press') ||
          hay.includes('lunge') ||
          hay.includes('step-up'))
      );
    case 'hinge':
      return (
        (ex.primary_muscle === 'hamstrings' || ex.primary_muscle === 'glutes') &&
        (hay.includes('deadlift') ||
          hay.includes('rdl') ||
          hay.includes('hip thrust') ||
          hay.includes('glute bridge') ||
          hay.includes('swing') ||
          hay.includes('curl') ||
          hay.includes('back extension'))
      );
    case 'horizontal_push':
      return (
        ex.primary_muscle === 'chest' &&
        (ex.mechanic === 'compound' || hay.includes('press') || hay.includes('push-up') || hay.includes('pushup') || hay.includes('fly'))
      );
    case 'vertical_push':
      return (
        ex.primary_muscle === 'shoulders' &&
        (hay.includes('press') || hay.includes('pike') || hay.includes('lateral raise'))
      );
    case 'horizontal_pull':
      return (
        ex.primary_muscle === 'back' &&
        (hay.includes('row') || hay.includes('face pull') || hay.includes('pull-apart'))
      );
    case 'vertical_pull':
      return (
        ex.primary_muscle === 'back' &&
        (hay.includes('pulldown') || hay.includes('pull-up') || hay.includes('pullup') || hay.includes('chin-up') || hay.includes('lat'))
      );
    case 'core':
      return ex.primary_muscle === 'abs';
    case 'arms_calves':
      return ex.primary_muscle === 'biceps' || ex.primary_muscle === 'triceps' || ex.primary_muscle === 'calves';
  }
}

export function findPatternCandidates(
  catalog: ExerciseRecord[],
  pattern: MovementPattern,
  allowedEquipment: Set<EquipmentSlug>,
  injuries: string[],
  avoidedIds: Set<string>,
  preferredMuscle?: MuscleSlug,
): ExerciseRecord[] {
  const pool = catalog.filter(
    (ex) =>
      matchesEquipment(ex, allowedEquipment) &&
      !isBlockedByInjury(ex, injuries, avoidedIds) &&
      matchesPattern(ex, pattern) &&
      (!preferredMuscle || ex.primary_muscle === preferredMuscle),
  );

  // If preferredMuscle narrowed too much, fall back without preferredMuscle
  const effectivePool =
    pool.length > 0
      ? pool
      : catalog.filter(
          (ex) =>
            matchesEquipment(ex, allowedEquipment) &&
            !isBlockedByInjury(ex, injuries, avoidedIds) &&
            matchesPattern(ex, pattern),
        );

  return effectivePool.sort((a, b) => {
    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
    if (a.mechanic !== b.mechanic && pattern !== 'arms_calves' && pattern !== 'core') {
      return a.mechanic === 'compound' ? -1 : 1;
    }
    return a.popularity_rank - b.popularity_rank;
  });
}

function pickExercise(
  catalog: ExerciseRecord[],
  pattern: MovementPattern,
  allowedEquipment: Set<EquipmentSlug>,
  injuries: string[],
  avoidedIds: Set<string>,
  usedInDay: Set<string>,
  preferAlternateFrom?: Set<string>,
  preferredMuscle?: MuscleSlug,
): ExerciseRecord | null {
  const candidates = findPatternCandidates(
    catalog,
    pattern,
    allowedEquipment,
    injuries,
    avoidedIds,
    preferredMuscle,
  );
  if (!candidates.length) return null;

  // First try one not used today and not in preferAlternateFrom (so Day B differs from Day A)
  const fresh = candidates.find((c) => !usedInDay.has(c.id) && !(preferAlternateFrom?.has(c.id)));
  if (fresh) return fresh;

  // Fallback: any not used today
  const unusedToday = candidates.find((c) => !usedInDay.has(c.id));
  return unusedToday ?? candidates[0];
}

function repRangeFor(pattern: MovementPattern, goal: BeginnerGoal): [number, number] {
  if (pattern === 'core' || pattern === 'arms_calves') return [10, 15];
  if (goal === 'get_stronger') return [6, 10];
  if (goal === 'build_muscle') return [8, 12];
  return [8, 12];
}

function buildSlot(
  pattern: MovementPattern,
  exercise: ExerciseRecord,
  sets: number,
  goal: BeginnerGoal,
  experience: BeginnerExperience,
): BeginnerExerciseSlot {
  const [repMin, repMax] = repRangeFor(pattern, goal);
  const isTrueBeginner = experience === 'never_trained' || experience === 'under_1_year';
  return {
    pattern,
    exercise,
    sets,
    repMin,
    repMax,
    targetRir: isTrueBeginner ? 3 : 2,
    restSeconds: exercise.mechanic === 'compound' ? 120 : 75,
    firstSessionNote: isTrueBeginner
      ? 'Week 1: start light, learn the movement, and stop 3–4 reps before failure.'
      : 'Use a controlled tempo and leave 2–3 reps in reserve.',
  };
}

export function generateBeginnerPlan(
  catalog: ExerciseRecord[],
  input: BeginnerPlanInput,
): BeginnerPlanResult {
  const allowedList =
    input.customEquipment && input.customEquipment.length > 0
      ? input.customEquipment
      : EQUIPMENT_PROFILE_MAP[input.equipmentProfile];
  const allowedEquipment = new Set<EquipmentSlug>(allowedList);
  const injuries = input.injuries ?? [];
  const avoided = new Set<string>(input.avoidedExercises ?? []);

  const requestedDays = Math.max(2, Math.min(6, Math.round(input.daysPerWeek)));
  let overFourDaysWarning: string | null = null;
  let effectiveDays = requestedDays;

  if (requestedDays >= 5) {
    overFourDaysWarning =
      'For beginners, 3–4 training days per week gives better recovery and faster progress than 5–6 days.';
    if (!input.allowOverFourDays) {
      effectiveDays = 4;
    }
  }

  const setsPerCompound = input.sessionMinutes <= 30 ? 2 : input.experience === 'never_trained' ? 2 : 3;
  const setsPerAccessory = input.sessionMinutes <= 30 ? 2 : 2;
  const includeAccessories = input.sessionMinutes >= 45;

  const days: BeginnerDayPlan[] = [];
  const daySlots = DEFAULT_DAY_SLOTS[effectiveDays] ?? DEFAULT_DAY_SLOTS[3];

  if (effectiveDays <= 3) {
    // Full Body A / B (or A / B / A)
    const usedInA = new Set<string>();
    const patterns: MovementPattern[] = [
      'squat',
      'horizontal_push',
      'horizontal_pull',
      'hinge',
      'vertical_push',
      'vertical_pull',
      'core',
    ];
    if (includeAccessories) patterns.push('arms_calves');

    for (let i = 0; i < effectiveDays; i++) {
      const isB = i % 2 === 1;
      const usedToday = new Set<string>();
      const slots: BeginnerExerciseSlot[] = [];
      for (const pat of patterns) {
        if (input.sessionMinutes <= 30 && (pat === 'vertical_push' || pat === 'vertical_pull')) {
          // Keep 30-min sessions tight (5 exercises)
          continue;
        }
        const preferredMuscle =
          pat === 'arms_calves'
            ? isB
              ? 'triceps'
              : 'biceps'
            : undefined;
        const ex = pickExercise(
          catalog,
          pat,
          allowedEquipment,
          injuries,
          avoided,
          usedToday,
          isB ? usedInA : undefined,
          preferredMuscle,
        );
        if (!ex) continue;
        usedToday.add(ex.id);
        if (i === 0) usedInA.add(ex.id);
        const sets = pat === 'core' || pat === 'arms_calves' ? setsPerAccessory : setsPerCompound;
        slots.push(buildSlot(pat, ex, sets, input.goal, input.experience));
      }
      days.push({
        dayIndex: i,
        dayOfWeek: daySlots[i],
        name: `Full Body ${isB ? 'B' : i === 2 ? 'A (2)' : 'A'}`,
        exercises: slots,
        estimatedMinutes: Math.min(input.sessionMinutes, Math.max(25, slots.length * 8)),
      });
    }
  } else {
    // Upper / Lower split (4 days, or 5-6 days if explicitly overridden)
    const usedUpperA = new Set<string>();
    const usedLowerA = new Set<string>();
    const upperPatterns: MovementPattern[] = [
      'horizontal_push',
      'horizontal_pull',
      'vertical_push',
      'vertical_pull',
    ];
    if (includeAccessories) {
      upperPatterns.push('arms_calves', 'arms_calves');
    }
    const lowerPatterns: MovementPattern[] = ['squat', 'hinge', 'squat', 'core'];
    if (includeAccessories) lowerPatterns.push('arms_calves');

    for (let i = 0; i < effectiveDays; i++) {
      const isUpper = i % 2 === 0;
      const isSecondCycle = i >= 2;
      const usedToday = new Set<string>();
      const slots: BeginnerExerciseSlot[] = [];
      const patterns = isUpper ? upperPatterns : lowerPatterns;

      let armIdx = 0;
      for (const pat of patterns) {
        let pref: MuscleSlug | undefined;
        if (pat === 'arms_calves') {
          if (isUpper) {
            pref = armIdx === 0 ? 'biceps' : 'triceps';
            armIdx++;
          } else {
            pref = 'calves';
          }
        }
        const ex = pickExercise(
          catalog,
          pat,
          allowedEquipment,
          injuries,
          avoided,
          usedToday,
          isSecondCycle ? (isUpper ? usedUpperA : usedLowerA) : undefined,
          pref,
        );
        if (!ex) continue;
        usedToday.add(ex.id);
        if (i === 0) usedUpperA.add(ex.id);
        if (i === 1) usedLowerA.add(ex.id);
        const sets = pat === 'core' || pat === 'arms_calves' ? setsPerAccessory : setsPerCompound;
        slots.push(buildSlot(pat, ex, sets, input.goal, input.experience));
      }

      const cycleLetter = i < 2 ? 'A' : i < 4 ? 'B' : 'C';
      days.push({
        dayIndex: i,
        dayOfWeek: daySlots[i],
        name: `${isUpper ? 'Upper' : 'Lower'} ${cycleLetter}`,
        exercises: slots,
        estimatedMinutes: Math.min(input.sessionMinutes, Math.max(30, slots.length * 8)),
      });
    }
  }

  const weeklyHardSetsByMuscle: Record<string, number> = {};
  for (const day of days) {
    for (const slot of day.exercises) {
      const p = slot.exercise.primary_muscle;
      weeklyHardSetsByMuscle[p] = (weeklyHardSetsByMuscle[p] ?? 0) + slot.sets;
      for (const sec of slot.exercise.secondary_muscles) {
        weeklyHardSetsByMuscle[sec] = (weeklyHardSetsByMuscle[sec] ?? 0) + slot.sets * 0.5;
      }
    }
  }

  return {
    splitName: effectiveDays <= 3 ? `Full Body (${effectiveDays}d/wk)` : `Upper / Lower (${effectiveDays}d/wk)`,
    recommendedDaysPerWeek: Math.min(4, requestedDays),
    usedDaysPerWeek: effectiveDays,
    overFourDaysWarning,
    deloadFrequencyWeeks: 7,
    safetyNote:
      'Guidance only, not medical advice. Focus on pain-free technique and add weight gradually when you hit the top of the rep range.',
    days,
    weeklyHardSetsByMuscle,
  };
}

export interface RecommendedSplitDay {
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string;
  allowedMuscles: MuscleSlug[];
}

export interface RecommendedSplitResult {
  splitName: string;
  days: RecommendedSplitDay[];
}

const UPPER_MUSCLES: MuscleSlug[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps'];
const LOWER_MUSCLES: MuscleSlug[] = ['quads', 'hamstrings', 'glutes', 'calves', 'abs'];
const PUSH_MUSCLES: MuscleSlug[] = ['chest', 'shoulders', 'triceps'];
const PULL_MUSCLES: MuscleSlug[] = ['back', 'biceps', 'forearms'];
const FULL_BODY_MUSCLES: MuscleSlug[] = ['chest', 'back', 'shoulders', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps', 'abs'];

/**
 * Automatic routine split recommender:
 * Recommends the split structure and per-day muscle group assignments based on
 * days/week, leaving exercise selection to the user (restricted to `allowedMuscles`).
 */
export function recommendSplitStructure(daysPerWeek: number): RecommendedSplitResult {
  const days = Math.max(2, Math.min(6, Math.round(daysPerWeek)));
  if (days <= 3) {
    const slots: Array<1 | 2 | 3 | 4 | 5 | 6 | 7> = days === 2 ? [1, 4] : [1, 3, 5];
    const labels = days === 2 ? ['Full Body A', 'Full Body B'] : ['Full Body A', 'Full Body B', 'Full Body C'];
    return {
      splitName: `Full Body (${days}d/wk)`,
      days: slots.map((dayOfWeek, i) => ({
        dayOfWeek,
        name: labels[i],
        allowedMuscles: [...FULL_BODY_MUSCLES],
      })),
    };
  }
  if (days === 4) {
    return {
      splitName: 'Upper / Lower (4d/wk)',
      days: [
        { dayOfWeek: 1, name: 'Upper A', allowedMuscles: [...UPPER_MUSCLES] },
        { dayOfWeek: 2, name: 'Lower A', allowedMuscles: [...LOWER_MUSCLES] },
        { dayOfWeek: 4, name: 'Upper B', allowedMuscles: [...UPPER_MUSCLES] },
        { dayOfWeek: 5, name: 'Lower B', allowedMuscles: [...LOWER_MUSCLES] },
      ],
    };
  }
  if (days === 5) {
    return {
      splitName: 'Upper / Lower + Push / Pull / Legs (5d/wk)',
      days: [
        { dayOfWeek: 1, name: 'Upper', allowedMuscles: [...UPPER_MUSCLES] },
        { dayOfWeek: 2, name: 'Lower', allowedMuscles: [...LOWER_MUSCLES] },
        { dayOfWeek: 3, name: 'Push', allowedMuscles: [...PUSH_MUSCLES] },
        { dayOfWeek: 5, name: 'Pull', allowedMuscles: [...PULL_MUSCLES] },
        { dayOfWeek: 6, name: 'Legs', allowedMuscles: [...LOWER_MUSCLES] },
      ],
    };
  }
  return {
    splitName: 'Push / Pull / Legs (6d/wk)',
    days: [
      { dayOfWeek: 1, name: 'Push A', allowedMuscles: [...PUSH_MUSCLES] },
      { dayOfWeek: 2, name: 'Pull A', allowedMuscles: [...PULL_MUSCLES] },
      { dayOfWeek: 3, name: 'Legs A', allowedMuscles: [...LOWER_MUSCLES] },
      { dayOfWeek: 4, name: 'Push B', allowedMuscles: [...PUSH_MUSCLES] },
      { dayOfWeek: 5, name: 'Pull B', allowedMuscles: [...PULL_MUSCLES] },
      { dayOfWeek: 6, name: 'Legs B', allowedMuscles: [...LOWER_MUSCLES] },
    ],
  };
}
