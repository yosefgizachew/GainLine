<script lang="ts">
import type { NumericRange } from '#lib/adaptive/ranges';

interface Props {
  protein: number;
  proteinTarget: number;
  proteinRange?: NumericRange;
  carbs: number;
  carbsTarget: number;
  carbsRange?: NumericRange;
  fat: number;
  fatTarget: number;
  fatRange?: NumericRange;
  showRemaining?: boolean;
}

let {
  protein,
  proteinTarget,
  proteinRange,
  carbs,
  carbsTarget,
  carbsRange,
  fat,
  fatTarget,
  fatRange,
  showRemaining = false,
}: Props = $props();

const bars = $derived([
  { label: 'Protein', value: protein, target: proteinTarget, range: proteinRange, color: 'var(--protein)' },
  { label: 'Carbs', value: carbs, target: carbsTarget, range: carbsRange, color: 'var(--carbs)' },
  { label: 'Fat', value: fat, target: fatTarget, range: fatRange, color: 'var(--fat)' },
]);
</script>

<div class="space-y-3 w-full">
  {#each bars as bar (bar.label)}
    {@const pct = bar.target > 0 ? Math.min(100, (bar.value / bar.target) * 100) : 0}
    {@const over = bar.range ? bar.value > bar.range.max : bar.value > bar.target && bar.target > 0}
    {@const inRange = bar.range ? bar.value >= bar.range.min && bar.value <= bar.range.max : false}
    <div class="space-y-1.5">
      <div class="flex items-baseline justify-between gap-2 text-xs">
        <span class="font-medium text-[var(--text-muted)]">{bar.label}</span>
        <span class="tabular-nums font-semibold {over ? 'text-[var(--danger)]' : inRange ? 'text-[var(--accent)]' : 'text-[var(--text)]'}">
          {Math.round(bar.value)}<span class="text-[var(--text-subtle)] font-normal">
            {#if bar.range}
              {' '} / {bar.range.min}–{bar.range.max}g
            {:else}
              {' '} / {Math.round(bar.target)}g
            {/if}
          </span>
          {#if showRemaining && bar.target > 0}
            <span class="ml-1.5 text-[11px] font-medium {over ? 'text-[var(--danger)]' : inRange ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}">
              {#if bar.range}
                {#if over}
                  ({Math.round(bar.value - bar.range.max)}g over)
                {:else if inRange}
                  (in range · pref {bar.range.preferred}g)
                {:else}
                  (pref {bar.range.preferred}g)
                {/if}
              {:else}
                ({over ? `${Math.round(bar.value - bar.target)}g over` : `${Math.round(bar.target - bar.value)}g left`})
              {/if}
            </span>
          {/if}
        </span>
      </div>
      <div class="h-2.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
        <div
          class="h-full rounded-full transition-[width] duration-500 ease-out"
          style:width="{pct}%"
          style:background={over ? 'var(--danger)' : bar.color}
        ></div>
      </div>
    </div>
  {/each}
</div>
