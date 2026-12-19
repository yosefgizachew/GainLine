<script lang="ts">
/**
 * Thin chart abstraction over LayerChart v2.
 * All charts in TrackFuel go through this component so the underlying
 * engine (e.g. Apache ECharts) can be swapped later in one place.
 */
import { LineChart, Points, Spline } from 'layerchart';
import { formatShortDate } from '#lib/units/convert';

export interface TrendChartPoint {
  date: Date;
  dateIso: string;
  raw: number;
  trend: number;
}

interface Props {
  data: TrendChartPoint[];
  unitLabel: string;
  height?: number;
}

let { data, unitLabel, height = 240 }: Props = $props();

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
    if (d.raw < min) min = d.raw;
    if (d.trend < min) min = d.trend;
    if (d.raw > max) max = d.raw;
    if (d.trend > max) max = d.trend;
  }
  const pad = Math.max(0.6, (max - min) * 0.2);
  return [Number((min - pad).toFixed(1)), Number((max + pad).toFixed(1))];
});
</script>

<div class="w-full touch-pan-y select-none">
  {#if data.length >= 2}
    <div style:height="{height}px">
      <LineChart
        {data}
        x="date"
        y="trend"
        {yDomain}
        padding={{ top: 16, right: 16, bottom: 26, left: 42 }}
        props={{
          xAxis: {
            ticks: xTicks,
            format: (d: Date) => formatShortDate(d.toISOString().slice(0, 10)),
          },
          yAxis: {
            ticks: 4,
            format: (v: number) => `${v.toFixed(1)}`,
          },
          grid: {
            y: true,
            x: false,
          },
          tooltip: {
            header: {
              format: (d: Date) => formatShortDate(d.toISOString().slice(0, 10)),
            },
          },
        }}
      >
        {#snippet marks()}
          <Points
            {data}
            x="date"
            y="raw"
            r={3.5}
            fill="var(--text-subtle)"
            fillOpacity={0.65}
          />
          <Spline
            {data}
            x="date"
            y="trend"
            stroke="var(--accent)"
            strokeWidth={2.75}
          />
        {/snippet}
      </LineChart>
    </div>
    <div class="mt-2 pt-1 flex items-center justify-center gap-5 text-xs text-[var(--text-muted)]">
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-block h-2 w-2 rounded-full bg-[var(--text-subtle)]"></span>
        Scale weight ({unitLabel})
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-block h-0.5 w-4 rounded-full bg-[var(--accent)]"></span>
        Trend weight (EMA)
      </span>
    </div>
  {:else}
    <div
      class="flex items-center justify-center rounded-2xl border border-dashed border-[var(--border)] px-6 text-center text-sm text-[var(--text-muted)]"
      style:height="{height}px"
    >
      Log at least 2 weigh-ins to see your smoothed trend line.
    </div>
  {/if}
</div>
