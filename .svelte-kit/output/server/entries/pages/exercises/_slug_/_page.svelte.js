import { mt as resolve } from "../../../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, i as await_block, o as derived, s as ensure_array_like, t as attr_class } from "../../../../chunks/server2.js";
import "../../../../chunks/index-server.js";
import { t as page } from "../../../../chunks/state.js";
import "../../../../chunks/paths.js";
import { a as formatRecordValue, c as findSubstitutes, n as REP_BENCHMARKS, o as summarizeExerciseSessions, r as computeExerciseRecords, t as liftingState } from "../../../../chunks/lifting.svelte.js";
import { c as kgToDisplay, n as appState, t as Icon } from "../../../../chunks/Icon.js";
import { t as MuscleMap } from "../../../../chunks/MuscleMap.js";
// src/lib/media/index.ts
function prefersReducedMotion() {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function isDataSaverEnabled() {
	if (typeof navigator === "undefined") return false;
	const conn = navigator.connection;
	return Boolean(conn?.saveData);
}
/**
* Provider-agnostic media resolver. All UI components read media strictly through `/lib/media`.
*/
function resolveExerciseMedia(exercise, options) {
	const allowUnverified = options?.allowUnverified ?? true;
	const candidates = exercise.media.filter((m) => allowUnverified || m.commercialOk);
	const startPaused = prefersReducedMotion() || isDataSaverEnabled();
	const video = candidates.find((m) => m.type === "mp4" || m.type === "webm");
	if (video && !isDataSaverEnabled()) return {
		mode: "video",
		primaryUrl: video.url,
		posterUrl: video.posterUrl,
		attributionText: video.attributionText,
		commercialOk: video.commercialOk,
		startPaused
	};
	const image = candidates.find((m) => m.type === "image" || m.type === "gif");
	if (image) return {
		mode: image.endFrameUrl ? "frames" : "image",
		primaryUrl: image.url,
		endFrameUrl: image.endFrameUrl,
		attributionText: image.attributionText,
		commercialOk: image.commercialOk,
		startPaused
	};
	return {
		mode: "muscle-map",
		commercialOk: true,
		startPaused: true
	};
}
// src/components/ExerciseMediaPlayer.svelte
function ExerciseMediaPlayer($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { exercise } = $$props;
		const plan = derived(() => resolveExerciseMedia(exercise));
		$$renderer.push(`<div class="relative w-full h-56 rounded-3xl bg-zinc-100 text-zinc-900 overflow-hidden flex items-center justify-center border border-[var(--border)]">`);
		if (plan().mode === "video" && plan().primaryUrl) $$renderer.push(`<!--[0--><video${attr("src", plan().primaryUrl)}${attr("poster", plan().posterUrl)} muted="" loop="" playsinline=""${attr("autoplay", !plan().startPaused, true)} class="h-full w-full object-contain"></video>`);
		else if ((plan().mode === "frames" || plan().mode === "image") && plan().primaryUrl) $$renderer.push(`<!--[1--><img${attr("src", plan().primaryUrl)}${attr("alt", exercise.name)} loading="lazy" class="h-full w-full object-contain"/>`);
		else {
			$$renderer.push("<!--[-1-->");
			MuscleMap($$renderer, {
				primary: exercise.primary_muscle,
				secondary: exercise.secondary_muscles,
				size: 185
			});
		}
		$$renderer.push(`<!--]--> <button type="button"${attr("aria-label", "Pause demonstration")} class="absolute top-3 right-3 h-9 px-3 rounded-full bg-zinc-900/80 text-white text-xs font-semibold backdrop-blur-xs hover:bg-zinc-900 transition cursor-pointer">${escape_html("Pause")}</button> `);
		if (plan().attributionText) $$renderer.push(`<!--[0--><span class="absolute bottom-2 left-3 text-[10px] text-zinc-500">${escape_html(plan().attributionText)}</span>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div>`);
	});
}
// src/routes/exercises/[slug]/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let tab = "summary";
		let metric = "one_rep_max";
		let range = "all";
		let historyLimit = 20;
		const slug = derived(() => page.params.slug ?? "");
		const exercise = derived(() => liftingState.exerciseById.get(slug()) ?? null);
		const exerciseSets = derived(() => exercise() ? liftingState.sets.filter((s) => s.exercise_id === exercise().id && !s.deleted_at) : []);
		const records = derived(() => computeExerciseRecords(exerciseSets()));
		const sessionsChronological = derived(() => summarizeExerciseSessions(exerciseSets()));
		const sessionsReversed = derived(() => [...sessionsChronological()].reverse());
		derived(() => sessionsReversed().slice(0, historyLimit));
		const chartCutoff = derived(() => "1970-01-01");
		const chartData = derived(() => sessionsChronological().filter((s) => s.dateIso >= chartCutoff()).map((s) => {
			const [y, m, d] = s.dateIso.split("-").map(Number);
			let rawVal = 0;
			rawVal = kgToDisplay(s.bestE1rmKg, appState.units);
			return {
				date: new Date(Date.UTC(y, m - 1, d)),
				value: Number(rawVal.toFixed(1))
			};
		}));
		const metricUnit = derived(() => appState.units);
		const metricChips = [
			{
				key: "heaviest_weight",
				label: "Heaviest Weight"
			},
			{
				key: "one_rep_max",
				label: "One Rep Max"
			},
			{
				key: "best_set_volume",
				label: "Best Set Volume"
			},
			{
				key: "session_volume",
				label: "Session Volume"
			},
			{
				key: "total_reps",
				label: "Total Reps"
			}
		];
		derived(() => exercise() ? findSubstitutes(exercise(), liftingState.allExercises, 4) : []);
		const chartModule = import("../../../../chunks/ExerciseProgressChart.js");
		if (!exercise()) $$renderer.push(`<!--[0--><div class="py-12 text-center space-y-3"><p class="text-sm text-[var(--text-muted)]">Exercise not found.</p> <a${attr("href", resolve("/exercises"))} class="text-sm font-semibold text-[var(--accent)]">Back to library</a></div>`);
		else {
			$$renderer.push(`<!--[-1--><div class="space-y-4"><header class="flex items-center justify-between gap-2"><a${attr("href", resolve("/exercises"))} class="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] shrink-0" aria-label="Back">`);
			Icon($$renderer, {
				name: "chevron-left",
				size: 18
			});
			$$renderer.push(`<!----></a> <h1 class="text-base font-bold tracking-tight truncate flex-1 text-center">${escape_html(exercise().name)}</h1> <div class="flex items-center gap-1 shrink-0"><button type="button" class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-muted)] cursor-pointer">Share</button></div></header> <div class="grid grid-cols-3 gap-1 rounded-2xl bg-[var(--bg-card)] p-1 border border-[var(--border)]"><!--[-->`);
			const each_array = ensure_array_like([
				["summary", "Summary"],
				["history", "History"],
				["howto", "How to"]
			]);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let [t, label] = each_array[$$index];
				$$renderer.push(`<button type="button"${attr_class(`min-h-[40px] rounded-xl text-xs font-semibold transition cursor-pointer ${tab === t ? "bg-[var(--accent)] text-zinc-950" : "text-[var(--text-muted)]"}`)}>${escape_html(label)}</button>`);
			}
			$$renderer.push(`<!--]--></div> `);
			{
				$$renderer.push("<!--[0-->");
				ExerciseMediaPlayer($$renderer, { exercise: exercise() });
				$$renderer.push(`<!----> <div class="space-y-1 px-1"><h2 class="text-lg font-bold tracking-tight">${escape_html(exercise().name)}</h2> <p class="text-xs text-[var(--text-muted)] capitalize">Primary: <span class="text-[var(--text)] font-medium">${escape_html(exercise().primary_muscle)}</span> (${escape_html(exercise().region_emphasis.replace(/_/g, " "))})</p> <p class="text-xs text-[var(--text-muted)] capitalize">Secondary: <span class="text-[var(--text)]">${escape_html(exercise().secondary_muscles.length ? exercise().secondary_muscles.join(", ") : "None")}</span></p></div> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><h3 class="text-sm font-semibold">Progress</h3> <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]"><!--[-->`);
				const each_array_1 = ensure_array_like([
					"1m",
					"3m",
					"all"
				]);
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let r = each_array_1[$$index_1];
					$$renderer.push(`<button type="button"${attr_class(`px-2.5 py-1 text-[11px] font-semibold rounded-lg uppercase cursor-pointer ${range === r ? "bg-[var(--accent)] text-zinc-950" : "text-[var(--text-muted)]"}`)}>${escape_html(r)}</button>`);
				}
				$$renderer.push(`<!--]--></div></div> `);
				await_block($$renderer, chartModule, () => {
					$$renderer.push(`<div class="h-[200px] rounded-2xl bg-[var(--bg-elevated)] animate-pulse"></div>`);
				}, (mod) => {
					const ProgressChart = mod.default;
					if (ProgressChart) {
						$$renderer.push("<!--[-->");
						ProgressChart($$renderer, {
							data: chartData(),
							unit: metricUnit(),
							height: 200
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				});
				$$renderer.push(`<!--]--> <div class="flex gap-2 overflow-x-auto pb-1"><!--[-->`);
				const each_array_2 = ensure_array_like(metricChips);
				for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
					let chip = each_array_2[$$index_2];
					$$renderer.push(`<button type="button"${attr_class(`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${metric === chip.key ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]"}`)}>${escape_html(chip.label)}</button>`);
				}
				$$renderer.push(`<!--]--></div></section> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center gap-2"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-[var(--warn)]"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg> <h3 class="text-sm font-semibold">Personal Records</h3></div> <div class="grid grid-cols-3 gap-2"><div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3"><p class="text-[11px] text-[var(--text-subtle)]">Heaviest</p> <p class="mt-0.5 text-sm font-bold tabular-nums">${escape_html(formatRecordValue(records().heaviestWeightKg, appState.units))}</p></div> <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3"><p class="text-[11px] text-[var(--text-subtle)]">Best 1RM</p> <p class="mt-0.5 text-sm font-bold tabular-nums text-[var(--accent)]">${escape_html(formatRecordValue(records().bestE1rmKg, appState.units))}</p></div> <div class="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border)] p-3"><p class="text-[11px] text-[var(--text-subtle)]">Best Set Vol</p> <p class="mt-0.5 text-sm font-bold tabular-nums">${escape_html(formatRecordValue(records().bestSetVolumeKg, appState.units, 0))}</p></div></div> <div class="grid grid-cols-3 gap-2 pt-1"><!--[-->`);
				const each_array_3 = ensure_array_like(REP_BENCHMARKS);
				for (let $$index_3 = 0, $$length = each_array_3.length; $$index_3 < $$length; $$index_3++) {
					let rep = each_array_3[$$index_3];
					$$renderer.push(`<div class="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"><span class="text-[var(--text-subtle)]">${escape_html(rep)}RM</span> <span class="font-semibold tabular-nums">${escape_html(formatRecordValue(records().bestByRepsKg[rep], appState.units))}</span></div>`);
				}
				$$renderer.push(`<!--]--></div></section>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map