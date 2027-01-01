<script lang="ts">
import * as v from 'valibot';
import { resolve } from '$app/paths';
import type { FoodLogRecord, MealSlot } from '#lib/db/types';
import { type EthiopianPreset, getPresetMacros } from '#lib/foodPresets/index';
import {
  type CompactUsdaTuple,
  type FoodSearchHit,
  loadUsdaCompactIndex,
  rankLocalFoodHits,
  searchOpenFoodFactsText,
} from '#lib/foods/search';
import type { OilLevel } from '#lib/photoPrompt/types';
import { assertUniqueKeys } from '#lib/utils/keys';
import { appState } from '#lib/state/app.svelte';
import { addDaysIso, formatShortDate, todayIso } from '#lib/units/convert';
import { CustomFoodSchema } from '#lib/validation/schemas';
import Icon from '../../components/Icon.svelte';
import MacroBars from '../../components/MacroBars.svelte';
import ProgressRing from '../../components/ProgressRing.svelte';
import QuickLogSheet from '../../components/QuickLogSheet.svelte';
import SectionCsvSheet from '../../components/SectionCsvSheet.svelte';
import PickerSheet from '../../components/ui/PickerSheet.svelte';
import SelectTrigger from '../../components/ui/SelectTrigger.svelte';
import Switch from '../../components/ui/Switch.svelte';

let tab = $state<'log' | 'all' | 'packs' | 'foods' | 'meals'>('log');
let quickLogOpen = $state(false);
let quickLogSlot = $state<MealSlot>('breakfast');
let editingFood = $state<FoodLogRecord | null>(null);

const logSlots: Array<{ key: MealSlot; label: string }> = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' },
];

const isToday = $derived(appState.selectedDate === todayIso());
const dateLabel = $derived(isToday ? 'Today' : formatShortDate(appState.selectedDate));
const foodsBySlot = $derived.by(() => {
  const map: Record<MealSlot, FoodLogRecord[]> = {
    breakfast: [],
    lunch: [],
    dinner: [],
    snack: [],
  };
  for (const f of appState.activeFoodsForDate) {
    map[f.meal_slot].push(f);
  }
  return map;
});

function openAdd(slot: MealSlot) {
  editingFood = null;
  quickLogSlot = slot;
  quickLogOpen = true;
}

function openEdit(food: FoodLogRecord) {
  editingFood = food;
  quickLogSlot = food.meal_slot;
  quickLogOpen = true;
}

async function quickLogFavorite(id: string) {
  const f = appState.favoriteQuickLogs.find((item) => item.id === id);
  if (!f) return;
  await appState.addFoodLog({
    meal_slot: 'snack',
    name: f.name,
    kcal: f.kcal,
    protein_g: f.protein_g,
    carbs_g: f.carbs_g,
    fat_g: f.fat_g,
    servings: 1,
    source_food_id: f.id,
  });
  appState.toast(`Quick-logged "${f.name}"`, 'success');
}
let search = $state('');
let globalSearch = $state('');
let usdaRows = $state<CompactUsdaTuple[]>([]);
let usdaLoading = $state(false);
let offHits = $state<FoodSearchHit[]>([]);
let offLoading = $state(false);
let offTimer: ReturnType<typeof setTimeout> | null = null;
let offCtrl: AbortController | null = null;
let scannerOpen = $state(false);
let oilLevel = $state<OilLevel>('typical');
let mealSlot = $state<MealSlot>('lunch');
let slotPickerOpen = $state(false);
let csvOpen = $state(false);

let editingPreset = $state<EthiopianPreset | null>(null);
let editServing = $state('');
let editLowKcal = $state(0);
let editLowP = $state(0);
let editLowC = $state(0);
let editLowF = $state(0);
let editTypKcal = $state(0);
let editTypP = $state(0);
let editTypC = $state(0);
let editTypF = $state(0);
let editHighKcal = $state(0);
let editHighP = $state(0);
let editHighC = $state(0);
let editHighF = $state(0);

