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
 * - Regional attribution uses the exact Analytics regional taxonomy and only attributes sets
 *   when exercise-targeting metadata supports the region (never fabricated across subdivisions).
 */
export const INDIRECT_SET_COEFFICIENT = 0.5;

export const ANALYTICS_REGIONS_BY_MUSCLE: Record<MuscleSlug, string[]> = {
  chest: ['upper_chest', 'mid_chest', 'lower_chest'],
  back: ['upper_back', 'lats', 'lower_back', 'traps'],
  shoulders: ['front_delt', 'side_delt', 'rear_delt'],
  biceps: ['long_head', 'short_head', 'brachialis'],
  triceps: ['long_head_triceps', 'lateral_medial_head'],
  forearms: ['flexors', 'extensors', 'brachioradialis', 'pronators', 'supinators'],
  quads: ['overall_quads'],
  hamstrings: ['overall_hamstrings'],
  glutes: ['overall_glutes'],
  calves: ['overall_calves'],
  abs: ['abs', 'obliques', 'transverse_abdominis', 'spinal_erectors'],
  adductors: ['inner_thigh'],
  abductors: ['outer_hip'],
  neck: ['overall_neck'],
};

const VALID_REGIONS_BY_MUSCLE = new Map<MuscleSlug, Set<string>>(
  Object.entries(ANALYTICS_REGIONS_BY_MUSCLE).map(([m, regs]) => [m as MuscleSlug, new Set(regs)]),
);

const MUSCLE_LABEL_BY_SLUG = new Map<MuscleSlug, string>(
  MUSCLE_GROUPS.map((m) => [m.slug, m.name]),
);

