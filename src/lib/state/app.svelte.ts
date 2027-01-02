import {
  type ActivityLevel,
  type AdaptiveResult,
  calculateDefaultMacros,
  calculateFormulaTdee,
  calculateTargetFromTdee,
  computeNutritionRanges,
  computeWeightTrend,
  countAdaptiveWindowData,
  evaluateAdaptiveExpenditure,
  type Goal,
  normalizeGoalRate,
  type NutritionRanges,
  type Sex,
} from '#lib/adaptive/index';
import { authState } from '#lib/auth/auth.svelte';
import { idbGet, idbGetAll, idbPut } from '#lib/db/idb';
import { getSupabase } from '#lib/db/supabase';
import { fetchRemoteProfile, getOutboxCount, queueLocalWrite, syncWithSupabase } from '#lib/db/sync';
import { syncFeedback } from '#lib/feedback/feedback';
import type {
  BodyMeasurementRecord,
  CheckinRecord,
  CustomFoodRecord,
  FoodLogRecord,
  MealSlot,
  ProfileRecord,
  SavedMealItem,
  SavedMealRecord,
  ThemeMode,
  WeightLogRecord,
} from '#lib/db/types';
import { buildMeasurementRecord, type MeasurementValues } from '#lib/measurements/measurements';
import { APP_NAME } from '#lib/brand';
import {
  type CuisinePackId,
  DEFAULT_ETHIOPIAN_PRESETS,
  type EthiopianPreset,
  mergePresetOverrides,
  type PresetOverrideMap,
} from '#lib/foodPresets/index';
import {
  detectDefaultRegionSettings,
  type RegionSettings,
} from '#lib/i18n/region';
import { getPlatform } from '#lib/platform/index';
import { todayIso, type UnitSystem, uuid } from '#lib/units/convert';

