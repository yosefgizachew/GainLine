import type {
  AutoregulationDecision,
  LoadProgressionInput,
  LoadSuggestion,
  MuscleFeedbackInput,
} from './types';

/**
 * Evaluates post-session feedback + automatic performance signals for a muscle.
 * - 2+ degrading signals or missed reps on 2+ exercises -> reduce volume / early deload.
 * - Stalled performance or moderate fatigue -> hold volume.
 * - Good recovery + positive/stable progression -> add 1 set (up to MRV).
 */
export function evaluateMuscleAutoregulation(input: MuscleFeedbackInput): AutoregulationDecision {
  let degradingSignals = 0;

  if (input.jointPain >= 4) degradingSignals += 2;
  else if (input.jointPain >= 3) degradingSignals += 1;

  if (input.soreness >= 4) degradingSignals += 1;
  if (input.pump <= 2) degradingSignals += 1;
  if (input.repDelta < 0 || input.loadDeltaKg < 0) degradingSignals += 1;
  if (input.rirDrift <= -1.5) degradingSignals += 1;

  if (input.missedExercises >= 2 || degradingSignals >= 3) {
    return {
      muscle: input.muscle,
      action: 'early_deload',
      setDelta: -2,
      reason: `${input.muscle}: multiple recovery/performance signals degraded (${input.missedExercises} missed exercises, joint pain ${input.jointPain}/5). Schedule an early deload or cut volume ~50%.`,
    };
  }

  if (degradingSignals >= 2 || input.missedExercises === 1) {
    return {
      muscle: input.muscle,
      action: 'reduce_set',
      setDelta: -1,
      reason: `${input.muscle}: fatigue/performance dip detected; pulling back 1 set to restore recovery.`,
    };
  }

  const stalled = input.repDelta === 0 && input.loadDeltaKg === 0 && input.soreness >= 3;
  if (stalled) {
    return {
      muscle: input.muscle,
      action: 'hold',
      setDelta: 0,
      reason: `${input.muscle}: performance held steady with moderate soreness; holding current volume.`,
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
 * Double progression inside a rep range with RIR targets.
 */
export function suggestNextLoad(input: LoadProgressionInput): LoadSuggestion {
  const [minReps, maxReps] = input.repRange;
  const inc = input.incrementKg ?? 2.5;
  const hitTop = input.lastReps >= maxReps;
  const rirOk = input.actualRir >= input.targetRir - 0.5;

  if (hitTop && rirOk) {
    const nextWeightKg = Number((input.lastWeightKg + inc).toFixed(2));
    return {
      nextWeightKg,
      nextTargetReps: minReps,
      rationale: `Hit ${input.lastReps} reps at ${input.actualRir} RIR — increase load by +${inc} kg and reset to ${minReps} reps.`,
    };
  }

  if (input.actualRir < input.targetRir - 1.5 || input.lastReps < minReps) {
    const nextWeightKg = Math.max(0, Number((input.lastWeightKg - inc).toFixed(2)));
    return {
      nextWeightKg,
      nextTargetReps: minReps,
      rationale: `Set was harder than target RIR (${input.actualRir} vs ${input.targetRir}) — trim load by ${inc} kg to stay in range.`,
    };
  }

  return {
    nextWeightKg: input.lastWeightKg,
    nextTargetReps: Math.min(maxReps, input.lastReps + 1),
    rationale: `Keep ${input.lastWeightKg} kg and aim for ${Math.min(maxReps, input.lastReps + 1)} reps at ~${input.targetRir} RIR.`,
  };
}
