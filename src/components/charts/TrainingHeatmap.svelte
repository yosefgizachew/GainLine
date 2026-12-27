<script lang="ts">
import type { ConsistencySummary } from '#lib/analytics/types';
import { addDaysIso, todayIso } from '#lib/units/convert';

interface Props {
  consistency: ConsistencySummary;
  weeksToShow?: number;
}

let { consistency, weeksToShow = 8 }: Props = $props();

const dayMap = $derived(new Map(consistency.heatmapDays.map((d) => [d.dateIso, d])));
const totalDays = $derived(weeksToShow * 7);
const gridDays = $derived.by(() => {
  const end = todayIso();
  const out: Array<{ dateIso: string; count: number; volumeKg: number }> = [];
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const iso = addDaysIso(end, -i);
    const hit = dayMap.get(iso);
    out.push({ dateIso: iso, count: hit?.count ?? 0, volumeKg: hit?.volumeKg ?? 0 });
  }
  return out;
});

const maxWeekday = $derived(Math.max(1, ...consistency.weekdayCounts.map((w) => w.count)));
</script>

<div class="space-y-4">
  <div>
    <p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-2">
      Training Activity Heatmap (last {weeksToShow}w)
    </p>
    <div class="grid grid-cols-7 gap-1.5">
      {#each gridDays as d (d.dateIso)}
        <div
          title="{d.dateIso}: {d.count} workout(s), {d.volumeKg} kg"
          class="aspect-square rounded-md border border-[var(--border)]/50 transition {d.count === 0
            ? 'bg-[var(--bg-elevated)]'
            : d.volumeKg > 8000
              ? 'bg-[var(--accent)]'
              : d.volumeKg > 3000
                ? 'bg-[var(--accent)]/65'
                : 'bg-[var(--accent)]/35'}"
        ></div>
      {/each}
    </div>
  </div>

  <div>
    <p class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-2">
      Training-Day Distribution
    </p>
    <div class="grid grid-cols-7 gap-1.5 items-end h-16">
      {#each consistency.weekdayCounts as w (w.dayIndex)}
        {@const pct = w.count > 0 ? Math.max(18, Math.round((w.count / maxWeekday) * 100)) : 8}
        <div class="flex flex-col items-center gap-1 h-full justify-end">
          <div
            class="w-full rounded-t-md transition-all {w.count > 0 ? 'bg-[var(--accent)]' : 'bg-[var(--bg-elevated)]'}"
            style:height="{pct}%"
            title="{w.label}: {w.count} workouts"
          ></div>
          <span class="text-[10px] text-[var(--text-muted)]">{w.label}</span>
        </div>
      {/each}
    </div>
  </div>
</div>
