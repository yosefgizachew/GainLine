import { authState } from '#lib/auth/auth.svelte';
import {
  type CardioActivityType,
  type CardioLogRecord,
  type StepLogRecord,
  summarizeCardioWeeks,
  type ZoneMinutes,
} from '#lib/cardio/index';
import { idbGet, idbPut } from '#lib/db/idb';
import { getPlatform } from '#lib/platform/index';
import { todayIso, uuid } from '#lib/units/convert';

interface CardioBlob {
  cardio: CardioLogRecord[];
  steps: StepLogRecord[];
}

const META_KEY = 'cardio_data_v1';

class CardioState {
  loaded = $state(false);
  cardio = $state<CardioLogRecord[]>([]);
  steps = $state<StepLogRecord[]>([]);

  readonly activeCardio = $derived(
    this.cardio.filter((c) => !c.deleted_at).sort((a, b) => b.date.localeCompare(a.date)),
  );

  readonly activeSteps = $derived(
    this.steps.filter((s) => !s.deleted_at).sort((a, b) => b.date.localeCompare(a.date)),
  );

  readonly weeklySummaries = $derived(summarizeCardioWeeks(this.cardio, this.steps, 6, todayIso()));

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    const row = await idbGet<{ key: string; value: CardioBlob }>('meta', META_KEY);
    this.cardio = row?.value.cardio ?? [];
    this.steps = row?.value.steps ?? [];
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await idbPut('meta', {
      key: META_KEY,
      value: {
        cardio: $state.snapshot(this.cardio),
        steps: $state.snapshot(this.steps),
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
    const rec: CardioLogRecord = {
      id: uuid(),
      user_id: authState.user?.id ?? 'local-user',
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

  async logSteps(date: string, steps: number): Promise<void> {
    await this.ensureLoaded();
    const existing = this.steps.find((s) => !s.deleted_at && s.date === date);
    const rec: StepLogRecord = {
      id: existing?.id ?? uuid(),
      user_id: authState.user?.id ?? 'local-user',
      date,
      steps: Math.max(0, Math.round(steps)),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    this.steps = [...this.steps.filter((s) => s.id !== rec.id), rec];
    await this.persist();
    void getPlatform().haptics.impact('light');
  }
}

export const cardioState = new CardioState();
