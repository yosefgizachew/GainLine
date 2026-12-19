import { mt as resolve } from "../../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import "../../../chunks/index-server.js";
import "../../../chunks/paths.js";
import { s as filterExercises, t as liftingState } from "../../../chunks/lifting.svelte.js";
import { t as Icon } from "../../../chunks/Icon.js";
import { n as MUSCLE_GROUPS, t as EQUIPMENT_LABELS } from "../../../chunks/types.js";
import { t as MuscleMap } from "../../../chunks/MuscleMap.js";
// src/routes/exercises/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let search = "";
		let regionFilter = "all";
		let equipmentFilter = "all";
		let favoritesOnly = false;
		const activeMuscleMeta = derived(() => null);
		const filteredList = derived(() => filterExercises(liftingState.allExercises, {
			muscle: "all",
			region: regionFilter,
			equipment: equipmentFilter,
			myEquipment: null,
			favoritesOnly,
			favoriteIds: liftingState.favoriteExerciseIds,
			search
		}));
		$$renderer.push(`<div class="space-y-5"><header class="flex items-center justify-between gap-2"><div class="flex items-center gap-2">`);
		$$renderer.push(`<!--[-1--><a${attr("href", resolve("/lift"))} class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]" aria-label="Back to Lift">`);
		Icon($$renderer, {
			name: "chevron-left",
			size: 18
		});
		$$renderer.push(`<!----></a>`);
		$$renderer.push(`<!--]--> <div><h1 class="text-xl font-bold tracking-tight">${escape_html(activeMuscleMeta() ? activeMuscleMeta().name : "Exercise Library")}</h1> <p class="text-xs text-[var(--text-muted)]">${escape_html(activeMuscleMeta() ? `${filteredList().length} exercises` : `${liftingState.allExercises.length} exercises across 14 muscles`)}</p></div></div> <div class="flex items-center gap-1.5"><button type="button"${attr_class(`h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer ${liftingState.myEquipment.length > 0 ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}`)}>My gear (${escape_html(liftingState.myEquipment.length || "All")})</button> <button type="button" class="h-10 px-3 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-semibold cursor-pointer">+ Custom</button></div></header> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="space-y-2"><input${attr("value", search)} placeholder="Search exercises, aliases (e.g. BB bench, RDL)..." class="w-full min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"/> <div class="flex flex-wrap items-center gap-2"><button type="button"${attr_class(`min-h-[34px] px-3 rounded-xl border text-xs font-medium cursor-pointer border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]`)}>Favorites</button> `);
		if (liftingState.myEquipment.length > 0) $$renderer.push(`<!--[0--><button type="button"${attr_class(`min-h-[34px] px-3 rounded-xl border text-xs font-medium cursor-pointer border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]`)}>My equipment only</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (activeMuscleMeta()) {
			$$renderer.push("<!--[0-->");
			$$renderer.select({
				value: regionFilter,
				class: "min-h-[34px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs"
			}, ($$renderer) => {
				$$renderer.option({ value: "all" }, ($$renderer) => {
					$$renderer.push(`All regions`);
				});
				$$renderer.push(`<!--[-->`);
				const each_array_3 = ensure_array_like(activeMuscleMeta().regions);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let r = each_array_3[$$index_3];
					$$renderer.option({ value: r }, ($$renderer) => {
						$$renderer.push(`${escape_html(r.replace(/_/g, " "))}`);
					});
				}
				$$renderer.push(`<!--]-->`);
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.select({
			value: equipmentFilter,
			class: "min-h-[34px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-xs"
		}, ($$renderer) => {
			$$renderer.option({ value: "all" }, ($$renderer) => {
				$$renderer.push(`All equipment`);
			});
			$$renderer.push(`<!--[-->`);
			const each_array_4 = ensure_array_like(Object.keys(EQUIPMENT_LABELS));
			for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
				let eq = each_array_4[$$index_4];
				$$renderer.option({ value: eq }, ($$renderer) => {
					$$renderer.push(`${escape_html(EQUIPMENT_LABELS[eq])}`);
				});
			}
			$$renderer.push(`<!--]-->`);
		});
		$$renderer.push(`</div></div> `);
		search.trim();
		{
			$$renderer.push(`<!--[0--><div class="grid grid-cols-2 gap-3"><!--[-->`);
			const each_array_5 = ensure_array_like(MUSCLE_GROUPS);
			for (let $$index_5 = 0, $$length = each_array_5.length; $$index_5 < $$length; $$index_5++) {
				let mg = each_array_5[$$index_5];
				const count = liftingState.allExercises.filter((e) => e.primary_muscle === mg.slug).length;
				const weekSets = liftingState.weeklyHardSets[mg.slug] ?? 0;
				$$renderer.push(`<button type="button" class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 text-left hover:border-[var(--accent)]/50 active:scale-[0.98] transition cursor-pointer flex items-center justify-between gap-2"><div class="min-w-0"><p class="text-sm font-bold truncate">${escape_html(mg.name)}</p> <p class="text-[11px] text-[var(--text-muted)]">${escape_html(count)} exercises</p> <p class="mt-1 text-[11px] font-semibold text-[var(--accent)] tabular-nums">${escape_html(weekSets)} sets / wk</p></div> <div class="shrink-0 opacity-85">`);
				MuscleMap($$renderer, {
					primary: mg.slug,
					size: 58
				});
				$$renderer.push(`<!----></div></button>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map