let showForm = $state(false);
let name = $state('');
let servingDesc = $state('1 serving');
let kcal = $state('');
let protein = $state('');
let carbs = $state('');
let fat = $state('');
let isFavorite = $state(false);
let error = $state<string | null>(null);

let mealName = $state('');
let selectedFoodIds = $state<string[]>([]);

const filteredPresets = $derived(
  appState.ethiopianPresets.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.servingDesc.toLowerCase().includes(q);
  }),
);

function startEditPreset(p: EthiopianPreset) {
  editingPreset = p;
  editServing = p.servingDesc;
  editLowKcal = p.low.kcal;
  editLowP = p.low.protein_g;
  editLowC = p.low.carbs_g;
  editLowF = p.low.fat_g;
  editTypKcal = p.typical.kcal;
  editTypP = p.typical.protein_g;
  editTypC = p.typical.carbs_g;
  editTypF = p.typical.fat_g;
  editHighKcal = p.high.kcal;
  editHighP = p.high.protein_g;
  editHighC = p.high.carbs_g;
  editHighF = p.high.fat_g;
}

async function savePresetEdit(e: SubmitEvent) {
  e.preventDefault();
  if (!editingPreset) return;
  await appState.saveEthiopianPresetOverride(editingPreset.id, {
    servingDesc: editServing.trim() || editingPreset.servingDesc,
    low: {
      kcal: Number(editLowKcal),
      protein_g: Number(editLowP),
      carbs_g: Number(editLowC),
      fat_g: Number(editLowF),
    },
    typical: {
      kcal: Number(editTypKcal),
      protein_g: Number(editTypP),
      carbs_g: Number(editTypC),
      fat_g: Number(editTypF),
    },
    high: {
      kcal: Number(editHighKcal),
      protein_g: Number(editHighP),
      carbs_g: Number(editHighC),
      fat_g: Number(editHighF),
    },
  });
  appState.toast(`Updated "${editingPreset.name}"`, 'success');
  editingPreset = null;
}

async function logPreset(preset: EthiopianPreset) {
  const m = getPresetMacros(preset, oilLevel);
  await appState.addFoodLog({
    meal_slot: mealSlot,
    name: `${preset.name} (${oilLevel} oil)`,
    kcal: m.kcal,
    protein_g: m.protein_g,
    carbs_g: m.carbs_g,
    fat_g: m.fat_g,
    servings: 1,
  });
  appState.toast(`Logged "${preset.name}" (${m.kcal} kcal)`, 'success');
}

async function savePresetAsQuickLog(preset: EthiopianPreset) {
  const m = getPresetMacros(preset, oilLevel);
  await appState.saveCustomFood({
    name: `${preset.name} (${oilLevel} oil)`,
    serving_desc: preset.servingDesc,
    kcal: m.kcal,
    protein_g: m.protein_g,
    carbs_g: m.carbs_g,
    fat_g: m.fat_g,
    is_favorite: true,
  });
  appState.toast(`Pinned "${preset.name}" to quick log`, 'success');
}

async function saveFood(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  const parsed = v.safeParse(CustomFoodSchema, {
    name: name.trim(),
    serving_desc: servingDesc.trim() || '1 serving',
    kcal: Number(kcal || 0),
    protein_g: Number(protein || 0),
    carbs_g: Number(carbs || 0),
    fat_g: Number(fat || 0),
    is_favorite: isFavorite,
  });
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Invalid food entry.';
    return;
  }
  await appState.saveCustomFood(parsed.output);
  name = '';
  servingDesc = '1 serving';
  kcal = '';
  protein = '';
  carbs = '';
  fat = '';
  isFavorite = false;
  showForm = false;
  appState.toast('Custom food saved', 'success');
}

async function createMeal() {
  if (!mealName.trim() || selectedFoodIds.length === 0) return;
  const items = selectedFoodIds
    .map((id) => appState.activeCustomFoods.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f))
    .map((f) => ({
      name: f.name,
      kcal: f.kcal,
      protein_g: f.protein_g,
      carbs_g: f.carbs_g,
      fat_g: f.fat_g,
      servings: 1,
    }));
  await appState.saveMeal({ name: mealName.trim(), items, is_favorite: true });
  mealName = '';
  selectedFoodIds = [];
  appState.toast('Saved meal created', 'success');
}

