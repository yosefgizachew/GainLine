<script lang="ts">
  import { LineChart, Points, Spline } from 'layerchart';
  import { formatShortDate } from '#lib/units/convert';

  export interface MetricPoint {
    date: Date;
    value: number;
  }

  interface Props {
    data: MetricPoint[];
    unit: string;
    height?: number;
  }

  let { data, unit, height = 200 }: Props = $props();

  const xTicks = $derived.by(() => {
    if (data.length <= 4) return data.map((d) => d.date);
    const step = (data.length - 1) / 3;
    const picked = [0, 1, 2, 3].map((i) => data[Math.round(i * step)].date);
    return picked.filter((d, i, arr) => i === 0 || d.getTime() !== arr[i - 1].getTime());
  });

  const yDomain = $derived.by((): [number, number] => {
    if (data.length === 0) return [0, 100];
    let min = Infinity;
    let max = -Infinity;
    for (const d of data) {
      if (d.value < min) min = d.value;
      if (d.value > max) max = d.value;
    }
    const pad = Math.max(2, (max - min) * 0.2);
    return [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)];
  });
</script>

<div class="w-full touch-pan-y select-none" style:height="{height}px">
  {#if data.length >= 2}
    <LineChart
      {data}
      x="date"
      y="value"
      {yDomain}
      padding={{ top: 14, right: 14, bottom: 26, left: 42 }}
      props={{
        xAxis: {
          ticks: xTicks,
          format: (d: Date) => formatShortDate(d.toISOString().slice(0, 10)),
        },
        yAxis: {
          ticks: 4,
          format: (v: number) => `${Math.round(v)}`,
        },
        grid: { y: true, x: false },
        tooltip: {
          header: { format: (d: Date) => formatShortDate(d.toISOString().slice(0, 10)) },
        },
      }}
    >
      {#snippet marks()}
        <Spline {data} x="date" y="value" stroke="var(--accent)" strokeWidth={2.5} />
        <Points {data} x="date" y="value" r={3.5} fill="var(--accent)" />
      {/snippet}
    </LineChart>
    <p class="text-center text-[11px] text-[var(--text-subtle)] mt-1">{unit}</p>
  {:else}
    <div class="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] px-6 text-center text-sm text-[var(--text-muted)]">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="text-[var(--text-subtle)]">
        <path d="M3 3v18h18" />
        <rect x="7" y="10" width="3" height="7" rx="1" />
        <rect x="12" y="6" width="3" height="11" rx="1" />
        <rect x="17" y="13" width="3" height="4" rx="1" />
      </svg>
      <span>No data yet — log 2+ sessions to chart progress</span>
    </div>
  {/if}
</div>
