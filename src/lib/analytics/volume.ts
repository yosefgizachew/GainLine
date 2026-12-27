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
 * Documented Effective-Set & Evidence-Based Regional Attribution Model:
 * - Warm-up sets (`set_type === 'warm-up'`) are excluded from direct & effective set counts.
 * - Working, drop, and failure sets contribute:
 *   - Primary muscle (`exercise.primary_muscle`): +1.0 direct set, +1.0 effective set.
 *   - Secondary muscles (`exercise.secondary_muscles`): +0.0 direct sets, +0.5 effective sets each.
 * - Partial reps (`partial_reps > 0`) never count as full reps or full sets.
 * - Regional emphasis is strictly separate from direct/effective set totals:
 *   - Uses weighted contributions summing to 1.0 across active subdivisions so exercises
 *     never falsely assign 0% to co-active heads without anatomical basis.
 *   - Accounts for exercise mechanics, joint angle, grip/attachment, and muscle length via
 *     structured metadata (`region_emphasis`, `mechanic`, `equipment`, `variant`, `cues`,
 *     `instructions`, and `CURATED_SPECIALIZATION_LIBRARY`).
 *   - When regional emphasis is uncertain for a multi-region muscle, distributes evenly
 *     across the relevant subdivisions rather than inventing precision.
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

function normalizeWeights(weights: Record<string, number>): Record<string, number> {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  if (total <= 0) return {};
  const out: Record<string, number> = {};
  for (const [k, w] of entries) {
    out[k] = Number((w / total).toFixed(4));
  }
  return out;
}

/**
 * Evidence-based weighted regional distribution (summing to 1.0) for `exercise.primary_muscle`.
 * Accounts for exercise metadata (`region_emphasis`, `mechanic`, `variant`, `equipment`, `cues`,
 * `instructions`, `CURATED_SPECIALIZATION_LIBRARY`), joint position, grip, and muscle length.
 * Never assigns 0 to co-active heads without strong mechanical evidence.
 */
