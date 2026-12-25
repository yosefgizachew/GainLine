<script lang="ts">
import { fade, fly } from 'svelte/transition';
import * as v from 'valibot';
import type { FoodLogRecord, MealSlot } from '#lib/db/types';
import {
  type CompactUsdaTuple,
  type FoodSearchHit,
  loadUsdaCompactIndex,
  rankLocalFoodHits,
  searchOpenFoodFactsText,
} from '#lib/foods/search';
import { assertUniqueKeys } from '#lib/utils/keys';
import { appState } from '#lib/state/app.svelte';
import { FoodEntrySchema } from '#lib/validation/schemas';
import Icon from './Icon.svelte';
import Switch from './ui/Switch.svelte';

interface Props {
  open: boolean;
  initialSlot: MealSlot;
  editing?: FoodLogRecord | null;
  onclose: () => void;
}

let { open, initialSlot, editing = null, onclose }: Props = $props();

let tab = $state<'search' | 'manual' | 'quick'>('search');
let scannerOpen = $state(false);
let searchQuery = $state('');
let usdaRows = $state<CompactUsdaTuple[]>([]);
let usdaLoading = $state(false);
let offHits = $state<FoodSearchHit[]>([]);
let offLoading = $state(false);
let searchDebounce: ReturnType<typeof setTimeout> | null = null;
let searchAbort: AbortController | null = null;
let submitting = $state(false);

let name = $state('');
let mealSlot = $state<MealSlot>('breakfast');
let kcal = $state('');
let protein = $state('');
let carbs = $state('');
let fat = $state('');
let servings = $state('1');
let saveAsFood = $state(false);
let markFavorite = $state(false);
let error = $state<string | null>(null);

function cleanNum(val: string): number {
  return Number(String(val).replace(',', '.').trim() || 0);
}

$effect(() => {
  if (open) {
    error = null;
    submitting = false;
    if (editing) {
      tab = 'manual';
      name = editing.name;
      mealSlot = editing.meal_slot;
      kcal = String(editing.kcal);
      protein = String(editing.protein_g);
      carbs = String(editing.carbs_g);
      fat = String(editing.fat_g);
      servings = String(editing.servings);
      saveAsFood = false;
      markFavorite = false;
    } else {
      mealSlot = initialSlot;
      name = '';
      kcal = '';
      protein = '';
      carbs = '';
      fat = '';
      servings = '1';
      saveAsFood = false;
      markFavorite = false;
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
  }
});

const localHits = $derived.by(() => {
  const q = searchQuery.trim();
  if (!q) return [];
  return rankLocalFoodHits(q, {
    customFoods: appState.activeCustomFoods,
    recentFoods: appState.foods.slice(0, 30),
    enabledCuisinePacks: appState.enabledCuisinePacks,
    presetOverrides: appState.presetOverrides,
    usdaRows,
    limit: 30,
  });
});

const combinedHits = $derived.by(() => {
  if (offHits.length === 0) return assertUniqueKeys(localHits, (h) => `${h.source}:${h.id}`, 'quickLogLocal');
  const seen = new Set(localHits.map((h) => h.name.toLowerCase()));
  return assertUniqueKeys(
    [...localHits, ...offHits.filter((h) => !seen.has(h.name.toLowerCase()))],
    (h) => `${h.source}:${h.id}`,
    'quickLogCombined',
  );
});

function handleSearchInput() {
  if (searchDebounce) clearTimeout(searchDebounce);
  if (searchAbort) searchAbort.abort();
  offHits = [];
  const q = searchQuery.trim();
  if (q.length < 3 || !appState.isOnline) return;
  searchDebounce = setTimeout(async () => {
    const ctrl = new AbortController();
    searchAbort = ctrl;
    offLoading = true;
    try {
      const hits = await searchOpenFoodFactsText(q, ctrl.signal, appState.region.countryCode);
      if (!ctrl.signal.aborted) {
        offHits = hits;
      }
    } catch {
      // Ignore abort / network errors
    } finally {
      if (!ctrl.signal.aborted) offLoading = false;
    }
  }, 350);
}

async function logSearchHit(hit: FoodSearchHit) {
  if (submitting) return;
  submitting = true;
  try {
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
    onclose();
  } finally {
    submitting = false;
  }
}

function prefillFromHit(hit: FoodSearchHit) {
  name = hit.name;
  kcal = String(hit.kcal);
  protein = String(hit.protein_g);
  carbs = String(hit.carbs_g);
  fat = String(hit.fat_g);
  servings = '1';
  tab = 'manual';
}

async function submit(e: SubmitEvent) {
  e.preventDefault();
  if (submitting) return;
  error = null;

  const payload = {
    date: appState.selectedDate,
    meal_slot: mealSlot,
    name: name.trim(),
    kcal: cleanNum(kcal),
    protein_g: cleanNum(protein),
    carbs_g: cleanNum(carbs),
    fat_g: cleanNum(fat),
    servings: cleanNum(servings || '1'),
  };

  const parsed = v.safeParse(FoodEntrySchema, payload);
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Please check your input.';
    return;
  }

  submitting = true;
  try {
    if (editing) {
      await appState.updateFoodLog(editing.id, parsed.output);
      appState.toast(`Updated "${parsed.output.name}"`, 'success');
    } else {
      await appState.addFoodLog(parsed.output);
      if (saveAsFood) {
        await appState.saveCustomFood({
          name: parsed.output.name,
          serving_desc: '1 serving',
          kcal: parsed.output.kcal,
          protein_g: parsed.output.protein_g,
          carbs_g: parsed.output.carbs_g,
          fat_g: parsed.output.fat_g,
          is_favorite: markFavorite,
        });
      }
      appState.toast(`Logged "${parsed.output.name}"`, 'success');
    }
    onclose();
  } finally {
    submitting = false;
  }
}

