<script lang="ts">
import type { AnalyticsTrendPoint } from '#lib/analytics/types';

interface Props {
  points: AnalyticsTrendPoint[];
  metric?: 'volumeKg' | 'effectiveSets' | 'directSets' | 'workouts';
  unitLabel?: string;
  height?: number;
}

let { points, metric = 'volumeKg', unitLabel = 'kg', height = 190 }: Props = $props();
let activeIdx = $state<number | null>(null);

const w = 360;
const pad = { top: 14, right: 12, bottom: 26, left: 42 };
const plotW = w - pad.left - pad.right;
const plotH = $derived(height - pad.top - pad.bottom);

const maxVal = $derived(Math.max(1, ...points.map((p) => Number(p[metric]))));

function xAt(i: number): number {
  if (points.length <= 1) return pad.left + plotW / 2;
  return pad.left + (i / (points.length - 1)) * plotW;
}

function yAt(v: number): number {
  return pad.top + plotH - (Math.max(0, v) / maxVal) * plotH;
}

const linePath = $derived(
  points
    .map(
      (p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(Number(p[metric])).toFixed(1)}`,
    )
    .join(' '),
);

const areaPath = $derived(
  points.length > 0
    ? `${linePath} L ${xAt(points.length - 1).toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${xAt(0).toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
    : '',
);
</script>

{#if points.length < 2}
  <p class="py-8 text-xs text-[var(--text-muted)] text-center">
    Log workouts across at least 2 periods to view trend area.
  </p>
{:else}
  <div class="w-full space-y-2 select-none">
    <svg viewBox="0 0 {w} {height}" class="w-full h-auto overflow-visible" role="img" aria-label="Trend area chart">
      {#each [0, 0.5, 1] as frac (frac)}
        {@const y = pad.top + plotH * (1 - frac)}
        <line x1={pad.left} y1={y} x2={w - pad.right} y2={y} stroke="var(--border)" stroke-opacity="0.6" stroke-dasharray="3 3" />
        <text x={pad.left - 6} y={y} text-anchor="end" dominant-baseline="middle" font-size="9" fill="var(--text-subtle)">
          {Math.round(maxVal * frac)}
        </text>
      {/each}

      <path d={areaPath} fill="var(--accent)" fill-opacity="0.16" />
      <path d={linePath} fill="none" stroke="var(--accent)" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" />

      {#each points as pt, i (pt.bucketKey)}
        {@const x = xAt(i)}
        {@const y = yAt(Number(pt[metric]))}
        <circle
          cx={x}
          cy={y}
          r={activeIdx === i ? 5 : 3}
          fill="var(--accent)"
          role="button"
          tabindex="0"
          aria-label="{pt.bucketKey}: {pt[metric]} {unitLabel}"
          class="cursor-pointer outline-none"
          onclick={() => (activeIdx = activeIdx === i ? null : i)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              activeIdx = activeIdx === i ? null : i;
            }
          }}
        />
        {#if i === 0 || i === points.length - 1 || i === Math.floor(points.length / 2)}
          <text x={x} y={height - 6} text-anchor="middle" font-size="9" fill="var(--text-subtle)">
            {pt.label}
          </text>
        {/if}
      {/each}
    </svg>

    {#if activeIdx !== null && points[activeIdx]}
      {@const p = points[activeIdx]}
      <div class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs flex items-center justify-between">
        <span class="font-semibold">{p.bucketKey}</span>
        <span class="tabular-nums text-[var(--text-muted)]">
          {Number(p[metric]).toLocaleString()} {unitLabel} · {p.workouts} workouts · {p.directSets}d / {p.effectiveSets}e sets
        </span>
      </div>
    {/if}
  </div>
{/if}
