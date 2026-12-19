import { Ht as escape_html, f as stringify, n as attr_style, o as derived } from "./server2.js";
import { l as Spline, t as LineChart, u as Points } from "./LineChart.js";
import { a as formatShortDate } from "./Icon.js";
// src/components/charts/ExerciseProgressChart.svelte
function ExerciseProgressChart($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, unit, height = 200 } = $$props;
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
				if (d.value < min) min = d.value;
				if (d.value > max) max = d.value;
			}
			const pad = Math.max(2, (max - min) * .2);
			return [Math.max(0, Math.floor(min - pad)), Math.ceil(max + pad)];
		});
		$$renderer.push(`<div class="w-full touch-pan-y select-none"${attr_style("", { height: `${stringify(height)}px` })}>`);
		if (data.length >= 2) {
			$$renderer.push("<!--[0-->");
			{
				function marks($$renderer) {
					Spline($$renderer, {
						data,
						x: "date",
						y: "value",
						stroke: "var(--accent)",
						strokeWidth: 2.5
					});
					$$renderer.push(`<!----> `);
					Points($$renderer, {
						data,
						x: "date",
						y: "value",
						r: 3.5,
						fill: "var(--accent)"
					});
					$$renderer.push(`<!---->`);
				}
				LineChart($$renderer, {
					data,
					x: "date",
					y: "value",
					yDomain: yDomain(),
					padding: {
						top: 14,
						right: 14,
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
							format: (v) => `${Math.round(v)}`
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
			$$renderer.push(`<!----> <p class="text-center text-[11px] text-[var(--text-subtle)] mt-1">${escape_html(unit)}</p>`);
		} else $$renderer.push(`<!--[-1--><div class="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border)] px-6 text-center text-sm text-[var(--text-muted)]"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="text-[var(--text-subtle)]"><path d="M3 3v18h18"></path><rect x="7" y="10" width="3" height="7" rx="1"></rect><rect x="12" y="6" width="3" height="11" rx="1"></rect><rect x="17" y="13" width="3" height="4" rx="1"></rect></svg> <span>No data yet — log 2+ sessions to chart progress</span></div>`);
		$$renderer.push(`<!--]--></div>`);
	});
}
export { ExerciseProgressChart as default };

//# sourceMappingURL=ExerciseProgressChart.js.map