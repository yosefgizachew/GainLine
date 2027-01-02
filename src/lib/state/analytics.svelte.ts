import {
  type AnalyticsCardConfig,
  type AnalyticsNotification,
  createEmptyFilter,
  DEFAULT_ANALYTICS_CARDS,
  evaluateWeeklyReportLifecycle,
  getMondayIso,
  type WeeklyReportRecord,
} from '#lib/analytics/index';
import { authState } from '#lib/auth/auth.svelte';
import { idbGet, idbPut } from '#lib/db/idb';
import { getSupabase } from '#lib/db/supabase';
import { getPlatform } from '#lib/platform/index';
import { liftingState } from '#lib/state/lifting.svelte';
import { weeklyPlanState } from '#lib/state/weeklyPlan.svelte';
import type { SpecializationPlan } from '#lib/training/index';
import { addDaysIso, todayIso } from '#lib/units/convert';

class AnalyticsState {
  loadedForUser = $state<string | null>(null);
  loading = $state(false);
  reports = $state<WeeklyReportRecord[]>([]);
  notifications = $state<AnalyticsNotification[]>([]);
  cards = $state<AnalyticsCardConfig[]>(DEFAULT_ANALYTICS_CARDS.map((c) => ({ ...c })));
  pushEnabled = $state(false);
  activeBlock = $state<SpecializationPlan | null>(null);
  filter = $state(createEmptyFilter());

  private reportsKey(userId: string): string {
    return `analytics_reports_v1:${userId}`;
  }
  private notifKey(userId: string): string {
    return `analytics_notifications_v1:${userId}`;
  }
  private prefsKey(userId: string): string {
    return `analytics_prefs_v1:${userId}`;
  }

  readonly unreadCount = $derived(this.notifications.filter((n) => !n.read).length);

  reset(): void {
    this.loadedForUser = null;
    this.reports = [];
    this.notifications = [];
    this.cards = DEFAULT_ANALYTICS_CARDS.map((c) => ({ ...c }));
    this.pushEnabled = false;
    this.activeBlock = null;
    this.filter = createEmptyFilter();
  }

