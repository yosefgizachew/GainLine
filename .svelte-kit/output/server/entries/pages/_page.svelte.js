import { mt as resolve } from "../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, f as stringify, n as attr_style, o as derived, s as ensure_array_like, t as attr_class } from "../../chunks/server2.js";
import { a as formatShortDate, l as todayIso, n as appState, o as formatWeight, t as Icon } from "../../chunks/Icon.js";
import "../../chunks/paths.js";
import "../../chunks/schemas.js";
import { t as ThemeToggle } from "../../chunks/ThemeToggle.js";
// src/components/MacroBars.svelte
function MacroBars($$renderer, $$props) {
	let { protein, proteinTarget, carbs, carbsTarget, fat, fatTarget } = $$props;
	const bars = derived(() => [
		{
			label: "Protein",
			value: protein,
			target: proteinTarget,
			color: "var(--protein)"
		},
		{
			label: "Carbs",
			value: carbs,
			target: carbsTarget,
			color: "var(--carbs)"
		},
		{
			label: "Fat",
			value: fat,
			target: fatTarget,
			color: "var(--fat)"
		}
	]);
	$$renderer.push(`<div class="space-y-3 w-full"><!--[-->`);
	const each_array = ensure_array_like(bars());
	for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
		let bar = each_array[$$index];
		const pct = bar.target > 0 ? Math.min(100, bar.value / bar.target * 100) : 0;
		const over = bar.value > bar.target && bar.target > 0;
		$$renderer.push(`<div class="space-y-1.5"><div class="flex items-baseline justify-between text-xs"><span class="font-medium text-[var(--text-muted)]">${escape_html(bar.label)}</span> <span${attr_class(`tabular-nums font-semibold ${over ? "text-[var(--danger)]" : "text-[var(--text)]"}`)}>${escape_html(Math.round(bar.value))}<span class="text-[var(--text-subtle)] font-normal">  / ${escape_html(Math.round(bar.target))}g</span></span></div> <div class="h-2.5 w-full rounded-full bg-[var(--border)] overflow-hidden"><div class="h-full rounded-full transition-[width] duration-500 ease-out"${attr_style("", {
			width: `${stringify(pct)}%`,
			background: over ? "var(--danger)" : bar.color
		})}></div></div></div>`);
	}
	$$renderer.push(`<!--]--></div>`);
}
// src/components/ProgressRing.svelte
function ProgressRing($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { consumed, target, size = 168 } = $$props;
		const strokeWidth = 14;
		const radius = derived(() => (size - strokeWidth) / 2);
		const circumference = derived(() => 2 * Math.PI * radius());
		const ratio = derived(() => target > 0 ? Math.min(consumed / target, 1.15) : 0);
		const progress = derived(() => Math.min(ratio(), 1));
		const dashOffset = derived(() => circumference() * (1 - progress()));
		const remaining = derived(() => Math.round(target - consumed));
		const isOver = derived(() => remaining() < 0);
		$$renderer.push(`<div class="relative inline-flex items-center justify-center"${attr_style("", {
			width: `${stringify(size)}px`,
			height: `${stringify(size)}px`
		})}><svg${attr("width", size)}${attr("height", size)}${attr("viewBox", `0 0 ${stringify(size)} ${stringify(size)}`)} class="-rotate-90"><circle${attr("cx", size / 2)}${attr("cy", size / 2)}${attr("r", radius())} fill="none" stroke="var(--border)"${attr("stroke-width", strokeWidth)}></circle><circle${attr("cx", size / 2)}${attr("cy", size / 2)}${attr("r", radius())} fill="none"${attr("stroke", isOver() ? "var(--danger)" : "var(--accent)")}${attr("stroke-width", strokeWidth)} stroke-linecap="round"${attr("stroke-dasharray", circumference())}${attr("stroke-dashoffset", dashOffset())} class="transition-[stroke-dashoffset,stroke] duration-500 ease-out"></circle></svg> <div class="absolute inset-0 flex flex-col items-center justify-center text-center px-3"><span class="text-3xl font-bold tabular-nums tracking-tight leading-none">${escape_html(Math.abs(remaining()).toLocaleString())}</span> <span${attr_class(`mt-1.5 text-xs font-medium uppercase tracking-wider ${isOver() ? "text-[var(--danger)]" : "text-[var(--text-muted)]"}`)}>${escape_html(isOver() ? "kcal over" : "kcal left")}</span> <span class="mt-1 text-[11px] text-[var(--text-subtle)] tabular-nums">${escape_html(Math.round(consumed).toLocaleString())} / ${escape_html(Math.round(target).toLocaleString())}</span></div></div>`);
	});
}
// src/components/QuickLogSheet.svelte
function QuickLogSheet($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { open, initialSlot, editing = null, onclose } = $$props;
		let name = "";
		let mealSlot = "breakfast";
		let kcal = "";
		let protein = "";
		let carbs = "";
		let fat = "";
		let servings = "1";
		let saveAsFood = false;
		const slotLabels = [
			{
				value: "breakfast",
				label: "Breakfast"
			},
			{
				value: "lunch",
				label: "Lunch"
			},
			{
				value: "dinner",
				label: "Dinner"
			},
			{
				value: "snack",
				label: "Snack"
			}
		];
		if (open) {
			$$renderer.push(`<!--[0--><div class="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true"><button type="button" class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default" aria-label="Close food sheet"></button> <div class="relative z-10 w-full max-w-lg rounded-t-3xl border-t border-x border-[var(--border)] bg-[var(--bg-elevated)] px-5 pt-4 pb-6 pb-safe max-h-[90vh] overflow-y-auto"><div class="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]"></div> <div class="flex items-center justify-between mb-4"><h2 class="text-lg font-bold tracking-tight">${escape_html(editing ? "Edit food entry" : "Add food")}</h2> <button type="button" class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] cursor-pointer" aria-label="Close">`);
			Icon($$renderer, {
				name: "x",
				size: 18
			});
			$$renderer.push(`<!----></button></div> `);
			if (!editing) $$renderer.push(`<!--[0--><div class="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-card)] p-1 border border-[var(--border)] mb-4"><button type="button"${attr_class(`min-h-[40px] rounded-lg text-sm font-medium transition cursor-pointer bg-[var(--accent)] text-zinc-950`)}>Log Entry</button> <button type="button"${attr_class(`min-h-[40px] rounded-lg text-sm font-medium transition cursor-pointer text-[var(--text-muted)]`)}>Quick Log (${escape_html(appState.activeCustomFoods.length + appState.activeSavedMeals.length)})</button></div>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="grid grid-cols-4 gap-1.5 mb-4"><!--[-->`);
			const each_array = ensure_array_like(slotLabels);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let s = each_array[$$index];
				$$renderer.push(`<button type="button"${attr_class(`min-h-[38px] rounded-xl text-xs font-medium border transition cursor-pointer ${mealSlot === s.value ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]"}`)}>${escape_html(s.label)}</button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			$$renderer.push(`<!--[0--><form class="space-y-3.5"><div><label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-name">Food name</label> <input id="food-name"${attr("value", name)} placeholder="e.g. Chicken breast &amp; rice" class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"/></div> <div class="grid grid-cols-2 gap-3"><div><label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-kcal">Calories (kcal)</label> <input id="food-kcal" type="number" inputmode="decimal" step="any" min="0"${attr("value", kcal)} placeholder="450" class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div> <div><label class="block text-xs font-medium text-[var(--text-muted)] mb-1" for="food-servings">Servings</label> <input id="food-servings" type="number" inputmode="decimal" step="any" min="0.05"${attr("value", servings)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div></div> <div class="grid grid-cols-3 gap-2.5"><div><label class="block text-xs font-medium text-[var(--protein)] mb-1" for="food-p">Protein (g)</label> <input id="food-p" type="number" inputmode="decimal" step="any" min="0"${attr("value", protein)} placeholder="0" class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--protein)]"/></div> <div><label class="block text-xs font-medium text-[var(--carbs)] mb-1" for="food-c">Carbs (g)</label> <input id="food-c" type="number" inputmode="decimal" step="any" min="0"${attr("value", carbs)} placeholder="0" class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--carbs)]"/></div> <div><label class="block text-xs font-medium text-[var(--fat)] mb-1" for="food-f">Fat (g)</label> <input id="food-f" type="number" inputmode="decimal" step="any" min="0"${attr("value", fat)} placeholder="0" class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums outline-none focus:border-[var(--fat)]"/></div></div> `);
			if (!editing) {
				$$renderer.push(`<!--[0--><div class="flex flex-wrap items-center gap-4 pt-1"><label class="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer"><input type="checkbox"${attr("checked", saveAsFood, true)} class="accent-[var(--accent)] h-4 w-4"/> Save as custom food</label> `);
				$$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <button type="submit" class="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-semibold text-sm active:scale-[0.98] transition cursor-pointer">${escape_html(editing ? "Save changes" : "Log food")}</button></form>`);
			$$renderer.push(`<!--]--></div></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// src/routes/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let sheetOpen = false;
		let sheetSlot = "breakfast";
		let editingFood = null;
		const slots = [
			{
				key: "breakfast",
				label: "Breakfast"
			},
			{
				key: "lunch",
				label: "Lunch"
			},
			{
				key: "dinner",
				label: "Dinner"
			},
			{
				key: "snack",
				label: "Snacks"
			}
		];
		const isToday = derived(() => appState.selectedDate === todayIso());
		const dateLabel = derived(() => isToday() ? "Today" : formatShortDate(appState.selectedDate));
		const foodsBySlot = derived(() => {
			const map = {
				breakfast: [],
				lunch: [],
				dinner: [],
				snack: []
			};
			for (const f of appState.activeFoodsForDate) map[f.meal_slot].push(f);
			return map;
		});
		$$renderer.push(`<div class="space-y-5"><header class="flex items-center justify-between"><div class="flex items-center gap-2.5"><div class="h-10 w-10 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">`);
		Icon($$renderer, {
			name: "flame",
			size: 20
		});
		$$renderer.push(`<!----></div> <div><h1 class="text-lg font-bold tracking-tight leading-tight">TrackFuel</h1> <p class="text-xs text-[var(--text-muted)]">`);
		if (appState.latestTrendKg !== null) $$renderer.push(`<!--[0-->Trend ${escape_html(formatWeight(appState.latestTrendKg, appState.units))}`);
		else $$renderer.push(`<!--[-1-->Adaptive Nutrition`);
		$$renderer.push(`<!--]--></p></div></div> <div class="flex items-center gap-2">`);
		if (!appState.isOnline || appState.pendingOutbox > 0) {
			$$renderer.push(`<!--[0--><span class="inline-flex items-center gap-1 rounded-lg border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--warn)]">`);
			Icon($$renderer, {
				name: "cloud",
				size: 12
			});
			$$renderer.push(`<!----> ${escape_html(!appState.isOnline ? "Offline" : `${appState.pendingOutbox} queued`)}</span>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		ThemeToggle($$renderer, {});
		$$renderer.push(`<!----></div></header> <div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5"><button type="button" class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 transition cursor-pointer" aria-label="Previous day">`);
		Icon($$renderer, {
			name: "chevron-left",
			size: 18
		});
		$$renderer.push(`<!----></button> <button type="button" class="px-4 py-2 text-sm font-semibold rounded-xl hover:bg-[var(--bg-hover)] transition cursor-pointer">${escape_html(dateLabel())} `);
		if (isToday()) $$renderer.push(`<!--[0--><span class="ml-1.5 text-xs font-normal text-[var(--text-subtle)]">${escape_html(formatShortDate(appState.selectedDate))}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></button> <button type="button" class="h-10 w-10 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-hover)] active:scale-95 transition cursor-pointer" aria-label="Next day">`);
		Icon($$renderer, {
			name: "chevron-right",
			size: 18
		});
		$$renderer.push(`<!----></button></div> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5"><div class="flex flex-col sm:flex-row items-center gap-6">`);
		ProgressRing($$renderer, {
			consumed: appState.dailyTotals.kcal,
			target: appState.profile?.target_kcal ?? 2e3
		});
		$$renderer.push(`<!----> <div class="flex-1 w-full">`);
		MacroBars($$renderer, {
			protein: appState.dailyTotals.protein,
			proteinTarget: appState.profile?.protein_g ?? 150,
			carbs: appState.dailyTotals.carbs,
			carbsTarget: appState.profile?.carbs_g ?? 200,
			fat: appState.dailyTotals.fat,
			fatTarget: appState.profile?.fat_g ?? 65
		});
		$$renderer.push(`<!----> <div class="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs"><span class="text-[var(--text-muted)]">Est. TDEE <span class="font-semibold text-[var(--text)] tabular-nums">${escape_html(appState.profile?.estimated_tdee_kcal ?? "—")}</span></span> <a${attr("href", resolve("/checkin"))} class="font-semibold text-[var(--accent)] hover:underline">Weekly check-in →</a></div></div></div></section> <div class="grid grid-cols-2 gap-2.5"><a${attr("href", resolve("/photo"))} class="flex items-center justify-center gap-2 min-h-[46px] rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:bg-[var(--accent)]/20 active:scale-[0.98] transition">`);
		Icon($$renderer, {
			name: "camera",
			size: 16
		});
		$$renderer.push(`<!----> Log by photo</a> <a${attr("href", resolve("/foods"))} class="flex items-center justify-center gap-2 min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text)] text-xs font-semibold hover:bg-[var(--bg-hover)] active:scale-[0.98] transition">`);
		Icon($$renderer, {
			name: "foods",
			size: 16,
			class: "text-[var(--accent)]"
		});
		$$renderer.push(`<!----> Ethiopian presets</a></div> `);
		if (appState.favoriteQuickLogs.length > 0) {
			$$renderer.push(`<!--[0--><section class="space-y-2"><h2 class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)] px-1">One-tap quick log</h2> <div class="flex gap-2 overflow-x-auto pb-1"><!--[-->`);
			const each_array = ensure_array_like(appState.favoriteQuickLogs);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let fav = each_array[$$index];
				$$renderer.push(`<button type="button" class="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs font-medium hover:border-[var(--accent)]/60 active:scale-95 transition cursor-pointer">`);
				Icon($$renderer, {
					name: "plus",
					size: 14,
					class: "text-[var(--accent)]"
				});
				$$renderer.push(`<!----> <span>${escape_html(fav.name)}</span> <span class="tabular-nums text-[var(--text-subtle)]">${escape_html(Math.round(fav.kcal))}</span></button>`);
			}
			$$renderer.push(`<!--]--></div></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <section class="space-y-3"><!--[-->`);
		const each_array_1 = ensure_array_like(slots);
		for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
			let slot = each_array_1[$$index_2];
			const items = foodsBySlot()[slot.key];
			const slotKcal = Math.round(items.reduce((sum, f) => sum + Number(f.kcal) * (Number(f.servings) || 1), 0));
			$$renderer.push(`<div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden"><div class="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]/70"><div><h3 class="text-sm font-semibold">${escape_html(slot.label)}</h3> <p class="text-[11px] text-[var(--text-subtle)] tabular-nums">${escape_html(slotKcal)} kcal</p></div> <button type="button" class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/20 active:scale-95 transition cursor-pointer">`);
			Icon($$renderer, {
				name: "plus",
				size: 15
			});
			$$renderer.push(`<!----> Add</button></div> `);
			if (items.length > 0) {
				$$renderer.push(`<!--[0--><ul class="divide-y divide-[var(--border)]/50"><!--[-->`);
				const each_array_2 = ensure_array_like(items);
				for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
					let item = each_array_2[$$index_1];
					const s = Number(item.servings) || 1;
					$$renderer.push(`<li class="flex items-center justify-between gap-2 px-4 py-3 hover:bg-[var(--bg-hover)]/40 transition"><button type="button" class="min-w-0 flex-1 text-left cursor-pointer"><p class="text-sm font-medium truncate">${escape_html(item.name)} `);
					if (s !== 1) $$renderer.push(`<!--[0--><span class="text-xs font-normal text-[var(--text-subtle)]">×${escape_html(s)}</span>`);
					else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></p> <p class="text-[11px] text-[var(--text-muted)] tabular-nums">P ${escape_html(Math.round(Number(item.protein_g) * s))}g · C ${escape_html(Math.round(Number(item.carbs_g) * s))}g · F ${escape_html(Math.round(Number(item.fat_g) * s))}g</p></button> <span class="text-sm font-semibold tabular-nums shrink-0">${escape_html(Math.round(Number(item.kcal) * s))}</span> <button type="button" class="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] hover:bg-[var(--danger)]/10 active:scale-95 transition cursor-pointer shrink-0"${attr("aria-label", `Delete ${stringify(item.name)}`)}>`);
					Icon($$renderer, {
						name: "trash",
						size: 15
					});
					$$renderer.push(`<!----></button></li>`);
				}
				$$renderer.push(`<!--]--></ul>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></section></div> `);
		QuickLogSheet($$renderer, {
			open: sheetOpen,
			initialSlot: sheetSlot,
			editing: editingFood,
			onclose: () => sheetOpen = false
		});
		$$renderer.push(`<!---->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map