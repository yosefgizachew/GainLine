import { Ht as escape_html, Ot as attr, f as stringify, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import { n as appState, t as Icon } from "../../../chunks/Icon.js";
import "../../../chunks/schemas.js";
// src/lib/foodPresets/types.ts
function getPresetMacros(preset, oilLevel) {
	return preset[oilLevel];
}
// src/routes/foods/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let search = "";
		let oilLevel = "typical";
		let mealSlot = "lunch";
		const filteredPresets = derived(() => appState.ethiopianPresets.filter((p) => {
			const q = search.trim().toLowerCase();
			if (!q) return true;
			return p.name.toLowerCase().includes(q) || p.servingDesc.toLowerCase().includes(q);
		}));
		$$renderer.push(`<div class="space-y-5"><header class="flex items-center justify-between"><div><h1 class="text-xl font-bold tracking-tight">Foods</h1> <p class="text-xs text-[var(--text-muted)]">Ethiopian presets, custom foods, and saved meals.</p></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></header> <div class="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]"><button type="button"${attr_class(`min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer bg-[var(--accent)] text-zinc-950`)}>Ethiopian (${escape_html(appState.ethiopianPresets.length)})</button> <button type="button"${attr_class(`min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer text-[var(--text-muted)]`)}>Custom (${escape_html(appState.activeCustomFoods.length)})</button> <button type="button"${attr_class(`min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer text-[var(--text-muted)]`)}>Meals (${escape_html(appState.activeSavedMeals.length)})</button></div> `);
		{
			$$renderer.push(`<!--[0--><div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-3"><input${attr("value", search)} placeholder="Search injera, shiro, tibs, beyaynetu..." class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"/> <div class="flex flex-wrap items-center justify-between gap-2"><div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]"><!--[-->`);
			const each_array = ensure_array_like([
				"low",
				"typical",
				"high"
			]);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let lvl = each_array[$$index];
				$$renderer.push(`<button type="button"${attr_class(`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition cursor-pointer ${oilLevel === lvl ? "bg-[var(--accent)] text-zinc-950" : "text-[var(--text-muted)]"}`)}>${escape_html(lvl)} oil</button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			$$renderer.select({
				value: mealSlot,
				"aria-label": "Target meal slot",
				class: "min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium outline-none"
			}, ($$renderer) => {
				$$renderer.option({ value: "breakfast" }, ($$renderer) => {
					$$renderer.push(`Breakfast`);
				});
				$$renderer.option({ value: "lunch" }, ($$renderer) => {
					$$renderer.push(`Lunch`);
				});
				$$renderer.option({ value: "dinner" }, ($$renderer) => {
					$$renderer.push(`Dinner`);
				});
				$$renderer.option({ value: "snack" }, ($$renderer) => {
					$$renderer.push(`Snack`);
				});
			});
			$$renderer.push(`</div></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="space-y-2.5"><!--[-->`);
			const each_array_1 = ensure_array_like(filteredPresets());
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let preset = each_array_1[$$index_1];
				const m = getPresetMacros(preset, oilLevel);
				$$renderer.push(`<div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2"><div class="flex items-start justify-between gap-2"><div class="min-w-0"><div class="flex items-center gap-2 flex-wrap"><p class="text-sm font-semibold">${escape_html(preset.name)}</p> <span${attr_class(`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${preset.source === "usda" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : preset.source === "openfoodfacts" ? "bg-[var(--info)]/15 text-[var(--info)]" : "bg-[var(--bg-elevated)] text-[var(--text-subtle)] border border-[var(--border)]"}`)}>${escape_html(preset.source === "usda" ? "USDA" : preset.source === "openfoodfacts" ? "Open Food Facts" : "Estimate")}</span> `);
				if (preset.isEdited) $$renderer.push(`<!--[0--><span class="text-[10px] font-medium text-[var(--accent)]">Edited</span>`);
				else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--></div> <p class="text-xs text-[var(--text-muted)]">${escape_html(preset.servingDesc)}</p></div> <span class="text-base font-bold tabular-nums text-[var(--accent)] shrink-0">${escape_html(m.kcal)} kcal</span></div> <div class="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums"><span>P ${escape_html(m.protein_g)}g · C ${escape_html(m.carbs_g)}g · F ${escape_html(m.fat_g)}g</span> <span class="text-[var(--text-subtle)]">Range: ${escape_html(preset.low.kcal)}–${escape_html(preset.high.kcal)} kcal</span></div> <div class="flex items-center gap-2 pt-1"><button type="button" class="flex-1 min-h-[38px] rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:bg-[var(--accent)]/20 cursor-pointer">Log (${escape_html(oilLevel)})</button> <button type="button" class="min-h-[38px] px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer" title="Save to quick log">+ Quick</button> <button type="button" class="h-[38px] w-[38px] inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"${attr("aria-label", `Edit ${stringify(preset.name)}`)}>`);
				Icon($$renderer, {
					name: "edit",
					size: 14
				});
				$$renderer.push(`<!----></button></div></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map