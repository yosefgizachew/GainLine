<script lang="ts">
import type { NumericRange } from '#lib/adaptive/ranges';

interface Props {
  consumed: number;
  target: number;
  range?: NumericRange;
  size?: number;
}

let { consumed, target, range, size = 168 }: Props = $props();

const strokeWidth = 14;
const radius = $derived((size - strokeWidth) / 2);
const circumference = $derived(2 * Math.PI * radius);
const effectiveMax = $derived(range ? range.max : target);
const ratio = $derived(target > 0 ? Math.min(consumed / target, 1.15) : 0);
const progress = $derived(Math.min(ratio, 1));
const dashOffset = $derived(circumference * (1 - progress));
const remaining = $derived(Math.round(target - consumed));
const isInRange = $derived(range ? consumed >= range.min && consumed <= range.max : false);
const isOver = $derived(range ? consumed > range.max : remaining < 0);
</script>

<div class="relative inline-flex items-center justify-center" style:width="{size}px" style:height="{size}px">
  <svg width={size} height={size} viewBox="0 0 {size} {size}" class="-rotate-90">
    <circle
      cx={size / 2}
      cy={size / 2}
      r={radius}
      fill="none"
      stroke="var(--border)"
      stroke-width={strokeWidth}
    />
    <circle
      cx={size / 2}
      cy={size / 2}
      r={radius}
      fill="none"
      stroke={isOver ? 'var(--danger)' : 'var(--accent)'}
      stroke-width={strokeWidth}
      stroke-linecap="round"
      stroke-dasharray={circumference}
      stroke-dashoffset={dashOffset}
      class="transition-[stroke-dashoffset,stroke] duration-500 ease-out"
    />
  </svg>
  <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
    <span class="text-3xl font-bold tabular-nums tracking-tight leading-none">
      {#if isOver}
        {Math.round(consumed - effectiveMax).toLocaleString()}
      {:else}
        {Math.abs(remaining).toLocaleString()}
      {/if}
    </span>
    <span class="mt-1.5 text-[11px] font-medium uppercase tracking-wider {isOver ? 'text-[var(--danger)]' : isInRange ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}">
      {isOver ? 'kcal over range' : isInRange ? 'in range' : 'kcal to pref'}
    </span>
    <span class="mt-1 text-[10px] text-[var(--text-subtle)] tabular-nums">
      {#if range}
        {Math.round(consumed).toLocaleString()} / {range.min.toLocaleString()}–{range.max.toLocaleString()}
      {:else}
        {Math.round(consumed).toLocaleString()} / {Math.round(target).toLocaleString()}
      {/if}
    </span>
  </div>
</div>
