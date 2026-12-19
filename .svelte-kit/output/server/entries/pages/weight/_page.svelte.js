import { Ht as escape_html, Ot as attr, i as await_block, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import { a as formatShortDate, c as kgToDisplay, l as todayIso, n as appState, o as formatWeight, r as addDaysIso, s as formatWeightDelta, t as Icon } from "../../../chunks/Icon.js";
import "../../../chunks/schemas.js";
// src/routes/weight/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let range = "1m";
		let date = todayIso();
		let weightInput = "";
		let note = "";
		const rangeDays = derived(() => 30);
		const cutoffIso = derived(() => addDaysIso(todayIso(), -(rangeDays() - 1)));
		const filteredTrend = derived(() => appState.weightTrend.filter((p) => p.date >= cutoffIso()).map((p) => {
			const [y, m, d] = p.date.split("-").map(Number);
			return {
				date: new Date(Date.UTC(y, m - 1, d)),
				dateIso: p.date,
				raw: Number(kgToDisplay(p.rawKg, appState.units).toFixed(2)),
				trend: Number(kgToDisplay(p.trendKg, appState.units).toFixed(2))
			};
		}));
		const rangeDeltaKg = derived(() => {
			const pts = appState.weightTrend.filter((p) => p.date >= cutoffIso());
			if (pts.length < 2) return null;
			return pts[pts.length - 1].trendKg - pts[0].trendKg;
		});
		const chartModule = import("../../../chunks/Chart.js");
		const recentLogs = derived(() => [...appState.activeWeights].reverse().slice(0, 14));
		$$renderer.push(`<div class="space-y-5"><header><h1 class="text-xl font-bold tracking-tight">Weight</h1> <p class="text-xs text-[var(--text-muted)]">Smoothed EMA trend (α = 0.1) filters daily water noise.</p></header> <div class="grid grid-cols-3 gap-2.5"><div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">Trend</p> <p class="mt-0.5 text-base font-bold tabular-nums text-[var(--accent)]">${escape_html(appState.latestTrendKg !== null ? formatWeight(appState.latestTrendKg, appState.units) : "—")}</p></div> <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">Latest</p> <p class="mt-0.5 text-base font-bold tabular-nums">${escape_html(appState.latestWeightKg !== null ? formatWeight(appState.latestWeightKg, appState.units) : "—")}</p></div> <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">${escape_html(range)} change</p> <p class="mt-0.5 text-base font-bold tabular-nums">${escape_html(rangeDeltaKg() !== null ? formatWeightDelta(rangeDeltaKg(), appState.units) : "—")}</p></div></div> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><h2 class="text-sm font-semibold">Trend chart</h2> <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]"><!--[-->`);
		const each_array = ensure_array_like([
			"2w",
			"1m",
			"3m"
		]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let r = each_array[$$index];
			$$renderer.push(`<button type="button"${attr_class(`px-3 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${range === r ? "bg-[var(--accent)] text-zinc-950" : "text-[var(--text-muted)]"}`)}>${escape_html(r)}</button>`);
		}
		$$renderer.push(`<!--]--></div></div> `);
		await_block($$renderer, chartModule, () => {
			$$renderer.push(`<div class="h-[240px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>`);
		}, (mod) => {
			const Chart = mod.default;
			if (Chart) {
				$$renderer.push("<!--[-->");
				Chart($$renderer, {
					data: filteredTrend(),
					unitLabel: appState.units,
					height: 240
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		});
		$$renderer.push(`<!--]--></section> <form class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><h2 class="text-sm font-semibold">Log weigh-in</h2> <div class="grid grid-cols-2 gap-3"><div><label for="w-date" class="block text-xs text-[var(--text-muted)] mb-1">Date</label> <input id="w-date" type="date"${attr("value", date)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"/></div> <div><label for="w-val" class="block text-xs text-[var(--text-muted)] mb-1">Weight (${escape_html(appState.units)})</label> <input id="w-val" type="number" inputmode="decimal" step="0.1"${attr("value", weightInput)} placeholder="78.0" class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div></div> <input${attr("value", note)} placeholder="Optional note (e.g. salty dinner, morning fasted)" class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-xs outline-none focus:border-[var(--accent)]"/> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="submit" class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-semibold text-sm active:scale-[0.98] transition cursor-pointer">Save weigh-in</button></form> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden"><div class="px-4 py-3 border-b border-[var(--border)]/70"><h2 class="text-sm font-semibold">Recent entries</h2></div> `);
		if (recentLogs().length === 0) $$renderer.push(`<!--[0--><p class="p-5 text-sm text-center text-[var(--text-muted)]">No weigh-ins yet.</p>`);
		else {
			$$renderer.push(`<!--[-1--><ul class="divide-y divide-[var(--border)]/50"><!--[-->`);
			const each_array_1 = ensure_array_like(recentLogs());
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let entry = each_array_1[$$index_1];
				$$renderer.push(`<li class="flex items-center justify-between px-4 py-3"><div class="min-w-0"><p class="text-sm font-medium">${escape_html(formatShortDate(entry.date))}</p> `);
				if (entry.note) $$renderer.push(`<!--[0--><p class="text-xs text-[var(--text-subtle)] truncate">${escape_html(entry.note)}</p>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <div class="flex items-center gap-2"><span class="text-sm font-bold tabular-nums">${escape_html(formatWeight(Number(entry.weight_kg), appState.units))}</span> <button type="button" class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 cursor-pointer" aria-label="Delete weigh-in">`);
				Icon($$renderer, {
					name: "trash",
					size: 15
				});
				$$renderer.push(`<!----></button></div></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		}
		$$renderer.push(`<!--]--></section></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map