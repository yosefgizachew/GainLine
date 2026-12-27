<script lang="ts">
import type { MuscleVolumeMetric } from '#lib/analytics/types';

interface Props {
  muscles: MuscleVolumeMetric[];
}

let { muscles }: Props = $props();

const nonZero = $derived(
  muscles
    .filter((m) => m.effectiveSets > 0 || (m.targetDirectSets ?? 0) > 0)
    .sort((a, b) => b.effectiveSets - a.effectiveSets),
);
const maxVal = $derived(
  Math.max(1, ...nonZero.map((m) => Math.max(m.effectiveSets, m.targetDirectSets ?? 0))),
);
</script>

{#if nonZero.length === 0}
  <p class="py-6 text-xs text-[var(--text-muted)] text-center">
    No working sets logged for the active filters.
  </p>
{:else}
  <div class="space-y-2.5">
    <div class="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-muted)]">
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-sm bg-[var(--accent)]"></span>
        Direct sets (1.0×)
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-sm bg-sky-400/75"></span>
        Indirect sets (0.5×)
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-3 w-0.5 bg-[var(--text-muted)]"></span>
        Target
      </span>
    </div>

    {#each nonZero as m (m.muscle)}
      {@const directPct = Math.min(100, (m.directSets / maxVal) * 100)}
      {@const indirectPct = Math.min(100 - directPct, (m.indirectSets / maxVal) * 100)}
      {@const targetPct = m.targetDirectSets ? Math.min(100, (m.targetDirectSets / maxVal) * 100) : null}
      <div class="space-y-1">
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium">{m.label}</span>
          <span class="tabular-nums text-[var(--text-muted)]">
            <strong class="text-[var(--text)]">{m.directSets}d</strong> + {m.indirectSets}i = {m.effectiveSets}e
            {#if m.targetDirectSets}
              <span class="text-[10px] text-[var(--text-subtle)]">/ {m.targetDirectSets}</span>
            {/if}
          </span>
        </div>
        <div class="relative h-3 w-full rounded-full bg-[var(--bg-elevated)] border border-[var(--border)]/60 overflow-hidden flex">
          <div class="h-full bg-[var(--accent)] transition-[width] duration-300" style:width="{directPct}%"></div>
          <div class="h-full bg-sky-400/75 transition-[width] duration-300" style:width="{indirectPct}%"></div>
          {#if targetPct !== null}
            <div
              class="absolute inset-y-0 w-0.5 bg-[var(--text)]/70"
              style:left="{targetPct}%"
              title="Target: {m.targetDirectSets} sets"
            ></div>
          {/if}
        </div>
      </div>
    {/each}
  </div>
{/if}
