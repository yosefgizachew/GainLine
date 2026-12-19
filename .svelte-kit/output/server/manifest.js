export const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	app_dir: "_app",
	app_path: "_app",
	assets: new Set(["favicon.svg","icon-192.png","icon-512.png"]),
	mime_types: {".svg":"image/svg+xml",".png":"image/png"},
	client: {start:"_app/immutable/entry/start.D-3gAMtP.js",app:"_app/immutable/entry/app.G__9bim5.js",imports:["_app/immutable/entry/start.D-3gAMtP.js","_app/immutable/entry/payload.DSmR2FwN.js","_app/immutable/chunks/R788qrqa.js","_app/immutable/chunks/BGFjhlhO.js","_app/immutable/chunks/BfCljpPL.js","_app/immutable/chunks/CKvXq-t0.js","_app/immutable/chunks/BAyC9Y-1.js","_app/immutable/chunks/0EfFyQxt.js","_app/immutable/entry/app.G__9bim5.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
	
	nodes: [
		__memo(() => import('./nodes/0.js')),
		__memo(() => import('./nodes/1.js')),
		__memo(() => import('./nodes/6.js'))
	],
	remotes: {
		
	},
	routes: [
		{
			id: "/exercises/[slug]",
			pattern: /^\/exercises\/([^/]+?)\/?$/,
			params: [{"name":"slug","optional":false,"rest":false,"chained":false}],
			page: { layouts: [0,], errors: [1,], leaf: 2 },
			endpoint: null
		}
	],
	prerendered_routes: new Set(["/","/auth","/checkin","/exercises","/foods","/lift","/onboarding","/photo","/settings","/weight"]),
	matchers: async () => {
		return {};
	},
	server_assets: {}
}
})();
