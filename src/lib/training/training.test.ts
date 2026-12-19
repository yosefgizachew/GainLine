import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '#lib/exercises/index';
import {
  evaluateMuscleAutoregulation,
  generateSpecializationBlock,
  getDefaultLandmarks,
  personalizeLandmark,
  suggestNextLoad,
} from './index';

describe('Volume landmarks & personalization', () => {
  it('scales defaults by experience level and personalizes MRV', () => {
    const beg = getDefaultLandmarks('beginner');
    const adv = getDefaultLandmarks('advanced');
    expect(beg.chest.mrv).toBeLessThan(adv.chest.mrv);

    const updated = personalizeLandmark(beg.chest, 20);
    expect(updated.mrv).toBeGreaterThan(beg.chest.mrv);
  });
});

describe('Autoregulation & double progression', () => {
  it('progresses well-recovered muscles and holds/reduces/deloads stalled or overreached ones', () => {
    const progressing = evaluateMuscleAutoregulation({
      muscle: 'chest',
      soreness: 2,
      pump: 4,
      jointPain: 1,
      repDelta: 1,
      loadDeltaKg: 2.5,
      missedExercises: 0,
      rirDrift: 0,
    });
    expect(progressing.action).toBe('add_set');

    const stalled = evaluateMuscleAutoregulation({
      muscle: 'chest',
      soreness: 3,
      pump: 3,
      jointPain: 1,
      repDelta: 0,
      loadDeltaKg: 0,
      missedExercises: 0,
      rirDrift: 0,
    });
    expect(stalled.action).toBe('hold');

    const overreached = evaluateMuscleAutoregulation({
      muscle: 'shoulders',
      soreness: 5,
      pump: 1,
      jointPain: 4,
      repDelta: -2,
      loadDeltaKg: 0,
      missedExercises: 2,
      rirDrift: -2,
    });
    expect(overreached.action).toBe('early_deload');
  });

  it('suggests weight increase on top-of-range double progression and trims when overshooting RPE/RIR', () => {
    const up = suggestNextLoad({
      lastWeightKg: 80,
      lastReps: 10,
      repRange: [8, 10],
      targetRir: 2,
      actualRir: 2,
      incrementKg: 2.5,
    });
    expect(up.nextWeightKg).toBe(82.5);
    expect(up.nextTargetReps).toBe(8);

    const down = suggestNextLoad({
      lastWeightKg: 80,
      lastReps: 6,
      repRange: [8, 10],
      targetRir: 2,
      actualRir: 0,
    });
    expect(down.nextWeightKg).toBe(77.5);
  });
});

describe('Specialization block generator', () => {
  it('places target muscle & priority compound first, ramps sets, caps at MRV, and ends with deload', () => {
    const landmarks = getDefaultLandmarks('intermediate');
    const plan = generateSpecializationBlock({
      targetMuscle: 'chest',
      regionEmphasis: 'upper_chest',
      blockWeeks: 5,
      targetDaysPerWeek: 4,
      exercisesPerSession: 2,
      sessionsPerDay: 1,
      availableEquipment: ['barbell', 'dumbbell', 'cable', 'smith-machine', 'bench'],
      currentWeeklyVolume: { chest: 10 },
      otherMuscleFrequency: 2,
      daysAvailable: 5,
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });

    expect(plan.weeks).toHaveLength(5);
    // Week 1 starts lower than week 2
    const w1Chest = plan.weeks[0].weeklySetsByMuscle.chest ?? 0;
    const w2Chest = plan.weeks[1].weeklySetsByMuscle.chest ?? 0;
    expect(w1Chest).toBeLessThanOrEqual(w2Chest);

    // Every non-deload week capped at MRV
    for (const wk of plan.weeks) {
      expect(wk.weeklySetsByMuscle.chest ?? 0).toBeLessThanOrEqual(landmarks.chest.mrv);
      for (const s of wk.sessions) {
        if (s.exercises.some((e) => e.isTargetMuscle)) {
          // Target muscle trained first
          expect(s.exercises[0].isTargetMuscle).toBe(true);
        }
      }
    }

    // Final week is mandatory deload with higher RIR and reduced volume
    const lastWeek = plan.weeks[plan.weeks.length - 1];
    expect(lastWeek.isDeload).toBe(true);
    expect(lastWeek.targetRir).toBe(4);
    expect(lastWeek.weeklySetsByMuscle.chest ?? 0).toBeLessThan(w2Chest);
  });

  it('warns when uncapped volume exceeds MRV or recovery signals degrade', () => {
    const landmarks = getDefaultLandmarks('beginner'); // chest MRV ~17
    const plan = generateSpecializationBlock({
      targetMuscle: 'chest',
      blockWeeks: 4,
      targetDaysPerWeek: 5,
      exercisesPerSession: 3,
      sessionsPerDay: 1,
      availableEquipment: [],
      currentWeeklyVolume: {},
      otherMuscleFrequency: 2,
      daysAvailable: 5,
      landmarks,
      catalog: BUILTIN_EXERCISES,
      recentFeedback: [
        {
          muscle: 'chest',
          soreness: 4,
          pump: 2,
          jointPain: 4,
          repDelta: -1,
          loadDeltaKg: 0,
          missedExercises: 2,
          rirDrift: -2,
        },
      ],
    });

    expect(plan.warnings.length).toBeGreaterThanOrEqual(2);
    expect(plan.alternatives.length).toBeGreaterThanOrEqual(2);
  });
});
