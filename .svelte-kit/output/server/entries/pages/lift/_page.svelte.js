import { mt as resolve } from "../../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, f as stringify, o as derived, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import "../../../chunks/index-server.js";
import "../../../chunks/paths.js";
import { i as estimate1RmEpley, s as filterExercises, t as liftingState } from "../../../chunks/lifting.svelte.js";
import { a as formatShortDate, c as kgToDisplay, n as appState, t as Icon } from "../../../chunks/Icon.js";
import { n as MUSCLE_GROUPS } from "../../../chunks/types.js";
// src/routes/lift/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let pickerSearch = "";
		const activeExercisesInWorkout = derived(() => liftingState.activeWorkout ? liftingState.workoutExercises.filter((we) => we.workout_id === liftingState.activeWorkout?.id && !we.deleted_at).sort((a, b) => a.sort_order - b.sort_order) : []);
		derived(() => filterExercises(liftingState.allExercises, { search: pickerSearch }).slice(0, 30));
		function formatTimer(sec) {
			const m = Math.floor(sec / 60);
			const s = sec % 60;
			return `${m}:${String(s).padStart(2, "0")}`;
		}
		$$renderer.push(`<div class="space-y-5"><header class="flex items-center justify-between gap-2"><div><h1 class="text-xl font-bold tracking-tight">Lift</h1> <p class="text-xs text-[var(--text-muted)]">Workout logger, routines, PRs, and weekly volume.</p></div> <a${attr("href", resolve("/exercises"))} class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-xs font-semibold hover:bg-[var(--bg-hover)]">Library (${escape_html(liftingState.allExercises.length)})</a></header> `);
		if (liftingState.restSecondsLeft > 0) $$renderer.push(`<!--[0--><div class="flex items-center justify-between rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2.5"><span class="text-xs font-semibold text-[var(--accent)]">Rest timer: <span class="text-sm font-bold tabular-nums">${escape_html(formatTimer(liftingState.restSecondsLeft))}</span></span> <div class="flex items-center gap-2"><button type="button" class="text-xs font-semibold cursor-pointer">+30s</button> <button type="button" class="text-xs text-[var(--text-muted)] cursor-pointer">Skip</button></div></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (liftingState.activeWorkout) {
			$$renderer.push(`<!--[0--><section class="space-y-4"><div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3"><div><h2 class="text-base font-bold">${escape_html(liftingState.activeWorkout.name)}</h2> <p class="text-[11px] text-[var(--text-muted)]">In progress</p></div> <div class="flex items-center gap-2"><button type="button" class="h-9 px-3 rounded-xl border border-[var(--border)] text-xs font-semibold cursor-pointer">Save routine</button> <button type="button" class="h-9 px-3.5 rounded-xl bg-[var(--accent)] text-zinc-950 text-xs font-bold cursor-pointer">Finish</button></div></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <!--[-->`);
			const each_array = ensure_array_like(activeExercisesInWorkout());
			for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
				let we = each_array[$$index_1];
				const ex = liftingState.exerciseById.get(we.exercise_id);
				const weSets = liftingState.sets.filter((s) => s.workout_exercise_id === we.id && !s.deleted_at).sort((a, b) => a.set_number - b.set_number);
				$$renderer.push(`<div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between gap-2"><a${attr("href", resolve("/exercises/[slug]", { slug: we.exercise_id }))} class="text-sm font-bold text-[var(--accent)] hover:underline truncate">${escape_html(ex?.name ?? we.exercise_id)}</a> <button type="button" class="h-8 px-2.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer">+ Set</button></div> <div class="space-y-2"><div class="grid grid-cols-12 gap-1.5 text-[10px] font-semibold uppercase text-[var(--text-subtle)] px-1"><span class="col-span-2">Type</span> <span class="col-span-3">${escape_html(appState.units)}</span> <span class="col-span-2">Reps</span> <span class="col-span-2">RIR</span> <span class="col-span-3 text-right">Done</span></div> <!--[-->`);
				const each_array_1 = ensure_array_like(weSets);
				for (let $$index = 0, $$length = each_array_1.length; $$index < $$length; $$index++) {
					let s = each_array_1[$$index];
					const e1rm = estimate1RmEpley(s.weight_kg, s.reps);
					$$renderer.push(`<div class="grid grid-cols-12 gap-1.5 items-center">`);
					$$renderer.select({
						value: s.set_type,
						onchange: (e) => liftingState.updateSet(s.id, { set_type: e.currentTarget.value }),
						class: "col-span-2 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-1 text-[10px]"
					}, ($$renderer) => {
						$$renderer.option({ value: "working" }, ($$renderer) => {
							$$renderer.push(`Work`);
						});
						$$renderer.option({ value: "warm-up" }, ($$renderer) => {
							$$renderer.push(`Warm`);
						});
						$$renderer.option({ value: "drop" }, ($$renderer) => {
							$$renderer.push(`Drop`);
						});
						$$renderer.option({ value: "failure" }, ($$renderer) => {
							$$renderer.push(`Fail`);
						});
					});
					$$renderer.push(` <input type="number" inputmode="decimal" step="0.5"${attr("value", Number(kgToDisplay(s.weight_kg, appState.units).toFixed(1)))} class="col-span-3 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums"/> <input type="number" inputmode="numeric"${attr("value", s.reps)} class="col-span-2 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums"/> <input type="number" inputmode="decimal" step="0.5" min="0" max="10"${attr("value", s.rir ?? 2)} class="col-span-2 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2 text-xs tabular-nums"/> <div class="col-span-3 flex items-center justify-end gap-1"><button type="button"${attr("title", `e1RM ~${stringify(kgToDisplay(e1rm, appState.units).toFixed(1))} ${stringify(appState.units)}`)}${attr_class(`h-9 w-9 inline-flex items-center justify-center rounded-xl border transition cursor-pointer ${s.completed_at ? "border-[var(--accent)] bg-[var(--accent)] text-zinc-950" : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"}`)} aria-label="Complete set">`);
					Icon($$renderer, {
						name: "check",
						size: 15
					});
					$$renderer.push(`<!----></button> <button type="button" class="h-9 w-8 inline-flex items-center justify-center rounded-lg text-[var(--text-subtle)] hover:text-[var(--danger)] cursor-pointer" aria-label="Delete set">`);
					Icon($$renderer, {
						name: "trash",
						size: 13
					});
					$$renderer.push(`<!----></button></div></div>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			}
			$$renderer.push(`<!--]--> <button type="button" class="w-full min-h-[48px] rounded-2xl border border-dashed border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)] font-semibold text-sm cursor-pointer">+ Add exercise</button></section>`);
		} else {
			$$renderer.push(`<!--[-1--><div class="grid grid-cols-2 gap-2.5"><button type="button" class="min-h-[52px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-bold text-sm active:scale-[0.98] transition cursor-pointer">+ Empty workout</button> <button type="button"${attr("disabled", liftingState.completedWorkouts.length === 0, true)} class="min-h-[52px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-sm font-semibold disabled:opacity-40 cursor-pointer">Copy last workout</button></div> `);
			if (liftingState.routines.length > 0) {
				$$renderer.push(`<!--[0--><section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2.5"><h2 class="text-sm font-semibold">Saved routines</h2> <div class="space-y-2"><!--[-->`);
				const each_array_2 = ensure_array_like(liftingState.routines);
				for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
					let r = each_array_2[$$index_2];
					$$renderer.push(`<div class="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5"><div><p class="text-sm font-semibold">${escape_html(r.name)}</p> <p class="text-xs text-[var(--text-muted)]">${escape_html(r.items.length)} exercises</p></div> <button type="button" class="h-9 px-3.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold cursor-pointer">Start</button></div>`);
				}
				$$renderer.push(`<!--]--></div></section>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><h2 class="text-sm font-semibold">Weekly hard sets</h2> <span class="text-[11px] text-[var(--text-subtle)]">Primary = 1 · Secondary = 0.5</span></div> <div class="grid grid-cols-2 gap-2"><!--[-->`);
			const each_array_3 = ensure_array_like(MUSCLE_GROUPS.slice(0, 10));
			for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
				let mg = each_array_3[$$index_3];
				const setsCount = liftingState.weeklyHardSets[mg.slug] ?? 0;
				$$renderer.push(`<div class="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"><span class="text-[var(--text-muted)]">${escape_html(mg.name)}</span> <span${attr_class(`font-bold tabular-nums ${setsCount >= 10 ? "text-[var(--accent)]" : "text-[var(--text)]"}`)}>${escape_html(setsCount)}</span></div>`);
			}
			$$renderer.push(`<!--]--></div></section> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden"><div class="px-4 py-3 border-b border-[var(--border)]/70"><h2 class="text-sm font-semibold">Recent workouts</h2></div> `);
			if (liftingState.completedWorkouts.length === 0) $$renderer.push(`<!--[0--><p class="p-6 text-sm text-center text-[var(--text-muted)]">No workouts logged yet.</p>`);
			else {
				$$renderer.push(`<!--[-1--><ul class="divide-y divide-[var(--border)]/50"><!--[-->`);
				const each_array_4 = ensure_array_like(liftingState.completedWorkouts.slice(0, 10));
				for (let $$index_4 = 0, $$length = each_array_4.length; $$index_4 < $$length; $$index_4++) {
					let w = each_array_4[$$index_4];
					const count = liftingState.sets.filter((s) => s.workout_id === w.id && !s.deleted_at).length;
					$$renderer.push(`<li class="flex items-center justify-between px-4 py-3"><div><p class="text-sm font-semibold">${escape_html(w.name)}</p> <p class="text-xs text-[var(--text-muted)]">${escape_html(formatShortDate(w.started_at.slice(0, 10)))} · ${escape_html(count)} sets</p></div> <button type="button" class="h-8 px-3 rounded-lg border border-[var(--border)] text-xs font-medium cursor-pointer">Edit</button></li>`);
				}
				$$renderer.push(`<!--]--></ul>`);
			}
			$$renderer.push(`<!--]--></section>`);
		}
		$$renderer.push(`<!--]--></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map