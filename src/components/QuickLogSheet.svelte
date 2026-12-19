<script lang="ts">
import { fade, fly } from 'svelte/transition';
import * as v from 'valibot';
import type { FoodLogRecord, MealSlot } from '#lib/db/types';
import { appState } from '#lib/state/app.svelte';
import { FoodEntrySchema } from '#lib/validation/schemas';
import Icon from './Icon.svelte';

interface Props {
  open: boolean;
  initialSlot: MealSlot;
  editing?: FoodLogRecord | null;
  onclose: () => void;
}

let { open, initialSlot, editing = null, onclose }: Props = $props();

let tab = $state<'manual' | 'quick'>('manual');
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

$effect(() => {
  if (open) {
    error = null;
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
    }
  }
});

async function submit(e: SubmitEvent) {
  e.preventDefault();
  error = null;

  const payload = {
    date: appState.selectedDate,
    meal_slot: mealSlot,
    name: name.trim(),
    kcal: Number(kcal || 0),
    protein_g: Number(protein || 0),
    carbs_g: Number(carbs || 0),
    fat_g: Number(fat || 0),
    servings: Number(servings || 1),
  };

  const parsed = v.safeParse(FoodEntrySchema, payload);
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Please check your input.';
    return;
  }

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
}

async function quickAddFood(foodId: string) {
  const f = appState.activeCustomFoods.find((item) => item.id === foodId);
  if (!f) return;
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
        <button
          type="button"
          onclick={onclose}
          class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer"
          aria-label="Close"
        >
          <Icon name="x" size={18} />
        </button>
      </div>

      {#if !editing}
        <div class="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-card)] p-1 border border-[var(--border)] mb-4">
          <button
            type="button"
            onclick={() => (tab = 'manual')}
            class="min-h-[40px] rounded-lg text-sm font-medium transition cursor-pointer {tab === 'manual'
              ? 'bg-[var(--accent)] text-zinc-950'
              : 'text-[var(--text-muted)]'}"
          >
            Log Entry
          </button>
          <button
            type="button"
            onclick={() => (tab = 'quick')}
            class="min-h-[40px] rounded-lg text-sm font-medium transition cursor-pointer {tab === 'quick'
              ? 'bg-[var(--accent)] text-zinc-950'
              : 'text-[var(--text-muted)]'}"
          >
            Quick Log ({appState.activeCustomFoods.length + appState.activeSavedMeals.length})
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

      {#if tab === 'manual' || editing}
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
                type="number"
                inputmode="decimal"
                step="any"
                min="0"
                bind:value={kcal}
                placeholder="450"
                class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-servings">Servings</label>
              <input
                id="food-servings"
                type="number"
                inputmode="decimal"
                step="any"
                min="0.05"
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
                type="number"
                inputmode="decimal"
                step="any"
                min="0"
                bind:value={protein}
                placeholder="0"
                class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--protein)]"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--carbs)] mb-1" for="food-c">Carbs (g)</label>
              <input
                id="food-c"
                type="number"
                inputmode="decimal"
                step="any"
                min="0"
                bind:value={carbs}
                placeholder="0"
                class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--carbs)]"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-[var(--fat)] mb-1" for="food-f">Fat (g)</label>
              <input
                id="food-f"
                type="number"
                inputmode="decimal"
                step="any"
                min="0"
                bind:value={fat}
                placeholder="0"
                class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--fat)]"
              />
            </div>
          </div>

          {#if !editing}
            <div class="flex flex-wrap items-center gap-4 pt-1">
              <label class="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
                <input type="checkbox" bind:checked={saveAsFood} class="accent-[var(--accent)] h-4 w-4" />
                Save as custom food
              </label>
              {#if saveAsFood}
                <label class="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
                  <input type="checkbox" bind:checked={markFavorite} class="accent-[var(--accent)] h-4 w-4" />
                  Pin to quick log
                </label>
              {/if}
            </div>
          {/if}

          {#if error}
            <p class="text-xs text-[var(--danger)]">{error}</p>
          {/if}

          <button
            type="submit"
            class="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-semibold text-sm active:scale-[0.98] transition cursor-pointer"
          >
            {editing ? 'Save changes' : 'Log food'}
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
