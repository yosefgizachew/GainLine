<script lang="ts">
import type { IntensityScatterPoint } from '#lib/analytics/types';

interface Props {
  points: IntensityScatterPoint[];
  height?: number;
}

let { points, height = 200 }: Props = $props();
let selected = $state<IntensityScatterPoint | null>(null);

const w = 360;
const pad = { top: 14, right: 14, bottom: 28, left: 38 };
const plotW = w - pad.left - pad.right;
const plotH = $derived(height - pad.top - pad.bottom);

const maxReps = $derived(Math.max(15, ...points.map((p) => p.reps)));

function xAt(reps: number): number {
  return pad.left + (Math.min(maxReps, Math.max(1, reps)) / maxReps) * plotW;
}

function yAt(loadPct: number): number {
  const clamped = Math.min(100, Math.max(30, loadPct));
  return pad.top + plotH - ((clamped - 30) / 70) * plotH;
}

function colorFor(bucket: IntensityScatterPoint['bucket']): string {
  if (bucket === 'technical_failure') return 'var(--danger)';
  if (bucket === 'close_to_failure') return 'var(--accent)';
  if (bucket === 'hard_rir3') return '#38bdf8';
  if (bucket === 'lower_effort') return '#a1a1aa';
  return 'var(--text-subtle)';
}
</script>

{#if points.length === 0}
  <p class="py-6 text-xs text-[var(--text-muted)] text-center">
    Log working sets with load and reps to visualize %1RM vs reps.
  </p>
{:else}
  <div class="space-y-2 select-none">
    <svg viewBox="0 0 {w} {height}" class="w-full h-auto overflow-visible" role="img" aria-label="Load percentage versus reps scatter plot">
      {#each [40, 60, 80, 100] as pct (pct)}
        {@const y = yAt(pct)}
        <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="var(--border)" stroke-opacity="0.6" stroke-dasharray="3 3" />
        <text x={pad.left - 6} y={y} text-anchor="end" dominant-baseline="middle" font-size="9" fill="var(--text-subtle)">
          {pct}%
        </text>
      {/each}

      {#each [5, 10, 15, 20] as rep (rep)}
        {#if rep <= maxReps}
          {@const x = xAt(rep)}
          <text x={x} y={height - 8} text-anchor="middle" font-size="9" fill="var(--text-subtle)">
            {rep}r
          </text>
        {/if}
      {/each}

      {#each points as pt, i (`${pt.exerciseId}-${pt.reps}-${pt.relativeLoadPct}-${i}`)}
        <circle
          cx={xAt(pt.reps)}
          cy={yAt(pt.relativeLoadPct)}
          r={selected === pt ? 5.5 : 3.6}
          fill={colorFor(pt.bucket)}
          fill-opacity="0.82"
          role="button"
          tabindex="0"
          aria-label="{pt.exerciseName}: {pt.relativeLoadPct}% e1RM for {pt.reps} reps"
          class="cursor-pointer outline-none"
          onclick={() => (selected = selected === pt ? null : pt)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              selected = selected === pt ? null : pt;
            }
          }}
        />
      {/each}
    </svg>

    {#if selected}
      <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs flex items-center justify-between gap-2">
        <span class="font-semibold truncate">{selected.exerciseName}</span>
        <span class="tabular-nums text-[var(--text-muted)] shrink-0">
          {selected.relativeLoadPct}% e1RM × {selected.reps} reps
          {selected.rir !== null ? `· RIR ${selected.rir}` : ''}
        </span>
      </div>
    {/if}

    <div class="flex flex-wrap items-center justify-center gap-3 text-[10px] text-[var(--text-muted)]">
      <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-[var(--danger)]"></span>Tech failure</span>
      <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-[var(--accent)]"></span>RIR 1–2</span>
      <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-sky-400"></span>RIR 3</span>
      <span class="inline-flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-zinc-400"></span>Lower effort</span>
    </div>
  </div>
{/if}