async function quickAddFood(foodId: string) {
  if (submitting) return;
  const f = appState.activeCustomFoods.find((item) => item.id === foodId);
  if (!f) return;
  submitting = true;
  try {
    await appState.addFoodLog({
      meal_slot: mealSlot,
      name: f.name,
      kcal: f.kcal,
      protein_g: f.protein_g,
      carbs_g: f.carbs_g,
      fat_g: f.fat_g,
      servings: 1,
      source_food_id: f.id,
    });
    appState.toast(`Added "${f.name}"`, 'success');
    onclose();
  } finally {
    submitting = false;
  }
}

const slotLabels: Array<{ value: MealSlot; label: string }> = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
    <button
      type="button"
      class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default"
      transition:fade={{ duration: 160 }}
      onclick={onclose}
      aria-label="Close food sheet"
    ></button>

    <div
      transition:fly={{ y: 320, duration: 240 }}
      class="relative z-10 w-full max-w-lg rounded-t-3xl border-t border-x border-[var(--border)] bg-[var(--bg-elevated)] px-5 pt-4 pb-6 pb-safe max-h-[90vh] overflow-y-auto"
    >
      <div class="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]"></div>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-bold tracking-tight">
          {editing ? 'Edit food entry' : 'Add food'}
        </h2>
        <div class="flex items-center gap-1.5">
          {#if !editing}
            <button
              type="button"
              onclick={() => (scannerOpen = true)}
              class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <Icon name="camera" size={14} />
              Scan
            </button>
          {/if}
          <button
            type="button"
            onclick={onclose}
            class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
            aria-label="Close"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
      </div>

      {#if !editing}
        <div class="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-card)] p-1 border border-[var(--border)] mb-4">
          <button
            type="button"
            onclick={() => (tab = 'search')}
            class="min-h-[40px] rounded-lg text-xs font-medium transition cursor-pointer {tab === 'search'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)]'}"
          >
            Search
          </button>
          <button
            type="button"
            onclick={() => (tab = 'manual')}
            class="min-h-[40px] rounded-lg text-xs font-medium transition cursor-pointer {tab === 'manual'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)]'}"
          >
            Manual
          </button>
          <button
            type="button"
            onclick={() => (tab = 'quick')}
            class="min-h-[40px] rounded-lg text-xs font-medium transition cursor-pointer {tab === 'quick'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)]'}"
          >
            Quick ({appState.activeCustomFoods.length + appState.activeSavedMeals.length})
          </button>
        </div>
      {/if}

      <div class="grid grid-cols-4 gap-1.5 mb-4">
        {#each slotLabels as s (s.value)}
          <button
            type="button"
            onclick={() => (mealSlot = s.value)}
            class="min-h-[38px] rounded-xl text-xs font-medium border transition cursor-pointer {mealSlot === s.value
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
              : 'border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]'}"
          >
            {s.label}
          </button>
        {/each}
      </div>

      {#if tab === 'search' && !editing}
        <div class="space-y-3">
          <div class="relative">
            <input
              bind:value={searchQuery}
              oninput={handleSearchInput}
              placeholder="Search chicken, injera, shiro, oats..."
              class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] pl-3.5 pr-10 text-sm outline-none focus:border-[var(--accent)]"
            />
            {#if searchQuery}
              <button
                type="button"
                onclick={() => {
                  searchQuery = '';
                  offHits = [];
                }}
                class="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-muted)] cursor-pointer"
                aria-label="Clear search"
              >
                <Icon name="x" size={14} />
              </button>
            {/if}
          </div>

          <div class="space-y-2 max-h-[46vh] overflow-y-auto">
            {#if usdaLoading && searchQuery.trim().length > 0}
              {#each [1, 2, 3] as n (n)}
                <div class="h-16 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] animate-pulse"></div>
              {/each}
            {:else if searchQuery.trim().length === 0}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-5 text-center text-xs text-[var(--text-muted)] space-y-2">
                <p>Search USDA, Open Food Facts &amp; custom foods, or scan a barcode.</p>
                <button
                  type="button"
                  onclick={() => (scannerOpen = true)}
                  class="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Icon name="camera" size={14} />
                  Scan barcode
                </button>
              </div>
            {:else if combinedHits.length === 0 && !offLoading}
              <div class="rounded-2xl border border-dashed border-[var(--border)] p-5 text-center text-xs text-[var(--text-muted)]">
                No matches for "{searchQuery}". Switch to Manual to log it.
              </div>
            {:else}
              {#each combinedHits as hit (`${hit.source}:${hit.id}`)}
                <div class="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5">
                  <button
                    type="button"
                    onclick={() => prefillFromHit(hit)}
                    class="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p class="text-sm font-semibold truncate">{hit.name}</p>
                    <p class="text-[11px] text-[var(--text-muted)] tabular-nums truncate">
                      {hit.servingDesc} · {Math.round(hit.kcal)} kcal · P {hit.protein_g}g C {hit.carbs_g}g F {hit.fat_g}g
                    </p>
                  </button>
                  <span class="rounded-md bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium uppercase text-[var(--text-subtle)] shrink-0">
                    {hit.source === 'openfoodfacts' ? 'OFF' : hit.source}
                  </span>
                  <button
                    type="button"
                    disabled={submitting}
                    onclick={() => logSearchHit(hit)}
                    class="h-9 px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold shrink-0 disabled:opacity-50 cursor-pointer"
                  >
                    Log
                  </button>
                </div>
              {/each}
              {#if offLoading}
                <p class="text-center text-[11px] text-[var(--text-subtle)] py-1">Searching Open Food Facts…</p>
              {/if}
            {/if}
          </div>
        </div>
      {:else if tab === 'manual' || editing}
        <form onsubmit={submit} class="space-y-3.5">
          <div>
            <label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-name">Food name</label>
            <input
              id="food-name"
              bind:value={name}
              placeholder="e.g. Chicken breast & rice"
              class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-kcal">Calories (kcal)</label>
              <input
                id="food-kcal"
                type="text"
                inputmode="decimal"
                onfocus={(e) => e.currentTarget.select()}
                bind:value={kcal}
                placeholder="450"
                class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-servings">Servings</label>
              <input
                id="food-servings"
                type="text"
                inputmode="decimal"
                onfocus={(e) => e.currentTarget.select()}
                bind:value={servings}
                class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2.5">
            <div>
              <label class="block text-xs font-medium text-[var(--protein)] mb-1" for="food-p">Protein (g)</label>
              <input
                id="food-p"
                type="text"
                inputmode="decimal"
                onfocus={(e) => e.currentTarget.select()}
                bind:value={protein}
                placeholder="0"
                class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--protein)]"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--carbs)] mb-1" for="food-c">Carbs (g)</label>
              <input
                id="food-c"
                type="text"
                inputmode="decimal"
                onfocus={(e) => e.currentTarget.select()}
                bind:value={carbs}
                placeholder="0"
                class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--carbs)]"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--fat)] mb-1" for="food-f">Fat (g)</label>
              <input
                id="food-f"
                type="text"
                inputmode="decimal"
                onfocus={(e) => e.currentTarget.select()}
                bind:value={fat}
                placeholder="0"
                class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--fat)]"
              />
            </div>
          </div>

          {#if !editing}
            <div class="space-y-1 pt-1">
              <Switch checked={saveAsFood} label="Save as custom food" onchange={(v) => (saveAsFood = v)} />
              {#if saveAsFood}
                <Switch checked={markFavorite} label="Pin to quick log" onchange={(v) => (markFavorite = v)} />
              {/if}
            </div>
          {/if}

          {#if error}
            <p class="text-xs text-[var(--danger)]">{error}</p>
          {/if}

          <button
            type="submit"
            disabled={submitting}
            class="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm active:scale-[0.98] transition cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Saving...' : editing ? 'Save changes' : 'Log food'}
          </button>
        </form>
      {:else}
        <div class="space-y-2 max-h-[50vh] overflow-y-auto">
          {#if appState.activeSavedMeals.length > 0}
            <p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1 pt-1">Saved Meals</p>
            {#each appState.activeSavedMeals as meal (meal.id)}
              {@const sumKcal = Math.round(meal.items.reduce((s, i) => s + i.kcal * i.servings, 0))}
              <button
                type="button"
                onclick={async () => {
                  await appState.logSavedMeal(meal, mealSlot);
                  onclose();
                }}
                class="w-full flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-left hover:bg-[var(--bg-hover)] active:scale-[0.99] transition cursor-pointer"
              >
                <div>
                  <p class="text-sm font-semibold">{meal.name}</p>
                  <p class="text-xs text-[var(--text-muted)]">{meal.items.length} items</p>
                </div>
                <span class="text-sm font-bold tabular-nums text-[var(--accent)]">{sumKcal} kcal</span>
              </button>
            {/each}
          {/if}

          {#if appState.activeCustomFoods.length > 0}
            <p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1 pt-2">Custom Foods</p>
            {#each appState.activeCustomFoods as food (food.id)}
              <button
                type="button"
                onclick={() => quickAddFood(food.id)}
                class="w-full flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-left hover:bg-[var(--bg-hover)] active:scale-[0.99] transition cursor-pointer"
              >
                <div class="min-w-0 pr-3">
                  <p class="text-sm font-semibold truncate flex items-center gap-1.5">
                    {#if food.is_favorite}
                      <Icon name="star" size={13} filled class="text-[var(--warn)] shrink-0" />
                    {/if}
                    {food.name}
                  </p>
                  <p class="text-xs text-[var(--text-muted)] tabular-nums">
                    {food.serving_desc} · P {food.protein_g}g · C {food.carbs_g}g · F {food.fat_g}g
                  </p>
                </div>
                <span class="text-sm font-bold tabular-nums text-[var(--accent)] shrink-0">{Math.round(food.kcal)}</span>
              </button>
            {/each}
          {/if}

          {#if appState.activeCustomFoods.length === 0 && appState.activeSavedMeals.length === 0}
            <div class="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--text-muted)]">
              No saved foods yet. Log a food and check "Save as custom food", or add items in the Foods tab.
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/if}

{#if scannerOpen}
  {#await import('./BarcodeScannerSheet.svelte') then mod}
    <mod.default
      open={scannerOpen}
      mealSlot={mealSlot}
      onClose={() => {
        scannerOpen = false;
        onclose();
      }}
    />
  {/await}
{/if}
