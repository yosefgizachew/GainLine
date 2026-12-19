<script lang="ts">
  import { resolve } from '$app/paths';
  import type { MuscleSlug } from '#lib/exercises/types';
  import type { VolumeLandmarkMap } from '#lib/training/types';

  interface BarItem {
    slug: MuscleSlug;
    name: string;
    sets: number;
  }

  interface Props {
    items: BarItem[];
    landmarks: VolumeLandmarkMap;
  }

  let { items, landmarks }: Props = $props();
</script>

<div class="space-y-2.5">
  {#each items as item (item.slug)}
    {@const lm = landmarks[item.slug]}
    {@const maxScale = Math.max(lm.mrv + 4, item.sets + 2, 24)}
    {@const mevPct = (lm.mev / maxScale) * 100}
    {@const mavPct = (lm.mav / maxScale) * 100}
    {@const mrvPct = (lm.mrv / maxScale) * 100}
    {@const valPct = Math.min(100, (item.sets / maxScale) * 100)}
    {@const overMrv = item.sets > lm.mrv}
    <a
      href="{resolve('/exercises')}?muscle={item.slug}"
      class="block rounded-xl p-1.5 -mx-1.5 hover:bg-[var(--bg-hover)]/60 transition"
    >
      <div class="flex items-center justify-between text-xs mb-1">
        <span class="font-medium">{item.name}</span>
        <span class="tabular-nums {overMrv ? 'text-[var(--danger)] font-bold' : 'text-[var(--text-muted)]'}">
          {item.sets} sets
          <span class="text-[10px] text-[var(--text-subtle)]">({lm.mev}–{lm.mrv})</span>
        </span>
      </div>
      <div class="relative h-3 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border)]/60">
        <!-- MEV..MAV optimal zone -->
        <div
          class="absolute inset-y-0 bg-emerald-500/15"
          style:left="{mevPct}%"
          style:width="{Math.max(0, mavPct - mevPct)}%"
        ></div>
        <!-- MAV..MRV high-volume zone -->
        <div
          class="absolute inset-y-0 bg-amber-500/15"
          style:left="{mavPct}%"
          style:width="{Math.max(0, mrvPct - mavPct)}%"
        ></div>
        <!-- MRV marker -->
        <div
          class="absolute inset-y-0 w-0.5 bg-[var(--danger)]/50"
          style:left="{mrvPct}%"
        ></div>
        <!-- Actual sets bar -->
        <div
          class="relative h-full rounded-full transition-[width] duration-300 {overMrv
            ? 'bg-[var(--danger)]'
            : item.sets >= lm.mev
              ? 'bg-[var(--accent)]'
              : 'bg-sky-400'}"
          style:width="{valPct}%"
        ></div>
      </div>
    </a>
  {/each}
</div>
