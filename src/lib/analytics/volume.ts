import {
  type ExerciseRecord,
  MUSCLE_GROUPS,
  type MuscleSlug,
  type WorkoutRecord,
  type WorkoutSetRecord,
} from '#lib/exercises/types';
import { CURATED_SPECIALIZATION_LIBRARY } from '#lib/training/curatedLibrary';
import type { SpecializationPlan, WeeklyTargets } from '#lib/training/index';
import type { MuscleVolumeMetric, RegionVolumeMetric } from './types';

/**
 * Documented Effective-Set Calculation Model:
 * - Warm-up sets (`set_type === 'warm-up'`) are excluded from direct & effective set counts.
 * - Working, drop, and failure sets contribute:
 *   - Primary muscle (`exercise.primary_muscle`): +1.0 direct set, +1.0 effective set.
 *   - Secondary muscles (`exercise.secondary_muscles`): +0.0 direct sets, +0.5 effective sets each.
 * - Partial reps (`partial_reps > 0`) never count as full reps or full sets.
 * - Regional attribution is only computed when exercise-targeting metadata (catalog `region_emphasis`
 *   or unambiguous curated regional mapping) supports a valid anatomical subdivision for `primary_muscle`.
 */
export const INDIRECT_SET_COEFFICIENT = 0.5;

const VALID_REGIONS_BY_MUSCLE = new Map<MuscleSlug, Set<string>>(
  MUSCLE_GROUPS.map((m) => [m.slug, new Set(m.regions)]),
);

const MUSCLE_LABEL_BY_SLUG = new Map<MuscleSlug, string>(
  MUSCLE_GROUPS.map((m) => [m.slug, m.name]),
);

const REGION_DISPLAY_LABELS: Record<string, string> = {
  upper_chest: 'Upper / Clavicular',
  mid_chest: 'Middle / Sternal',
  lower_chest: 'Lower / Costal',
  lats: 'Latissimus Dorsi',
  upper_back: 'Upper Back',
  mid_back: 'Middle Back',
  traps: 'Trapezius (General)',
  upper_traps: 'Upper Traps',
  mid_traps: 'Middle Traps',
  lower_traps: 'Lower Traps',
  lower_back: 'Lower Back',
  teres_major: 'Teres Major',
  front_delt: 'Anterior Delt',
  side_delt: 'Lateral Delt',
  rear_delt: 'Posterior Delt',
  long_head: 'Long Head',
  short_head: 'Short Head',
  brachialis: 'Brachialis',
  long_head_triceps: 'Long Head',
  lateral_head: 'Lateral Head',
  medial_head: 'Medial Head',
  flexors: 'Wrist Flexors',
  extensors: 'Wrist Extensors',
  brachioradialis: 'Brachioradialis',
  pronators: 'Pronators',
  supinators: 'Supinators',
  overall_quads: 'General Quads',
  rectus_femoris: 'Rectus Femoris',
  vastus_lateralis: 'Vastus Lateralis',
  vastus_medialis: 'Vastus Medialis',
  vastus_intermedius: 'Vastus Intermedius',
  hip_hinge: 'Hip Hinge (Proximal)',
  knee_flexion: 'Knee Flexion (Distal)',
  biceps_femoris: 'Biceps Femoris',
  semitendinosus: 'Semitendinosus',
  semimembranosus: 'Semimembranosus',
  glute_max: 'Gluteus Maximus',
  glute_med: 'Gluteus Medius',
  glute_min: 'Gluteus Minimus',
  gastrocnemius: 'Gastrocnemius',
  soleus: 'Soleus',
  abs: 'Rectus Abdominis',
  obliques: 'Obliques',
  transverse_abdominis: 'Transverse Abdominis',
  spinal_erectors: 'Spinal Erectors',
  inner_thigh: 'Hip Adductors',
  outer_hip: 'Hip Abductors',
  flexion: 'Neck Flexion',
  extension: 'Neck Extension',
};

const CURATED_REGION_BY_EX_ID = (() => {
  const byMuscleAndEx = new Map<string, Set<string>>();
  for (const entry of CURATED_SPECIALIZATION_LIBRARY) {
    for (const cid of entry.catalogIds) {
      let region = entry.region;
      if (cid === 'dumbbell-lying-pronation') region = 'pronators';
      else if (cid === 'dumbbell-lying-supination') region = 'supinators';
      const key = `${entry.muscle}:${cid}`;
      if (!byMuscleAndEx.has(key)) byMuscleAndEx.set(key, new Set());
      byMuscleAndEx.get(key)!.add(region);
    }
  }
  const unique = new Map<string, string>();
  for (const [key, regions] of byMuscleAndEx.entries()) {
    if (regions.size === 1) {
      unique.set(key, [...regions][0]);
    }
  }
  return unique;
})();

