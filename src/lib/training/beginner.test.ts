import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '../exercises/catalog';
import { generateBeginnerPlan } from './beginner';

describe('generateBeginnerPlan', () => {
  const catalog = BUILTIN_EXERCISES;

  it('builds a 3-day Full Body plan for full gym with all key movement patterns and no same-day duplicates', () => {
    const plan = generateBeginnerPlan(catalog, {
      experience: 'never_trained',
      goal: 'build_muscle',
      daysPerWeek: 3,
      sessionMinutes: 60,
      equipmentProfile: 'full_gym',
    });

    expect(plan.usedDaysPerWeek).toBe(3);
    expect(plan.days).toHaveLength(3);
    expect(plan.overFourDaysWarning).toBeNull();
    for (const day of plan.days) {
      const patterns = new Set(day.exercises.map((e) => e.pattern));
      expect(patterns.has('squat')).toBe(true);
      expect(patterns.has('hinge')).toBe(true);
      expect(patterns.has('horizontal_push')).toBe(true);
      expect(patterns.has('horizontal_pull')).toBe(true);
      expect(patterns.has('vertical_push')).toBe(true);
      expect(patterns.has('vertical_pull')).toBe(true);
      expect(patterns.has('core')).toBe(true);

      const ids = day.exercises.map((e) => e.exercise.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(day.exercises[0].targetRir).toBe(3);
    }
  });

  it('builds a 4-day Upper/Lower plan for dumbbells only', () => {
    const plan = generateBeginnerPlan(catalog, {
      experience: 'under_1_year',
      goal: 'general_fitness',
      daysPerWeek: 4,
      sessionMinutes: 45,
      equipmentProfile: 'dumbbells_only',
    });

    expect(plan.usedDaysPerWeek).toBe(4);
    expect(plan.days).toHaveLength(4);
    const allowed = new Set(['dumbbell', 'bodyweight', 'bench', 'other']);
    for (const day of plan.days) {
      for (const slot of day.exercises) {
        expect(slot.exercise.equipment.every((eq) => allowed.has(eq))).toBe(true);
      }
    }
  });

  it('builds a 3-day bodyweight & bands plan', () => {
    const plan = generateBeginnerPlan(catalog, {
      experience: 'never_trained',
      goal: 'lose_fat',
      daysPerWeek: 3,
      sessionMinutes: 45,
      equipmentProfile: 'bands_bodyweight',
    });

    expect(plan.days).toHaveLength(3);
    const allowed = new Set(['resistance-band', 'bodyweight', 'pull-up-bar', 'bench', 'other']);
    for (const day of plan.days) {
      expect(day.exercises.length).toBeGreaterThanOrEqual(4);
      for (const slot of day.exercises) {
        expect(slot.exercise.equipment.every((eq) => allowed.has(eq))).toBe(true);
      }
    }
  });

  it('respects lower_back injury by avoiding deadlifts and bent-over rows', () => {
    const plan = generateBeginnerPlan(catalog, {
      experience: 'never_trained',
      goal: 'general_fitness',
      daysPerWeek: 3,
      sessionMinutes: 60,
      equipmentProfile: 'full_gym',
      injuries: ['lower_back'],
    });

    for (const day of plan.days) {
      for (const slot of day.exercises) {
        const lower = slot.exercise.name.toLowerCase();
        expect(lower).not.toContain('deadlift');
        expect(lower).not.toContain('bent-over row');
        expect(lower).not.toContain('bent over row');
      }
    }
  });

  it('recommends 4 days when 5+ days selected unless allowOverFourDays is true', () => {
    const capped = generateBeginnerPlan(catalog, {
      experience: 'never_trained',
      goal: 'build_muscle',
      daysPerWeek: 6,
      sessionMinutes: 45,
      equipmentProfile: 'full_gym',
    });
    expect(capped.usedDaysPerWeek).toBe(4);
    expect(capped.overFourDaysWarning).toBeTruthy();

    const overridden = generateBeginnerPlan(catalog, {
      experience: 'never_trained',
      goal: 'build_muscle',
      daysPerWeek: 5,
      allowOverFourDays: true,
      sessionMinutes: 45,
      equipmentProfile: 'full_gym',
    });
    expect(overridden.usedDaysPerWeek).toBe(5);
  });
});
