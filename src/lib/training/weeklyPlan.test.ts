import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '#lib/exercises/index';
import { getDefaultLandmarks } from './landmarks';
import { generateSpecializationBlock } from './specialization';
import {
  applyMissedWorkoutPolicy,
  createEmptyWeekPlan,
  fillPlanFromBlock,
  getDefaultWeeklyTargets,
  getNextPlannedSession,
} from './weeklyPlan';

describe('Weekly program & targets (Part D)', () => {
  it('shifts a missed workout to the next rest day when missedPolicy is shift', () => {
    const plan = createEmptyWeekPlan('2026-12-14');
    plan.days[0] = { dayOfWeek: 1, slotType: 'routine', routineId: 'r1', label: 'Push A', status: 'planned' };
    const shifted = applyMissedWorkoutPolicy(plan.days, 1, 'shift');
    expect(shifted[0].status).toBe('missed');
    expect(shifted[0].slotType).toBe('rest');
    expect(shifted[1].slotType).toBe('routine');
    expect(shifted[1].label).toBe('Push A');
    expect(shifted[1].status).toBe('shifted');
  });

  it('fills weekly plan days automatically from an active specialization block', () => {
    const landmarks = getDefaultLandmarks('intermediate');
    const block = generateSpecializationBlock({
      targetMuscle: 'chest',
      blockWeeks: 4,
      targetDaysPerWeek: 3,
      exercisesPerSession: 2,
      sessionsPerDay: 1,
      availableEquipment: ['barbell', 'dumbbell'],
      currentWeeklyVolume: {},
      otherMuscleFrequency: 2,
      daysAvailable: 4,
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });
    const base = createEmptyWeekPlan('2026-12-14');
    const filled = fillPlanFromBlock(base, block, []);
    const assigned = filled.days.filter((d) => d.slotType === 'block_session');
    expect(assigned.length).toBeGreaterThanOrEqual(3);
    expect(getNextPlannedSession(filled, 1)).not.toBeNull();
  });

  it('provides sensible default weekly targets by experience level', () => {
    const beg = getDefaultWeeklyTargets('beginner');
    const adv = getDefaultWeeklyTargets('advanced');
    expect(beg.workoutsPerWeek).toBe(3);
    expect(adv.workoutsPerWeek).toBe(4);
    expect((beg.muscleSetTargets.chest ?? 0)).toBeLessThan(adv.muscleSetTargets.chest ?? 0);
  });
});
