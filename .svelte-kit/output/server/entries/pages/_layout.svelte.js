import { mt as resolve } from "../../chunks/internal.js";
import { Ht as escape_html, Ot as attr, c as head, o as derived, p as html, s as ensure_array_like, t as attr_class } from "../../chunks/server2.js";
import "../../chunks/index-server.js";
import { g as authState, n as appState, t as Icon } from "../../chunks/Icon.js";
import { n as onNavigate } from "../../chunks/navigation.js";
import "../../chunks/paths.js";
import { t as page } from "../../chunks/state.js";
// \0virtual:pwa-info
var pwaInfo = {
	"pwaInDevEnvironment": false,
	"webManifest": {
		"href": "./manifest.webmanifest",
		"useCredentials": false,
		"linkTag": "<link rel=\"manifest\" href=\"./manifest.webmanifest\">"
	},
	"registerSW": {
		"module": false,
		"mode": "script",
		"inlinePath": "./registerSW.js",
		"registerPath": "./registerSW.js",
		"type": "classic",
		"scope": "./",
		"scriptTag": "<script id=\"unplugin-pwa:register-sw\" src=\"./registerSW.js\"><\/script>"
	}
};
// src/components/BottomNav.svelte
function BottomNav($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const tabs = [
			{
				href: "/",
				label: "Today",
				icon: "home"
			},
			{
				href: "/lift",
				label: "Lift",
				icon: "flame"
			},
			{
				href: "/weight",
				label: "Weight",
				icon: "scale"
			},
			{
				href: "/foods",
				label: "Foods",
				icon: "foods"
			},
			{
				href: "/settings",
				label: "Settings",
				icon: "settings"
			}
		];
		function isActive(href, pathname) {
			if (href === "/") return pathname === "/" || pathname === "/index.html";
			return pathname === href || pathname.startsWith(`${href}/`);
		}
		$$renderer.push(`<nav aria-label="Primary" class="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--bg-elevated)]/92 backdrop-blur-lg pb-safe"><div class="mx-auto max-w-lg grid grid-cols-5"><!--[-->`);
		const each_array = ensure_array_like(tabs);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let tab = each_array[$$index];
			const active = isActive(tab.href, page.url.pathname);
			$$renderer.push(`<a${attr("href", resolve(tab.href))}${attr_class(`flex flex-col items-center justify-center gap-1 min-h-[60px] py-2 text-[11px] font-medium transition active:scale-95 ${active ? "text-[var(--accent)]" : "text-[var(--text-subtle)] hover:text-[var(--text-muted)]"}`)}>`);
			Icon($$renderer, {
				name: tab.icon,
				size: 20,
				strokeWidth: active ? 2.2 : 1.8
			});
			$$renderer.push(`<!----> <span>${escape_html(tab.label)}</span></a>`);
		}
		$$renderer.push(`<!--]--></div></nav>`);
	});
}
// src/components/Toast.svelte
function Toast($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		if (appState.toasts.length > 0) {
			$$renderer.push(`<!--[0--><div class="fixed top-4 inset-x-0 z-50 flex flex-col items-center gap-2 px-4 pointer-events-none pt-safe"><!--[-->`);
			const each_array = ensure_array_like(appState.toasts);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let toast = each_array[$$index];
				$$renderer.push(`<div${attr_class(`pointer-events-auto max-w-sm w-full rounded-xl border px-4 py-2.5 text-sm font-medium shadow-xl backdrop-blur-md ${toast.tone === "error" ? "bg-[var(--danger)]/15 border-[var(--danger)]/40 text-[var(--text)]" : toast.tone === "success" ? "bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--text)]" : "bg-[var(--bg-card)]/95 border-[var(--border)] text-[var(--text)]"}`)}>${escape_html(toast.text)}</div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// src/routes/+layout.svelte
function _layout($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children } = $$props;
		const webManifestLink = derived(() => pwaInfo ? pwaInfo.webManifest.linkTag : "");
		onNavigate((navigation) => {
			if (!document.startViewTransition) return;
			return new Promise((done) => {
				document.startViewTransition(async () => {
					done();
					await navigation.complete;
				});
			});
		});
		const showNav = derived(() => authState.initialized && !appState.loading && Boolean(authState.user) && Boolean(appState.profile?.onboarding_completed) && !page.url.pathname.startsWith("/auth") && !page.url.pathname.startsWith("/onboarding"));
		head("12qhfyh", $$renderer, ($$renderer) => {
			$$renderer.push(`${html(webManifestLink())}`);
		});
		$$renderer.push(`<div class="min-h-screen bg-[var(--bg)] text-[var(--text)] pt-safe pl-safe pr-safe">`);
		if (!authState.initialized || appState.loading) $$renderer.push(`<!--[0--><div class="min-h-screen flex flex-col items-center justify-center gap-3 p-6"><div class="h-10 w-10 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/30 flex items-center justify-center animate-pulse"><div class="h-4 w-4 rounded-full bg-[var(--accent)]"></div></div> <p class="text-sm font-medium text-[var(--text-muted)]">Loading TrackFuel...</p></div>`);
		else {
			$$renderer.push(`<!--[-1--><main${attr_class(`mx-auto max-w-lg px-4 pt-4 ${showNav() ? "pb-28" : "pb-10"}`)}>`);
			children($$renderer);
			$$renderer.push(`<!----></main> `);
			if (showNav()) {
				$$renderer.push("<!--[0-->");
				BottomNav($$renderer, {});
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			Toast($$renderer, {});
			$$renderer.push(`<!---->`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
export { _layout as default };

//# sourceMappingURL=_layout.svelte.js.map