function togglePick(id: string) {
  selectedFoodIds = selectedFoodIds.includes(id)
    ? selectedFoodIds.filter((x) => x !== id)
    : [...selectedFoodIds, id];
}

function ensureUsdaLoaded() {
  if (usdaRows.length === 0 && !usdaLoading) {
    usdaLoading = true;
    void loadUsdaCompactIndex()
      .then((rows) => {
        usdaRows = rows;
      })
      .finally(() => {
        usdaLoading = false;
      });
  }
}

const globalLocalHits = $derived.by(() => {
  const q = globalSearch.trim();
  if (!q) return [];
  return rankLocalFoodHits(q, {
    customFoods: appState.activeCustomFoods,
    recentFoods: appState.foods.slice(0, 30),
    enabledCuisinePacks: appState.enabledCuisinePacks,
    presetOverrides: appState.presetOverrides,
    usdaRows,
    limit: 40,
  });
});

const globalCombinedHits = $derived.by(() => {
  if (offHits.length === 0) return assertUniqueKeys(globalLocalHits, (h) => `${h.source}:${h.id}`, 'foodSearchLocal');
  const seen = new Set(globalLocalHits.map((h) => h.name.toLowerCase()));
  return assertUniqueKeys(
    [...globalLocalHits, ...offHits.filter((h) => !seen.has(h.name.toLowerCase()))],
    (h) => `${h.source}:${h.id}`,
    'foodSearchCombined',
  );
});

function openAddMissingFood() {
  name = globalSearch.trim();
  tab = 'foods';
  showForm = true;
}

