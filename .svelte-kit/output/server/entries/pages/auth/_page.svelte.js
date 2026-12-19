import { Ht as escape_html, Ot as attr, t as attr_class } from "../../../chunks/server2.js";
import { g as authState, t as Icon } from "../../../chunks/Icon.js";
import "../../../chunks/schemas.js";
import "../../../chunks/navigation.js";
import "../../../chunks/paths.js";
// src/routes/auth/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let email = "";
		let password = "";
		$$renderer.push(`<div class="min-h-[80vh] flex flex-col justify-center space-y-6"><div class="text-center space-y-2"><div class="mx-auto h-14 w-14 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">`);
		Icon($$renderer, {
			name: "flame",
			size: 28
		});
		$$renderer.push(`<!----></div> <h1 class="text-2xl font-bold tracking-tight">TrackFuel</h1> <p class="text-sm text-[var(--text-muted)]">Sign in to sync your nutrition &amp; weight history.</p></div> `);
		if (!authState.isConfigured) $$renderer.push(`<!--[0--><div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-4 text-xs text-[var(--text-muted)] space-y-1.5"><p class="font-semibold text-[var(--warn)]">Supabase env vars not set yet</p> <p>Add <code class="text-[var(--text)]">PUBLIC_SUPABASE_URL</code> and <code class="text-[var(--text)]">PUBLIC_SUPABASE_ANON_KEY</code> to <code class="text-[var(--text)]">.env</code> for cloud sync. You can still test Phase 1 right now in local IndexedDB mode.</p></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <div class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4"><div class="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1 border border-[var(--border)]"><button type="button"${attr_class(`min-h-[40px] rounded-lg text-sm font-semibold transition cursor-pointer bg-[var(--accent)] text-zinc-950`)}>Sign in</button> <button type="button"${attr_class(`min-h-[40px] rounded-lg text-sm font-semibold transition cursor-pointer text-[var(--text-muted)]`)}>Create account</button></div> <form class="space-y-3"><div><label for="auth-email" class="block text-xs text-[var(--text-muted)] mb-1">Email</label> <input id="auth-email" type="email" autocomplete="email"${attr("value", email)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"/></div> <div><label for="auth-pw" class="block text-xs text-[var(--text-muted)] mb-1">Password</label> <input id="auth-pw" type="password"${attr("autocomplete", "current-password")}${attr("value", password)} class="w-full min-h-[46px] rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm outline-none focus:border-[var(--accent)]"/></div> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="submit"${attr("disabled", !authState.isConfigured, true)} class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-zinc-950 font-semibold text-sm disabled:opacity-40 cursor-pointer">${escape_html("Sign in with email")}</button></form> `);
		if (!authState.isConfigured) $$renderer.push(`<!--[0--><button type="button" class="w-full min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold hover:bg-[var(--bg-hover)] cursor-pointer">Continue in local preview mode</button>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div>`);
	});
}
export { _page as default };

//# sourceMappingURL=_page.svelte.js.map