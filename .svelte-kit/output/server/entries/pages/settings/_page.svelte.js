import { mt as resolve } from "../../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, s as ensure_array_like, t as attr_class } from "../../../chunks/server2.js";
import { g as authState, n as appState, t as Icon } from "../../../chunks/Icon.js";
import "../../../chunks/navigation.js";
import "../../../chunks/paths.js";
import { t as ThemeToggle } from "../../../chunks/ThemeToggle.js";
// src/lib/entitlements/index.ts
var activeEntitlements = {
	planId: "free",
	features: {
		adaptive_calories: true,
		photo_prompt_logger: true,
		lifting_logger: true,
		cardio_logger: true,
		csv_import_export: true,
		adaptive_training_engine: true,
		specialization_blocks: true,
		cloud_sync: true
	}
};
function getPlanId() {
	return activeEntitlements.planId;
}
// src/routes/settings/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		$$renderer.push(`<div class="space-y-5"><header class="flex items-center justify-between"><div><h1 class="text-xl font-bold tracking-tight">Settings</h1> <p class="text-xs text-[var(--text-muted)]">Preferences, sync, data export, and account.</p></div> `);
		ThemeToggle($$renderer, {});
		$$renderer.push(`<!----></header> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-4"><div class="flex items-center justify-between"><div><p class="text-sm font-semibold">Units</p> <p class="text-xs text-[var(--text-muted)]">Always stored metric in database.</p></div> <div class="inline-flex rounded-xl bg-[var(--bg-elevated)] p-0.5 border border-[var(--border)]"><!--[-->`);
		const each_array = ensure_array_like(["kg", "lb"]);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let u = each_array[$$index];
			$$renderer.push(`<button type="button"${attr_class(`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${appState.units === u ? "bg-[var(--accent)] text-zinc-950" : "text-[var(--text-muted)]"}`)}>${escape_html(u)}</button>`);
		}
		$$renderer.push(`<!--]--></div></div> <div class="pt-3 border-t border-[var(--border)] flex items-center justify-between"><div><p class="text-sm font-semibold">Plan</p> <p class="text-xs text-[var(--text-muted)] capitalize">${escape_html(getPlanId())} (all features unlocked)</p></div> <a${attr("href", resolve("/onboarding"))} class="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-hover)]">Edit goals</a></div></section> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><div><p class="text-sm font-semibold flex items-center gap-2">`);
		Icon($$renderer, {
			name: "cloud",
			size: 16,
			class: "text-[var(--accent)]"
		});
		$$renderer.push(`<!----> Sync status</p> <p class="text-xs text-[var(--text-muted)]">`);
		if (!appState.isCloudUser) $$renderer.push(`<!--[0-->Local-only IndexedDB mode (configure Supabase env vars for cloud sync).`);
		else if (!appState.isOnline) $$renderer.push(`<!--[1-->Offline · ${escape_html(appState.pendingOutbox)} changes queued.`);
		else if (appState.lastSyncError) $$renderer.push(`<!--[2-->Sync error: ${escape_html(appState.lastSyncError)}`);
		else $$renderer.push(`<!--[-1-->Up to date · ${escape_html(appState.pendingOutbox)} queued.`);
		$$renderer.push(`<!--]--></p></div> `);
		if (appState.isCloudUser) $$renderer.push(`<!--[0--><button type="button"${attr("disabled", appState.syncing, true)} class="rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] px-3.5 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer">${escape_html(appState.syncing ? "Syncing..." : "Sync now")}</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></section> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><div><p class="text-sm font-semibold">Full data export</p> <p class="text-xs text-[var(--text-muted)]">Download a complete JSON backup of your data.</p></div> <button type="button" class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bg-hover)] cursor-pointer">`);
		Icon($$renderer, {
			name: "download",
			size: 14
		});
		$$renderer.push(`<!----> Export</button></div></section> <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3"><div class="flex items-center justify-between"><div class="min-w-0 pr-3"><p class="text-sm font-semibold flex items-center gap-2">`);
		Icon($$renderer, {
			name: "user",
			size: 15,
			class: "text-[var(--text-muted)]"
		});
		$$renderer.push(`<!----> Account</p> <p class="text-xs text-[var(--text-muted)] truncate">${escape_html(authState.user?.email ?? "Local profile (no email linked)")}</p></div> <button type="button" class="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold cursor-pointer">`);
		Icon($$renderer, {
			name: "log-out",
			size: 14
		});
		$$renderer.push(`<!----> Sign out</button></div> <div class="pt-3 border-t border-[var(--border)]">`);
		$$renderer.push(`<!--[0--><button type="button" class="text-xs font-semibold text-[var(--danger)] hover:underline cursor-pointer">Delete account and all local data</button>`);
		$$renderer.push(`<!--]--></div></section> <p class="px-2 text-[11px] leading-relaxed text-[var(--text-subtle)] text-center">TrackFuel is a personal nutrition and training tracking tool, not medical advice. Consult a qualified healthcare professional before making significant dietary or exercise changes.</p></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map