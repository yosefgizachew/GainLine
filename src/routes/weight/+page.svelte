<script lang="ts">
import * as v from 'valibot';
import { resolve } from '$app/paths';
import { appState } from '#lib/state/app.svelte';
import {
  addDaysIso,
  displayToKg,
  formatShortDate,
  formatWeight,
  formatWeightDelta,
  kgToDisplay,
  todayIso,
} from '#lib/units/convert';
import { WeightEntrySchema } from '#lib/validation/schemas';
import type { TrendChartPoint } from '../../components/charts/Chart.svelte';
import Icon from '../../components/Icon.svelte';
import SectionCsvSheet from '../../components/SectionCsvSheet.svelte';
import DatePickerSheet from '../../components/ui/DatePickerSheet.svelte';
import SelectTrigger from '../../components/ui/SelectTrigger.svelte';

let range = $state<'2w' | '1m' | '3m'>('1m');
let date = $state(todayIso());
let datePickerOpen = $state(false);
let csvOpen = $state(false);
let weightInput = $state('');
let note = $state('');
let error = $state<string | null>(null);

// Pre-fill with latest weight on load
$effect(() => {
  if (!weightInput && appState.latestWeightKg !== null) {
    weightInput = kgToDisplay(appState.latestWeightKg, appState.units).toFixed(1);
  }
});

const rangeDays = $derived(range === '2w' ? 14 : range === '1m' ? 30 : 90);
const cutoffIso = $derived(addDaysIso(todayIso(), -(rangeDays - 1)));

const filteredTrend = $derived<TrendChartPoint[]>(
  appState.weightTrend
    .filter((p) => p.date >= cutoffIso)
    .map((p) => {
      const [y, m, d] = p.date.split('-').map(Number);
      return {
        date: new Date(Date.UTC(y, m - 1, d)),
        dateIso: p.date,
        raw: Number(kgToDisplay(p.rawKg, appState.units).toFixed(2)),
        trend: Number(kgToDisplay(p.trendKg, appState.units).toFixed(2)),
      };
    }),
);

const rangeDeltaKg = $derived.by(() => {
  const pts = appState.weightTrend.filter((p) => p.date >= cutoffIso);
  if (pts.length < 2) return null;
  return pts[pts.length - 1].trendKg - pts[0].trendKg;
});

// Lazy-load the chart wrapper chunk only when viewing /weight
const chartModule = import('../../components/charts/Chart.svelte');

async function submit(e: SubmitEvent) {
  e.preventDefault();
  error = null;
  const weightKg = displayToKg(Number(weightInput), appState.units);
  const parsed = v.safeParse(WeightEntrySchema, {
    date,
    weight_kg: weightKg,
    note: note.trim(),
  });
  if (!parsed.success) {
    error = parsed.issues[0]?.message ?? 'Enter a valid weight.';
    return;
  }
  await appState.logWeight(parsed.output.date, parsed.output.weight_kg, parsed.output.note ?? '');
  note = '';
  appState.toast(`Logged ${formatWeight(parsed.output.weight_kg, appState.units)}`, 'success');
}

const recentLogs = $derived([...appState.activeWeights].reverse().slice(0, 14));
</script>

