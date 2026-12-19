import { Ht as escape_html, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import { a as formatShortDate, n as appState, s as formatWeightDelta, t as Icon } from "../../../chunks/Icon.js";
// src/routes/checkin/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let windowDays = 21;
		const preview = derived(() => appState.computeCheckin(windowDays));
		$$renderer.push(`<div class="space-y-5"><header class="flex items-start justify-between gap-3"><div><h1 class="text-xl font-bold tracking-tight">Weekly check-in</h1> <p class="text-xs text-[var(--text-muted)]">Adaptive expenditure calculated from intake and trend weight only (no cardio double-counting).</p></div></header> <div class="grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]"><!--[-->`);
		const each_array = ensure_array_like([
			14,
			21,
			28
		]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let w = each_array[$$index];
			$$renderer.push(`<button type="button"${attr_class(`min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer ${windowDays === w ? "bg-[var(--accent)] text-zinc-950" : "text-[var(--text-muted)]"}`)}>${escape_html(w)} days</button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		if (preview()) {
			$$renderer.push(`<!--[0--><section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4"><div class="flex items-center justify-between"><span${attr_class(`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${preview().status === "updated" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : preview().status === "blended" ? "bg-[var(--info)]/15 text-[var(--info)]" : "bg-[var(--warn)]/15 text-[var(--warn)]"}`)}>`);
			if (preview().status === "updated") {
				$$renderer.push("<!--[0-->");
				Icon($$renderer, {
					name: "check",
					size: 13
				});
				$$renderer.push(`<!----> Ready to update`);
			} else if (preview().status === "blended") {
				$$renderer.push("<!--[1-->");
				Icon($$renderer, {
					name: "checkin",
					size: 13
				});
				$$renderer.push(`<!----> Early blend`);
			} else {
				$$renderer.push("<!--[-1-->");
				Icon($$renderer, {
					name: "alert",
					size: 13
				});
				$$renderer.push(`<!----> Not enough data yet`);
			}
			$$renderer.push(`<!--]--></span> <span class="text-xs text-[var(--text-subtle)] tabular-nums">${escape_html(preview().usableDays)}/${escape_html(preview().windowDays)} days · ${escape_html(preview().weighInCount)} weigh-ins</span></div> <div class="grid grid-cols-2 gap-3"><div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">Trend change</p> <p class="mt-0.5 text-lg font-bold tabular-nums">${escape_html(preview().trendChangeKg !== null ? formatWeightDelta(preview().trendChangeKg, appState.units) : "—")}</p></div> <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">Avg intake</p> <p class="mt-0.5 text-lg font-bold tabular-nums">${escape_html(preview().avgIntakeKcal !== null ? `${preview().avgIntakeKcal} kcal` : "—")}</p></div> <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">Estimated TDEE</p> <p class="mt-0.5 text-lg font-bold tabular-nums text-[var(--info)]">${escape_html(preview().estimatedTdeeKcal)} kcal</p></div> <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3.5"><p class="text-[11px] text-[var(--text-subtle)]">New daily target</p> <p class="mt-0.5 text-lg font-bold tabular-nums text-[var(--accent)] flex items-center gap-1">${escape_html(preview().newTargetKcal)} `);
			if (preview().deltaTargetKcal !== 0) $$renderer.push(`<!--[0--><span${attr_class(`text-xs font-semibold ${preview().deltaTargetKcal > 0 ? "text-[var(--accent)]" : "text-[var(--warn)]"}`)}>(${escape_html(preview().deltaTargetKcal > 0 ? "+" : "")}${escape_html(preview().deltaTargetKcal)})</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></p></div></div> <p class="text-sm leading-relaxed text-[var(--text-muted)]">${escape_html(preview().explanation)}</p> <button type="button"${attr_class(`w-full min-h-[50px] rounded-2xl font-semibold text-sm active:scale-[0.98] transition cursor-pointer ${preview().status === "not_enough_data" ? "border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)]" : "bg-[var(--accent)] text-zinc-950"}`)}>`);
			if (preview().status === "not_enough_data") $$renderer.push(`<!--[1-->Log check-in (keep ${escape_html(preview().prevTargetKcal)} kcal)`);
			else $$renderer.push(`<!--[-1-->Apply new target (${escape_html(preview().newTargetKcal)} kcal)`);
			$$renderer.push(`<!--]--></button></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden"><div class="px-4 py-3 border-b border-[var(--border)]/70"><h2 class="text-sm font-semibold">Check-in history</h2></div> `);
		if (appState.checkins.length === 0) $$renderer.push(`<!--[0--><p class="p-5 text-sm text-center text-[var(--text-muted)]">No check-ins recorded yet. Keep logging food and daily weight — your target updates smoothly over time.</p>`);
		else {
			$$renderer.push(`<!--[-1--><ul class="divide-y divide-[var(--border)]/50"><!--[-->`);
			const each_array_1 = ensure_array_like(appState.checkins);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let c = each_array_1[$$index_1];
				$$renderer.push(`<li class="px-4 py-3.5 space-y-1"><div class="flex items-center justify-between"><span class="text-sm font-semibold">${escape_html(formatShortDate(c.date))}</span> <span class="text-xs font-bold tabular-nums text-[var(--accent)]">${escape_html(c.prev_target_kcal)} → ${escape_html(c.new_target_kcal)} kcal</span></div> <p class="text-xs text-[var(--text-muted)] leading-relaxed">${escape_html(c.explanation)}</p></li>`);
			}
			$$renderer.push(`<!--]--></ul>`);
		}
		$$renderer.push(`<!--]--></section></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map