export function formatRegionLabel(region: string): string {
  if (REGION_DISPLAY_LABELS[region]) return REGION_DISPLAY_LABELS[region];
  return region
    .split('_')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

export function resolveExerciseRegion(exercise: ExerciseRecord): string | null {
  const validRegions = VALID_REGIONS_BY_MUSCLE.get(exercise.primary_muscle);
  if (!validRegions) return null;

  const curatedRegion = CURATED_REGION_BY_EX_ID.get(`${exercise.primary_muscle}:${exercise.id}`);
  if (curatedRegion && validRegions.has(curatedRegion)) {
    return curatedRegion;
  }

  const name = exercise.name.toLowerCase();
  if (exercise.primary_muscle === 'shoulders') {
    if (name.includes('rear') || name.includes('face pull') || name.includes('reverse')) {
      return 'rear_delt';
    }
    if (
      name.includes('front') ||
      name.includes('shoulder press') ||
      name.includes('military press') ||
      name.includes('overhead press') ||
      name.includes('arnold') ||
      name.includes('push press') ||
      name.includes('landmine')
    ) {
      return 'front_delt';
    }
    if (name.includes('lateral') || name.includes('side raise') || name.includes('upright')) {
      return 'side_delt';
    }
  } else if (exercise.primary_muscle === 'biceps') {
    if (name.includes('hammer') || name.includes('reverse') || name.includes('zottman')) {
      return 'brachialis';
    }
    if (name.includes('incline') || name.includes('drag') || name.includes('bayesian')) {
      return 'long_head';
    }
    if (name.includes('preacher') || name.includes('concentration') || name.includes('spider')) {
      return 'short_head';
    }
  } else if (exercise.primary_muscle === 'triceps') {
    if (
      name.includes('overhead') ||
      name.includes('katana') ||
      name.includes('skull') ||
      name.includes('lying triceps') ||
      name.includes('french press') ||
      name.includes('one-arm') ||
      name.includes('single-arm')
    ) {
      return 'long_head_triceps';
    }
    if (name.includes('reverse-grip') || name.includes('underhand') || name.includes('medial')) {
      return 'medial_head';
    }
    if (
      name.includes('pushdown') ||
      name.includes('jm press') ||
      name.includes('close-grip') ||
      name.includes('dip') ||
      name.includes('kickback')
    ) {
      return 'lateral_head';
    }
  } else if (exercise.primary_muscle === 'glutes') {
    if (name.includes('minimus')) return 'glute_min';
    if (
      name.includes('abduct') ||
      name.includes('clamshell') ||
      name.includes('monster walk') ||
      name.includes('band walk') ||
      name.includes('fire hydrant') ||
      name.includes('side-lying')
    ) {
      return 'glute_med';
    }
    if (
      name.includes('hip thrust') ||
      name.includes('glute bridge') ||
      name.includes('kickback') ||
      name.includes('pull-through') ||
      name.includes('deadlift')
    ) {
      return 'glute_max';
    }
  }

  const raw = exercise.region_emphasis?.trim();
  if (raw && raw !== 'general' && validRegions.has(raw)) {
    return raw;
  }
  return null;
}

export function isWorkingSet(set: WorkoutSetRecord): boolean {
  if (set.deleted_at) return false;
  if (set.set_type === 'warm-up') return false;
  return set.reps > 0 || set.weight_kg > 0;
}

export function computeMuscleVolumeBreakdown(
  workouts: WorkoutRecord[],
  sets: WorkoutSetRecord[],
  exById: Map<string, ExerciseRecord>,
  weeklyTargets: WeeklyTargets | null,
  activeBlock: SpecializationPlan | null,
  weeksInPeriod: number,
  targetMuscleFilter?: Set<MuscleSlug>,
): MuscleVolumeMetric[] {
  const workoutDateById = new Map<string, string>();
  for (const w of workouts) {
    if (!w.deleted_at && w.completed_at) {
      workoutDateById.set(w.id, w.started_at.slice(0, 10));
    }
  }

  interface Acc {
    directSets: number;
    indirectSets: number;
    volumeKg: number;
    sessionDates: Set<string>;
    regions: Map<string, { directSets: number; effectiveSets: number; volumeKg: number }>;
  }

  const accByMuscle = new Map<MuscleSlug, Acc>();
  const ensureAcc = (m: MuscleSlug): Acc => {
    let a = accByMuscle.get(m);
    if (!a) {
      a = {
        directSets: 0,
        indirectSets: 0,
        volumeKg: 0,
        sessionDates: new Set<string>(),
        regions: new Map(),
      };
      accByMuscle.set(m, a);
    }
    return a;
  };

  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const ex = exById.get(s.exercise_id);
    if (!ex) continue;

    const dateIso =
      workoutDateById.get(s.workout_id) ??
      s.completed_at?.slice(0, 10) ??
      s.updated_at.slice(0, 10);
    // Partial reps never inflate full-rep volume or set counts
    const setVolume = s.weight_kg > 0 && s.reps > 0 ? s.weight_kg * s.reps : 0;

    // Primary muscle -> +1 direct, +1 effective
    if (!targetMuscleFilter || targetMuscleFilter.has(ex.primary_muscle)) {
      const prim = ensureAcc(ex.primary_muscle);
      prim.directSets += 1;
      prim.volumeKg += setVolume;
      prim.sessionDates.add(dateIso);

      // Regional attribution only when exercise targeting data supports it
      const region = resolveExerciseRegion(ex);
      if (region) {
        const regAcc = prim.regions.get(region) ?? {
          directSets: 0,
          effectiveSets: 0,
          volumeKg: 0,
        };
        regAcc.directSets += 1;
        regAcc.effectiveSets += 1;
        regAcc.volumeKg += setVolume;
        prim.regions.set(region, regAcc);
      }
    }

    // Secondary muscles -> +0.5 effective (indirect), 0 direct
    const seenSecondary = new Set<MuscleSlug>();
    for (const sec of ex.secondary_muscles ?? []) {
      if (sec === ex.primary_muscle || seenSecondary.has(sec)) continue;
      seenSecondary.add(sec);
      if (targetMuscleFilter && !targetMuscleFilter.has(sec)) continue;
      const secAcc = ensureAcc(sec);
      secAcc.indirectSets += INDIRECT_SET_COEFFICIENT;
      secAcc.sessionDates.add(dateIso);
    }
  }

  const periodFactor = Math.max(1, weeksInPeriod);
  const blockWeekTargetByMuscle = activeBlock?.weeks[0]?.weeklySetsByMuscle ?? {};

  const out: MuscleVolumeMetric[] = [];
  for (const meta of MUSCLE_GROUPS) {
    if (targetMuscleFilter && !targetMuscleFilter.has(meta.slug)) continue;
    const acc = accByMuscle.get(meta.slug);
    const directSets = acc?.directSets ?? 0;
    const indirectSets = Number((acc?.indirectSets ?? 0).toFixed(1));
    const effectiveSets = Number((directSets + indirectSets).toFixed(1));
    const frequency = acc?.sessionDates.size ?? 0;
    const volumeKg = Math.round(acc?.volumeKg ?? 0);

    const regions: RegionVolumeMetric[] = acc
      ? [...acc.regions.entries()]
          .map(([region, r]) => ({
            region,
            label: formatRegionLabel(region),
            directSets: r.directSets,
            effectiveSets: Number(r.effectiveSets.toFixed(1)),
            volumeKg: Math.round(r.volumeKg),
          }))
          .sort((a, b) => b.directSets - a.directSets)
      : [];

    const blockTarget = blockWeekTargetByMuscle[meta.slug];
    const weeklyDirectTarget = blockTarget ?? weeklyTargets?.muscleSetTargets?.[meta.slug] ?? null;
    const targetDirectSets =
      weeklyDirectTarget !== null ? Math.round(weeklyDirectTarget * periodFactor) : null;
    // Effective target accounts for direct target; kept equal to targetDirectSets unless specialized
    const targetEffectiveSets = targetDirectSets;
    const targetFrequency =
      weeklyTargets && weeklyDirectTarget && weeklyDirectTarget > 0
        ? Math.min(weeklyTargets.workoutsPerWeek, Math.max(1, Math.round(periodFactor * 2)))
        : null;

    out.push({
      muscle: meta.slug,
      label: MUSCLE_LABEL_BY_SLUG.get(meta.slug) ?? meta.name,
      directSets,
      indirectSets,
      effectiveSets,
      frequency,
      volumeKg,
      targetDirectSets,
      targetEffectiveSets,
      targetFrequency,
      regions,
    });
  }

  return out;
}
