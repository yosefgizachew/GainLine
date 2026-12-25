import { idbGet, idbPut } from '#lib/db/idb';
import type { WorkoutRoutineRecord } from '#lib/exercises/types';
import {
  applyMissedWorkoutPolicy,
  createEmptyWeekPlan,
  getDefaultWeeklyTargets,
  getNextPlannedSession,
  type MissedWorkoutPolicy,
  type PlanDaySlotType,
  type ScheduleMode,
  type SpecializationPlan,
  type WeeklyPlan,
  type WeeklyTargets,
  fillPlanFromBlock,
} from '#lib/training/index';
import { addDaysIso, todayIso } from '#lib/units/convert';

const META_KEY = 'weekly_plan_v1';

function getMondayIso(iso = todayIso()): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return iso;
  }
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (!Number.isFinite(dt.getTime())) return iso;
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return dt.toISOString().slice(0, 10);
}

interface WeeklyPlanBlob {
  currentPlan: WeeklyPlan;
  lastWeekPlan: WeeklyPlan | null;
  targets: WeeklyTargets;
}

class WeeklyPlanState {
  loaded = $state(false);
  currentPlan = $state<WeeklyPlan>(createEmptyWeekPlan(getMondayIso()));
  lastWeekPlan = $state<WeeklyPlan | null>(null);
  targets = $state<WeeklyTargets>(getDefaultWeeklyTargets('intermediate'));

  readonly nextSession = $derived.by(() => {
    const jsDay = new Date().getDay();
    const dow = (jsDay === 0 ? 7 : jsDay) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    return getNextPlannedSession(this.currentPlan, dow);
  });

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    const row = await idbGet<{ key: string; value: WeeklyPlanBlob }>('meta', META_KEY);
    const thisMonday = getMondayIso();
    if (row?.value) {
      this.targets = row.value.targets ?? getDefaultWeeklyTargets('intermediate');
      this.lastWeekPlan = row.value.lastWeekPlan ?? null;
      const saved = row.value.currentPlan;
      if (saved.weekStartIso === thisMonday) {
        this.currentPlan = saved;
      } else if (saved.repeatWeekly) {
        this.lastWeekPlan = saved;
        this.currentPlan = {
          ...saved,
          weekStartIso: thisMonday,
          days: saved.days.map((d) => ({ ...d, status: 'planned' })),
        };
      } else {
        this.lastWeekPlan = saved;
        this.currentPlan = createEmptyWeekPlan(thisMonday);
      }
    }
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await idbPut('meta', {
      key: META_KEY,
      value: {
        currentPlan: $state.snapshot(this.currentPlan),
        lastWeekPlan: $state.snapshot(this.lastWeekPlan),
        targets: $state.snapshot(this.targets),
      },
    });
  }

  async setDayAssignment(
    dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7,
    slotType: PlanDaySlotType,
    routineId: string | null,
    label: string,
  ): Promise<void> {
    await this.ensureLoaded();
    this.currentPlan = {
      ...this.currentPlan,
      days: this.currentPlan.days.map((d) =>
        d.dayOfWeek === dayOfWeek ? { ...d, slotType, routineId, label, status: 'planned' } : d,
      ),
    };
    await this.persist();
  }

  async setScheduleOptions(opts: {
    mode?: ScheduleMode;
    flexibleTargetWorkouts?: number;
    missedPolicy?: MissedWorkoutPolicy;
    repeatWeekly?: boolean;
    reminderEnabled?: boolean;
    reminderTime?: string;
  }): Promise<void> {
    await this.ensureLoaded();
    this.currentPlan = { ...this.currentPlan, ...opts };
    await this.persist();
  }

  async markDayMissed(dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7): Promise<void> {
    await this.ensureLoaded();
    this.currentPlan = {
      ...this.currentPlan,
      days: applyMissedWorkoutPolicy(this.currentPlan.days, dayOfWeek, this.currentPlan.missedPolicy),
    };
    await this.persist();
  }

  async copyLastWeek(): Promise<boolean> {
    await this.ensureLoaded();
    if (!this.lastWeekPlan) return false;
    this.currentPlan = {
      ...this.lastWeekPlan,
      weekStartIso: getMondayIso(),
      days: this.lastWeekPlan.days.map((d) => ({ ...d, status: 'planned' })),
    };
    await this.persist();
    return true;
  }

  async applySpecializationBlock(
    block: SpecializationPlan,
    routines: WorkoutRoutineRecord[],
  ): Promise<void> {
    await this.ensureLoaded();
    this.currentPlan = fillPlanFromBlock(this.currentPlan, block, routines);
    await this.persist();
  }

  async setTargets(next: Partial<WeeklyTargets>): Promise<void> {
    await this.ensureLoaded();
    this.targets = { ...this.targets, ...next };
    await this.persist();
  }

  getWeekLabel(): string {
    const start = this.currentPlan.weekStartIso;
    const end = addDaysIso(start, 6);
    return `${start.slice(5)} to ${end.slice(5)}`;
  }
}

export const weeklyPlanState = new WeeklyPlanState();
