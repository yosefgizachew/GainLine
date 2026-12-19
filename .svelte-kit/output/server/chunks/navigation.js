import { dt as noop, ut as disallow_on_server } from "./internal.js";
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@sveltejs+vite-plugin-svelte@7.3.3_svelte@5.61.1_vite@8.4.4_jiti@2._dd52cde4f8d16e62c308bbfd5980ac42/node_modules/@sveltejs/kit/src/runtime/app/navigation/server.js
var afterNavigate = noop;
disallow_on_server("disableScrollHandling", "()");
disallow_on_server("goto");
disallow_on_server("invalidate");
disallow_on_server("invalidateAll", "()");
var onNavigate = noop;
disallow_on_server("refreshAll", "()");
disallow_on_server("preloadCode");
disallow_on_server("preloadData");
disallow_on_server("pushState");
disallow_on_server("replaceState");
export { onNavigate as n, afterNavigate as t };

//# sourceMappingURL=navigation.js.map