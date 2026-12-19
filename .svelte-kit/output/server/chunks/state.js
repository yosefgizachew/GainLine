import { h as getContext } from "./server2.js";
import "./index-server.js";
// node_modules/.pnpm/@sveltejs+kit@3.5.3_@sveltejs+vite-plugin-svelte@7.3.3_svelte@5.61.1_vite@8.4.4_jiti@2._dd52cde4f8d16e62c308bbfd5980ac42/node_modules/@sveltejs/kit/src/runtime/app/state/server.js
function context() {
	return getContext("__request__");
}
var page = {
	get data() {
		return context().page.data;
	},
	get error() {
		return context().page.error;
	},
	get form() {
		return context().page.form;
	},
	get params() {
		return context().page.params;
	},
	get route() {
		return context().page.route;
	},
	get shallow() {
		return context().page.shallow;
	},
	get state() {
		return context().page.state;
	},
	get status() {
		return context().page.status;
	},
	get url() {
		return context().page.url;
	}
};
export { page as t };

//# sourceMappingURL=state.js.map