function handleGlobalSearchInput() {
  ensureUsdaLoaded();
  if (offTimer) clearTimeout(offTimer);
  if (offCtrl) offCtrl.abort();
  offHits = [];
  const q = globalSearch.trim();
  if (q.length < 3 || !appState.isOnline) return;
  offTimer = setTimeout(async () => {
    const ctrl = new AbortController();
    offCtrl = ctrl;
    offLoading = true;
    try {
      const hits = await searchOpenFoodFactsText(q, ctrl.signal, appState.region.countryCode);
      if (!ctrl.signal.aborted) offHits = hits;
    } catch {
      // Ignore abort/network
    } finally {
      if (!ctrl.signal.aborted) offLoading = false;
    }
  }, 350);
}
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Foods</h1>
      <p class="text-xs text-[var(--text-muted)]">USDA, Open Food Facts, barcode scan &amp; cuisine packs.</p>
    </div>
    <div class="flex items-center gap-1.5">
      <button
        type="button"
        onclick={() => (scannerOpen = true)}
        class="inline-flex h-10 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--accent)] cursor-pointer"
      >
        <Icon name="camera" size={14} />
        Scan
      </button>
      <button
        type="button"
        onclick={() => (csvOpen = true)}
        class="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
      >
        CSV
      </button>
      {#if tab === 'foods'}
        <button
          type="button"
          onclick={() => (showForm = !showForm)}
          class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)] active:scale-95 transition cursor-pointer"
        >
          <Icon name={showForm ? 'x' : 'plus'} size={15} />
          {showForm ? 'Close' : 'New food'}
        </button>
      {/if}
    </div>
  </header>

  <div class="grid grid-cols-5 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
    <button
      type="button"
      onclick={() => (tab = 'log')}
      class="min-h-[40px] rounded-xl text-[11px] font-semibold transition cursor-pointer {tab === 'log'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      Today
    </button>
    <button
      type="button"
      onclick={() => {
        tab = 'all';
        ensureUsdaLoaded();
      }}
      class="min-h-[40px] rounded-xl text-[11px] font-semibold transition cursor-pointer {tab === 'all'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      Search
    </button>
    <button
      type="button"
      onclick={() => (tab = 'packs')}
      class="min-h-[40px] rounded-xl text-[11px] font-semibold transition cursor-pointer {tab === 'packs'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      Cuisines
    </button>
    <button
      type="button"
      onclick={() => (tab = 'foods')}
      class="min-h-[40px] rounded-xl text-[11px] font-semibold transition cursor-pointer {tab === 'foods'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      Custom
    </button>
    <button
      type="button"
      onclick={() => (tab = 'meals')}
      class="min-h-[40px] rounded-xl text-[11px] font-semibold transition cursor-pointer {tab === 'meals'
        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
        : 'text-[var(--text-muted)]'}"
    >
      Meals
    </button>
  </div>

  {#if tab === 'log'}
    <!-- Date switcher -->
    <div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5">
      <button
        type="button"
        onclick={() => (appState.selectedDate = addDaysIso(appState.selectedDate, -1))}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
        aria-label="Previous day"
      >
        <Icon name="chevron-left" size={18} />
      </button>
      <button
        type="button"
        onclick={() => (appState.selectedDate = todayIso())}
        class="px-4 py-2 text-sm font-semibold rounded-xl hover:bg-[var(--bg-hover)] cursor-pointer"
      >
        {dateLabel}
        {#if isToday}
          <span class="ml-1.5 text-xs font-normal text-[var(--text-subtle)]">{formatShortDate(appState.selectedDate)}</span>
        {/if}
      </button>
      <button
        type="button"
        onclick={() => (appState.selectedDate = addDaysIso(appState.selectedDate, 1))}
        class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
        aria-label="Next day"
      >
        <Icon name="chevron-right" size={18} />
      </button>
    </div>

    <!-- Calorie + Macro Summary -->
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>
          Recommended intake: <strong class="text-[var(--text)]">{appState.nutritionRanges.calories.min.toLocaleString()}–{appState.nutritionRanges.calories.max.toLocaleString()} kcal</strong>
          · Pref {appState.nutritionRanges.calories.preferred.toLocaleString()}
        </span>
        <span class="rounded-full bg-[var(--bg-elevated)] border border-[var(--border)] px-2 py-0.5 text-[10px] font-semibold">
          {appState.nutritionRanges.confidenceLabel}
        </span>
      </div>
      <div class="flex flex-col sm:flex-row items-center gap-5">
        <ProgressRing
          consumed={appState.dailyTotals.kcal}
          target={appState.profile?.target_kcal ?? 2000}
          range={appState.nutritionRanges.calories}
          size={144}
        />
        <div class="flex-1 w-full">
          <MacroBars
            protein={appState.dailyTotals.protein}
            proteinTarget={appState.profile?.protein_g ?? 150}
            proteinRange={appState.nutritionRanges.protein}
            carbs={appState.dailyTotals.carbs}
            carbsTarget={appState.profile?.carbs_g ?? 200}
            carbsRange={appState.nutritionRanges.carbs}
            fat={appState.dailyTotals.fat}
            fatTarget={appState.profile?.fat_g ?? 65}
            fatRange={appState.nutritionRanges.fat}
            showRemaining={true}
          />
        </div>
      </div>
    </section>

    <!-- Quick Actions -->
    <div class="grid grid-cols-2 gap-2.5">
      <a
        href={resolve('/photo')}
        class="flex items-center justify-center gap-2 min-h-[44px] rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold"
      >
        <Icon name="camera" size={15} />
        Log by photo
      </a>
      <button
        type="button"
        onclick={() => (scannerOpen = true)}
        class="flex items-center justify-center gap-2 min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer"
      >
        <Icon name="camera" size={15} class="text-[var(--accent)]" />
        Scan barcode
      </button>
    </div>

    <!-- One-tap favorites -->
    {#if appState.favoriteQuickLogs.length > 0}
      <div class="flex gap-2 overflow-x-auto pb-1">
        {#each appState.favoriteQuickLogs as fav (fav.id)}
          <button
            type="button"
            onclick={() => quickLogFavorite(fav.id)}
            class="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium cursor-pointer"
          >
            <Icon name="plus" size={13} class="text-[var(--accent)]" />
            <span>{fav.name}</span>
            <span class="tabular-nums text-[var(--text-subtle)]">{Math.round(fav.kcal)}</span>
          </button>
        {/each}
      </div>
    {/if}

    <!-- Meal Slots -->
    <section class="space-y-3">
      {#each logSlots as slot (slot.key)}
        {@const items = foodsBySlot[slot.key]}
        {@const slotKcal = Math.round(items.reduce((sum, f) => sum + Number(f.kcal) * (Number(f.servings) || 1), 0))}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
          <div class="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]/70">
            <div>
              <h3 class="text-sm font-semibold">{slot.label}</h3>
              <p class="text-[11px] text-[var(--text-subtle)] tabular-nums">{slotKcal} kcal</p>
            </div>
            <button
              type="button"
              onclick={() => openAdd(slot.key)}
              class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent)] cursor-pointer"
            >
              <Icon name="plus" size={14} />
              Add
            </button>
          </div>

          {#if items.length > 0}
            <ul class="divide-y divide-[var(--border)]/50">
              {#each items as item (item.id)}
                {@const s = Number(item.servings) || 1}
                <li class="flex items-center justify-between gap-2 px-4 py-3">
                  <button type="button" onclick={() => openEdit(item)} class="min-w-0 flex-1 text-left cursor-pointer">
                    <p class="text-sm font-medium truncate">
                      {item.name}
                      {#if s !== 1}<span class="text-xs font-normal text-[var(--text-subtle)]">×{s}</span>{/if}
                    </p>
                    <p class="text-[11px] text-[var(--text-muted)] tabular-nums">
                      P {Math.round(Number(item.protein_g) * s)}g · C {Math.round(Number(item.carbs_g) * s)}g · F {Math.round(Number(item.fat_g) * s)}g
                    </p>
                  </button>
                  <span class="text-sm font-semibold tabular-nums shrink-0">{Math.round(Number(item.kcal) * s)}</span>
                  <button
                    type="button"
                    onclick={() => appState.deleteFoodLog(item.id)}
                    class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer shrink-0"
                    aria-label="Delete {item.name}"
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/each}
    </section>
  {:else if tab === 'all'}
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-3">
      <div class="flex items-center gap-2">
        <input
          bind:value={globalSearch}
          oninput={handleGlobalSearchInput}
          placeholder="Search 13,500+ USDA, Ethiopian & Open Food Facts..."
          class="flex-1 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
        />
        <div class="w-28 shrink-0">
          <SelectTrigger
            valueLabel={mealSlot.charAt(0).toUpperCase() + mealSlot.slice(1)}
            onclick={() => (slotPickerOpen = true)}
          />
        </div>
      </div>
      {#if usdaLoading}
        <div class="space-y-2">
          {#each [1, 2, 3] as n (n)}
            <div class="h-14 rounded-xl bg-[var(--bg-elevated)] animate-pulse"></div>
          {/each}
        </div>
      {:else if !globalSearch.trim()}
        <p class="text-xs text-[var(--text-muted)]">
          Type a food name (e.g. "chicken", "injera", "shiro", "oatmeal") or tap Scan above for packaged foods.
        </p>
      {:else if globalCombinedHits.length === 0 && !offLoading}
        <p class="text-xs text-[var(--text-muted)]">No results for "{globalSearch}".</p>
      {:else}
        <div class="space-y-2">
          {#each globalCombinedHits as hit (`${hit.source}:${hit.id}`)}
            <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-1.5">
                  <p class="text-sm font-semibold truncate">{hit.name}</p>
                  <span class="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase bg-[var(--bg-card)] text-[var(--text-subtle)] shrink-0">
                    {hit.source === 'openfoodfacts' ? 'OFF' : hit.source}
                  </span>
                </div>
                <p class="text-xs text-[var(--text-muted)] tabular-nums truncate">
                  {hit.servingDesc} · {Math.round(hit.kcal)} kcal · P {hit.protein_g}g C {hit.carbs_g}g F {hit.fat_g}g
                </p>
              </div>
              <button
                type="button"
                onclick={async () => {
                  await appState.addFoodLog({
                    meal_slot: mealSlot,
                    name: hit.name,
                    kcal: hit.kcal,
                    protein_g: hit.protein_g,
                    carbs_g: hit.carbs_g,
                    fat_g: hit.fat_g,
                    servings: 1,
                  });
                  appState.toast(`Logged "${hit.name}"`, 'success');
                }}
                class="h-9 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold shrink-0 cursor-pointer"
              >
                Log
              </button>
            </div>
          {/each}
          {#if offLoading}
            <p class="text-center text-xs text-[var(--text-subtle)] py-1">Searching Open Food Facts…</p>
          {/if}
          <button
            type="button"
            onclick={openAddMissingFood}
            class="w-full min-h-[44px] rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold cursor-pointer"
          >
            + Add missing food{globalSearch.trim() ? `: "${globalSearch.trim()}"` : ''}
          </button>
        </div>
      {/if}
    </div>
  {:else if tab === 'packs'}
    {#if !appState.enabledCuisinePacks.includes('ethiopian_eritrean')}
      <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <div>
          <h2 class="text-sm font-bold">Cuisine Packs</h2>
          <p class="text-xs text-[var(--text-muted)]">
            Regional packs are optional and off by default. Enable a pack to browse its presets and prioritize them in search.
          </p>
        </div>
        <button
          type="button"
          onclick={() => void appState.toggleCuisinePack('ethiopian_eritrean', true)}
          class="w-full min-h-[44px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
        >
          Enable Ethiopian &amp; Eritrean Pack
        </button>
        <a
          href={resolve('/settings')}
          class="block text-center text-xs text-[var(--text-muted)] underline"
        >
          Manage all cuisine packs in Settings
        </a>
      </div>
    {:else}
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-3">
      <input
        bind:value={search}
        placeholder="Search injera, shiro, tibs, beyaynetu..."
        class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
      />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]">
          {#each (['low', 'typical', 'high'] as const) as lvl (lvl)}
            <button
              type="button"
              onclick={() => (oilLevel = lvl)}
              class="px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition cursor-pointer {oilLevel === lvl
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-muted)]'}"
            >
              {lvl} oil
            </button>
          {/each}
        </div>
        <div class="w-32">
          <SelectTrigger
            valueLabel={mealSlot.charAt(0).toUpperCase() + mealSlot.slice(1)}
            onclick={() => (slotPickerOpen = true)}
          />
        </div>
      </div>
    </div>

    {#if editingPreset}
      <form onsubmit={savePresetEdit} class="rounded-3xl border border-[var(--accent)]/40 bg-[var(--bg-card)] p-4 space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-sm font-bold">Edit "{editingPreset.name}"</h2>
          <button type="button" onclick={() => (editingPreset = null)} class="text-xs text-[var(--text-muted)] cursor-pointer">Cancel</button>
        </div>
        <input bind:value={editServing} placeholder="Serving description" class="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs" />

        <div class="space-y-2 text-[11px]">
          <p class="font-semibold text-[var(--text-muted)]">Low oil (kcal / P / C / F)</p>
          <div class="grid grid-cols-4 gap-1.5">
            <input type="text" inputmode="decimal" bind:value={editLowKcal} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editLowP} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editLowC} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editLowF} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
          </div>
          <p class="font-semibold text-[var(--text-muted)]">Typical oil (kcal / P / C / F)</p>
          <div class="grid grid-cols-4 gap-1.5">
            <input type="text" inputmode="decimal" bind:value={editTypKcal} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editTypP} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editTypC} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editTypF} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
          </div>
          <p class="font-semibold text-[var(--text-muted)]">High oil (kcal / P / C / F)</p>
          <div class="grid grid-cols-4 gap-1.5">
            <input type="text" inputmode="decimal" bind:value={editHighKcal} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editHighP} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editHighC} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
            <input type="text" inputmode="decimal" bind:value={editHighF} class="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1.5 tabular-nums" />
          </div>
        </div>

        <div class="flex gap-2">
          <button type="submit" class="flex-1 min-h-[42px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer">Save preset</button>
          {#if editingPreset.isEdited}
            <button
              type="button"
              onclick={async () => {
                if (!editingPreset) return;
                await appState.resetEthiopianPreset(editingPreset.id);
                appState.toast('Reset to default values', 'info');
                editingPreset = null;
              }}
              class="px-3 min-h-[42px] rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer"
            >
              Reset
            </button>
          {/if}
        </div>
      </form>
    {/if}

    <div class="space-y-2.5">
      {#each filteredPresets as preset (preset.id)}
        {@const m = getPresetMacros(preset, oilLevel)}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <p class="text-sm font-semibold">{preset.name}</p>
                <span class="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase {preset.source === 'usda'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : preset.source === 'openfoodfacts'
                    ? 'bg-[var(--info)]/15 text-[var(--info)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-subtle)] border border-[var(--border)]'}">
                  {preset.source === 'usda' ? 'USDA' : preset.source === 'openfoodfacts' ? 'Open Food Facts' : 'Estimate'}
                </span>
                {#if preset.isEdited}
                  <span class="text-[10px] font-medium text-[var(--accent)]">Edited</span>
                {/if}
              </div>
              <p class="text-xs text-[var(--text-muted)]">{preset.servingDesc}</p>
            </div>
            <span class="text-base font-bold tabular-nums text-[var(--accent)] shrink-0">{m.kcal} kcal</span>
          </div>

          <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
            <span>P {m.protein_g}g · C {m.carbs_g}g · F {m.fat_g}g</span>
            <span class="text-[var(--text-subtle)]">Range: {preset.low.kcal}–{preset.high.kcal} kcal</span>
          </div>

          <div class="flex items-center gap-2 pt-1">
            <button
              type="button"
              onclick={() => logPreset(preset)}
              class="flex-1 min-h-[38px] rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:bg-[var(--accent)]/20 cursor-pointer"
            >
              Log ({oilLevel})
            </button>
            <button
              type="button"
              onclick={() => savePresetAsQuickLog(preset)}
              class="min-h-[38px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              title="Save to quick log"
            >
              + Quick
            </button>
            <button
              type="button"
              onclick={() => startEditPreset(preset)}
              class="h-[38px] w-[38px] inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              aria-label="Edit {preset.name}"
            >
              <Icon name="edit" size={14} />
            </button>
          </div>
        </div>
      {/each}
    </div>
    {/if}
  {:else if tab === 'foods'}
    {#if showForm}
      <form onsubmit={saveFood} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
        <input
          bind:value={name}
          placeholder="Food name"
          class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
        />
        <div class="grid grid-cols-2 gap-2.5">
          <input
            bind:value={servingDesc}
            placeholder="Serving (e.g. 100g)"
            class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            inputmode="decimal"
            bind:value={kcal}
            placeholder="Calories (kcal)"
            class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div class="grid grid-cols-3 gap-2">
          <input type="text" inputmode="decimal" bind:value={protein} placeholder="Protein (g)" class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs tabular-nums outline-none focus:border-[var(--protein)]" />
          <input type="text" inputmode="decimal" bind:value={carbs} placeholder="Carbs (g)" class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs tabular-nums outline-none focus:border-[var(--carbs)]" />
          <input type="text" inputmode="decimal" bind:value={fat} placeholder="Fat (g)" class="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs tabular-nums outline-none focus:border-[var(--fat)]" />
        </div>
        <Switch checked={isFavorite} label="Pin to one-tap quick log" onchange={(v) => (isFavorite = v)} />
        {#if error}
          <p class="text-xs text-[var(--danger)]">{error}</p>
        {/if}
        <button type="submit" class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm cursor-pointer">
          Save custom food
        </button>
      </form>
    {/if}

    <div class="space-y-2">
      {#each appState.activeCustomFoods as food (food.id)}
        <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold truncate">{food.name}</p>
            <p class="text-xs text-[var(--text-muted)] tabular-nums">
              {Math.round(food.kcal)} kcal · {food.serving_desc} · P {food.protein_g} C {food.carbs_g} F {food.fat_g}
            </p>
          </div>
          <button
            type="button"
            onclick={() => appState.toggleCustomFoodFavorite(food.id)}
            class="h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-[var(--bg-hover)] cursor-pointer {food.is_favorite ? 'text-[var(--warn)]' : 'text-[var(--text-subtle)]'}"
            aria-label="Toggle favorite"
          >
            <Icon name="star" size={16} filled={food.is_favorite} />
          </button>
          <button
            type="button"
            onclick={async () => {
              await appState.addFoodLog({
                meal_slot: mealSlot,
                name: food.name,
                kcal: food.kcal,
                protein_g: food.protein_g,
                carbs_g: food.carbs_g,
                fat_g: food.fat_g,
                servings: 1,
                source_food_id: food.id,
              });
              appState.toast(`Logged "${food.name}"`, 'success');
            }}
            class="h-9 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
          >
            Log
          </button>
          <button
            type="button"
            onclick={() => appState.deleteCustomFood(food.id)}
            class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
            aria-label="Delete food"
          >
            <Icon name="trash" size={15} />
          </button>
        </div>
      {:else}
        <div class="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--text-muted)]">
          No custom foods yet. Tap "New food" above or save entries from Photo Log / Ethiopian presets.
        </div>
      {/each}
    </div>
  {:else}
    <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
      <h2 class="text-sm font-semibold">Build a saved meal</h2>
      <input
        bind:value={mealName}
        placeholder="Meal name (e.g. Post-workout bowl)"
        class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"
      />
      {#if appState.activeCustomFoods.length === 0}
        <p class="text-xs text-[var(--text-muted)]">Create a couple of custom foods first to combine them into a saved meal.</p>
      {:else}
        <div class="flex flex-wrap gap-1.5">
          {#each appState.activeCustomFoods as f (f.id)}
            <button
              type="button"
              onclick={() => togglePick(f.id)}
              class="rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer {selectedFoodIds.includes(f.id)
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
            >
              {f.name}
            </button>
          {/each}
        </div>
        <button
          type="button"
          onclick={createMeal}
          disabled={!mealName.trim() || selectedFoodIds.length === 0}
          class="w-full min-h-[44px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm disabled:opacity-40 cursor-pointer"
        >
          Save meal ({selectedFoodIds.length} items)
        </button>
      {/if}
    </div>

    <div class="space-y-2">
      {#each appState.activeSavedMeals as meal (meal.id)}
        {@const kcalTotal = Math.round(meal.items.reduce((s, i) => s + i.kcal * i.servings, 0))}
        <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="text-sm font-semibold truncate">{meal.name}</p>
            <p class="text-xs text-[var(--text-muted)] tabular-nums">{meal.items.length} items · {kcalTotal} kcal</p>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              onclick={() => appState.logSavedMeal(meal, mealSlot)}
              class="h-9 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer"
            >
              Log all
            </button>
            <button
              type="button"
              onclick={() => appState.deleteSavedMeal(meal.id)}
              class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer"
              aria-label="Delete saved meal"
            >
              <Icon name="trash" size={15} />
            </button>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>

<PickerSheet
  open={slotPickerOpen}
  title="Meal slot"
  value={mealSlot}
  options={[
    { value: 'breakfast', label: 'Breakfast', badge: 'B', badgeColor: '#f59e0b' },
    { value: 'lunch', label: 'Lunch', badge: 'L', badgeColor: '#10b981' },
    { value: 'dinner', label: 'Dinner', badge: 'D', badgeColor: '#38bdf8' },
    { value: 'snack', label: 'Snack', badge: 'S', badgeColor: '#c084fc' },
  ]}
  onSelect={(v) => (mealSlot = v as MealSlot)}
  onClose={() => (slotPickerOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section="food" onClose={() => (csvOpen = false)} />

<QuickLogSheet
  open={quickLogOpen}
  initialSlot={quickLogSlot}
  editing={editingFood}
  onclose={() => (quickLogOpen = false)}
/>

{#if scannerOpen}
  {#await import('../../components/BarcodeScannerSheet.svelte') then mod}
    <mod.default
      open={scannerOpen}
      mealSlot={mealSlot}
      onClose={() => (scannerOpen = false)}
    />
  {/await}
{/if}
