<script lang="ts">
  import { BarChart } from 'layerchart';

  export interface BarPoint {
    label: string;
    value: number;
  }

  interface Props {
    data: BarPoint[];
    unit: string;
    height?: number;
  }

  let { data, unit, height = 190 }: Props = $props();
</script>

<div class="w-full touch-pan-y select-none" style:height="{height}px">
  {#if data.length >= 1}
    <BarChart
      {data}
      x="label"
      y="value"
      padding={{ top: 14, right: 10, bottom: 26, left: 38 }}
      props={{
        bars: { fill: 'var(--accent)', radius: 6 },
        grid: { y: true, x: false },
      }}
    />
    <p class="text-center text-[11px] text-[var(--text-subtle)] mt-1">{unit}</p>
  {:else}
    <div class="flex h-full items-center justify-center rounded-2xl border border-dashed border-[var(--border)] text-xs text-[var(--text-muted)]">
      No data yet for this period.
    </div>
  {/if}
</div>
