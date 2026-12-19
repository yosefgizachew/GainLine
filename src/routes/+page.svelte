<script lang="ts">
import type { FoodLogRecord, MealSlot } from '#lib/db/types';
import { appState } from '#lib/state/app.svelte';
import { addDaysIso, formatShortDate, formatWeight, todayIso } from '#lib/units/convert';
import { resolve } from '$app/paths';
import Icon from '../components/Icon.svelte';
import MacroBars from '../components/MacroBars.svelte';
import ProgressRing from '../components/ProgressRing.svelte';
import QuickLogSheet from '../components/QuickLogSheet.svelte';
import ThemeToggle from '../components/ThemeToggle.svelte';

let sheetOpen = $state(false);
let sheetSlot = $state<MealSlot>('breakfast');
let editingFood = $state<FoodLogRecord | null>(null);

const slots: Array<{ key: MealSlot; label: string }> = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snack', label: 'Snacks' },
];

const isToday = $derived(appState.selectedDate === todayIso());
const dateLabel = $derived(isToday ? 'Today' : formatShortDate(appState.selectedDate));

function openAdd(slot: MealSlot) {
  editingFood = null;
  sheetSlot = slot;
  sheetOpen = true;
}

function openEdit(food: FoodLogRecord) {
  editingFood = food;
  sheetSlot = food.meal_slot;
  sheetOpen = true;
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
</script>

<div class="space-y-5">
  <!-- Header -->
  <header class="flex items-center justify-between">
    <div class="flex items-center gap-2.5">
      <div class="h-10 w-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
        <Icon name="flame" size={20} />
      </div>
      <div>
        <h1 class="text-lg font-bold tracking-tight leading-tight">TrackFuel</h1>
        <p class="text-xs text-[var(--text-muted)]">
          {#if appState.latestTrendKg !== null}
            Trend {formatWeight(appState.latestTrendKg, appState.units)}
          {:else}
            Adaptive Nutrition
          {/if}
        </p>
      </div>
    </div>
    <div class="flex items-center gap-2">
      {#if !appState.isOnline || appState.pendingOutbox > 0}
        <span class="inline-flex items-center gap-1 rounded-lg border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--warn)]">
          <Icon name="cloud" size={12} />
          {!appState.isOnline ? 'Offline' : `${appState.pendingOutbox} queued`}
        </span>
      {/if}
      <ThemeToggle />
    </div>
  </header>

  <!-- Date switcher -->
  <div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5">
    <button
      type="button"
      onclick={() => (appState.selectedDate = addDaysIso(appState.selectedDate, -1))}
      class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 transition cursor-pointer"
      aria-label="Previous day"
    >
      <Icon name="chevron-left" size={18} />
    </button>
    <button
      type="button"
      onclick={() => (appState.selectedDate = todayIso())}
      class="px-4 py-2 text-sm font-semibold rounded-xl hover:bg-[var(--bg-hover)] transition cursor-pointer"
    >
      {dateLabel}
      {#if isToday}
        <span class="ml-1.5 text-xs font-normal text-[var(--text-subtle)]">{formatShortDate(appState.selectedDate)}</span>
      {/if}
    </button>
    <button
      type="button"
      onclick={() => (appState.selectedDate = addDaysIso(appState.selectedDate, 1))}
      class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 transition cursor-pointer"
      aria-label="Next day"
    >
      <Icon name="chevron-right" size={18} />
    </button>
  </div>

  <!-- Summary Card: Ring + Macro Bars -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5">
    <div class="flex flex-col sm:flex-row items-center gap-6">
      <ProgressRing
        consumed={appState.dailyTotals.kcal}
        target={appState.profile?.target_kcal ?? 2000}
      />
      <div class="flex-1 w-full">
        <MacroBars
          protein={appState.dailyTotals.protein}
          proteinTarget={appState.profile?.protein_g ?? 150}
          carbs={appState.dailyTotals.carbs}
          carbsTarget={appState.profile?.carbs_g ?? 200}
          fat={appState.dailyTotals.fat}
          fatTarget={appState.profile?.fat_g ?? 65}
        />
        <div class="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
          <span class="text-[var(--text-muted)]">
            Est. TDEE <span class="font-semibold text-[var(--text)] tabular-nums">{appState.profile?.estimated_tdee_kcal ?? '—'}</span>
          </span>
          <div class="flex items-center gap-3">
            <a href={resolve('/dashboard')} class="font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
              Dashboard
            </a>
            <a href={resolve('/checkin')} class="font-semibold text-[var(--accent)] hover:underline">
              Check-in →
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Quick Actions: Photo Log & Ethiopian Presets -->
  <div class="grid grid-cols-2 gap-2.5">
    <a
      href={resolve('/photo')}
      class="flex items-center justify-center gap-2 min-h-[46px] rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:bg-[var(--accent)]/20 active:scale-[0.98] transition"
    >
      <Icon name="camera" size={16} />
      Log by photo
    </a>
    <a
      href={resolve('/foods')}
      class="flex items-center justify-center gap-2 min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text)] text-xs font-semibold hover:bg-[var(--bg-hover)] active:scale-[0.98] transition"
    >
      <Icon name="foods" size={16} class="text-[var(--accent)]" />
      Ethiopian presets
    </a>
  </div>

  <!-- One-tap favorites -->
  {#if appState.favoriteQuickLogs.length > 0}
    <section class="space-y-2">
      <h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1">
        One-tap quick log
      </h2>
      <div class="flex gap-2 overflow-x-auto pb-1">
        {#each appState.favoriteQuickLogs as fav (fav.id)}
          <button
            type="button"
            onclick={() => quickLogFavorite(fav.id)}
            class="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs font-medium hover:border-[var(--accent)]/60 active:scale-95 transition cursor-pointer"
          >
            <Icon name="plus" size={14} class="text-[var(--accent)]" />
            <span>{fav.name}</span>
            <span class="tabular-nums text-[var(--text-subtle)]">{Math.round(fav.kcal)}</span>
          </button>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Meal Slots -->
  <section class="space-y-3">
    {#each slots as slot (slot.key)}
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
            class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/20 active:scale-95 transition cursor-pointer"
          >
            <Icon name="plus" size={15} />
            Add
          </button>
        </div>

        {#if items.length > 0}
          <ul class="divide-y divide-[var(--border)]/50">
            {#each items as item (item.id)}
              {@const s = Number(item.servings) || 1}
              <li class="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[var(--bg-hover)]/40 transition">
                <button
                  type="button"
                  onclick={() => openEdit(item)}
                  class="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p class="text-sm font-medium truncate">
                    {item.name}
                    {#if s !== 1}
                      <span class="text-xs font-normal text-[var(--text-subtle)]">×{s}</span>
                    {/if}
                  </p>
                  <p class="text-[11px] text-[var(--text-muted)] tabular-nums">
                    P {Math.round(Number(item.protein_g) * s)}g · C {Math.round(Number(item.carbs_g) * s)}g · F {Math.round(Number(item.fat_g) * s)}g
                  </p>
                </button>
                <span class="text-sm font-semibold tabular-nums shrink-0">{Math.round(Number(item.kcal) * s)}</span>
                <button
                  type="button"
                  onclick={() => appState.deleteFoodLog(item.id)}
                  class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 active:scale-95 transition cursor-pointer shrink-0"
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
</div>

<QuickLogSheet
  open={sheetOpen}
  initialSlot={sheetSlot}
  editing={editingFood}
  onclose={() => (sheetOpen = false)}
/>