  async ensureLoaded(): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    if (this.loadedForUser === userId) return;
    this.loading = true;
    try {
      await Promise.all([liftingState.ensureLoaded(), weeklyPlanState.ensureLoaded()]);

      const [repMeta, notifMeta, prefsMeta, blockMeta] = await Promise.all([
        idbGet<{ key: string; value: WeeklyReportRecord[] }>('meta', this.reportsKey(userId)),
        idbGet<{ key: string; value: AnalyticsNotification[] }>('meta', this.notifKey(userId)),
        idbGet<{ key: string; value: { cards: AnalyticsCardConfig[]; pushEnabled: boolean } }>(
          'meta',
          this.prefsKey(userId),
        ),
        idbGet<{ key: string; value: { activePlan?: SpecializationPlan | null } }>(
          'meta',
          'training_engine_v1',
        ),
      ]);

      this.reports = (repMeta?.value ?? []).filter((r) => r.userId === userId);
      this.notifications = notifMeta?.value ?? [];
      this.activeBlock = blockMeta?.value?.activePlan ?? null;

      if (prefsMeta?.value?.cards?.length) {
        this.mergeCardPrefs(prefsMeta.value.cards);
        this.pushEnabled = Boolean(prefsMeta.value.pushEnabled);
      } else {
        this.cards = DEFAULT_ANALYTICS_CARDS.map((c) => ({ ...c }));
      }

      await this.syncFromCloud(userId);
      await this.refreshWeeklyReports();
      this.loadedForUser = userId;
    } finally {
      this.loading = false;
    }
  }

  private mergeCardPrefs(saved: AnalyticsCardConfig[]): void {
    const byId = new Map(saved.map((c) => [c.id, c]));
    const merged: AnalyticsCardConfig[] = [];
    for (const s of saved) {
      const def = DEFAULT_ANALYTICS_CARDS.find((d) => d.id === s.id);
      if (def) merged.push({ ...def, visible: s.visible });
    }
    for (const def of DEFAULT_ANALYTICS_CARDS) {
      if (!byId.has(def.id)) merged.push({ ...def });
    }
    this.cards = merged;
  }

  private async syncFromCloud(userId: string): Promise<void> {
    const supabase = getSupabase();
    if (!supabase || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    try {
      const [{ data: repRows }, { data: prefRow }] = await Promise.all([
        supabase
          .from('weekly_analytics_reports')
          .select('*')
          .eq('user_id', userId)
          .order('week_start', { ascending: false })
          .limit(52),
        supabase.from('analytics_preferences').select('*').eq('user_id', userId).maybeSingle(),
      ]);

      if (repRows && repRows.length > 0) {
        const byWeek = new Map(this.reports.map((r) => [r.weekStart, r]));
        for (const row of repRows as Array<Record<string, unknown>>) {
          const ws = String(row.week_start);
          const snap = row.snapshot_json as WeeklyReportRecord['snapshot'] | undefined;
          if (!snap) continue;
          const remoteReport: WeeklyReportRecord = {
            id: String(row.id),
            userId,
            weekStart: ws,
            weekEnd: String(row.week_end),
            status: row.status === 'finalized' ? 'finalized' : 'early',
            workoutCount: Number(row.workout_count ?? 0),
            workoutIds: [],
            snapshot: snap,
            earlyNotifiedAt: (row.early_notified_at as string | null) ?? null,
            finalNotifiedAt: (row.final_notified_at as string | null) ?? null,
            generatedAt: String(row.created_at ?? row.updated_at),
            updatedAt: String(row.updated_at),
          };
          const local = byWeek.get(ws);
          if (!local || new Date(remoteReport.updatedAt) > new Date(local.updatedAt)) {
            byWeek.set(ws, remoteReport);
          }
        }
        this.reports = [...byWeek.values()].sort((a, b) => b.weekStart.localeCompare(a.weekStart));
        await idbPut('meta', {
          key: this.reportsKey(userId),
          value: $state.snapshot(this.reports),
        });
      }

      if (prefRow && Array.isArray((prefRow as Record<string, unknown>).layout_json)) {
        const layout = (prefRow as Record<string, unknown>).layout_json as AnalyticsCardConfig[];
        if (layout.length > 0) this.mergeCardPrefs(layout);
        this.pushEnabled = Boolean((prefRow as Record<string, unknown>).push_enabled);
        await idbPut('meta', {
          key: this.prefsKey(userId),
          value: { cards: $state.snapshot(this.cards), pushEnabled: this.pushEnabled },
        });
      }
    } catch {
      // Offline or table not migrated yet — keep local IDB cache
    }
  }

  async refreshWeeklyReports(refToday = todayIso()): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;

    const currentMonday = getMondayIso(refToday);
    const prevMonday = addDaysIso(currentMonday, -7);
    const weeksToCheck = [prevMonday, currentMonday];

    const input = {
      userId,
      workouts: liftingState.workouts,
      sets: liftingState.sets,
      exercises: liftingState.allExercises,
      routines: liftingState.routines,
      weeklyPlan: weeklyPlanState.currentPlan,
      weeklyTargets: weeklyPlanState.targets,
      activeBlock: this.activeBlock,
    };

    let anyChanged = false;
    const byWeek = new Map(this.reports.map((r) => [r.weekStart, r]));

    for (const ws of weeksToCheck) {
      const existing = byWeek.get(ws) ?? null;
      const outcome = evaluateWeeklyReportLifecycle(input, ws, existing, refToday);
      if (!outcome || !outcome.changed) continue;
      anyChanged = true;
      byWeek.set(ws, outcome.report);

      const supabase = getSupabase();
      let cloudPersisted = true;
      if (supabase && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        const { error: upErr } = await supabase.from('weekly_analytics_reports').upsert(
          {
            id: outcome.report.id,
            user_id: userId,
            week_start: outcome.report.weekStart,
            week_end: outcome.report.weekEnd,
            status: outcome.report.status,
            workout_count: outcome.report.workoutCount,
            snapshot_json: outcome.report.snapshot,
            early_notified_at: outcome.report.earlyNotifiedAt,
            final_notified_at: outcome.report.finalNotifiedAt,
            updated_at: outcome.report.updatedAt,
          },
          { onConflict: 'user_id,week_start' },
        );
        if (upErr) {
          cloudPersisted = false;
        }
      }

      if (outcome.notification) {
        this.notifications = [outcome.notification, ...this.notifications].slice(0, 30);
        const shouldNotifyOs =
          this.pushEnabled &&
          outcome.notification.status === 'finalized' &&
          cloudPersisted;
        if (shouldNotifyOs) {
          const perm = await getPlatform().notifications.checkPermission();
          if (perm === 'granted') {
            const notifId = Number(
              `2${outcome.report.weekStart.replace(/-/g, '').slice(2)}`,
            );
            void getPlatform().notifications.scheduleLocal(
              outcome.notification.title,
              outcome.notification.body,
              new Date(),
              {
                id: Number.isFinite(notifId) ? notifId : 2001,
                route: `/analytics?week=${outcome.report.weekStart}`,
              },
            );
          }
        }
      }
    }

    if (anyChanged) {
      this.reports = [...byWeek.values()].sort((a, b) => b.weekStart.localeCompare(a.weekStart));
      await Promise.all([
        idbPut('meta', { key: this.reportsKey(userId), value: $state.snapshot(this.reports) }),
        idbPut('meta', {
          key: this.notifKey(userId),
          value: $state.snapshot(this.notifications),
        }),
      ]);
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
    await idbPut('meta', {
      key: this.notifKey(userId),
      value: $state.snapshot(this.notifications),
    });
  }

  async savePreferences(cards: AnalyticsCardConfig[], pushEnabled: boolean): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    this.cards = cards;
    this.pushEnabled = pushEnabled;
    await idbPut('meta', {
      key: this.prefsKey(userId),
      value: { cards: $state.snapshot(cards), pushEnabled },
    });
    const supabase = getSupabase();
    if (supabase && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      void supabase.from('analytics_preferences').upsert(
        {
          user_id: userId,
          layout_json: $state.snapshot(cards),
          push_enabled: pushEnabled,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );
    }
  }

  async restoreDefaultLayout(): Promise<void> {
    await this.savePreferences(
      DEFAULT_ANALYTICS_CARDS.map((c) => ({ ...c })),
      this.pushEnabled,
    );
  }
}

export const analyticsState = new AnalyticsState();
