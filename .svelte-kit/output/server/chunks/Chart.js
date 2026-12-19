import { Ht as escape_html, f as stringify, n as attr_style, o as derived } from "./server2.js";
import { l as Spline, t as LineChart, u as Points } from "./LineChart.js";
import { a as formatShortDate } from "./Icon.js";
// src/components/charts/Chart.svelte
function Chart($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		/**
		* Thin chart abstraction over LayerChart v2.
		* All charts in TrackFuel go through this component so the underlying
		* engine (e.g. Apache ECharts) can be swapped later in one place.
		*/
		let { data, unitLabel, height = 240 } = $$props;
		const xTicks = derived(() => {
			if (data.length <= 4) return data.map((d) => d.date);
			const step = (data.length - 1) / 3;
			return [
				0,
				1,
				2,
				3
			].map((i) => data[Math.round(i * step)].date).filter((d, i, arr) => i === 0 || d.getTime() !== arr[i - 1].getTime());
		});
		const yDomain = derived(() => {
			if (data.length === 0) return [0, 100];
			let min = 1e400;
			let max = -1e400;
			for (const d of data) {
				if (d.raw < min) min = d.raw;
				if (d.trend < min) min = d.trend;
				if (d.raw > max) max = d.raw;
				if (d.trend > max) max = d.trend;
			}
			const pad = Math.max(.6, (max - min) * .2);
			return [Number((min - pad).toFixed(1)), Number((max + pad).toFixed(1))];
		});
		$$renderer.push(`<div class="w-full touch-pan-y select-none">`);
		if (data.length >= 2) {
			$$renderer.push(`<!--[0--><div${attr_style("", { height: `${stringify(height)}px` })}>`);
			{
				function marks($$renderer) {
					Points($$renderer, {
						data,
						x: "date",
						y: "raw",
						r: 3.5,
						fill: "var(--text-subtle)",
						fillOpacity: .65
					});
					$$renderer.push(`<!----> `);
					Spline($$renderer, {
						data,
						x: "date",
						y: "trend",
						stroke: "var(--accent)",
						strokeWidth: 2.75
					});
					$$renderer.push(`<!---->`);
				}
				LineChart($$renderer, {
					data,
					x: "date",
					y: "trend",
					yDomain: yDomain(),
					padding: {
						top: 16,
						right: 16,
						bottom: 26,
						left: 42
					},
					props: {
						xAxis: {
							ticks: xTicks(),
							format: (d) => formatShortDate(d.toISOString().slice(0, 10))
						},
						yAxis: {
							ticks: 4,
							format: (v) => `${v.toFixed(1)}`
						},
						grid: {
							y: true,
							x: false
						},
						tooltip: { header: { format: (d) => formatShortDate(d.toISOString().slice(0, 10)) } }
					},
					marks,
					$$slots: { marks: true }
				});
			}
			$$renderer.push(`<!----></div> <div class="mt-2 pt-1 flex items-center justify-center gap-5 text-xs text-[var(--text-muted)]"><span class="inline-flex items-center gap-1.5"><span class="inline-block h-2 w-2 rounded-full bg-[var(--text-subtle)]"></span> Scale weight (${escape_html(unitLabel)})</span> <span class="inline-flex items-center gap-1.5"><span class="inline-block h-0.5 w-4 rounded-full bg-[var(--accent)]"></span> Trend weight (EMA)</span></div>`);
		} else $$renderer.push(`<!--[-1--><div class="flex items-center justify-center rounded-2xl border border-dashed border-[var(--border)] px-6 text-center text-sm text-[var(--text-muted)]"${attr_style("", { height: `${stringify(height)}px` })}>Log at least 2 weigh-ins to see your smoothed trend line.</div>`);
		$$renderer.push(`<!--]--></div>`);
	});
}
export { Chart as default };

//# sourceMappingURL=Chart.js.map