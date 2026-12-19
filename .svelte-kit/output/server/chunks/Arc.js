import { d as spread_props } from "./server2.js";
import { G as Arc_svg, Wt as getLayerContext, z as Arc_canvas } from "./LineChart.js";
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Arc/Arc.svelte
function Arc($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Arc_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Arc_canvas($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { Arc as default };

//# sourceMappingURL=Arc.js.map