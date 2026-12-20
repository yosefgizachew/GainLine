import type { MuscleSlug, WorkoutRoutineRecord } from '#lib/exercises/types';
import { getDefaultLandmarks } from './landmarks';
import type { ExperienceLevel, SpecializationPlan } from './types';

export type ScheduleMode = 'fixed' | 'flexible';
export type MissedWorkoutPolicy = 'skip' | 'shift' | 'reschedule';
export type PlanDaySlotType = 'rest' | 'routine' | 'block_session';

export interface WeeklyPlanDay {
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7; // 1 = Mon .. 7 = Sun
  slotType: PlanDaySlotType;
  routineId: string | null;
  label: string;
  status: 'planned' | 'completed' | 'missed' | 'shifted';
}

export interface WeeklyPlan {
  weekStartIso: string; // Monday YYYY-MM-DD
  mode: ScheduleMode;
  flexibleTargetWorkouts: number;
  missedPolicy: MissedWorkoutPolicy;
  repeatWeekly: boolean;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  days: WeeklyPlanDay[];
}

export interface WeeklyTargets {
  workoutsPerWeek: number;
  cardioMinutesPerWeek: number;
  dailyStepsTarget: number;
  proteinDaysTarget: number;
  avgKcalTarget: number;
  weightRateKgPerWeek: number;
  muscleSetTargets: Partial<Record<MuscleSlug, number>>;
}

export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function createEmptyWeekPlan(weekStartIso: string): WeeklyPlan {
  return {
    weekStartIso,
    mode: 'fixed',
    flexibleTargetWorkouts: 4,
    missedPolicy: 'shift',
    repeatWeekly: true,
    reminderEnabled: false,
    reminderTime: '18:00',
    days: ([1, 2, 3, 4, 5, 6, 7] as const).map((dayOfWeek) => ({
      dayOfWeek,
      slotType: 'rest',
      routineId: null,
      label: 'Rest',
      status: 'planned',
    })),
  };
}

export function getDefaultWeeklyTargets(level: ExperienceLevel = 'intermediate'): WeeklyTargets {
  const lm = getDefaultLandmarks(level);
  const muscleSetTargets: Partial<Record<MuscleSlug, number>> = {};
  for (const [m, v] of Object.entries(lm)) {
    muscleSetTargets[m as MuscleSlug] = v.mev;
  }
  return {
    workoutsPerWeek: level === 'beginner' ? 3 : 4,
    cardioMinutesPerWeek: 90,
    dailyStepsTarget: 10000,
    proteinDaysTarget: 6,
    avgKcalTarget: 2200,
    weightRateKgPerWeek: 0,
    muscleSetTargets,
  };
}

export function applyMissedWorkoutPolicy(
  days: WeeklyPlanDay[],
  missedDayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7,
  policy: MissedWorkoutPolicy,
): WeeklyPlanDay[] {
  const copy = days.map((d) => ({ ...d }));
  const idx = copy.findIndex((d) => d.dayOfWeek === missedDayOfWeek);
  if (idx < 0) return copy;
  const missed = copy[idx];
  if (missed.slotType === 'rest') return copy;

  if (policy === 'skip') {
    missed.status = 'missed';
    return copy;
  }

  // 'shift' or 'reschedule': move to the next available rest day in the week
  for (let i = idx + 1; i < copy.length; i += 1) {
    if (copy[i].slotType === 'rest') {
      copy[i] = {
        ...copy[i],
        slotType: missed.slotType,
        routineId: missed.routineId,
        label: missed.label,
        status: 'shifted',
      };
      missed.slotType = 'rest';
      missed.routineId = null;
      missed.label = 'Rest';
      missed.status = 'missed';
      return copy;
    }
  }
  missed.status = 'missed';
  return copy;
}

export function fillPlanFromBlock(
  basePlan: WeeklyPlan,
  block: SpecializationPlan,
  routines: WorkoutRoutineRecord[],
): WeeklyPlan {
  const wk1 = block.weeks[0];
  if (!wk1) return basePlan;
  const nextDays = basePlan.days.map((d) => ({ ...d }));
  for (const sess of wk1.sessions) {
    const dow = Math.min(7, Math.max(1, sess.dayIndex)) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    const targetDay = nextDays.find((d) => d.dayOfWeek === dow);
    if (!targetDay) continue;
    const matchingRoutine = routines.find(
      (r) => !r.deleted_at && r.name.includes(sess.label),
    );
    targetDay.slotType = 'block_session';
    targetDay.routineId = matchingRoutine?.id ?? null;
    targetDay.label = sess.label;
    targetDay.status = 'planned';
  }
  return { ...basePlan, days: nextDays };
}

export function getNextPlannedSession(
  plan: WeeklyPlan,
  todayDow: 1 | 2 | 3 | 4 | 5 | 6 | 7,
): WeeklyPlanDay | null {
  const ordered = [
    ...plan.days.filter((d) => d.dayOfWeek >= todayDow),
    ...plan.days.filter((d) => d.dayOfWeek < todayDow),
  ];
  return (
    ordered.find(
      (d) => d.slotType !== 'rest' && d.status !== 'completed' && d.status !== 'missed',
    ) ?? null
  );
}
