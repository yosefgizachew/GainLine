import { Ht as escape_html, Ot as attr, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import { c as kgToDisplay, f as ACTIVITY_LABELS, h as normalizeGoalRate, i as displayToKg, m as calculateTargetFromTdee, p as calculateFormulaTdee, t as Icon } from "../../../chunks/Icon.js";
import "../../../chunks/schemas.js";
import "../../../chunks/navigation.js";
import "../../../chunks/paths.js";
// src/routes/onboarding/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let units = "kg";
		let sex = "male";
		let age = "28";
		let heightCmInput = "178";
		let weightInput = "78";
		let activityLevel = "moderate";
		let goal = "lose";
		let rateMag = .5;
		let saving = false;
		const heightCm = derived(() => Number(heightCmInput) || 0);
		const weightKg = derived(() => displayToKg(Number(weightInput) || 0, units));
		const previewTdee = derived(() => weightKg() > 25 && heightCm() > 80 && Number(age) >= 13 ? calculateFormulaTdee(sex, weightKg(), heightCm(), Number(age), activityLevel) : 0);
		const previewTarget = derived(() => previewTdee() > 0 ? calculateTargetFromTdee(previewTdee(), normalizeGoalRate(goal, rateMag)) : 0);
		$$renderer.push(`<div class="space-y-6 py-4"><div class="space-y-1.5 text-center"><div class="mx-auto mb-2 h-12 w-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">`);
		Icon($$renderer, {
			name: "flame",
			size: 24
		});
		$$renderer.push(`<!----></div> <h1 class="text-2xl font-bold tracking-tight">Welcome to TrackFuel</h1> <p class="text-sm text-[var(--text-muted)]">Set your baseline. Your calorie target will adapt automatically from your real weight trend and intake.</p></div> <div class="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]"><button type="button"${attr_class(`min-h-[44px] rounded-xl text-sm font-semibold transition cursor-pointer bg-[var(--accent)] text-zinc-950`)}>Metric (kg / cm)</button> <button type="button"${attr_class(`min-h-[44px] rounded-xl text-sm font-semibold transition cursor-pointer text-[var(--text-muted)]`)}>Imperial (lb / ft)</button></div> <form class="space-y-4"><div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4"><div class="grid grid-cols-2 gap-2"><!--[-->`);
		const each_array = ensure_array_like(["male", "female"]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let s = each_array[$$index];
			$$renderer.push(`<button type="button"${attr_class(`min-h-[46px] rounded-xl border text-sm font-semibold capitalize transition cursor-pointer ${sex === s ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--text-muted)]"}`)}>${escape_html(s)}</button>`);
		}
		$$renderer.push(`<!--]--></div> <div class="grid grid-cols-2 gap-3"><div><label for="onb-age" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Age</label> <input id="onb-age" type="number" inputmode="numeric"${attr("value", age)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div> <div><label for="onb-weight" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Weight (${escape_html(units)})</label> <input id="onb-weight" type="number" inputmode="decimal" step="0.1"${attr("value", weightInput)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div></div> `);
		$$renderer.push(`<!--[0--><div><label for="onb-height-cm" class="block text-xs font-medium text-[var(--text-muted)] mb-1">Height (cm)</label> <input id="onb-height-cm" type="number" inputmode="numeric"${attr("value", heightCmInput)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm tabular-nums outline-none focus:border-[var(--accent)]"/></div>`);
		$$renderer.push(`<!--]--></div> <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-2"><p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)] mb-2">Activity level</p> <!--[-->`);
		const each_array_1 = ensure_array_like(Object.keys(ACTIVITY_LABELS));
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let level = each_array_1[$$index_1];
			$$renderer.push(`<button type="button"${attr_class(`w-full flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition cursor-pointer ${activityLevel === level ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]"}`)}><div><p class="text-sm font-semibold">${escape_html(ACTIVITY_LABELS[level].label)}</p> <p class="text-xs text-[var(--text-muted)]">${escape_html(ACTIVITY_LABELS[level].detail)}</p></div> `);
			if (activityLevel === level) {
				$$renderer.push("<!--[0-->");
				Icon($$renderer, {
					name: "check",
					size: 18,
					class: "text-[var(--accent)] shrink-0"
				});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></button>`);
		}
		$$renderer.push(`<!--]--></div> <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4"><p class="text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">Goal</p> <div class="grid grid-cols-3 gap-2"><!--[-->`);
		const each_array_2 = ensure_array_like([
			["lose", "Lose"],
			["maintain", "Maintain"],
			["gain", "Gain"]
		]);
		for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
			let [g, label] = each_array_2[$$index_2];
			$$renderer.push(`<button type="button"${attr_class(`min-h-[46px] rounded-xl border text-sm font-semibold transition cursor-pointer ${goal === g ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--text-muted)]"}`)}>${escape_html(label)}</button>`);
		}
		$$renderer.push(`<!--]--></div> `);
		$$renderer.push(`<!--[0--><div class="space-y-2"><div class="flex items-baseline justify-between text-xs"><span class="text-[var(--text-muted)]">Target weekly rate</span> <span class="font-bold tabular-nums text-[var(--accent)]">${escape_html(kgToDisplay(rateMag, units).toFixed(2))} ${escape_html(units)}/week</span></div> <input type="range" min="0.1" max="1.0" step="0.05"${attr("value", rateMag)} class="w-full accent-[var(--accent)] h-2"/> <p class="text-[11px] text-[var(--text-subtle)]">Stored in metric (kg). Estimates use Mifflin-St Jeor and 1 kg ≈ 7,700 kcal.</p></div>`);
		$$renderer.push(`<!--]--></div> `);
		if (previewTarget() > 0) $$renderer.push(`<!--[0--><div class="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-5 py-4 flex items-center justify-between"><div><p class="text-xs font-medium text-[var(--text-muted)]">Starting daily target</p> <p class="text-[11px] text-[var(--text-subtle)] tabular-nums">Formula TDEE: ${escape_html(previewTdee())} kcal</p></div> <p class="text-2xl font-bold tabular-nums text-[var(--accent)]">${escape_html(previewTarget())} kcal</p></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="submit"${attr("disabled", saving, true)} class="w-full min-h-[52px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm active:scale-[0.98] transition disabled:opacity-50 cursor-pointer">${escape_html("Start tracking")}</button></form></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map