<script lang="ts">
  import type { ExerciseStrengthSeries } from '#lib/lifting/summaries';
  import { kgToDisplay, type UnitSystem } from '#lib/units/convert';
  import Chart from './Chart.svelte';

  interface Props {
    series: ExerciseStrengthSeries[];
    units: UnitSystem;
    range: '4w' | '12w' | '1y' | 'all';
    onRangeChange: (r: '4w' | '12w' | '1y' | 'all') => void;
  }

  let { series, units, range, onRangeChange }: Props = $props();
  let selectedId = $state<string | null>(null);

  const activeSeries = $derived.by(() => {
    if (series.length === 0) return null;
    return series.find((s) => s.exerciseId === selectedId) ?? series[0];
  });

  const chartPoints = $derived.by(() => {
    if (!activeSeries) return [];
    return activeSeries.points.map((p) => ({
      date: p.date,
      dateIso: p.dateIso,
      raw: Number(kgToDisplay(p.raw, units).toFixed(1)),
      trend: Number(kgToDisplay(p.trend, units).toFixed(1)),
    }));
  });
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between gap-2">
    <div class="flex gap-1 overflow-x-auto pb-0.5">
      {#each series as s (s.exerciseId)}
        {@const isOn = activeSeries?.exerciseId === s.exerciseId}
        <button
          type="button"
          onclick={() => (selectedId = s.exerciseId)}
          class="shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer {isOn
            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
            : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
        >
          {s.exerciseName}
        </button>
      {/each}
    </div>
    <div class="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5 shrink-0">
      {#each (['4w', '12w', '1y', 'all'] as const) as r (r)}
        <button
          type="button"
          onclick={() => onRangeChange(r)}
          class="px-2 py-0.5 text-[10px] font-semibold uppercase rounded-md cursor-pointer {range === r
            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
            : 'text-[var(--text-muted)]'}"
        >
          {r}
        </button>
      {/each}
    </div>
  </div>

  {#if chartPoints.length >= 2}
    <Chart data={chartPoints} unitLabel="e1RM ({units})" height={190} />
  {:else if chartPoints.length === 1}
    <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
      {activeSeries?.exerciseName}: {chartPoints[0].raw} {units} e1RM (log 1 more session to plot trend).
    </div>
  {:else}
    <div class="rounded-2xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--text-muted)]">
      No sets in this range yet.
    </div>
  {/if}
</div>