<div class="space-y-5">
  <header class="flex items-center justify-between gap-2">
    <div>
      <h1 class="text-xl font-bold tracking-tight">Progress</h1>
      <p class="text-xs text-[var(--text-muted)]">Weight trend, adaptive check-in, cardio &amp; long-range charts.</p>
    </div>
    <button
      type="button"
      onclick={() => (csvOpen = true)}
      class="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-muted)] cursor-pointer shrink-0"
    >
      CSV
    </button>
  </header>

  <nav aria-label="Progress sections" class="grid grid-cols-4 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-1 text-[11px] font-semibold">
    <a href={resolve('/weight')} class="min-h-[38px] rounded-xl flex items-center justify-center bg-[var(--accent)] text-[var(--accent-fg)]">Weight</a>
    <a href={resolve('/checkin')} class="min-h-[38px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]">Check-in</a>
    <a href={resolve('/cardio')} class="min-h-[38px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]">Cardio</a>
    <a href={resolve('/dashboard')} class="min-h-[38px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]">Charts</a>
  </nav>

  <!-- Summary stats -->
  <div class="grid grid-cols-3 gap-2.5">
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
      <p class="text-[11px] text-[var(--text-subtle)]">Trend</p>
      <p class="mt-0.5 text-base font-bold tabular-nums text-[var(--accent)]">
        {appState.latestTrendKg !== null ? formatWeight(appState.latestTrendKg, appState.units) : '—'}
      </p>
    </div>
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
      <p class="text-[11px] text-[var(--text-subtle)]">Latest</p>
      <p class="mt-0.5 text-base font-bold tabular-nums">
        {appState.latestWeightKg !== null ? formatWeight(appState.latestWeightKg, appState.units) : '—'}
      </p>
    </div>
    <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5">
      <p class="text-[11px] text-[var(--text-subtle)]">{range} change</p>
      <p class="mt-0.5 text-base font-bold tabular-nums">
        {rangeDeltaKg !== null ? formatWeightDelta(rangeDeltaKg, appState.units) : '—'}
      </p>
    </div>
  </div>

  <!-- Chart card -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <div class="flex items-center justify-between">
      <h2 class="text-sm font-semibold">Trend chart</h2>
      <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]">
        {#each (['2w', '1m', '3m'] as const) as r (r)}
          <button
            type="button"
            onclick={() => (range = r)}
            class="px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer {range === r
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)]'}"
          >
            {r}
          </button>
        {/each}
      </div>
    </div>

    {#await chartModule}
      <div class="h-[240px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>
    {:then mod}
      {@const Chart = mod.default}
      <Chart data={filteredTrend} unitLabel={appState.units} height={240} />
    {:catch}
      <div class="h-[240px] rounded-2xl border border-[var(--danger)]/30 flex items-center justify-center text-sm text-[var(--danger)]">
        Could not load chart component.
      </div>
    {/await}
  </section>

  <!-- Log form -->
  <form onsubmit={submit} class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <h2 class="text-sm font-semibold">Log weigh-in</h2>
    <div class="grid grid-cols-2 gap-3">
      <SelectTrigger
        label="Date"
        valueLabel={formatShortDate(date)}
        onclick={() => (datePickerOpen = true)}
      />
      <div>
        <label for="w-val" class="block text-xs text-[var(--text-muted)] mb-1">Weight ({appState.units})</label>
        <input
          id="w-val"
          type="number"
          inputmode="decimal"
          step="0.1"
          bind:value={weightInput}
          placeholder="78.0"
          class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none focus:border-[var(--accent)]"
        />
      </div>
    </div>
    <input
      bind:value={note}
      placeholder="Optional note (e.g. salty dinner, morning fasted)"
      class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"
    />
    {#if error}
      <p class="text-xs text-[var(--danger)]">{error}</p>
    {/if}
    <button
      type="submit"
      class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-semibold text-sm active:scale-[0.98] transition cursor-pointer"
    >
      Save weigh-in
    </button>
  </form>

  <!-- Recent weigh-ins -->
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
    <div class="px-4 py-3 border-b border-[var(--border)]/70">
      <h2 class="text-sm font-semibold">Recent entries</h2>
    </div>
    {#if recentLogs.length === 0}
      <p class="p-5 text-sm text-center text-[var(--text-muted)]">No weigh-ins yet.</p>
    {:else}
      <ul class="divide-y divide-[var(--border)]/50">
        {#each recentLogs as entry (entry.id)}
          <li class="flex items-center justify-between px-4 py-3">
            <div class="min-w-0">
              <p class="text-sm font-medium">{formatShortDate(entry.date)}</p>
              {#if entry.note}
                <p class="text-xs text-[var(--text-subtle)] truncate">{entry.note}</p>
              {/if}
            </div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-bold tabular-nums">{formatWeight(Number(entry.weight_kg), appState.units)}</span>
              <button
                type="button"
                onclick={() => appState.deleteWeight(entry.id)}
                class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer"
                aria-label="Delete weigh-in"
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
</div>

<DatePickerSheet
  open={datePickerOpen}
  value={date}
  onSelect={(d) => (date = d)}
  onClose={() => (datePickerOpen = false)}
/>

<SectionCsvSheet open={csvOpen} section="weight" onClose={() => (csvOpen = false)} />
