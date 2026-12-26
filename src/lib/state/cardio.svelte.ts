import { authState } from '#lib/auth/auth.svelte';
import { assertAuthenticatedUserId } from '#lib/auth/security';
import {
  type CardioActivityType,
  type CardioLogRecord,
  dedupeCardioSessions,
  dedupeVo2MaxRecords,
  type StepLogRecord,
  summarizeCardioWeeks,
  summarizeVo2MaxTrend,
  type Vo2MaxOrigin,
  type Vo2MaxRecord,
  type ZoneMinutes,
} from '#lib/cardio/index';
import { idbGet, idbPut } from '#lib/db/idb';
import {
  getActiveHealthProvider,
  type HealthAvailability,
  type HealthImportSnapshot,
} from '#lib/health/index';
import { getPlatform } from '#lib/platform/index';
import {
  DEFAULT_STEP_SOURCE_PRIORITY,
  resolveDailySteps,
  type StepSourceKind,
  summarizeWeeklySteps,
} from '#lib/steps/index';
import { addDaysIso, todayIso, uuid } from '#lib/units/convert';

interface CardioBlob {
  cardio: CardioLogRecord[];
  steps: StepLogRecord[];
  vo2Max?: Vo2MaxRecord[];
  sourcePriority?: StepSourceKind[];
  lastHealthSyncAt?: string | null;
}

const META_KEY = 'cardio_data_v1';

class CardioState {
  loaded = $state(false);
  cardio = $state<CardioLogRecord[]>([]);
  steps = $state<StepLogRecord[]>([]);
  vo2Max = $state<Vo2MaxRecord[]>([]);
  sourcePriority = $state<StepSourceKind[]>([...DEFAULT_STEP_SOURCE_PRIORITY]);
  lastHealthSyncAt = $state<string | null>(null);

  healthAvailability = $state<HealthAvailability>({ available: false, platform: 'web' });
  healthAuthorized = $state(false);
  healthSyncing = $state(false);

  readonly activeCardio = $derived(dedupeCardioSessions(this.cardio));

  readonly activeSteps = $derived(resolveDailySteps(this.steps, this.sourcePriority));

  readonly activeVo2Max = $derived(dedupeVo2MaxRecords(this.vo2Max));
  readonly vo2MaxTrend = $derived(summarizeVo2MaxTrend(this.vo2Max));