function nowIso(): string {
  return new Date().toISOString();
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

class AppState {
  profile = $state<ProfileRecord | null>(null);
  weights = $state<WeightLogRecord[]>([]);
  foods = $state<FoodLogRecord[]>([]);
  customFoods = $state<CustomFoodRecord[]>([]);
  savedMeals = $state<SavedMealRecord[]>([]);
  checkins = $state<CheckinRecord[]>([]);
  measurements = $state<BodyMeasurementRecord[]>([]);
  presetOverrides = $state<PresetOverrideMap>({});
  enabledCuisinePacks = $state<CuisinePackId[]>([]);
  region = $state<RegionSettings>(detectDefaultRegionSettings());

  selectedDate = $state<string>(todayIso());
  theme = $state<ThemeMode>('dark');
  cacheLoaded = $state(false);
  loading = $state(true);
  syncing = $state(false);
  private syncPromise: Promise<void> | null = null;
  pendingOutbox = $state(0);
  lastSyncError = $state<string | null>(null);
  profileError = $state<string | null>(null);
  isOnline = $state(true);
  toasts = $state<ToastMessage[]>([]);

  readonly activeWeights = $derived(
    this.weights.filter((w) => !w.deleted_at).sort((a, b) => a.date.localeCompare(b.date)),
  );

  readonly weightTrend = $derived(
    computeWeightTrend(
      this.activeWeights.map((w) => ({ date: w.date, weightKg: Number(w.weight_kg) })),
      0.1,
    ),
  );

  readonly latestWeightKg = $derived(
    this.activeWeights.length > 0
      ? Number(this.activeWeights[this.activeWeights.length - 1].weight_kg)
      : null,
  );

  readonly displayName = $derived(
    this.profile?.display_name?.trim() || authState.user?.displayName?.trim() || null,
  );

  readonly latestTrendKg = $derived(
    this.weightTrend.length > 0 ? this.weightTrend[this.weightTrend.length - 1].trendKg : null,
  );

  readonly nutritionRanges = $derived.by((): NutritionRanges => {
    const p = this.profile;
    const intakes = this.foods
      .filter((f) => !f.deleted_at)
      .map((f) => ({ date: f.date, kcal: Number(f.kcal) * (Number(f.servings) || 1) }));
    const weights = this.activeWeights.map((w) => ({
      date: w.date,
      weightKg: Number(w.weight_kg),
    }));
    const stats = countAdaptiveWindowData(intakes, weights, todayIso(), 21);
    return computeNutritionRanges({
      tdeeKcal: p?.estimated_tdee_kcal ?? 2200,
      targetKcal: p?.target_kcal ?? 2000,
      weightKg: this.latestTrendKg ?? this.latestWeightKg ?? 75,
      goal: p?.goal ?? 'maintain',
      preferredMacros: {
        proteinG: p?.protein_g ?? 150,
        carbsG: p?.carbs_g ?? 200,
        fatG: p?.fat_g ?? 65,
      },
      usableDays: stats.usableDays,
      weighInCount: stats.weighInCount,
    });
  });

  readonly activeFoodsForDate = $derived(
    this.foods
      .filter((f) => !f.deleted_at && f.date === this.selectedDate)
      .sort((a, b) => a.updated_at.localeCompare(b.updated_at)),
  );

  readonly dailyTotals = $derived.by(() => {
    let kcal = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    for (const f of this.activeFoodsForDate) {
      const s = Number(f.servings) || 1;
      kcal += Number(f.kcal) * s;
      protein += Number(f.protein_g) * s;
      carbs += Number(f.carbs_g) * s;
      fat += Number(f.fat_g) * s;
    }
    return {
      kcal: Math.round(kcal),
      protein: Math.round(protein),
      carbs: Math.round(carbs),
      fat: Math.round(fat),
    };
  });

  readonly activeCustomFoods = $derived(
    this.customFoods
      .filter((f) => !f.deleted_at)
      .sort(
        (a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name),
      ),
  );

  readonly activeSavedMeals = $derived(
    this.savedMeals
      .filter((m) => !m.deleted_at)
      .sort(
        (a, b) => Number(b.is_favorite) - Number(a.is_favorite) || a.name.localeCompare(b.name),
      ),
  );

  readonly favoriteQuickLogs = $derived(this.activeCustomFoods.filter((f) => f.is_favorite));

  readonly ethiopianPresets = $derived<EthiopianPreset[]>(
    mergePresetOverrides(DEFAULT_ETHIOPIAN_PRESETS, this.presetOverrides),
  );

  readonly units = $derived<UnitSystem>(this.profile?.units ?? 'kg');

  get isCloudUser(): boolean {
    return Boolean(authState.user && !authState.user.isLocalOnly);
  }

  toast(text: string, tone: ToastMessage['tone'] = 'info'): void {
    const id = uuid();
    this.toasts = [...this.toasts, { id, text, tone }];
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
    }, 3000);
  }

  applyTheme(mode: ThemeMode): void {
    this.theme = mode;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('light', mode === 'light');
      document.documentElement.classList.toggle('dark', mode === 'dark');
    }
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('trackfuel_theme', mode);
    }
    void getPlatform().statusBar.setTheme(mode);
  }

  async toggleTheme(): Promise<void> {
    const next: ThemeMode = this.theme === 'dark' ? 'light' : 'dark';
    this.applyTheme(next);
    void getPlatform().haptics.impact('light');
    if (this.profile) {
      await this.updateProfile({ theme: next });
    }
  }

  async loadFromCache(): Promise<void> {
    if (!this.cacheLoaded) {
      this.loading = true;
    }
    try {
      const userId = authState.user?.id;
      const [profiles, weights, foods, customFoods, savedMeals, checkins, measurements, outboxCount, presetMeta, packsMeta, regionMeta] =
        await Promise.all([
          idbGetAll<ProfileRecord>('profiles'),
          idbGetAll<WeightLogRecord>('weight_logs'),
          idbGetAll<FoodLogRecord>('food_logs'),
          idbGetAll<CustomFoodRecord>('custom_foods'),
          idbGetAll<SavedMealRecord>('saved_meals'),
          idbGetAll<CheckinRecord>('weekly_checkins'),
          idbGetAll<BodyMeasurementRecord>('body_measurements'),
          getOutboxCount(),
          idbGet<{ key: string; value: PresetOverrideMap }>('meta', 'ethiopian_preset_overrides'),
          idbGet<{ key: string; value: CuisinePackId[] }>('meta', 'enabled_cuisine_packs_v1'),
          idbGet<{ key: string; value: RegionSettings }>('meta', 'region_settings_v1'),
        ]);

      const own = <T extends { user_id: string }>(arr: T[]): T[] =>
        userId ? arr.filter((r) => r.user_id === userId) : [];

      this.profile = (userId ? profiles.find((p) => p.user_id === userId) : null) ?? null;
      this.weights = own(weights);
      this.foods = own(foods);
      this.customFoods = own(customFoods);
      this.savedMeals = own(savedMeals);
      this.checkins = own(checkins).sort((a, b) => b.date.localeCompare(a.date));
      this.measurements = own(measurements);
      this.pendingOutbox = outboxCount;
      this.presetOverrides = presetMeta?.value ?? {};
      this.enabledCuisinePacks = packsMeta?.value ?? [];
      this.region = regionMeta?.value ?? detectDefaultRegionSettings();

      if (this.profile?.theme) {
        this.applyTheme(this.profile.theme);
      } else if (typeof localStorage !== 'undefined') {
        const storedTheme = localStorage.getItem('trackfuel_theme');
        if (storedTheme === 'light' || storedTheme === 'dark') {
          this.applyTheme(storedTheme);
        }
      }
    } finally {
      this.cacheLoaded = true;
      this.loading = false;
    }
  }

  resetSessionState(): void {
    this.profile = null;
    this.weights = [];
    this.foods = [];
    this.customFoods = [];
    this.savedMeals = [];
    this.checkins = [];
    this.measurements = [];
    this.pendingOutbox = 0;
    this.lastSyncError = null;
    this.profileError = null;
    this.cacheLoaded = false;
  }

  async syncNow(): Promise<void> {
    if (!authState.user || authState.user.isLocalOnly) return;
    if (this.syncPromise) return this.syncPromise;
    const userId = authState.user.id;
    this.syncing = true;
    this.profileError = null;
    this.syncPromise = (async () => {
      try {
        const res = await syncWithSupabase(userId);
        this.lastSyncError = res.error;
        this.pendingOutbox = await getOutboxCount();
        if (res.pulled > 0) {
          await this.loadFromCache();
        }
        if (!this.profile) {
          const remote = await fetchRemoteProfile(userId);
          if (remote.error) {
            this.profileError = remote.error;
            this.lastSyncError = remote.error;
          } else if (remote.profile) {
            await this.loadFromCache();
          }
        }
        const fbSync = await syncFeedback(userId);
        if (fbSync.error && fbSync.error !== 'offline' && !this.lastSyncError) {
          this.lastSyncError = fbSync.error;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sync failed.';
        this.lastSyncError = msg;
        if (!this.profile) this.profileError = msg;
      } finally {
        this.syncing = false;
        this.syncPromise = null;
      }
    })();
    return this.syncPromise;
  }

  async completeOnboarding(input: {
    sex: Sex;
    age: number;
    height_cm: number;
    weight_kg: number;
    activity_level: ActivityLevel;
    goal: Goal;
    rate_magnitude_kg_per_week: number;
    units: UnitSystem;
    target_kcal_override?: number;
    estimated_tdee_override?: number;
    macros_override?: { proteinG: number; carbsG: number; fatG: number };
    birthday?: string | null;
    body_fat_pct?: number | null;
    goal_weight_kg?: number | null;
    injuries?: string[];
    avoided_exercises?: string[];
    nutrition_style?: string;
    protein_preference?: string;
    experience_level?: string;
    preferred_foods?: string[];
    theme?: ThemeMode;
  }): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;

    const safeAge = Math.max(13, Math.min(120, Math.round(Number(input.age) || 25)));
    const safeHeightCm = Math.max(80, Math.min(260, Number(input.height_cm) || 170));
    const safeWeightKg = Math.max(20, Math.min(400, Number(input.weight_kg) || 70));
    const signedRate = normalizeGoalRate(input.goal, Number(input.rate_magnitude_kg_per_week) || 0);
    const rawFormulaTdee =
      input.estimated_tdee_override ??
      calculateFormulaTdee(
        input.sex,
        safeWeightKg,
        safeHeightCm,
        safeAge,
        input.activity_level,
      );
    const formulaTdee = Math.max(1000, Math.min(10000, Math.round(Number(rawFormulaTdee) || 2000)));
    const rawTargetKcal = input.target_kcal_override ?? calculateTargetFromTdee(formulaTdee, signedRate);
    const targetKcal = Math.max(1000, Math.min(10000, Math.round(Number(rawTargetKcal) || formulaTdee)));
    const rawMacros =
      input.macros_override ?? calculateDefaultMacros(targetKcal, safeWeightKg, input.goal);
    const macros = {
      proteinG: Math.max(0, Math.round(Number(rawMacros.proteinG) || 0)),
      carbsG: Math.max(0, Math.round(Number(rawMacros.carbsG) || 0)),
      fatG: Math.max(0, Math.round(Number(rawMacros.fatG) || 0)),
    };
    const now = nowIso();
    if (input.theme) {
      this.theme = input.theme;
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.theme = input.theme;
      }
    }

    const record: ProfileRecord = {
      user_id: userId,
      plan_id: 'free',
      sex: input.sex,
      age: Math.round(safeAge),
      height_cm: Number(safeHeightCm.toFixed(2)),
      activity_level: input.activity_level,
      goal: input.goal,
      target_rate_kg_per_week: Number(signedRate.toFixed(2)),
      units: input.units,
      theme: input.theme ?? this.theme,
      target_kcal: targetKcal,
      protein_g: macros.proteinG,
      carbs_g: macros.carbsG,
      fat_g: macros.fatG,
      estimated_tdee_kcal: formulaTdee,
      onboarding_completed: true,
      display_name: authState.user?.displayName ?? null,
      avatar_url: authState.user?.avatarUrl ?? null,
      birthday: input.birthday ?? null,
      body_fat_pct: input.body_fat_pct ?? null,
      goal_weight_kg: input.goal_weight_kg ?? null,
      injuries: [...(input.injuries ?? [])],
      avoided_exercises: [...(input.avoided_exercises ?? [])],
      nutrition_style: input.nutrition_style ?? 'balanced',
      protein_preference: input.protein_preference ?? 'moderate',
      experience_level: input.experience_level ?? 'under_1_year',
      preferred_foods: [...(input.preferred_foods ?? [])],
      onboarding_completed_at: now,
      updated_at: now,
    };

    // Persist profile directly to Supabase first when online so onboarding_completed is guaranteed in DB
    const supabase = getSupabase();
    if (this.isCloudUser && supabase && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      const { error: upsertErr } = await supabase
        .from('profiles')
        .upsert(record, { onConflict: 'user_id' });
      if (upsertErr) {
        throw new Error(`Could not save your profile to the cloud: ${upsertErr.message}`);
      }
      this.profile = record;
      await idbPut('profiles', record as unknown as Record<string, unknown>);
    } else {
      this.profile = record;
      await queueLocalWrite(
        'profiles',
        record as unknown as Record<string, unknown>,
        this.isCloudUser,
      );
    }

    // Seed initial weight log for today
    await this.logWeight(todayIso(), safeWeightKg, 'Starting weight');
    void getPlatform().haptics.impact('success');
    this.toast(`Target set to ${targetKcal} kcal/day`, 'success');
    await this.syncNow();
  }

  async updateProfile(patch: Partial<ProfileRecord>): Promise<void> {
    if (!this.profile) return;
    const updated: ProfileRecord = {
      ...this.profile,
      ...patch,
      updated_at: nowIso(),
    };
    this.profile = updated;
    await queueLocalWrite(
      'profiles',
      updated as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  async logWeight(date: string, weightKg: number, note = ''): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    const existing = this.weights.find((w) => !w.deleted_at && w.date === date);
    const record: WeightLogRecord = {
      id: existing?.id ?? uuid(),
      user_id: userId,
      date,
      weight_kg: Number(weightKg.toFixed(3)),
      note: note.trim(),
      updated_at: nowIso(),
      deleted_at: null,
    };
    this.weights = [...this.weights.filter((w) => w.id !== record.id), record];
    await queueLocalWrite(
      'weight_logs',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    void getPlatform().haptics.impact('light');
    await this.syncNow();
  }

  async deleteWeight(id: string): Promise<void> {
    const target = this.weights.find((w) => w.id === id);
    if (!target) return;
    const record: WeightLogRecord = {
      ...target,
      deleted_at: nowIso(),
      updated_at: nowIso(),
    };
    this.weights = this.weights.map((w) => (w.id === id ? record : w));
    await queueLocalWrite(
      'weight_logs',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  async saveBodyMeasurement(
    recordedDate: string,
    values: MeasurementValues,
  ): Promise<BodyMeasurementRecord> {
    const userId = authState.user?.id;
    if (!userId) {
      throw new Error('Sign in to save body measurements.');
    }
    const record = buildMeasurementRecord({
      entries: this.measurements,
      userId,
      recordedDate,
      values,
      id: uuid(),
      nowIso: nowIso(),
    });
    this.measurements = [...this.measurements.filter((m) => m.id !== record.id), record];
    await queueLocalWrite(
      'body_measurements',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    void getPlatform().haptics.impact('light');
    await this.syncNow();
    return record;
  }

  async addFoodLog(input: {
    date?: string;
    meal_slot: MealSlot;
    name: string;
    kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    servings?: number;
    source_food_id?: string | null;
  }): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    const record: FoodLogRecord = {
      id: uuid(),
      user_id: userId,
      date: input.date ?? this.selectedDate,
      meal_slot: input.meal_slot,
      name: input.name.trim(),
      kcal: Number(input.kcal),
      protein_g: Number(input.protein_g),
      carbs_g: Number(input.carbs_g),
      fat_g: Number(input.fat_g),
      servings: Number(input.servings ?? 1),
      source_food_id: input.source_food_id ?? null,
      updated_at: nowIso(),
      deleted_at: null,
    };
    this.foods = [...this.foods, record];
    await queueLocalWrite(
      'food_logs',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    void getPlatform().haptics.impact('light');
    await this.syncNow();
  }

  async updateFoodLog(id: string, patch: Partial<FoodLogRecord>): Promise<void> {
    const target = this.foods.find((f) => f.id === id);
    if (!target) return;
    const record: FoodLogRecord = {
      ...target,
      ...patch,
      updated_at: nowIso(),
    };
    this.foods = this.foods.map((f) => (f.id === id ? record : f));
    await queueLocalWrite(
      'food_logs',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  async deleteFoodLog(id: string): Promise<void> {
    const target = this.foods.find((f) => f.id === id);
    if (!target) return;
    const record: FoodLogRecord = {
      ...target,
      deleted_at: nowIso(),
      updated_at: nowIso(),
    };
    this.foods = this.foods.map((f) => (f.id === id ? record : f));
    await queueLocalWrite(
      'food_logs',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    void getPlatform().haptics.impact('medium');
    await this.syncNow();
  }

  async saveCustomFood(input: {
    id?: string;
    name: string;
    serving_desc: string;
    kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    is_favorite?: boolean;
  }): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    const existing = input.id ? this.customFoods.find((f) => f.id === input.id) : null;
    const record: CustomFoodRecord = {
      id: existing?.id ?? uuid(),
      user_id: userId,
      name: input.name.trim(),
      serving_desc: input.serving_desc.trim() || '1 serving',
      kcal: Number(input.kcal),
      protein_g: Number(input.protein_g),
      carbs_g: Number(input.carbs_g),
      fat_g: Number(input.fat_g),
      is_favorite: input.is_favorite ?? existing?.is_favorite ?? false,
      updated_at: nowIso(),
      deleted_at: null,
    };
    this.customFoods = [...this.customFoods.filter((f) => f.id !== record.id), record];
    await queueLocalWrite(
      'custom_foods',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  async toggleCustomFoodFavorite(id: string): Promise<void> {
    const target = this.customFoods.find((f) => f.id === id);
    if (!target) return;
    await this.saveCustomFood({ ...target, is_favorite: !target.is_favorite });
    void getPlatform().haptics.impact('light');
  }

  async deleteCustomFood(id: string): Promise<void> {
    const target = this.customFoods.find((f) => f.id === id);
    if (!target) return;
    const record: CustomFoodRecord = { ...target, deleted_at: nowIso(), updated_at: nowIso() };
    this.customFoods = this.customFoods.map((f) => (f.id === id ? record : f));
    await queueLocalWrite(
      'custom_foods',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  async saveMeal(input: {
    id?: string;
    name: string;
    items: SavedMealItem[];
    is_favorite?: boolean;
  }): Promise<void> {
    const userId = authState.user?.id;
    if (!userId) return;
    const existing = input.id ? this.savedMeals.find((m) => m.id === input.id) : null;
    const record: SavedMealRecord = {
      id: existing?.id ?? uuid(),
      user_id: userId,
      name: input.name.trim(),
      items: input.items,
      is_favorite: input.is_favorite ?? existing?.is_favorite ?? false,
      updated_at: nowIso(),
      deleted_at: null,
    };
    this.savedMeals = [...this.savedMeals.filter((m) => m.id !== record.id), record];
    await queueLocalWrite(
      'saved_meals',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  async logSavedMeal(meal: SavedMealRecord, mealSlot: MealSlot): Promise<void> {
    for (const item of meal.items) {
      await this.addFoodLog({
        meal_slot: mealSlot,
        name: item.name,
        kcal: item.kcal,
        protein_g: item.protein_g,
        carbs_g: item.carbs_g,
        fat_g: item.fat_g,
        servings: item.servings,
      });
    }
    this.toast(`Logged "${meal.name}"`, 'success');
  }

  async deleteSavedMeal(id: string): Promise<void> {
    const target = this.savedMeals.find((m) => m.id === id);
    if (!target) return;
    const record: SavedMealRecord = { ...target, deleted_at: nowIso(), updated_at: nowIso() };
    this.savedMeals = this.savedMeals.map((m) => (m.id === id ? record : m));
    await queueLocalWrite(
      'saved_meals',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );
    this.pendingOutbox = await getOutboxCount();
    await this.syncNow();
  }

  computeCheckin(windowDays = 21): AdaptiveResult | null {
    if (!this.profile) return null;
    const refWeight = this.latestTrendKg ?? this.latestWeightKg ?? 75;
    const formulaTdee = calculateFormulaTdee(
      this.profile.sex,
      refWeight,
      this.profile.height_cm,
      this.profile.age,
      this.profile.activity_level,
    );

    // Aggregate daily intakes from non-deleted food logs
    const dailyTotals = new Map<string, number>();
    for (const f of this.foods) {
      if (f.deleted_at) continue;
      const kcal = Number(f.kcal) * (Number(f.servings) || 1);
      dailyTotals.set(f.date, (dailyTotals.get(f.date) ?? 0) + kcal);
    }

    return evaluateAdaptiveExpenditure({
      asOfDate: todayIso(),
      intakes: [...dailyTotals.entries()].map(([date, kcal]) => ({ date, kcal })),
      weights: this.activeWeights.map((w) => ({ date: w.date, weightKg: Number(w.weight_kg) })),
      formulaTdeeKcal: formulaTdee,
      previousTdeeKcal: this.profile.estimated_tdee_kcal,
      previousTargetKcal: this.profile.target_kcal,
      goalRateKgPerWeek: this.profile.target_rate_kg_per_week,
      config: { windowDays },
    });
  }

  async applyCheckin(result: AdaptiveResult): Promise<void> {
    const userId = authState.user?.id;
    if (!userId || !this.profile) return;

    const record: CheckinRecord = {
      id: uuid(),
      user_id: userId,
      date: todayIso(),
      window_days: result.windowDays,
      usable_days: result.usableDays,
      weigh_in_count: result.weighInCount,
      trend_start_kg: result.trendStartKg,
      trend_end_kg: result.trendEndKg,
      trend_change_kg: result.trendChangeKg,
      avg_intake_kcal: result.avgIntakeKcal,
      formula_tdee_kcal: result.formulaTdeeKcal,
      estimated_tdee_kcal: result.estimatedTdeeKcal,
      prev_target_kcal: result.prevTargetKcal,
      new_target_kcal: result.newTargetKcal,
      status: result.status,
      explanation: result.explanation,
      applied: result.status !== 'not_enough_data',
      updated_at: nowIso(),
    };

    this.checkins = [record, ...this.checkins];
    await queueLocalWrite(
      'weekly_checkins',
      record as unknown as Record<string, unknown>,
      this.isCloudUser,
    );

    if (record.applied) {
      const refWeight = this.latestTrendKg ?? this.latestWeightKg ?? 75;
      const macros = calculateDefaultMacros(result.newTargetKcal, refWeight, this.profile.goal);
      await this.updateProfile({
        estimated_tdee_kcal: result.estimatedTdeeKcal,
        target_kcal: result.newTargetKcal,
        protein_g: macros.proteinG,
        carbs_g: macros.carbsG,
        fat_g: macros.fatG,
      });
      void getPlatform().haptics.impact('success');
      this.toast(`Updated target to ${result.newTargetKcal} kcal/day`, 'success');
    } else {
      this.toast('Check-in saved (kept previous target)', 'info');
      await this.syncNow();
    }
  }

  async saveEthiopianPresetOverride(
    presetId: string,
    override: PresetOverrideMap[string],
  ): Promise<void> {
    const next: PresetOverrideMap = { ...this.presetOverrides, [presetId]: override };
    this.presetOverrides = next;
    await idbPut('meta', { key: 'ethiopian_preset_overrides', value: next });
    void getPlatform().haptics.impact('light');
  }

  async resetEthiopianPreset(presetId: string): Promise<void> {
    const next = { ...this.presetOverrides };
    delete next[presetId];
    this.presetOverrides = next;
    await idbPut('meta', { key: 'ethiopian_preset_overrides', value: next });
  }

  async setCuisinePacks(packs: CuisinePackId[]): Promise<void> {
    this.enabledCuisinePacks = [...new Set(packs)];
    await idbPut('meta', { key: 'enabled_cuisine_packs_v1', value: $state.snapshot(this.enabledCuisinePacks) });
  }

  async toggleCuisinePack(packId: CuisinePackId, enabled: boolean): Promise<void> {
    const next = enabled
      ? [...new Set([...this.enabledCuisinePacks, packId])]
      : this.enabledCuisinePacks.filter((id) => id !== packId);
    await this.setCuisinePacks(next);
  }

  async setRegionSettings(patch: Partial<RegionSettings>): Promise<void> {
    this.region = { ...this.region, ...patch };
    await idbPut('meta', { key: 'region_settings_v1', value: $state.snapshot(this.region) });
  }

  exportJson(): string {
    return JSON.stringify(
      {
        app: APP_NAME,
        exportedAt: nowIso(),
        profile: this.profile,
        weights: this.weights,
        foods: this.foods,
        customFoods: this.customFoods,
        savedMeals: this.savedMeals,
        checkins: this.checkins,
      },
      null,
      2,
    );
  }
}

export const appState = new AppState();
