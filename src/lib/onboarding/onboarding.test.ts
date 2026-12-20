import { describe, expect, it } from 'vitest';
import {
  calculateOnboardingTdee,
  calculateStyleMacros,
  computeAgeFromBirthday,
  createDefaultOnboardingDraft,
  estimateGoalDateIso,
  evaluateOnboardingSafety,
} from './plan';

describe('onboarding plan helpers', () => {
  it('averages male and female BMR when sex is prefer_not_to_say', () => {
    const male = calculateOnboardingTdee('male', 75, 175, 28, 'moderate');
    const female = calculateOnboardingTdee('female', 75, 175, 28, 'moderate');
    const avg = calculateOnboardingTdee('prefer_not_to_say', 75, 175, 28, 'moderate');
    expect(avg).toBeGreaterThanOrEqual(female);
    expect(avg).toBeLessThanOrEqual(male);
  });

  it('prevents weight-loss calorie deficits for users under 18 and flags under 13', () => {
    const today = new Date('2026-12-20T00:00:00Z');
    const teen = evaluateOnboardingSafety(
      { birthday: '2010-05-01', mainGoal: 'lose_fat', weightKg: 65, weeklyRateKg: 0.5 },
      today,
    );
    expect(teen.age).toBe(16);
    expect(teen.isMinor).toBe(true);
    expect(teen.tooYoung).toBe(false);
    expect(teen.effectiveGoal).toBe('maintain');
    expect(teen.effectiveWeeklyRateKg).toBe(0);
    expect(teen.minorSafetyNote).toBeTruthy();

    const child = evaluateOnboardingSafety(
      { birthday: '2016-01-01', mainGoal: 'maintain', weightKg: 40, weeklyRateKg: 0 },
      today,
    );
    expect(child.tooYoung).toBe(true);
  });

  it('warns when weekly loss exceeds 1% of body weight', () => {
    const check = evaluateOnboardingSafety(
      { birthday: '1996-01-01', mainGoal: 'lose_fat', weightKg: 70, weeklyRateKg: 1.0 },
      new Date('2026-12-20T00:00:00Z'),
    );
    expect(check.aggressiveLossWarning).toBeTruthy();
  });

  it('adjusts macros for low_carb and high_protein preferences and estimates goal date', () => {
    const draft = createDefaultOnboardingDraft();
    const lowCarb = calculateStyleMacros(2200, draft.weightKg, 'lose', 'low_carb', 'high');
    const balanced = calculateStyleMacros(2200, draft.weightKg, 'lose', 'balanced', 'moderate');
    expect(lowCarb.fatG).toBeGreaterThan(balanced.fatG);
    expect(lowCarb.proteinG).toBeGreaterThanOrEqual(balanced.proteinG);

    const eta = estimateGoalDateIso(80, 75, -0.5, new Date('2026-01-01T00:00:00Z'));
    expect(eta).toBe('2026-03-12');
    expect(computeAgeFromBirthday('1996-12-21', new Date('2026-12-20T00:00:00Z'))).toBe(29);
  });
});
