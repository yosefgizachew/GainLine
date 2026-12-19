import type { EquipmentSlug, Mechanic } from '#lib/exercises/types';
import type {
  AutoregulationDecision,
  AutoregulationOptions,
  LoadProgressionInput,
  LoadSuggestion,
  MuscleFeedbackInput,
} from './types';

export function defaultRepRangeForMechanic(mechanic: Mechanic): [number, number] {
  return mechanic === 'compound' ? [6, 10] : [10, 15];
}

export function defaultIncrementForEquipment(equipment: EquipmentSlug[]): number {
  if (equipment.includes('dumbbell') || equipment.includes('kettlebell')) return 2;
  if (equipment.includes('bodyweight') || equipment.includes('resistance-band')) return 0;
  return 2.5;
}

export function roundToIncrement(weightKg: number, incrementKg: number): number {
  if (incrementKg <= 0) return Number(Math.max(0, weightKg).toFixed(2));
  return Number((Math.round(weightKg / incrementKg) * incrementKg).toFixed(2));
}

/**
 * Evaluates post-session feedback + automatic performance signals for a muscle.
 * - 2+ degrading signals or missed reps on 2+ exercises -> reduce volume / early deload.
 * - Stalled performance or moderate fatigue -> hold volume.
 * - Good recovery + positive/stable progression -> add 1 set (capped at MRV unless specialization).
 * - Specialization mode above MRV applies stricter deload triggers and emits a fatigue warning.
 */
export function evaluateMuscleAutoregulation(
  input: MuscleFeedbackInput,
  options: AutoregulationOptions = {},
): AutoregulationDecision {
  const isSpecOverMrv = Boolean(
    options.isSpecializationTarget &&
      options.mrv !== undefined &&
      options.currentWeeklySets !== undefined &&
      options.currentWeeklySets > options.mrv,
  );

  let degradingSignals = 0;

  if (input.jointPain >= 4) degradingSignals += 2;
  else if (input.jointPain >= 3) degradingSignals += 1;

  if (input.soreness >= 4) degradingSignals += 1;
  if (input.pump <= 2) degradingSignals += 1;
  if (input.repDelta < 0 || input.loadDeltaKg < 0) degradingSignals += 1;
  if (input.rirDrift <= -1.5) degradingSignals += 1;

  const overMrvWarning = isSpecOverMrv
    ? `${input.muscle} is above MRV (${options.currentWeeklySets}/${options.mrv} sets) in specialization mode — monitor joint stress closely.`
    : undefined;

  const deloadThreshold = isSpecOverMrv ? 2 : 3;
  if (input.missedExercises >= 2 || input.jointPain >= 4 || degradingSignals >= deloadThreshold) {
    return {
      muscle: input.muscle,
      action: 'early_deload',
      setDelta: -2,
      reason: `${input.muscle}: multiple recovery/performance signals degraded (${input.missedExercises} missed exercises, joint pain ${input.jointPain}/5). Schedule an early deload or cut volume ~50%.`,
      overMrvWarning,
    };
  }

  if (degradingSignals >= 2 || input.missedExercises === 1) {
    return {
      muscle: input.muscle,
      action: 'reduce_set',
      setDelta: -1,
      reason: `${input.muscle}: fatigue/performance dip detected; pulling back 1 set to restore recovery.`,
      overMrvWarning,
    };
  }

  const stalled = input.repDelta === 0 && input.loadDeltaKg === 0 && input.soreness >= 3;
  if (stalled || isSpecOverMrv) {
    return {
      muscle: input.muscle,
      action: 'hold',
      setDelta: 0,
      reason: isSpecOverMrv
        ? `${input.muscle}: already above MRV; holding volume rather than pushing further.`
        : `${input.muscle}: performance held steady with moderate soreness; holding current volume.`,
      overMrvWarning,
    };
  }

  if (
    !options.isSpecializationTarget &&
    options.mrv !== undefined &&
    options.currentWeeklySets !== undefined &&
    options.currentWeeklySets >= options.mrv
  ) {
    return {
      muscle: input.muscle,
      action: 'hold',
      setDelta: 0,
      reason: `${input.muscle}: at MRV ceiling (${options.mrv} sets); holding volume.`,
    };
  }

  return {
    muscle: input.muscle,
    action: 'add_set',
    setDelta: 1,
    reason: `${input.muscle}: recovering well and progressing; adding +1 set next week.`,
  };
}

/**
 * Double progression inside a rep range with RIR targets and equipment-aware rounding.
 */
export function suggestNextLoad(input: LoadProgressionInput): LoadSuggestion {
  const [minReps, maxReps] = input.repRange;
  const inc = input.incrementKg ?? defaultIncrementForEquipment(input.equipment ?? []);
  const hitTop = input.lastReps >= maxReps;
  const rirOk = input.actualRir >= input.targetRir - 0.5;

  if (hitTop && rirOk) {
    const nextWeightKg =
      inc > 0 ? roundToIncrement(input.lastWeightKg + inc, inc) : input.lastWeightKg;
    return {
      nextWeightKg,
      nextTargetReps: inc > 0 ? minReps : maxReps + 1,
      rationale:
        inc > 0
          ? `Hit ${input.lastReps} reps at ${input.actualRir} RIR — increase load by +${inc} kg and reset to ${minReps} reps.`
          : `Hit ${input.lastReps} reps — aim for ${maxReps + 1} reps next session.`,
    };
  }

  if (input.actualRir < input.targetRir - 1.5 || input.lastReps < minReps) {
    const nextWeightKg =
      inc > 0
        ? Math.max(0, roundToIncrement(input.lastWeightKg - inc, inc))
        : input.lastWeightKg;
    return {
      nextWeightKg,
      nextTargetReps: minReps,
      rationale: `Set was harder than target RIR (${input.actualRir} vs ${input.targetRir}) — trim load by ${inc} kg to stay in range.`,
    };
  }

  return {
    nextWeightKg: inc > 0 ? roundToIncrement(input.lastWeightKg, inc) : input.lastWeightKg,
    nextTargetReps: Math.min(maxReps, input.lastReps + 1),
    rationale: `Keep ${input.lastWeightKg} kg and aim for ${Math.min(maxReps, input.lastReps + 1)} reps at ~${input.targetRir} RIR.`,
  };
}
