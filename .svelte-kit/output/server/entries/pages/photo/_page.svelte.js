import { mt as resolve } from "../../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import { array, literal, minLength, minValue, number, object, pipe, string, trim, union } from "valibot";
import { t as Icon } from "../../../chunks/Icon.js";
import "../../../chunks/navigation.js";
import "../../../chunks/paths.js";
// src/lib/photoPrompt/parser.ts
var PhotoItemSchema = object({
	name: pipe(string(), trim(), minLength(1, "Each item must have a name.")),
	portion_description: pipe(string(), trim(), minLength(1, "Each item must have a portion_description.")),
	calories: pipe(number(), minValue(0, "Calories cannot be negative.")),
	protein_g: pipe(number(), minValue(0, "protein_g cannot be negative.")),
	carbs_g: pipe(number(), minValue(0, "carbs_g cannot be negative.")),
	fat_g: pipe(number(), minValue(0, "fat_g cannot be negative.")),
	confidence: union([
		literal("low"),
		literal("medium"),
		literal("high")
	])
});
object({
	items: pipe(array(PhotoItemSchema), minLength(1, "Response must include at least one food item.")),
	assumptions: string()
});
// src/lib/photoPrompt/prompt.ts
var OIL_NOTES = {
	low: "low oil / minimal niter kibbeh (light home-style or fasting prep)",
	typical: "typical restaurant/home oil and niter kibbeh",
	high: "high oil / generous niter kibbeh (rich restaurant-style prep)"
};
function buildPhotoPrompt(options = {}) {
	const dishNames = options.dishNames?.trim();
	const injeraCount = options.injeraCount !== null && options.injeraCount !== void 0 && Number.isFinite(options.injeraCount) && options.injeraCount >= 0 ? options.injeraCount : null;
	const oilLevel = options.oilLevel ?? "typical";
	const roundUp = options.roundUpUncertain ?? true;
	const contextLines = [];
	if (dishNames) contextLines.push(`- Dish names: ${dishNames}`);
	if (injeraCount !== null) contextLines.push(`- Number of injera pieces: ${injeraCount}`);
	contextLines.push(`- Cooking oil / niter kibbeh level: ${OIL_NOTES[oilLevel]}`);
	if (roundUp) contextLines.push("- Portion rule: round uncertain amounts UP (especially cooking oil, butter/niter kibbeh, sauces, and dense carbs).");
	return [
		"Analyze the meal in this photo and estimate its nutrition.",
		"",
		"Context:",
		...contextLines,
		"",
		"Return ONLY valid JSON with no markdown, no code fences, and no extra commentary. Use this exact schema:",
		"{",
		"  \"items\": [",
		"    {",
		"      \"name\": \"string\",",
		"      \"portion_description\": \"string\",",
		"      \"calories\": number,",
		"      \"protein_g\": number,",
		"      \"carbs_g\": number,",
		"      \"fat_g\": number,",
		"      \"confidence\": \"low\" | \"medium\" | \"high\"",
		"    }",
		"  ],",
		"  \"assumptions\": \"string\"",
		"}"
	].join("\n");
}
// src/routes/photo/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let dishNames = "";
		let injeraCountInput = "";
		let oilLevel = "typical";
		let roundUpUncertain = true;
		let rawJson = "";
		let previewItems = [];
		let mealSlot = "lunch";
		let logging = false;
		derived(() => buildPhotoPrompt({
			dishNames,
			injeraCount: injeraCountInput.trim() === "" ? null : Number(injeraCountInput),
			oilLevel,
			roundUpUncertain
		}));
		const totalPreview = derived(() => {
			let kcal = 0;
			let protein = 0;
			let carbs = 0;
			let fat = 0;
			for (const item of previewItems) {
				kcal += Number(item.calories) || 0;
				protein += Number(item.protein_g) || 0;
				carbs += Number(item.carbs_g) || 0;
				fat += Number(item.fat_g) || 0;
			}
			return {
				kcal: Math.round(kcal),
				protein: Math.round(protein),
				carbs: Math.round(carbs),
				fat: Math.round(fat)
			};
		});
		const slotOptions = [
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
		$$renderer.push(`<div class="space-y-5"><header class="flex items-center justify-between gap-3"><div class="flex items-center gap-2.5"><a${attr("href", resolve("/"))} class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]" aria-label="Back to Today">`);
		Icon($$renderer, {
			name: "chevron-left",
			size: 18
		});
		$$renderer.push(`<!----></a> <div><h1 class="text-xl font-bold tracking-tight">Log by photo</h1> <p class="text-xs text-[var(--text-muted)]">Zero API keys — use any AI chat you already have.</p></div></div></header> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3.5"><div class="flex items-center justify-between"><h2 class="text-sm font-semibold">1. Optional context &amp; prompt</h2> <button type="button" class="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer">${escape_html("Preview")}</button></div> <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5"><div><label for="pp-dishes" class="block text-xs text-[var(--text-muted)] mb-1">Dish names (optional)</label> <input id="pp-dishes"${attr("value", dishNames)} placeholder="e.g. Shiro, Misir Wat, Gomen" class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm outline-none focus:border-[var(--accent)]"/></div> <div><label for="pp-injera" class="block text-xs text-[var(--text-muted)] mb-1">Injera pieces (optional)</label> <input id="pp-injera" type="number" inputmode="decimal" min="0" step="0.5"${attr("value", injeraCountInput)} placeholder="e.g. 2" class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div></div> <div><p class="text-xs text-[var(--text-muted)] mb-1.5">Cooking oil / niter kibbeh level</p> <div class="grid grid-cols-3 gap-1.5"><!--[-->`);
		const each_array = ensure_array_like([
			"low",
			"typical",
			"high"
		]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let lvl = each_array[$$index];
			$$renderer.push(`<button type="button"${attr_class(`min-h-[40px] rounded-xl border text-xs font-semibold capitalize transition cursor-pointer ${oilLevel === lvl ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"}`)}>${escape_html(lvl)}</button>`);
		}
		$$renderer.push(`<!--]--></div></div> <label class="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer"><input type="checkbox"${attr("checked", roundUpUncertain, true)} class="accent-[var(--accent)] h-4 w-4"/> Include "round uncertain amounts UP"</label> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="button" class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer">`);
		Icon($$renderer, {
			name: "copy",
			size: 16
		});
		$$renderer.push(`<!----> ${escape_html("Copy Prompt")}</button></section> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><h2 class="text-sm font-semibold">2. Paste AI JSON response</h2> `);
		rawJson.trim();
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div> <textarea${attr("rows", 5)} placeholder="Paste JSON here (\`\`\`json code fences are handled automatically)..." class="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs font-mono outline-none focus:border-[var(--accent)]">`);
		const $$body = escape_html(rawJson);
		if ($$body) $$renderer.push(`${$$body}`);
		$$renderer.push(`</textarea> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="button" class="w-full min-h-[44px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold hover:bg-[var(--bg-hover)] cursor-pointer">Validate &amp; Preview</button></section> `);
		if (previewItems.length > 0) {
			$$renderer.push(`<!--[0--><section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4"><div class="flex items-center justify-between"><h2 class="text-sm font-semibold">3. Review &amp; edit (${escape_html(previewItems.length)})</h2> <span class="text-xs font-bold tabular-nums text-[var(--accent)]">${escape_html(totalPreview().kcal)} kcal · P ${escape_html(totalPreview().protein)}g · C ${escape_html(totalPreview().carbs)}g · F ${escape_html(totalPreview().fat)}g</span></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="grid grid-cols-4 gap-1.5"><!--[-->`);
			const each_array_1 = ensure_array_like(slotOptions);
			for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
				let s = each_array_1[$$index_1];
				$$renderer.push(`<button type="button"${attr_class(`min-h-[38px] rounded-xl text-xs font-medium border transition cursor-pointer ${mealSlot === s.value ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"}`)}>${escape_html(s.label)}</button>`);
			}
			$$renderer.push(`<!--]--></div> <div class="space-y-3"><!--[-->`);
			const each_array_2 = ensure_array_like(previewItems);
			for (let idx = 0, $$length = each_array_2.length; idx < $$length; idx++) {
				let item = each_array_2[idx];
				$$renderer.push(`<div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5"><div class="flex items-center justify-between gap-2"><input${attr("value", item.name)} aria-label="Item name" class="flex-1 min-w-0 bg-transparent text-sm font-semibold outline-none border-b border-transparent focus:border-[var(--accent)]"/> <span${attr_class(`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${item.confidence === "high" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : item.confidence === "medium" ? "bg-[var(--info)]/15 text-[var(--info)]" : "bg-[var(--warn)]/15 text-[var(--warn)]"}`)}>${escape_html(item.confidence)}</span> <button type="button" class="h-8 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer" aria-label="Remove item">`);
				Icon($$renderer, {
					name: "trash",
					size: 14
				});
				$$renderer.push(`<!----></button></div> <input${attr("value", item.portion_description)} aria-label="Portion description" class="w-full bg-transparent text-xs text-[var(--text-muted)] outline-none border-b border-[var(--border)]/60 pb-1 focus:border-[var(--accent)]"/> <div class="grid grid-cols-4 gap-2"><div><span class="block text-[10px] text-[var(--text-subtle)]">kcal</span> <input type="number" min="0"${attr("value", item.calories)} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums"/></div> <div><span class="block text-[10px] text-[var(--protein)]">P (g)</span> <input type="number" min="0" step="0.1"${attr("value", item.protein_g)} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums"/></div> <div><span class="block text-[10px] text-[var(--carbs)]">C (g)</span> <input type="number" min="0" step="0.1"${attr("value", item.carbs_g)} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums"/></div> <div><span class="block text-[10px] text-[var(--fat)]">F (g)</span> <input type="number" min="0" step="0.1"${attr("value", item.fat_g)} class="w-full rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-2 py-1.5 text-xs tabular-nums"/></div></div></div>`);
			}
			$$renderer.push(`<!--]--></div> <button type="button"${attr("disabled", logging, true)} class="w-full min-h-[50px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm active:scale-[0.98] transition disabled:opacity-50 cursor-pointer">${escape_html(`Confirm & Log ${totalPreview().kcal} kcal`)}</button></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map