  readonly weeklySummaries = $derived(summarizeCardioWeeks(this.cardio, this.steps, 6, todayIso()));
  readonly weeklyStepSummaries = $derived(
    summarizeWeeklySteps(this.steps, 6, todayIso(), this.sourcePriority),
  );

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    const row = await idbGet<{ key: string; value: CardioBlob }>('meta', META_KEY);
    this.cardio = row?.value.cardio ?? [];
    this.steps = row?.value.steps ?? [];
    this.vo2Max = row?.value.vo2Max ?? [];
    this.lastHealthSyncAt = row?.value.lastHealthSyncAt ?? null;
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
        vo2Max: $state.snapshot(this.vo2Max),
        sourcePriority: $state.snapshot(this.sourcePriority),
        lastHealthSyncAt: this.lastHealthSyncAt,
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
    source?: StepSourceKind;
    external_id?: string | null;
  }): Promise<void> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const src = input.source ?? 'manual';
    if (input.external_id) {
      const existing = this.cardio.find(
        (c) => !c.deleted_at && (c.source ?? 'manual') === src && c.external_id === input.external_id,
      );
      if (existing) return;
    }
    const rec: CardioLogRecord = {
      id: uuid(),
      user_id: uid,
      ...input,
      source: src,
      external_id: input.external_id ?? null,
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

  async addVo2Max(input: {
    date: string;
    vo2_max: number;
    origin: Vo2MaxOrigin;
    source?: StepSourceKind;
    source_name?: string | null;
    external_id?: string | null;
    notes?: string;
  }): Promise<void> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const src = input.source ?? 'manual';
    if (input.external_id) {
      const existing = this.vo2Max.find(
        (v) => !v.deleted_at && v.source === src && v.external_id === input.external_id,
      );
      if (existing) return;
    }
    const rec: Vo2MaxRecord = {
      id: uuid(),
      user_id: uid,
      date: input.date,
      vo2_max: Number(input.vo2_max.toFixed(1)),
      origin: input.origin,
      source: src,
      source_name: input.source_name ?? null,
      external_id: input.external_id ?? null,
      notes: input.notes ?? '',
      updated_at: new Date().toISOString(),
      deleted_at: null,
    };
    this.vo2Max = [rec, ...this.vo2Max];
    await this.persist();
    void getPlatform().haptics.impact('light');
  }

  async deleteVo2Max(id: string): Promise<void> {
    const now = new Date().toISOString();
    this.vo2Max = this.vo2Max.map((v) => (v.id === id ? { ...v, deleted_at: now, updated_at: now } : v));
    await this.persist();
  }

  async logSteps(date: string, steps: number, source: StepSourceKind = 'manual'): Promise<void> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const existing = this.steps.find(
      (s) => !s.deleted_at && s.date === date && (s.source ?? 'manual') === source,
    );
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
    const existing = this.steps.find(
      (s) => !s.deleted_at && s.date === date && (s.source ?? 'manual') === 'manual',
    );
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

  async importHealthSnapshot(snapshot: HealthImportSnapshot): Promise<{
    stepsImported: number;
    activitiesImported: number;
    vo2Imported: number;
  }> {
    await this.ensureLoaded();
    const uid = assertAuthenticatedUserId(authState.user?.id);
    const now = new Date().toISOString();

    for (const s of snapshot.steps) {
      await this.logSteps(s.date, s.steps, s.source);
    }

    let activitiesImported = 0;
    const nextCardio = [...this.cardio];
    for (const act of snapshot.activities) {
      const dup = nextCardio.find(
        (c) =>
          !c.deleted_at &&
          ((act.external_id && c.external_id === act.external_id && (c.source ?? 'manual') === act.source) ||
            (c.date === act.date &&
              c.activity_type === act.activity_type &&
              Math.round(c.duration_min) === Math.round(act.duration_min) &&
              (c.source ?? 'manual') === act.source)),
      );
      if (dup) continue;
      nextCardio.unshift({
        id: uuid(),
        user_id: uid,
        date: act.date,
        activity_type: act.activity_type,
        duration_min: act.duration_min,
        distance_km: act.distance_km,
        avg_hr: null,
        max_hr: null,
        calories: null,
        rpe: null,
        zone_minutes: {},
        notes: act.notes,
        source: act.source,
        external_id: act.external_id,
        updated_at: now,
        deleted_at: null,
      });
      activitiesImported += 1;
    }
    this.cardio = nextCardio;

    let vo2Imported = 0;
    const nextVo2 = [...this.vo2Max];
    for (const v of snapshot.vo2Max) {
      const dup = nextVo2.find(
        (existing) =>
          !existing.deleted_at &&
          ((v.external_id && existing.external_id === v.external_id && existing.source === v.source) ||
            (existing.date === v.date && existing.origin === v.origin && existing.source === v.source)),
      );
      if (dup) continue;
      nextVo2.unshift({
        id: uuid(),
        user_id: uid,
        date: v.date,
        vo2_max: v.vo2_max,
        origin: v.origin,
        source: v.source,
        source_name: v.source_name,
        external_id: v.external_id,
        notes: '',
        updated_at: now,
        deleted_at: null,
      });
      vo2Imported += 1;
    }
    this.vo2Max = nextVo2;
    this.lastHealthSyncAt = now;
    await this.persist();

    return {
      stepsImported: snapshot.steps.length,
      activitiesImported,
      vo2Imported,
    };
  }

  async refreshHealthStatus(): Promise<void> {
    const provider = await getActiveHealthProvider();
    this.healthAvailability = await provider.isAvailable();
    this.healthAuthorized = this.healthAvailability.available ? await provider.checkAuthorized() : false;
  }

  async syncHealthConnect(daysBack = 30): Promise<{
    ok: boolean;
    message: string;
  }> {
    if (this.healthSyncing) return { ok: false, message: 'Sync already in progress.' };
    this.healthSyncing = true;
    try {
      const provider = await getActiveHealthProvider();
      const avail = await provider.isAvailable();
      this.healthAvailability = avail;
      if (!avail.available) {
        return { ok: false, message: avail.reason ?? 'Health Connect is not available on this device.' };
      }
      let authorized = await provider.checkAuthorized();
      if (!authorized) {
        authorized = await provider.requestPermissions();
      }
      this.healthAuthorized = authorized;
      if (!authorized) {
        return { ok: false, message: 'Health Connect permissions were not granted.' };
      }
      const endIso = todayIso();
      const startIso = addDaysIso(endIso, -daysBack);
      const snapshot = await provider.fetchSnapshot(startIso, endIso);
      const res = await this.importHealthSnapshot(snapshot);
      return {
        ok: true,
        message: `Synced ${res.stepsImported} step days, ${res.activitiesImported} new activities, ${res.vo2Imported} VO₂ max entries.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Health Connect sync failed.',
      };
    } finally {
      this.healthSyncing = false;
    }
  }
}

export const cardioState = new CardioState();
