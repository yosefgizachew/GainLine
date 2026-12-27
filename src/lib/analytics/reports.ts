import { uuid } from '#lib/units/convert';
import { computeAnalyticsSnapshot, createEmptyFilter, getSundayIso } from './engine';
import type { AnalyticsInputData, AnalyticsNotification, WeeklyReportRecord } from './types';

export interface ReportLifecycleOutcome {
  report: WeeklyReportRecord;
  notification: AnalyticsNotification | null;
  changed: boolean;
}

/**
 * Evaluates and generates/updates a single weekly report lifecycle for `weekStart`:
 * - `early`: when the user completes all scheduled workouts for the week before week end.
 *   Updates automatically as new workouts are logged, without re-sending the early notification.
 * - `finalized`: when `todayIso > weekEnd` (week has ended) and at least 1 workout or existing
 *   early report exists. Sends at most one finalized notification.
 */
export function evaluateWeeklyReportLifecycle(
  input: AnalyticsInputData,
  weekStart: string,
  existing: WeeklyReportRecord | null,
  today: string,
): ReportLifecycleOutcome | null {
  const weekEnd = getSundayIso(weekStart);
  const weekEnded = today > weekEnd;

  const weekWorkouts = input.workouts.filter((w) => {
    if (w.user_id !== input.userId || w.deleted_at || !w.completed_at) return false;
    const d = (w.completed_at ?? w.started_at).slice(0, 10);
    return d >= weekStart && d <= weekEnd;
  });

  const scheduledWorkoutsCount = (() => {
    const plan = input.weeklyPlan;
    if (plan && plan.weekStartIso === weekStart) {
      if (plan.mode === 'flexible') return Math.max(1, plan.flexibleTargetWorkouts);
      const nonRest = plan.days.filter((d) => d.slotType !== 'rest').length;
      if (nonRest > 0) return nonRest;
    }
    return input.weeklyTargets?.workoutsPerWeek ?? 3;
  })();

  const finalScheduledDone =
    weekWorkouts.length >= scheduledWorkoutsCount && weekWorkouts.length > 0;
  if (!weekEnded && !finalScheduledDone && !existing) {
    return null;
  }
  if (weekEnded && weekWorkouts.length === 0 && !existing) {
    return null;
  }

  const nextStatus: WeeklyReportRecord['status'] = weekEnded ? 'finalized' : 'early';
  const workoutIds = weekWorkouts.map((w) => w.id).sort();
  const prevIds = existing ? [...existing.workoutIds].sort() : [];
  const sameWorkouts =
    workoutIds.length === prevIds.length && workoutIds.every((id, idx) => id === prevIds[idx]);

  if (existing && existing.status === nextStatus && sameWorkouts) {
    return { report: existing, notification: null, changed: false };
  }

  const snapshot = computeAnalyticsSnapshot(input, {
    dateFrom: weekStart,
    dateTo: weekEnd,
    periodLabel: `Week of ${weekStart}`,
    previousLabel: 'Previous week',
    filter: createEmptyFilter(),
    isSingleWeek: true,
  });

  const nowIso = new Date().toISOString();
  let notification: AnalyticsNotification | null = null;
  let earlyNotifiedAt = existing?.earlyNotifiedAt ?? null;
  let finalNotifiedAt = existing?.finalNotifiedAt ?? null;

  if (nextStatus === 'early' && !earlyNotifiedAt) {
    earlyNotifiedAt = nowIso;
    notification = {
      id: uuid(),
      weekStart,
      status: 'early',
      title: 'Early Weekly Report Ready',
      body: `You completed ${weekWorkouts.length} scheduled workouts for the week of ${weekStart}. New workouts this week will keep updating it.`,
      createdAt: nowIso,
      read: false,
    };
  } else if (nextStatus === 'finalized' && !finalNotifiedAt) {
    finalNotifiedAt = nowIso;
    notification = {
      id: uuid(),
      weekStart,
      status: 'finalized',
      title: 'Weekly Report Finalized',
      body: `Your finalized report for ${weekStart} – ${weekEnd} is ready (${weekWorkouts.length} workouts, ${snapshot.output.totalDirectSets} direct sets).`,
      createdAt: nowIso,
      read: false,
    };
  }

  const report: WeeklyReportRecord = {
    id: existing?.id ?? uuid(),
    userId: input.userId,
    weekStart,
    weekEnd,
    status: nextStatus,
    workoutCount: weekWorkouts.length,
    workoutIds,
    snapshot,
    earlyNotifiedAt,
    finalNotifiedAt,
    generatedAt: existing?.generatedAt ?? nowIso,
    updatedAt: nowIso,
  };

  return { report, notification, changed: true };
}
