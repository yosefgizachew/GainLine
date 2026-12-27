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
  size = 290,
}: Props = $props();

let activeIdx = $state<number | null>(null);

const cx = $derived(size / 2);
const cy = $derived(size / 2);
const radius = $derived(size * 0.32);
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

<div class="w-full flex flex-col items-center gap-3 select-none">
  {#if axes.length >= 3}
    <svg
      width={size}
      height={size}
      viewBox="0 0 {size} {size}"
      role="img"
      aria-label="Normalized muscle training profile radar chart"
      class="max-w-full h-auto overflow-visible"
    >
      <!-- Concentric target rings -->
      {#each [50, 100, 150] as ring (ring)}
        <polygon
          points={polygonPoints(axes.map(() => ring))}
          fill={ring === 100 ? '#10b981' : 'none'}
          fill-opacity={ring === 100 ? 0.04 : 0}
          stroke={ring === 100 ? '#10b981' : 'var(--border)'}
          stroke-opacity={ring === 100 ? 0.5 : 0.75}
          stroke-dasharray={ring === 100 ? '4 3' : undefined}
          stroke-width={ring === 100 ? '1.25' : '1'}
        />
        <text
          x={cx + 3}
          y={cy - (ring / maxNorm) * radius + 1}
          font-size="8.5"
          font-weight="600"
          fill={ring === 100 ? '#10b981' : 'var(--text-subtle)'}
          opacity="0.85"
        >
          {ring}%
        </text>
      {/each}

      <!-- Radial spokes & interactive axis labels -->
      {#each axes as axis, idx (axis.muscle)}
        {@const edge = pointAt(idx, maxNorm)}
        {@const lblPt = pointAt(idx, maxNorm + 32)}
        <line
          x1={cx}
          y1={cy}
          x2={edge.x}
          y2={edge.y}
          stroke={activeIdx === idx ? '#10b981' : 'var(--border)'}
          stroke-opacity={activeIdx === idx ? 0.75 : 0.55}
          stroke-width={activeIdx === idx ? '1.4' : '1'}
        />
        <text
          x={lblPt.x}
          y={lblPt.y}
          text-anchor="middle"
          dominant-baseline="middle"
          font-size="10.5"
          font-weight={activeIdx === idx ? '700' : '600'}
          fill={activeIdx === idx ? '#10b981' : 'var(--text-muted)'}
          role="button"
          tabindex="0"
          aria-label="{axis.label}: {axis.rawCurrent} {unitLabel} ({axis.currentNormalized}% target)"
          class="cursor-pointer outline-none transition-colors"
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

      <!-- Previous equivalent period polygon -->
      {#if hasPrevious}
        <polygon
          points={previousPoly}
          fill="#38bdf8"
          fill-opacity="0.08"
          stroke="#38bdf8"
          stroke-opacity="0.7"
          stroke-width="1.5"
          stroke-dasharray="4 3"
          stroke-linejoin="round"
        />
      {/if}

      <!-- Current period polygon -->
      <polygon
        points={currentPoly}
        fill="#10b981"
        fill-opacity="0.2"
        stroke="#10b981"
        stroke-width="2.25"
        stroke-linejoin="round"
      />

      <!-- Interactive vertex markers -->
      {#each axes as axis, idx (axis.muscle)}
        {@const pt = pointAt(idx, axis.currentNormalized)}
        {#if activeIdx === idx}
          <circle cx={pt.x} cy={pt.y} r="9" fill="#10b981" fill-opacity="0.2" />
        {/if}
        <circle
          cx={pt.x}
          cy={pt.y}
          r={activeIdx === idx ? 5 : 3.5}
          fill="#10b981"
          stroke="var(--bg-card)"
          stroke-width="1.5"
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
      <div class="w-full rounded-xl border border-emerald-500/35 bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
        <div>
          <span class="font-bold text-[var(--text)]">{a.label}</span>
          <span class="ml-1.5 text-[11px] font-semibold text-emerald-400">{a.currentNormalized}% of target</span>
        </div>
        <span class="tabular-nums text-[var(--text-muted)]">
          {a.rawCurrent} {unitLabel}
          {#if a.rawPrevious !== null}
            · prev {a.rawPrevious}
          {/if}
        </span>
      </div>
    {:else}
      <p class="text-[11px] text-[var(--text-subtle)]">Tap any muscle label or point to inspect values</p>
    {/if}

    <div class="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[var(--text-muted)] pt-0.5">
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
        {primaryLabel}
      </span>
      {#if hasPrevious}
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-2.5 rounded-full border border-dashed border-sky-400 bg-sky-400/25"></span>
          {secondaryLabel}
        </span>
      {/if}
      <span class="inline-flex items-center gap-1.5">
        <span class="h-0.5 w-3 border-t border-dashed border-emerald-500/70"></span>
        100% target
      </span>
    </div>
  {:else}
    <p class="py-8 text-xs text-[var(--text-muted)] text-center">Not enough axes to render radar profile.</p>
  {/if}
</div>
