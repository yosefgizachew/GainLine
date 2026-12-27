<script lang="ts">
import type { RadarAxisPoint } from '#lib/analytics/types';

interface Props {
  axes: RadarAxisPoint[];
  primaryLabel?: string;
  secondaryLabel?: string;
  unitLabel?: string;
  size?: number;
}

let {
  axes,
  primaryLabel = 'Current (% target)',
  secondaryLabel = 'Previous (% target)',
  unitLabel = 'sets',
  size = 270,
}: Props = $props();

let activeIdx = $state<number | null>(null);

const cx = $derived(size / 2);
const cy = $derived(size / 2);
const radius = $derived(size * 0.33);
const maxNorm = 150;

function pointAt(idx: number, normValue: number): { x: number; y: number } {
  const angle = (Math.PI * 2 * idx) / Math.max(1, axes.length) - Math.PI / 2;
  const r = (Math.min(maxNorm, Math.max(0, normValue)) / maxNorm) * radius;
  return {
    x: Number((cx + Math.cos(angle) * r).toFixed(1)),
    y: Number((cy + Math.sin(angle) * r).toFixed(1)),
  };
}

function polygonPoints(values: number[]): string {
  return values
    .map((v, i) => {
      const pt = pointAt(i, v);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');
}

const hasPrevious = $derived(axes.some((a) => a.previousNormalized !== null));
const currentPoly = $derived(polygonPoints(axes.map((a) => a.currentNormalized)));
const previousPoly = $derived(
  hasPrevious ? polygonPoints(axes.map((a) => a.previousNormalized ?? 0)) : '',
);
</script>

<div class="w-full flex flex-col items-center gap-2 select-none">
  {#if axes.length >= 3}
    <svg
      width={size}
      height={size}
      viewBox="0 0 {size} {size}"
      role="img"
      aria-label="Normalized muscle training profile radar chart"
      class="max-w-full h-auto overflow-visible"
    >
      {#each [50, 100, 150] as ring (ring)}
        <polygon
          points={polygonPoints(axes.map(() => ring))}
          fill="none"
          stroke={ring === 100 ? 'var(--accent)' : 'var(--border)'}
          stroke-opacity={ring === 100 ? 0.35 : 0.7}
          stroke-dasharray={ring === 100 ? '3 3' : undefined}
          stroke-width="1"
        />
      {/each}

      {#each axes as axis, idx (axis.muscle)}
        {@const edge = pointAt(idx, maxNorm)}
        {@const lblPt = pointAt(idx, maxNorm + 28)}
        <line
          x1={cx}
          y1={cy}
          x2={edge.x}
          y2={edge.y}
          stroke="var(--border)"
          stroke-opacity="0.6"
          stroke-width="1"
        />
        <text
          x={lblPt.x}
          y={lblPt.y}
          text-anchor="middle"
          dominant-baseline="middle"
          font-size="10"
          font-weight={activeIdx === idx ? '700' : '500'}
          fill={activeIdx === idx ? 'var(--accent)' : 'var(--text-muted)'}
          role="button"
          tabindex="0"
          aria-label="{axis.label}: {axis.rawCurrent} {unitLabel} ({axis.currentNormalized}% target)"
          class="cursor-pointer outline-none"
          onclick={() => (activeIdx = activeIdx === idx ? null : idx)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              activeIdx = activeIdx === idx ? null : idx;
            }
          }}
        >
          {axis.label}
        </text>
      {/each}

      {#if hasPrevious}
        <polygon
          points={previousPoly}
          fill="var(--text-subtle)"
          fill-opacity="0.14"
          stroke="var(--text-subtle)"
          stroke-width="1.5"
          stroke-dasharray="4 3"
        />
      {/if}

      <polygon
        points={currentPoly}
        fill="var(--accent)"
        fill-opacity="0.22"
        stroke="var(--accent)"
        stroke-width="2"
      />

      {#each axes as axis, idx (axis.muscle)}
        {@const pt = pointAt(idx, axis.currentNormalized)}
        <circle
          cx={pt.x}
          cy={pt.y}
          r={activeIdx === idx ? 5 : 3.5}
          fill="var(--accent)"
          role="button"
          tabindex="0"
          aria-label="{axis.label} data point"
          class="cursor-pointer outline-none"
          onclick={() => (activeIdx = activeIdx === idx ? null : idx)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              activeIdx = activeIdx === idx ? null : idx;
            }
          }}
        />
      {/each}
    </svg>

    {#if activeIdx !== null && axes[activeIdx]}
      {@const a = axes[activeIdx]}
      <div class="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs flex items-center justify-between">
        <span class="font-semibold">{a.label}</span>
        <span class="tabular-nums text-[var(--text-muted)]">
          {a.rawCurrent} {unitLabel} ({a.currentNormalized}% target)
          {#if a.rawPrevious !== null}
            · prev {a.rawPrevious} {unitLabel}
          {/if}
        </span>
      </div>
    {/if}

    <div class="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[var(--text-muted)]">
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-[var(--accent)]"></span>
        {primaryLabel}
      </span>
      {#if hasPrevious}
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-full border border-dashed border-[var(--text-subtle)] bg-[var(--text-subtle)]/30"></span>
          {secondaryLabel}
        </span>
      {/if}
      <span class="text-[10px] text-[var(--text-subtle)]">Dashed ring = 100% target</span>
    </div>
  {:else}
    <p class="py-8 text-xs text-[var(--text-muted)] text-center">Not enough axes to render radar profile.</p>
  {/if}
</div>
