import { authState } from '#lib/auth/auth.svelte';
import { assertAuthenticatedUserId } from '#lib/auth/security';
import {
  type CardioActivityType,
  type CardioLogRecord,
  type StepLogRecord,
  summarizeCardioWeeks,
  type ZoneMinutes,
} from '#lib/cardio/index';
import { idbGet, idbPut } from '#lib/db/idb';
import { getPlatform } from '#lib/platform/index';
import {
  DEFAULT_STEP_SOURCE_PRIORITY,
  resolveDailySteps,
  type StepSourceKind,
  summarizeWeeklySteps,
} from '#lib/steps/index';
import { todayIso, uuid } from '#lib/units/convert';

interface CardioBlob {
  cardio: CardioLogRecord[];
  steps: StepLogRecord[];
  sourcePriority?: StepSourceKind[];
}

const META_KEY = 'cardio_data_v1';

class CardioState {
  loaded = $state(false);
  cardio = $state<CardioLogRecord[]>([]);
  steps = $state<StepLogRecord[]>([]);
  sourcePriority = $state<StepSourceKind[]>([...DEFAULT_STEP_SOURCE_PRIORITY]);

  readonly activeCardio = $derived(
    this.cardio.filter((c) => !c.deleted_at).sort((a, b) => b.date.localeCompare(a.date)),
  );

  readonly activeSteps = $derived(
    resolveDailySteps(this.steps, this.sourcePriority),
  );

  readonly weeklySummaries = $derived(summarizeCardioWeeks(this.cardio, this.steps, 6, todayIso()));
  readonly weeklyStepSummaries = $derived(summarizeWeeklySteps(this.steps, 6, todayIso(), this.sourcePriority));

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    const row = await idbGet<{ key: string; value: CardioBlob }>('meta', META_KEY);
    this.cardio = row?.value.cardio ?? [];
    this.steps = row?.value.steps ?? [];
    if (row?.value.sourcePriority?.length) {
      this.sourcePriority = row.value.sourcePriority;
    }
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await idbPut('meta', {
      key: META_KEY,
      value: {
        cardio: $state.snapshot(this.cardio),
        steps: $state.snapshot(this.steps),
        sourcePriority: $state.snapshot(this.sourcePriority),
      },
    });
  }

  async addCardio(input: {
    date: string;
    activity_type: CardioActivityType;
    duration_min: number;
    distance_km: number | null;
    avg_hr: number | null;
    max_hr: number | null;
    calories: number | null;
    rpe: number | null;
    zone_minutes: ZoneMinutes;
    notes: string;
  }): Promise<void> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const rec: CardioLogRecord = {
      id: uuid(),
      user_id: uid,
      ...input,
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    this.cardio = [rec, ...this.cardio];
    await this.persist();
    void getPlatform().haptics.impact('light');
  }

  async deleteCardio(id: string): Promise<void> {
    const now = new Date().toISOString();
    this.cardio = this.cardio.map((c) => (c.id === id ? { ...c, deleted_at: now, updated_at: now } : c));
    await this.persist();
  }

  async logSteps(date: string, steps: number, source: StepSourceKind = 'manual'): Promise<void> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const existing = this.steps.find((s) => !s.deleted_at && s.date === date && (s.source ?? 'manual') === source);
    const rec: StepLogRecord = {
      id: existing?.id ?? uuid(),
      user_id: uid,
      date,
      steps: Math.max(0, Math.round(steps)),
      source,
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    this.steps = [...this.steps.filter((s) => s.id !== rec.id), rec];
    await this.persist();
    void getPlatform().haptics.impact('light');
  }

  async addSteps(date: string, delta: number): Promise<void> {
    await this.ensureLoaded();
    const existing = this.steps.find((s) => !s.deleted_at && s.date === date && (s.source ?? 'manual') === 'manual');
    const current = existing?.steps ?? 0;
    await this.logSteps(date, current + delta, 'manual');
  }

  async importStepsRows(rows: Array<{ date: string; steps: number; source: StepSourceKind }>): Promise<number> {
    await this.ensureLoaded();
    for (const r of rows) {
      await this.logSteps(r.date, r.steps, r.source);
    }
    return rows.length;
  }
}

export const cardioState = new CardioState();
