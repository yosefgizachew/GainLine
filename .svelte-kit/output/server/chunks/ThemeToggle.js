import { Ot as attr } from "./server2.js";
import { n as appState, t as Icon } from "./Icon.js";
// src/components/ThemeToggle.svelte
function ThemeToggle($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		$$renderer.push(`<button type="button" class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-hover)] active:scale-95 transition cursor-pointer"${attr("aria-label", appState.theme === "dark" ? "Switch to light theme" : "Switch to dark theme")}>`);
		Icon($$renderer, {
			name: appState.theme === "dark" ? "sun" : "moon",
			size: 18
		});
		$$renderer.push(`<!----></button>`);
	});
}
export { ThemeToggle as t };

//# sourceMappingURL=ThemeToggle.js.map