const REGION_DISPLAY_LABELS: Record<string, string> = {
  upper_chest: 'Upper / Clavicular',
  mid_chest: 'Middle / Sternal',
  lower_chest: 'Lower / Costal',
  upper_back: 'Upper Back',
  lats: 'Lats',
  lower_back: 'Lower Back',
  traps: 'Overall Traps',
  front_delt: 'Front Delt',
  side_delt: 'Lateral Delt',
  rear_delt: 'Rear Delt',
  long_head: 'Long Head',
  short_head: 'Short Head',
  brachialis: 'Brachialis',
  long_head_triceps: 'Long Head',
  lateral_medial_head: 'Lateral & Medial Heads',
  flexors: 'Wrist Flexors',
  extensors: 'Wrist Extensors',
  brachioradialis: 'Brachioradialis',
  pronators: 'Pronators',
  supinators: 'Supinators',
  overall_quads: 'Overall Quads',
  overall_hamstrings: 'Overall Hamstrings',
  overall_glutes: 'Overall Glutes',
  overall_calves: 'Overall Calves',
  abs: 'Rectus Abdominis',
  obliques: 'Obliques',
  transverse_abdominis: 'Transverse Abdominis',
  spinal_erectors: 'Spinal Erectors',
  inner_thigh: 'Hip Adductors',
  outer_hip: 'Hip Abductors',
  overall_neck: 'Overall Neck',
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

export function getAnalyticsRegionsForMuscle(muscle: MuscleSlug): string[] {
  return ANALYTICS_REGIONS_BY_MUSCLE[muscle] ?? [];
}

export function formatRegionLabel(region: string): string {
  if (REGION_DISPLAY_LABELS[region]) return REGION_DISPLAY_LABELS[region];
  return region
    .split('_')
    .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function normalizeToAnalyticsRegion(muscle: MuscleSlug, rawRegion: string): string | null {
  if (!rawRegion || rawRegion === 'general') return null;

  if (muscle === 'back') {
    if (rawRegion === 'upper_traps' || rawRegion === 'mid_traps' || rawRegion === 'lower_traps' || rawRegion === 'traps') {
      return 'traps';
    }
    if (rawRegion === 'mid_back' || rawRegion === 'upper_back' || rawRegion === 'teres_major') {
      return 'upper_back';
    }
    if (rawRegion === 'lats' || rawRegion === 'lower_back') return rawRegion;
    return null;
  }
  if (muscle === 'triceps') {
    if (rawRegion === 'long_head_triceps') return 'long_head_triceps';
    if (rawRegion === 'lateral_head' || rawRegion === 'medial_head' || rawRegion === 'lateral_medial_head') {
      return 'lateral_medial_head';
    }
    return null;
  }
  if (muscle === 'glutes') return 'overall_glutes';
  if (muscle === 'quads') return 'overall_quads';
  if (muscle === 'hamstrings') return 'overall_hamstrings';
  if (muscle === 'calves') return 'overall_calves';
  if (muscle === 'neck') return 'overall_neck';

  const valid = VALID_REGIONS_BY_MUSCLE.get(muscle);
  return valid?.has(rawRegion) ? rawRegion : null;
}

export function resolveExerciseRegion(exercise: ExerciseRecord): string | null {
  const muscle = exercise.primary_muscle;
  if (!VALID_REGIONS_BY_MUSCLE.has(muscle)) return null;

  // Single-overall-region muscles map directly when primary_muscle matches
  if (muscle === 'glutes') return 'overall_glutes';
  if (muscle === 'quads') return 'overall_quads';
  if (muscle === 'hamstrings') return 'overall_hamstrings';
  if (muscle === 'calves') return 'overall_calves';
  if (muscle === 'neck') return 'overall_neck';

  const curated = CURATED_REGION_BY_EX_ID.get(`${muscle}:${exercise.id}`);
  if (curated) {
    const mapped = normalizeToAnalyticsRegion(muscle, curated);
    if (mapped) return mapped;
  }

  const name = exercise.name.toLowerCase();
  if (muscle === 'shoulders') {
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
  } else if (muscle === 'biceps') {
    if (name.includes('hammer') || name.includes('reverse') || name.includes('zottman')) {
      return 'brachialis';
    }
    if (
      name.includes('behind the back') ||
      name.includes('behind-the-back') ||
      name.includes('bayesian') ||
      name.includes('incline') ||
      name.includes('drag')
    ) {
      return 'long_head';
    }
    if (name.includes('preacher') || name.includes('concentration') || name.includes('spider')) {
      return 'short_head';
    }
  } else if (muscle === 'triceps') {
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
    if (
      name.includes('pushdown') ||
      name.includes('jm press') ||
      name.includes('close-grip') ||
      name.includes('dip') ||
      name.includes('kickback') ||
      name.includes('reverse-grip') ||
      name.includes('underhand') ||
      name.includes('medial')
    ) {
      return 'lateral_medial_head';
    }
  } else if (muscle === 'back') {
    if (name.includes('shrug') || name.includes('y raise')) return 'traps';
    if (name.includes('hyperextension') || name.includes('back extension') || name.includes('good morning')) {
      return 'lower_back';
    }
    if (name.includes('pulldown') || name.includes('pull-up') || name.includes('chin-up') || name.includes('pullover')) {
      return 'lats';
    }
  }

  const raw = exercise.region_emphasis?.trim();
  if (raw) {
    return normalizeToAnalyticsRegion(muscle, raw);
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

      // Single-overall-region muscles attribute indirect effective sets cleanly without fabrication
      const secRegions = ANALYTICS_REGIONS_BY_MUSCLE[sec];
      if (secRegions && secRegions.length === 1) {
        const onlyReg = secRegions[0];
        const regAcc = secAcc.regions.get(onlyReg) ?? {
          directSets: 0,
          effectiveSets: 0,
          volumeKg: 0,
        };
        regAcc.effectiveSets += INDIRECT_SET_COEFFICIENT;
        secAcc.regions.set(onlyReg, regAcc);
      }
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
          .sort((a, b) => b.effectiveSets - a.effectiveSets)
      : [];

    const blockTarget = blockWeekTargetByMuscle[meta.slug];
    const weeklyDirectTarget =
      blockTarget ?? weeklyTargets?.muscleSetTargets?.[meta.slug] ?? null;
    const targetDirectSets =
      weeklyDirectTarget !== null ? Math.round(weeklyDirectTarget * periodFactor) : null;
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
