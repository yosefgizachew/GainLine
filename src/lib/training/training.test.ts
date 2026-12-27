import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES, type WorkoutSetRecord } from '#lib/exercises/index';
import {
  countHardSetsByMuscle,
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

describe('Hard-set counting, rounding, and specialization over-MRV safety', () => {
  it('excludes warm-ups and RIR > 4, counts primary = 1 and secondary = 0.5', () => {
    const map = new Map(BUILTIN_EXERCISES.map((e) => [e.id, e]));
    const baseSet: WorkoutSetRecord = {
      id: 's1',
      user_id: 'u1',
      workout_id: 'w1',
      workout_exercise_id: 'we1',
      exercise_id: 'barbell-bench-press-medium-grip',
      set_number: 1,
      weight_kg: 100,
      reps: 8,
      rir: 2,
      rpe: null,
      set_type: 'working',
      notes: '',
      superset_id: null,
      completed_at: '2026-12-18T10:00:00Z',
      updated_at: '2026-12-18T10:00:00Z',
      deleted_at: null,
    };
    const counts = countHardSetsByMuscle(
      [
        baseSet,
        { ...baseSet, id: 's2', set_type: 'warm-up' }, // excluded
        { ...baseSet, id: 's3', rir: 5 }, // too easy (RIR > 4), excluded
        { ...baseSet, id: 's4', rir: null, rpe: 5 }, // RPE < 6, excluded
        { ...baseSet, id: 's5', rir: null, rpe: 8 }, // included
      ],
      map,
    );
    expect(counts.chest).toBe(2);
    expect(counts.triceps).toBe(1);
    expect(counts.shoulders).toBe(1);
  });

  it('rounds load suggestions by equipment (2 kg dumbbell vs 2.5 kg barbell)', () => {
    const db = suggestNextLoad({
      lastWeightKg: 22,
      lastReps: 12,
      repRange: [8, 12],
      targetRir: 2,
      actualRir: 2,
      equipment: ['dumbbell'],
    });
    expect(db.nextWeightKg).toBe(24);
  });

  it('applies stricter early-deload trigger and emits warning when specialization exceeds MRV', () => {
    const res = evaluateMuscleAutoregulation(
      {
        muscle: 'chest',
        soreness: 4,
        pump: 2,
        jointPain: 2,
        repDelta: 0,
        loadDeltaKg: 0,
        missedExercises: 0,
        rirDrift: 0,
      },
      { isSpecializationTarget: true, currentWeeklySets: 24, mrv: 22 },
    );
    expect(res.action).toBe('early_deload');
    expect(res.overMrvWarning).toContain('above MRV');
  });

  it('generates Chest 4w, 5d/wk, 2 sessions/day, 2 exercises/session, 2->3 sets, 2x/wk others except legs, with over-MRV warning & override', () => {
    const landmarks = getDefaultLandmarks('intermediate'); // chest MRV = 22
    const capped = generateSpecializationBlock({
      targetMuscle: 'chest',
      regionEmphasis: 'upper_chest',
      blockWeeks: 4,
      deloadEnabled: true,
      targetDaysPerWeek: 5,
      exercisesPerSession: 2,
      sessionsPerDay: 2,
      startingSetsPerExercise: 2,
      progressionSetsPerExercise: 3,
      allowOverMrvOverride: false,
      availableEquipment: ['barbell', 'dumbbell', 'cable', 'smith-machine', 'bench'],
      currentWeeklyVolume: { chest: 10 },
      otherMuscleFrequency: 2,
      dropMuscles: ['quads', 'hamstrings', 'glutes', 'calves'],
      daysAvailable: 5,
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });

    expect(capped.weeks).toHaveLength(4);
    expect(capped.warnings.some((w) => w.includes('MRV'))).toBe(true);
    expect(capped.weeks[0].sessions.some((s) => s.sessionIndex === 2)).toBe(true);
    expect(capped.weeks[1].weeklySetsByMuscle.chest).toBeLessThanOrEqual(landmarks.chest.mrv);
    expect(capped.weeks[1].weeklySetsByMuscle.quads ?? 0).toBe(0);

    const overridden = generateSpecializationBlock({
      targetMuscle: 'chest',
      blockWeeks: 4,
      targetDaysPerWeek: 5,
      exercisesPerSession: 2,
      sessionsPerDay: 2,
      startingSetsPerExercise: 2,
      progressionSetsPerExercise: 3,
      allowOverMrvOverride: true,
      availableEquipment: ['barbell', 'dumbbell', 'cable', 'smith-machine', 'bench'],
      currentWeeklyVolume: { chest: 10 },
      otherMuscleFrequency: 2,
      dropMuscles: ['quads', 'hamstrings', 'glutes', 'calves'],
      daysAvailable: 5,
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });
    expect(overridden.overMrvOverrideActive).toBe(true);
    expect(overridden.weeks[1].weeklySetsByMuscle.chest).toBe(30);
  });

  it('enforces max 2 priority muscles, applies both regional selections, and covers all remaining muscles', async () => {
    const landmarks = getDefaultLandmarks('intermediate');
    const multi = generateSpecializationBlock({
      targetMuscle: 'chest',
      secondaryMuscle: 'shoulders',
      priorityMuscles: ['chest', 'shoulders', 'biceps'], // 3rd must be ignored (max 2)
      regionEmphasis: 'upper_chest',
      secondaryRegionEmphasis: 'side_delt',
      blockWeeks: 4,
      deloadEnabled: true,
      targetDaysPerWeek: 4,
      exercisesPerSession: 2,
      sessionsPerDay: 1,
      startingSetsPerExercise: 2,
      progressionSetsPerExercise: 3,
      availableEquipment: ['barbell', 'dumbbell', 'cable', 'bench', 'selectorized-machine'],
      currentWeeklyVolume: { chest: 10, shoulders: 8 },
      otherMuscleFrequency: 2,
      dropMuscles: [],
      daysAvailable: 4,
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });

    expect(multi.priorityMuscles).toEqual(['chest', 'shoulders']);
    expect(multi.regionEmphasis).toBe('upper_chest');
    expect(multi.secondaryRegionEmphasis).toBe('side_delt');
    expect(multi.weeks).toHaveLength(4);
    for (const m of ['chest', 'shoulders', 'back', 'quads', 'hamstrings', 'glutes', 'biceps', 'triceps', 'calves'] as const) {
      expect(multi.weeks[1].weeklySetsByMuscle[m]).toBeGreaterThan(0);
    }

    // Only approved catalog IDs from CURATED_SPECIALIZATION_LIBRARY may appear
    const { CURATED_SPECIALIZATION_LIBRARY } = await import('./curatedLibrary');
    const approvedIds = new Set(CURATED_SPECIALIZATION_LIBRARY.flatMap((e) => e.catalogIds));
    for (const wk of multi.weeks) {
      for (const sess of wk.sessions) {
        for (const slot of sess.exercises) {
          expect(approvedIds.has(slot.exerciseId)).toBe(true);
        }
      }
    }
  });

  it('enforces regional emphasis, equipment filters, experience restrictions, non-redundancy, and insufficient-equipment warnings', async () => {
    const { CURATED_SPECIALIZATION_LIBRARY, isExperienceAllowed } = await import('./curatedLibrary');
    const landmarks = getDefaultLandmarks('intermediate');

    // Advanced-only exercise check (Neck bridge)
    const neckBridge = CURATED_SPECIALIZATION_LIBRARY.find((e) => e.approvedName === 'Neck bridge')!;
    expect(neckBridge.minExperience).toBe('advanced');
    expect(isExperienceAllowed(neckBridge.minExperience, 'beginner')).toBe(false);
    expect(isExperienceAllowed(neckBridge.minExperience, 'intermediate')).toBe(false);
    expect(isExperienceAllowed(neckBridge.minExperience, 'advanced')).toBe(true);

    // Regional emphasis: upper_chest selects clavicular-head presses/flys, no duplicate exercise in same session
    const upperChestPlan = generateSpecializationBlock({
      targetMuscle: 'chest',
      regionEmphasis: 'upper_chest',
      blockWeeks: 4,
      targetDaysPerWeek: 3,
      exercisesPerSession: 2,
      sessionsPerDay: 1,
      availableEquipment: ['barbell', 'dumbbell', 'cable', 'smith-machine', 'selectorized-machine', 'bench'],
      currentWeeklyVolume: { chest: 10 },
      otherMuscleFrequency: 2,
      dropMuscles: [],
      daysAvailable: 4,
      experienceLevel: 'intermediate',
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });

    const upperChestIds = new Set(
      CURATED_SPECIALIZATION_LIBRARY.filter((e) => e.muscle === 'chest' && e.region === 'upper_chest').flatMap(
        (e) => e.catalogIds,
      ),
    );
    for (const sess of upperChestPlan.weeks[0].sessions) {
      const targetExIds = sess.exercises.filter((e) => e.isTargetMuscle).map((e) => e.exerciseId);
      for (const id of targetExIds) {
        expect(upperChestIds.has(id)).toBe(true);
      }
      expect(new Set(targetExIds).size).toBe(targetExIds.length);
    }

    // Missing suitable equipment emits clear warning instead of unapproved substitution
    const noEquipPlan = generateSpecializationBlock({
      targetMuscle: 'chest',
      regionEmphasis: 'upper_chest',
      blockWeeks: 4,
      targetDaysPerWeek: 3,
      exercisesPerSession: 2,
      sessionsPerDay: 1,
      availableEquipment: ['foam-roll'],
      currentWeeklyVolume: { chest: 0 },
      otherMuscleFrequency: 2,
      dropMuscles: [],
      daysAvailable: 3,
      experienceLevel: 'beginner',
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });
    expect(noEquipPlan.warnings.some((w) => w.includes('Insufficient equipment coverage'))).toBe(true);
    expect(noEquipPlan.weeks[0].weeklySetsByMuscle.chest).toBe(0);
  });

  it('guarantees full-body scheduled maintenance workouts across all weeks for chest, biceps, back, two-muscle, and 3-6 day plans', async () => {
    const { CURATED_SPECIALIZATION_LIBRARY } = await import('./curatedLibrary');
    const landmarks = getDefaultLandmarks('intermediate');
    const fullGymEquip = ['barbell', 'dumbbell', 'cable', 'smith-machine', 'selectorized-machine', 'bench'] as const;
    const allWholeBodyMuscles = [
      'chest',
      'back',
      'shoulders',
      'biceps',
      'triceps',
      'forearms',
      'neck',
      'quads',
      'hamstrings',
      'glutes',
      'adductors',
      'abductors',
      'calves',
    ] as const;

    const cases = [
      { name: 'Chest specialization (4d)', targetMuscle: 'chest' as const, regionEmphasis: 'upper_chest', daysAvailable: 4, targetDaysPerWeek: 4 },
      { name: 'Biceps specialization (3d)', targetMuscle: 'biceps' as const, regionEmphasis: 'short_head', daysAvailable: 3, targetDaysPerWeek: 3 },
      { name: 'Back specialization (5d)', targetMuscle: 'back' as const, regionEmphasis: 'lats', daysAvailable: 5, targetDaysPerWeek: 4 },
      { name: 'Two-muscle specialization (6d)', targetMuscle: 'chest' as const, secondaryMuscle: 'biceps' as const, regionEmphasis: 'mid_chest', secondaryRegionEmphasis: 'long_head', daysAvailable: 6, targetDaysPerWeek: 4 },
    ];

    const catalogRegionById = new Map<string, Set<string>>();
    for (const entry of CURATED_SPECIALIZATION_LIBRARY) {
      for (const id of entry.catalogIds) {
        if (!catalogRegionById.has(id)) catalogRegionById.set(id, new Set());
        catalogRegionById.get(id)!.add(entry.region);
      }
    }

    for (const tc of cases) {
      const plan = generateSpecializationBlock({
        targetMuscle: tc.targetMuscle,
        secondaryMuscle: tc.secondaryMuscle,
        regionEmphasis: tc.regionEmphasis,
        secondaryRegionEmphasis: tc.secondaryRegionEmphasis,
        blockWeeks: 4,
        deloadEnabled: true,
        targetDaysPerWeek: tc.targetDaysPerWeek,
        exercisesPerSession: 2,
        sessionsPerDay: 1,
        availableEquipment: [...fullGymEquip],
        currentWeeklyVolume: { [tc.targetMuscle]: 10 },
        otherMuscleFrequency: 2,
        dropMuscles: [],
        daysAvailable: tc.daysAvailable,
        experienceLevel: 'intermediate',
        landmarks,
        catalog: BUILTIN_EXERCISES,
      });

      // Every week (including later weeks & deload) must schedule actual workouts & working sets for all 13 muscles
      for (const wk of plan.weeks) {
        const scheduledSetsByMuscle = new Map<string, number>();
        const scheduledExerciseCountByMuscle = new Map<string, number>();
        const scheduledRegions = new Set<string>();

        for (const sess of wk.sessions) {
          for (const slot of sess.exercises) {
            expect(slot.sets).toBeGreaterThan(0);
            scheduledSetsByMuscle.set(slot.muscle, (scheduledSetsByMuscle.get(slot.muscle) ?? 0) + slot.sets);
            scheduledExerciseCountByMuscle.set(
              slot.muscle,
              (scheduledExerciseCountByMuscle.get(slot.muscle) ?? 0) + 1,
            );
            for (const r of catalogRegionById.get(slot.exerciseId) ?? []) {
              scheduledRegions.add(r);
            }
          }
        }

        for (const m of allWholeBodyMuscles) {
          expect(
            scheduledExerciseCountByMuscle.get(m) ?? 0,
            `${tc.name} week ${wk.weekNumber} missing scheduled exercise for ${m}`,
          ).toBeGreaterThan(0);
          expect(
            scheduledSetsByMuscle.get(m) ?? 0,
            `${tc.name} week ${wk.weekNumber} missing scheduled sets for ${m}`,
          ).toBeGreaterThan(0);
        }

        // When shoulders/back are in maintenance (chest or biceps specialization), verify all delt heads, traps, lats/upper back, and lower back are hit
        if (tc.targetMuscle === 'chest' && !tc.secondaryMuscle) {
          expect(scheduledRegions.has('front_delt')).toBe(true);
          expect(scheduledRegions.has('side_delt')).toBe(true);
          expect(scheduledRegions.has('rear_delt')).toBe(true);
          expect(scheduledRegions.has('lower_back')).toBe(true);
          expect(
            scheduledRegions.has('upper_traps') || scheduledRegions.has('mid_traps') || scheduledRegions.has('lower_traps'),
          ).toBe(true);
          expect(scheduledRegions.has('lats') || scheduledRegions.has('upper_back')).toBe(true);
        }
      }
    }

    // Explicit exclusion: only dropped muscles are omitted
    const excludedPlan = generateSpecializationBlock({
      targetMuscle: 'chest',
      regionEmphasis: 'upper_chest',
      blockWeeks: 4,
      targetDaysPerWeek: 3,
      exercisesPerSession: 2,
      sessionsPerDay: 1,
      availableEquipment: [...fullGymEquip],
      currentWeeklyVolume: { chest: 10 },
      otherMuscleFrequency: 2,
      dropMuscles: ['neck', 'adductors'],
      daysAvailable: 3,
      experienceLevel: 'intermediate',
      landmarks,
      catalog: BUILTIN_EXERCISES,
    });
    const wk1Muscles = new Set(excludedPlan.weeks[0].sessions.flatMap((s) => s.exercises.map((e) => e.muscle)));
    expect(wk1Muscles.has('neck')).toBe(false);
    expect(wk1Muscles.has('adductors')).toBe(false);
    expect(wk1Muscles.has('forearms')).toBe(true);
    expect(wk1Muscles.has('abductors')).toBe(true);
  });

  it('recommends automatic split structures with assigned muscle groups for manual exercise population', async () => {
    const { recommendSplitStructure } = await import('./beginner');
    const ppl6 = recommendSplitStructure(6);
    expect(ppl6.days).toHaveLength(6);
    expect(ppl6.days[0].name).toContain('Push');
    expect(ppl6.days[0].allowedMuscles).toEqual(['chest', 'shoulders', 'triceps']);
    expect(ppl6.days[1].allowedMuscles).toEqual(['back', 'biceps', 'forearms']);

    const ul4 = recommendSplitStructure(4);
    expect(ul4.days).toHaveLength(4);
    expect(ul4.days[0].name).toContain('Upper');
    expect(ul4.days[1].name).toContain('Lower');
  });
});
