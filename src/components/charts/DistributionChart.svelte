<script lang="ts">
import type { RepRangeBucket } from '#lib/analytics/types';

interface Props {
  buckets: RepRangeBucket[];
}

let { buckets }: Props = $props();
const totalSets = $derived(
  Math.max(
    1,
    buckets.reduce((s, b) => s + b.sets, 0),
  ),
);
</script>

{#if buckets.every((b) => b.sets === 0)}
  <p class="py-6 text-xs text-[var(--text-muted)] text-center">No working sets in selected period.</p>
{:else}
  <div class="space-y-2.5">
    {#each buckets as b (b.label)}
      {@const pct = Math.round((b.sets / totalSets) * 100)}
      <div class="space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="font-semibold">{b.label} reps</span>
          <span class="tabular-nums text-[var(--text-muted)]">
            {b.sets} sets ({pct}%)
            {#if b.avgRir !== null} · RIR {b.avgRir}{/if}
            {#if b.avgRelativeLoadPct !== null} · {b.avgRelativeLoadPct}% 1RM{/if}
          </span>
        </div>
        <div class="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border)]/50">
          <div class="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300" style:width="{pct}%"></div>
        </div>
      </div>
    {/each}
  </div>
{/if}
