<script lang="ts">
import { computeNutritionRanges } from '#lib/adaptive/ranges';
import { appState } from '#lib/state/app.svelte';
import { formatShortDate, formatWeightDelta } from '#lib/units/convert';
import Icon from '../../components/Icon.svelte';
import ProgressSubNav from '../../components/ProgressSubNav.svelte';

let windowDays = $state(21);
let appliedNow = $state(false);

const preview = $derived(appState.computeCheckin(windowDays));
const previewRanges = $derived.by(() => {
  if (!preview || !appState.profile) return null;
  return computeNutritionRanges({
    tdeeKcal: preview.estimatedTdeeKcal,
    targetKcal: preview.newTargetKcal,
    weightKg: appState.latestTrendKg ?? appState.latestWeightKg ?? 75,
    goal: appState.profile.goal,
    preferredMacros: {
      proteinG: appState.profile.protein_g,
      carbsG: appState.profile.carbs_g,
      fatG: appState.profile.fat_g,
    },
    usableDays: preview.usableDays,
    weighInCount: preview.weighInCount,
  });
});

async function applyUpdate() {
  if (!preview) return;
  await appState.applyCheckin(preview);
  appliedNow = true;
  setTimeout(() => (appliedNow = false), 2500);
}
</script>

<div class="space-y-5">
  <header class="flex items-start justify-between gap-3">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Weekly check-in</h1>
      <p class="text-xs text-[var(--text-muted)]">
        Adaptive expenditure calculated from intake and trend weight only (no cardio double-counting).
      </p>
    </div>
  </header>

  <ProgressSubNav />

  <!-- Window selector -->
  <div class="grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]">
    {#each ([14, 21, 28] as const) as w (w)}
      <button
        type="button"
        onclick={() => (windowDays = w)}
        class="min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer {windowDays === w
          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
          : 'text-[var(--text-muted)]'}"
      >
        {w} days
      </button>
    {/each}
  </div>

  {#if preview}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
      <div class="flex items-center justify-between">
        <span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold {preview.status === 'updated'
          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
          : preview.status === 'blended'
            ? 'bg-[var(--info)]/15 text-[var(--info)]'
            : 'bg-[var(--warn)]/15 text-[var(--warn)]'}">
          {#if preview.status === 'updated'}
            <Icon name="check" size={13} /> Ready to update
          {:else if preview.status === 'blended'}
            <Icon name="checkin" size={13} /> Early blend
          {:else}
            <Icon name="alert" size={13} /> Not enough data yet
          {/if}
        </span>
        <span class="text-xs text-[var(--text-subtle)] tabular-nums">
          {preview.usableDays}/{preview.windowDays} days · {preview.weighInCount} weigh-ins
        </span>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5">
          <p class="text-[11px] text-[var(--text-subtle)]">Trend change</p>
          <p class="mt-0.5 text-lg font-bold tabular-nums">
            {preview.trendChangeKg !== null ? formatWeightDelta(preview.trendChangeKg, appState.units) : '—'}
          </p>
        </div>
        <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5">
          <p class="text-[11px] text-[var(--text-subtle)]">Avg intake</p>
          <p class="mt-0.5 text-lg font-bold tabular-nums">
            {preview.avgIntakeKcal !== null ? `${preview.avgIntakeKcal} kcal` : '—'}
          </p>
        </div>
        <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5">
          <p class="text-[11px] text-[var(--text-subtle)]">Est. Expenditure (TDEE)</p>
          <p class="mt-0.5 text-base font-bold tabular-nums text-[var(--info)]">
            {previewRanges ? `${previewRanges.tdee.min.toLocaleString()}–${previewRanges.tdee.max.toLocaleString()} kcal` : `${preview.estimatedTdeeKcal} kcal`}
          </p>
          <p class="text-[10px] text-[var(--text-muted)] tabular-nums">Central: {preview.estimatedTdeeKcal} kcal</p>
        </div>
        <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5">
          <p class="text-[11px] text-[var(--text-subtle)]">Recommended Intake</p>
          <p class="mt-0.5 text-base font-bold tabular-nums text-[var(--accent)] flex flex-wrap items-center gap-1">
            {previewRanges ? `${previewRanges.calories.min.toLocaleString()}–${previewRanges.calories.max.toLocaleString()} kcal` : `${preview.newTargetKcal} kcal`}
            {#if preview.deltaTargetKcal !== 0}
              <span class="text-xs font-semibold {preview.deltaTargetKcal > 0 ? 'text-[var(--accent)]' : 'text-[var(--warn)]'}">
                ({preview.deltaTargetKcal > 0 ? '+' : ''}{preview.deltaTargetKcal})
              </span>
            {/if}
          </p>
          <p class="text-[10px] text-[var(--text-muted)] tabular-nums">
            Pref: {preview.newTargetKcal} kcal · {previewRanges?.confidence ?? 'low'} confidence
          </p>
        </div>
      </div>

      <p class="text-sm leading-relaxed text-[var(--text-muted)]">
        {preview.explanation}
      </p>

      <button
        type="button"
        onclick={applyUpdate}
        class="w-full min-h-[50px] rounded-2xl font-semibold text-sm active:scale-[0.98] transition cursor-pointer {preview.status === 'not_enough_data'
          ? 'border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)]'
          : 'bg-[var(--accent)] text-[var(--accent-fg)]'}"
      >
        {#if appliedNow}
          Check-in saved!
        {:else if preview.status === 'not_enough_data'}
          Log check-in (keep {preview.prevTargetKcal} kcal)
        {:else}
          Apply new target ({preview.newTargetKcal} kcal)
        {/if}
      </button>
    </section>
  {/if}

  <!-- History -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
    <div class="px-4 py-3 border-b border-[var(--border)]/70">
      <h2 class="text-sm font-semibold">Check-in history</h2>
    </div>
    {#if appState.checkins.length === 0}
      <p class="p-5 text-sm text-center text-[var(--text-muted)]">
        No check-ins recorded yet. Keep logging food and daily weight — your target updates smoothly over time.
      </p>
    {:else}
      <ul class="divide-y divide-[var(--border)]/50">
        {#each appState.checkins as c (c.id)}
          <li class="px-4 py-3.5 space-y-1">
            <div class="flex items-center justify-between">
              <span class="text-sm font-semibold">{formatShortDate(c.date)}</span>
              <span class="text-xs font-bold tabular-nums text-[var(--accent)]">
                {c.prev_target_kcal} → {c.new_target_kcal} kcal
              </span>
            </div>
            <p class="text-xs text-[var(--text-muted)] leading-relaxed">{c.explanation}</p>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>