export function resolveExerciseRegionalWeights(
  exercise: ExerciseRecord,
): Record<string, number> | null {
  const muscle = exercise.primary_muscle;
  if (!VALID_REGIONS_BY_MUSCLE.has(muscle)) return null;

  // Single-overall-region muscles map 100% to their overall category
  if (muscle === 'glutes') return { overall_glutes: 1 };
  if (muscle === 'quads') return { overall_quads: 1 };
  if (muscle === 'hamstrings') return { overall_hamstrings: 1 };
  if (muscle === 'calves') return { overall_calves: 1 };
  if (muscle === 'neck') return { overall_neck: 1 };
  if (muscle === 'adductors') return { inner_thigh: 1 };
  if (muscle === 'abductors') return { outer_hip: 1 };

  const metaText = [
    exercise.name,
    exercise.movement ?? '',
    exercise.variant ?? '',
    ...(exercise.cues ?? []),
    ...(exercise.instructions ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const curated = CURATED_REGION_BY_EX_ID.get(`${muscle}:${exercise.id}`);
  const rawEmphasis = normalizeToAnalyticsRegion(
    muscle,
    curated ?? exercise.region_emphasis?.trim() ?? '',
  );

  if (muscle === 'chest') {
    if (
      rawEmphasis === 'upper_chest' ||
      metaText.includes('incline') ||
      metaText.includes('low-to-high') ||
      metaText.includes('low cable') ||
      metaText.includes('clavicular')
    ) {
      return { upper_chest: 0.65, mid_chest: 0.3, lower_chest: 0.05 };
    }
    if (
      rawEmphasis === 'lower_chest' ||
      metaText.includes('decline') ||
      metaText.includes('high-to-low') ||
      metaText.includes('dip') ||
      metaText.includes('costal')
    ) {
      return { lower_chest: 0.55, mid_chest: 0.4, upper_chest: 0.05 };
    }
    // Flat presses & horizontal flys train sternocostal predominantly with clavicular & costal co-activation
    return { mid_chest: 0.65, upper_chest: 0.2, lower_chest: 0.15 };
  }

  if (muscle === 'shoulders') {
    if (
      rawEmphasis === 'rear_delt' ||
      metaText.includes('rear') ||
      metaText.includes('face pull') ||
      metaText.includes('reverse') ||
      metaText.includes('external rotation')
    ) {
      return { rear_delt: 0.75, side_delt: 0.2, front_delt: 0.05 };
    }
    if (
      rawEmphasis === 'front_delt' ||
      metaText.includes('front raise') ||
      metaText.includes('shoulder press') ||
      metaText.includes('military press') ||
      metaText.includes('overhead press') ||
      metaText.includes('arnold') ||
      metaText.includes('push press') ||
      metaText.includes('landmine')
    ) {
      return exercise.mechanic === 'isolation'
        ? { front_delt: 0.8, side_delt: 0.15, rear_delt: 0.05 }
        : { front_delt: 0.65, side_delt: 0.25, rear_delt: 0.1 };
    }
    if (
      metaText.includes('lateral') ||
      metaText.includes('side raise') ||
      metaText.includes('upright')
    ) {
      return { side_delt: 0.75, front_delt: 0.15, rear_delt: 0.1 };
    }
    // Uncertain shoulder emphasis -> balanced distribution
    return normalizeWeights({ front_delt: 1, side_delt: 1, rear_delt: 1 });
  }

  if (muscle === 'biceps') {
    if (metaText.includes('hammer') || metaText.includes('neutral grip') || metaText.includes('reverse') || metaText.includes('zottman')) {
      return { brachialis: 0.55, long_head: 0.25, short_head: 0.2 };
    }
    if (
      rawEmphasis === 'long_head' ||
      metaText.includes('behind the back') ||
      metaText.includes('behind-the-back') ||
      metaText.includes('bayesian') ||
      metaText.includes('incline') ||
      metaText.includes('drag') ||
      metaText.includes('shoulder extension')
    ) {
      // Shoulder behind torso places long head at longer muscle length while short head & brachialis assist
      return { long_head: 0.6, short_head: 0.3, brachialis: 0.1 };
    }
    if (
      metaText.includes('preacher') ||
      metaText.includes('concentration') ||
      metaText.includes('spider') ||
      metaText.includes('high cable') ||
      metaText.includes('overhead cable')
    ) {
      // Shoulder flexed forward shifts bias toward short head while long head & brachialis still contribute
      return { short_head: 0.6, long_head: 0.25, brachialis: 0.15 };
    }
    // Standard supinated curls (barbell/DB/cable): both heads co-active without strong bias
    return { long_head: 0.45, short_head: 0.45, brachialis: 0.1 };
  }

  if (muscle === 'triceps') {
    if (
      rawEmphasis === 'long_head_triceps' ||
      metaText.includes('overhead') ||
      metaText.includes('katana') ||
      metaText.includes('skull') ||
      metaText.includes('lying triceps') ||
      metaText.includes('french press') ||
      metaText.includes('one-arm') ||
      metaText.includes('single-arm')
    ) {
      // Overhead / shoulder-flexed elbow extension lengthens long head while lateral & medial remain active
      return { long_head_triceps: 0.65, lateral_medial_head: 0.35 };
    }
    if (
      metaText.includes('pushdown') ||
      metaText.includes('jm press') ||
      metaText.includes('close-grip') ||
      metaText.includes('dip') ||
      metaText.includes('kickback') ||
      metaText.includes('reverse-grip')
    ) {
      return { lateral_medial_head: 0.7, long_head_triceps: 0.3 };
    }
    return { long_head_triceps: 0.5, lateral_medial_head: 0.5 };
  }

  if (muscle === 'back') {
    if (rawEmphasis === 'traps' || metaText.includes('shrug') || metaText.includes('y raise')) {
      return { traps: 0.75, upper_back: 0.25 };
    }
    if (
      rawEmphasis === 'lower_back' ||
      metaText.includes('hyperextension') ||
      metaText.includes('back extension') ||
      metaText.includes('good morning')
    ) {
      return { lower_back: 0.85, upper_back: 0.15 };
    }
    if (
      rawEmphasis === 'lats' ||
      metaText.includes('pulldown') ||
      metaText.includes('pull-up') ||
      metaText.includes('chin-up') ||
      metaText.includes('pullover') ||
      metaText.includes('close-grip') ||
      metaText.includes('v-grip')
    ) {
      return { lats: 0.7, upper_back: 0.25, traps: 0.05 };
    }
    if (rawEmphasis === 'upper_back' || metaText.includes('row') || metaText.includes('face pull')) {
      return { upper_back: 0.55, lats: 0.3, traps: 0.15 };
    }
    return normalizeWeights({ upper_back: 1, lats: 1, lower_back: 0.5, traps: 0.5 });
  }

  if (rawEmphasis) {
    return { [rawEmphasis]: 1 };
  }
  return null;
}

/**
 * Returns the primary emphasized region key (highest weighted contribution) for an exercise,
 * or `null` when no supported regional attribution exists.
 */
export function resolveExerciseRegion(exercise: ExerciseRecord): string | null {
  const weights = resolveExerciseRegionalWeights(exercise);
  if (!weights) return null;
  let bestKey: string | null = null;
  let bestWeight = -1;
  for (const [k, w] of Object.entries(weights)) {
    if (w > bestWeight) {
      bestWeight = w;
      bestKey = k;
    }
  }
  return bestKey;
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

      const weights = resolveExerciseRegionalWeights(ex);
      if (weights) {
        for (const [region, w] of Object.entries(weights)) {
          const regAcc = prim.regions.get(region) ?? {
            directSets: 0,
            effectiveSets: 0,
            volumeKg: 0,
          };
          regAcc.directSets += w;
          regAcc.effectiveSets += w;
          regAcc.volumeKg += setVolume * w;
          prim.regions.set(region, regAcc);
        }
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
            directSets: Number(r.directSets.toFixed(2)),
            effectiveSets: Number(r.effectiveSets.toFixed(2)),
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
