<script lang="ts">
interface Props {
  protein: number;
  proteinTarget: number;
  carbs: number;
  carbsTarget: number;
  fat: number;
  fatTarget: number;
  showRemaining?: boolean;
}

let {
  protein,
  proteinTarget,
  carbs,
  carbsTarget,
  fat,
  fatTarget,
  showRemaining = false,
}: Props = $props();

const bars = $derived([
  { label: 'Protein', value: protein, target: proteinTarget, color: 'var(--protein)' },
  { label: 'Carbs', value: carbs, target: carbsTarget, color: 'var(--carbs)' },
  { label: 'Fat', value: fat, target: fatTarget, color: 'var(--fat)' },
]);
</script>

<div class="space-y-3 w-full">
  {#each bars as bar (bar.label)}
    {@const pct = bar.target > 0 ? Math.min(100, (bar.value / bar.target) * 100) : 0}
    {@const over = bar.value > bar.target && bar.target > 0}
    <div class="space-y-1.5">
      <div class="flex items-baseline justify-between text-xs">
        <span class="font-medium text-[var(--text-muted)]">{bar.label}</span>
        <span class="tabular-nums font-semibold {over ? 'text-[var(--danger)]' : 'text-[var(--text)]'}">
          {Math.round(bar.value)}<span class="text-[var(--text-subtle)] font-normal">{' '} / {Math.round(bar.target)}g</span>
          {#if showRemaining && bar.target > 0}
            <span class="ml-1.5 text-[11px] font-medium {over ? 'text-[var(--danger)]' : 'text-[var(--text-muted)]'}">
              ({over ? `${Math.round(bar.value - bar.target)}g over` : `${Math.round(bar.target - bar.value)}g left`})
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
