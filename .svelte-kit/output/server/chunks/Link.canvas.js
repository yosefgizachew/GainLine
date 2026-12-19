import { $ as getLayerIsometric, B as Path_canvas, Bt as stepBefore, It as linkRadial, K as Path_svg, Mt as bumpY, Nt as line, Pt as lineRadial_default, Rt as step, Ut as getChartContext, ct as resolveGeoDataPair, et as getGeoContext, ht as extractTweenConfig, jt as bumpX, mt as createMotion, nt as getMarkData, q as interpolatePath, rt as accessor, st as resolveDataProp, w as getTextRect, zt as stepAfter } from "./LineChart.js";
import { Vt as clsx, a as bind_props, d as spread_props, o as derived, s as ensure_array_like } from "./server2.js";
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/labelPlacement.js
/**
* Resolve where a `smart` (or discrete) placement puts a label attached to a point —
* text position, anchors, and leader direction. Shared by `<AnnotationPoint>` and
* `<Labels layout="voronoi" links>`, so labels can be measured/occluded with the exact
* geometry the component renders instead of re-deriving it.
*/
function getPointLabelLayout(options) {
	const { x: px, y: py, r = 4, labelPlacement = "center", labelX, labelY, labelXOffset = 0, labelYOffset = 0, fontSize = 16, labelGap = 2, link = false, verticalAnchor } = options;
	const explicit = labelX != null || labelY != null;
	const capHeight = fontSize * .71;
	let dirX = 0;
	let dirY = 0;
	if (labelPlacement === "smart") {
		const ddx = (labelX ?? px) - px;
		const ddy = (labelY ?? py) - py;
		const ax = Math.abs(ddx);
		const ay = Math.abs(ddy);
		if (ax > 1e-6 || ay > 1e-6) {
			dirX = ax >= ay * .4 ? Math.sign(ddx) : 0;
			dirY = ay >= ax * .4 ? Math.sign(ddy) : 0;
		}
	} else if (labelPlacement !== "center") {
		dirX = labelPlacement.includes("left") ? -1 : labelPlacement.includes("right") ? 1 : 0;
		dirY = labelPlacement.includes("top") ? -1 : labelPlacement.includes("bottom") ? 1 : 0;
	}
	const mag = Math.hypot(dirX, dirY) || 1;
	const signX = dirX < 0 ? -1 : 1;
	const signY = dirY < 0 ? -1 : 1;
	const anchorX = explicit ? labelX ?? px : px + r * dirX / mag + labelXOffset * signX;
	const anchorY = explicit ? labelY ?? py : py + r * dirY / mag + labelYOffset * signY;
	const gap = link ? labelGap : 0;
	const adx = anchorX - px;
	const ady = anchorY - py;
	const adist = Math.hypot(adx, ady) || 1;
	const gapX = gap * adx / adist;
	const gapY = gap * ady / adist;
	const capBias = verticalAnchor != null ? 0 : dirY > 0 ? capHeight / 2 : dirY < 0 ? -capHeight / 2 : 0;
	return {
		direction: {
			x: dirX,
			y: dirY
		},
		anchor: {
			x: anchorX,
			y: anchorY
		},
		text: {
			x: anchorX + gapX,
			y: anchorY + gapY + capBias,
			textAnchor: dirX > 0 ? "start" : dirX < 0 ? "end" : "middle",
			verticalAnchor: "middle"
		}
	};
}
/**
* Bounding box of a point label, combining {@link getPointLabelLayout} with `getTextRect` —
* a reliable `bounds` for `occlude()` when hiding overlapping labels.
*/
function getPointLabelRect(label, options) {
	const { text } = getPointLabelLayout(options);
	return getTextRect(label, text.x, text.y, {
		textAnchor: text.textAnchor,
		verticalAnchor: text.verticalAnchor,
		fontSize: options.fontSize ?? 16
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/linkUtils.js
function isSamePoint(p1, p2) {
	return Math.abs(p1.x - p2.x) < 1e-6 && Math.abs(p1.y - p2.y) < 1e-6;
}
function createDirectPath(source, target) {
	if (isSamePoint(source, target)) return "";
	return `M ${source.x} ${source.y} L ${target.x} ${target.y}`;
}
function isNearZero(value) {
	return Math.abs(value) < 1e-6;
}
function createSquarePath({ source, target, sweep }) {
	if (sweep === "horizontal-vertical") return `M ${source.x} ${source.y} L ${target.x} ${source.y} L ${target.x} ${target.y}`;
	else return `M ${source.x} ${source.y} L ${source.x} ${target.y} L ${target.x} ${target.y}`;
}
function createBeveledPath(opts) {
	const { radius, dx, dy, source, target, sweep } = opts;
	const effectiveRadius = Math.max(0, Math.min(radius, Math.abs(dx), Math.abs(dy)));
	if (isNearZero(effectiveRadius)) return createSquarePath(opts);
	const signX = Math.sign(dx);
	const signY = Math.sign(dy);
	if (sweep === "horizontal-vertical") {
		const pBeforeCorner = {
			x: target.x - effectiveRadius * signX,
			y: source.y
		};
		const pAfterCorner = {
			x: target.x,
			y: source.y + effectiveRadius * signY
		};
		return `M ${source.x} ${source.y} L ${pBeforeCorner.x} ${pBeforeCorner.y} L ${pAfterCorner.x} ${pAfterCorner.y} L ${target.x} ${target.y}`;
	} else {
		const pBeforeCorner = {
			x: source.x,
			y: target.y - effectiveRadius * signY
		};
		const pAfterCorner = {
			x: source.x + effectiveRadius * signX,
			y: target.y
		};
		return `M ${source.x} ${source.y} L ${pBeforeCorner.x} ${pBeforeCorner.y} L ${pAfterCorner.x} ${pAfterCorner.y} L ${target.x} ${target.y}`;
	}
}
function createRoundedPath(opts) {
	const { radius, dx, dy, source, target, sweep } = opts;
	const effectiveRadius = Math.max(0, Math.min(radius, Math.abs(dx), Math.abs(dy)));
	if (isNearZero(effectiveRadius)) return createSquarePath(opts);
	const signX = Math.sign(dx);
	const signY = Math.sign(dy);
	if (sweep === "horizontal-vertical") {
		const pBeforeCorner = {
			x: target.x - effectiveRadius * signX,
			y: source.y
		};
		const pAfterCorner = {
			x: target.x,
			y: source.y + effectiveRadius * signY
		};
		const sweepFlag = signX * signY > 0 ? 1 : 0;
		return `M ${source.x} ${source.y} L ${pBeforeCorner.x} ${pBeforeCorner.y} A ${effectiveRadius} ${effectiveRadius} 0 0 ${sweepFlag} ${pAfterCorner.x} ${pAfterCorner.y} L ${target.x} ${target.y}`;
	} else {
		const pBeforeCorner = {
			x: source.x,
			y: target.y - effectiveRadius * signY
		};
		const pAfterCorner = {
			x: source.x + effectiveRadius * signX,
			y: target.y
		};
		const sweepFlag = signX * signY > 0 ? 0 : 1;
		return `M ${source.x} ${source.y} L ${pBeforeCorner.x} ${pBeforeCorner.y} A ${effectiveRadius} ${effectiveRadius} 0 0 ${sweepFlag} ${pAfterCorner.x} ${pAfterCorner.y} L ${target.x} ${target.y}`;
	}
}
/**
* Swoop: circular arc between source and target. Equivalent to ObservablePlot's
* Arrow `bend` option — positive angle bends right (clockwise from source to
* target), negative bends left, 0 is a straight line.
*/
function createSwoopPath({ source, target, dx, dy, bend = 22.5 }) {
	const chordLen = Math.hypot(dx, dy);
	const bendRad = bend * Math.PI / 180;
	if (Math.abs(bendRad) < 1e-6 || chordLen < 1e-6) return createDirectPath(source, target);
	const arcRadius = chordLen / (2 * Math.sin(Math.abs(bendRad)));
	const largeArc = Math.abs(bend) > 90 ? 1 : 0;
	const sweepFlag = bend > 0 ? 1 : 0;
	return `M${source.x},${source.y}A${arcRadius},${arcRadius} 0 ${largeArc} ${sweepFlag} ${target.x},${target.y}`;
}
var pathStrategies = {
	square: createSquarePath,
	beveled: createBeveledPath,
	rounded: createRoundedPath,
	swoop: createSwoopPath
};
/**
* A link's ends moved from its nodes' middles out to their edges facing each other: across by
* half each node's `nodeWidth` with a horizontal `orientation`, down by half its `nodeHeight` with
* a vertical one.  Ends level along that axis stay where they are.
*/
function linkNodeEdges(source, target, { orientation, nodeWidth, nodeHeight, sourceNode, targetNode }) {
	const size = orientation === "horizontal" ? nodeWidth : nodeHeight;
	if (size == null) return {
		source,
		target
	};
	const axis = orientation === "horizontal" ? "x" : "y";
	const dir = Math.sign(target[axis] - source[axis]);
	if (!dir) return {
		source,
		target
	};
	const half = (node) => {
		const value = typeof size === "function" ? size(node) : size;
		return Number.isFinite(value) ? value / 2 : 0;
	};
	let from = half(sourceNode);
	let to = half(targetNode);
	const gap = Math.abs(target[axis] - source[axis]);
	if (from + to > gap) {
		const share = gap / (from + to);
		from *= share;
		to *= share;
	}
	return {
		source: {
			...source,
			[axis]: source[axis] + dir * from
		},
		target: {
			...target,
			[axis]: target[axis] - dir * to
		}
	};
}
function getLinkPresetPath(opts) {
	const { source, target, type } = opts;
	if (isSamePoint(source, target)) return "";
	const dx = target.x - source.x;
	const dy = target.y - source.y;
	if (type === "straight" || type !== "swoop" && (isNearZero(dx) || isNearZero(dy))) return createDirectPath(source, target);
	return (pathStrategies[type] || pathStrategies.square)({
		...opts,
		dx,
		dy
	});
}
var FALLBACK_PATH = "M0,0L0,0";
function getLinkD3Path({ source, target, sweep, curve, orientation = "horizontal" }) {
	const dx = target.x - source.x;
	const dy = target.y - source.y;
	if (orientation === "vertical" && sweep === "none") {
		const { x: sx, y: sy } = source;
		const { x: tx, y: ty } = target;
		if (curve === step) {
			const my = (sy + ty) / 2;
			return `M${sx},${sy}L${sx},${my}L${tx},${my}L${tx},${ty}`;
		}
		if (curve === stepBefore) return `M${sx},${sy}L${tx},${sy}L${tx},${ty}`;
		if (curve === stepAfter) return `M${sx},${sy}L${sx},${ty}L${tx},${ty}`;
	}
	const line$1 = line().curve(curve);
	let points = [];
	const isAligned = isNearZero(dx) || isNearZero(dy);
	if (sweep === "none" || isAligned) points = [[source.x, source.y], [target.x, target.y]];
	else if (sweep === "horizontal-vertical") points = [
		[source.x, source.y],
		[target.x, source.y],
		[target.x, target.y]
	];
	else if (sweep === "vertical-horizontal") points = [
		[source.x, source.y],
		[source.x, target.y],
		[target.x, target.y]
	];
	if (points.length === 2 && isNearZero(dx) && isNearZero(dy)) return FALLBACK_PATH;
	const d = line$1(points);
	if (!d || d.includes("NaN")) return FALLBACK_PATH;
	return d;
}
function radialGeometry(source, target) {
	const sa = source.x - Math.PI / 2;
	const sr = source.y;
	const ta = target.x - Math.PI / 2;
	const tr = target.y;
	const sc = Math.cos(sa);
	const ss = Math.sin(sa);
	const tc = Math.cos(ta);
	const ts = Math.sin(ta);
	const sweepFlag = Math.abs(ta - sa) > Math.PI ? ta <= sa ? 1 : 0 : ta > sa ? 1 : 0;
	return {
		sa,
		sr,
		ta,
		tr,
		sc,
		ss,
		tc,
		ts,
		sx: sr * sc,
		sy: sr * ss,
		tx: tr * tc,
		ty: tr * ts,
		sweepFlag
	};
}
function getLinkRadialPresetPath({ source, target, type, radius, bend = 22.5 }) {
	const { sr, ta, tr, sc, ss, tc, ts, sx, sy, tx, ty, sweepFlag } = radialGeometry(source, target);
	if (type === "straight") return `M${sx},${sy}L${tx},${ty}`;
	if (type === "swoop") {
		const dx = tx - sx;
		const dy = ty - sy;
		const chordLen = Math.hypot(dx, dy);
		const bendRad = bend * Math.PI / 180;
		if (Math.abs(bendRad) < 1e-6 || chordLen < 1e-6) return `M${sx},${sy}L${tx},${ty}`;
		const arcRadius = chordLen / (2 * Math.sin(Math.abs(bendRad)));
		return `M${sx},${sy}A${arcRadius},${arcRadius} 0 ${Math.abs(bend) > 90 ? 1 : 0} ${bend > 0 ? 1 : 0} ${tx},${ty}`;
	}
	if (type === "rounded") {
		const percent = .2;
		const dx = tx - sx;
		const dy = ty - sy;
		const ix = percent * (dx + dy);
		const iy = percent * (dy - dx);
		return `M${sx},${sy}C${sx + ix},${sy + iy} ${tx + iy},${ty - ix} ${tx},${ty}`;
	}
	if (type === "square") {
		if (sr < 1e-6) return `M${sx},${sy}L${tx},${ty}`;
		const mr = (sr + tr) / 2;
		return `M${sx},${sy}L${mr * sc},${mr * ss}A${mr},${mr},0,0,${sweepFlag},${mr * tc},${mr * ts}L${tx},${ty}`;
	}
	const cornerX = sr * tc;
	const cornerY = sr * ts;
	const chordDx = cornerX - sx;
	const chordDy = cornerY - sy;
	const chordLen = Math.hypot(chordDx, chordDy);
	if (chordLen < 1e-6) return `M${sx},${sy}L${tx},${ty}`;
	const radialLen = Math.abs(tr - sr) || 1;
	const r = Math.max(0, Math.min(radius, chordLen, radialLen));
	const cux = chordDx / chordLen;
	const cuy = chordDy / chordLen;
	const radialDir = Math.sign(tr - sr) || 1;
	return `M${sx},${sy}L${cornerX - r * cux},${cornerY - r * cuy}L${cornerX + radialDir * r * tc},${cornerY + radialDir * r * ts}L${tx},${ty}`;
}
function getLinkRadialD3Path({ source, target, curve }) {
	const { sr, tr, sc, ss, tc, ts, sx, sy, tx, ty, sweepFlag } = radialGeometry(source, target);
	if (curve === stepBefore || curve === stepAfter || curve === step) {
		if (sr < 1e-6) return `M${sx},${sy}L${tx},${ty}`;
	}
	if (curve === stepBefore) return `M${sx},${sy}A${sr},${sr},0,0,${sweepFlag},${sr * tc},${sr * ts}L${tx},${ty}`;
	if (curve === stepAfter) return `M${sx},${sy}L${tr * sc},${tr * ss}A${tr},${tr},0,0,${sweepFlag},${tx},${ty}`;
	if (curve === step) {
		const mr = (sr + tr) / 2;
		return `M${sx},${sy}L${mr * sc},${mr * ss}A${mr},${mr},0,0,${sweepFlag},${mr * tc},${mr * ts}L${tx},${ty}`;
	}
	if (curve) return lineRadial_default().curve(curve)([[source.x, source.y], [target.x, target.y]]) ?? FALLBACK_PATH;
	return linkRadial().angle((d) => d.x).radius((d) => d.y)({
		source,
		target
	}) ?? FALLBACK_PATH;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Link/Link.shared.svelte.js
var LINK_FALLBACK_COORDS = {
	x: 0,
	y: 0
};
function isAccessorAccessor(value) {
	return typeof value === "string" || typeof value === "function";
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Link/Link.base.svelte
function Link_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const ctx = getChartContext();
		const geo = getGeoContext();
		const markData = getMarkData();
		const layerIsometric = getLayerIsometric();
		let { Path, x1, y1, x2, y2, z1, z2, data, sankey = false, source: sourceProp, target: targetProp, x: xProp, y: yProp, orientation: orientationProp, nodeWidth, nodeHeight, curve: curveProp, type = "d3", sweep: sweepProp, radius = 20, bend = 22.5, radial: radialProp, marker, markerStart, markerMid, markerEnd, motion, pathRef = void 0, pathData: pathDataProp, class: classProp, $$slots, $$events, ...restProps } = $$props;
		const radial = derived(() => radialProp ?? ctx.radial ?? false);
		const orientation = derived(() => {
			if (orientationProp) return orientationProp;
			if (sankey) return "horizontal";
			return "vertical";
		});
		const curve = derived(() => {
			if (curveProp) return curveProp;
			if (orientation() === "horizontal") return bumpX;
			return bumpY;
		});
		const sweep = derived(() => {
			if (type === "d3") return sweepProp ?? "none";
			if (sweepProp && sweepProp !== "none") return sweepProp;
			return orientation() === "vertical" ? "horizontal-vertical" : "vertical-horizontal";
		});
		const isArrayMode = derived(() => isAccessorAccessor(x1) || isAccessorAccessor(y1) || isAccessorAccessor(x2) || isAccessorAccessor(y2));
		const isPixelMode = derived(() => !isArrayMode() && (typeof x1 === "number" || typeof y1 === "number" || typeof x2 === "number" || typeof y2 === "number"));
		const sourceAccessor = derived(() => {
			if (sourceProp) return sourceProp;
			if (sankey) return (d) => ({
				node: d.source,
				y: d.y0,
				isSource: true
			});
			return (d) => d.source;
		});
		const targetAccessor = derived(() => {
			if (targetProp) return targetProp;
			if (sankey) return (d) => ({
				node: d.target,
				y: d.y1,
				isSource: false
			});
			return (d) => d.target;
		});
		const xAccessor = derived(() => {
			if (xProp) return accessor(xProp);
			if (sankey) return (d) => d.isSource ? d.node.x1 : d.node.x0;
			if (radial()) return (d) => d.x;
			return (d) => orientation() === "horizontal" ? d.y : d.x;
		});
		const yAccessor = derived(() => {
			if (yProp) return accessor(yProp);
			if (sankey) return (d) => d.y;
			if (radial()) return (d) => d.y;
			return (d) => orientation() === "horizontal" ? d.x : d.y;
		});
		/**
		* Where an end of row `d` is: its `x` / `y` through the chart's scales (on a map, longitude and
		* latitude through its projection), or numbers in pixels
		*/
		function placeEnd(x, y, d) {
			const [px, py] = geo.projection && isAccessorAccessor(x) && isAccessorAccessor(y) ? resolveGeoDataPair(x, y, d, geo.projection) : [resolveDataProp(x, d, ctx.xScale, 0), resolveDataProp(y, d, ctx.yScale, 0)];
			return {
				x: Number.isFinite(px) ? px : 0,
				y: Number.isFinite(py) ? py : 0
			};
		}
		/**
		* A row's ends: by `x1` / `y1` (without `x2` / `y2`, the end is over the start, ex. a stem raised
		* by `z2`), else its `source` and `target` nodes
		*/
		const resolveArrayCoords = (d) => isArrayMode() ? {
			source: placeEnd(x1, y1, d),
			target: placeEnd(x2 ?? x1, y2 ?? y1, d)
		} : nodeEnds(d);
		/**
		* A link's ends at its `source` and `target` nodes: their middles, or the edges facing each
		* other with `nodeWidth` / `nodeHeight`
		*/
		function nodeEnds(link) {
			const source = nodeEnd(link, sourceAccessor());
			const target = nodeEnd(link, targetAccessor());
			if (radial() || nodeWidth == null && nodeHeight == null) return {
				source,
				target
			};
			return linkNodeEdges(source, target, {
				orientation: orientation(),
				nodeWidth,
				nodeHeight,
				sourceNode: nodeOf(link, sourceAccessor()),
				targetNode: nodeOf(link, targetAccessor())
			});
		}
		/** The node an end accessor picks, unwrapping a `sankey` end's `node` */
		function nodeOf(link, end) {
			try {
				const node = end(link);
				return sankey && node && "node" in node ? node.node : node;
			} catch {
				return;
			}
		}
		/**
		* A link's `source` or `target` node (picked by `end`) where it is, at its `x` / `y` in pixels
		* (ex. a hierarchy's link, laid out by `Tree`)
		*/
		function nodeEnd(link, end) {
			try {
				const node = end(link);
				if (node == null) return LINK_FALLBACK_COORDS;
				const xVal = xAccessor()(node);
				const yVal = yAccessor()(node);
				return {
					x: Number.isFinite(xVal) ? xVal : 0,
					y: Number.isFinite(yVal) ? yVal : 0
				};
			} catch (e) {
				console.error("Error accessing link coordinates:", e, "Data:", link);
				return LINK_FALLBACK_COORDS;
			}
		}
		/**
		* A link per row: rows placed by `x1` / `y1` accessors, or an array of links between `source` /
		* `target` nodes (one link isn't an array), rather than the one link `data` is
		*/
		const isRowsMode = derived(() => isArrayMode() || !isPixelMode() && Array.isArray(data));
		const singleCoords = derived(() => {
			if (isPixelMode()) return {
				source: {
					x: typeof x1 === "number" ? x1 : 0,
					y: typeof y1 === "number" ? y1 : 0
				},
				target: {
					x: typeof x2 === "number" ? x2 : 100,
					y: typeof y2 === "number" ? y2 : 100
				}
			};
			if (!data || isRowsMode()) return {
				source: LINK_FALLBACK_COORDS,
				target: LINK_FALLBACK_COORDS
			};
			return nodeEnds(data);
		});
		/** Where raising an end one pixel moves it on the flat plot, when either end has a height */
		const lift = derived(() => z1 == null && z2 == null || radial() || !layerIsometric() ? null : ctx.isometricLift);
		/** `point` raised by the height `z` gives row `d`, in pixels */
		function raise(point, z, d) {
			if (!lift() || z == null) return point;
			const height = typeof z === "number" ? z : resolveDataProp(z, d, ctx.zScale, 0);
			return {
				x: point.x + lift().x * height,
				y: point.y + lift().y * height
			};
		}
		function buildPath(source, target) {
			if (pathDataProp) return pathDataProp;
			if (radial()) return type === "d3" ? getLinkRadialD3Path({
				source,
				target,
				curve: curve()
			}) : getLinkRadialPresetPath({
				source,
				target,
				type,
				radius,
				bend
			});
			if (type === "d3") return getLinkD3Path({
				source,
				target,
				sweep: sweep(),
				curve: curve(),
				orientation: orientation()
			});
			return getLinkPresetPath({
				source,
				target,
				sweep: sweep(),
				type,
				radius,
				bend
			});
		}
		/**
		* The path between `source` and `target` raised by their heights for row `d`: straight up when
		* one end is over the other (ex. a pin's stem), as there's no path across the floor between them
		*/
		function linkPath(source, target, d) {
			const from = raise(source, z1, d);
			const to = raise(target, z2, d);
			return !pathDataProp && source.x === target.x && source.y === target.y && (from.x !== to.x || from.y !== to.y) ? `M${from.x},${from.y}L${to.x},${to.y}` : buildPath(from, to);
		}
		const singlePathData = derived(() => isRowsMode() ? "" : linkPath(singleCoords().source, singleCoords().target, data));
		const extractedTween = extractTweenConfig(motion);
		const tweenOptions = extractedTween ? {
			type: extractedTween.type,
			options: {
				interpolate: interpolatePath,
				...extractedTween.options
			}
		} : void 0;
		const motionPath = createMotion("", () => singlePathData(), tweenOptions);
		const getPathData = () => motionPath.current;
		const arrayRows = derived(() => isArrayMode() ? markData(data) : isRowsMode() ? data : []);
		function resolvePerDatum(value, d) {
			return typeof value === "function" ? value(d) : value;
		}
		function resolveClass(d) {
			return resolvePerDatum(classProp, d);
		}
		const strokeProp = derived(() => restProps.stroke);
		const fillProp = derived(() => restProps.fill);
		const strokeWidthProp = derived(() => restProps["stroke-width"] ?? restProps.strokeWidth);
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (isRowsMode()) {
				$$renderer.push(`<!--[0--><!--[-->`);
				const each_array = ensure_array_like(arrayRows());
				for (let i = 0, $$length = each_array.length; i < $$length; i++) {
					let d = each_array[i];
					const { source, target } = resolveArrayCoords(d);
					const resolvedStroke = resolvePerDatum(strokeProp(), d) ?? (isArrayMode() && ctx.config.c ? ctx.cGet(d) : void 0);
					if (Path) {
						$$renderer.push("<!--[-->");
						Path($$renderer, spread_props([
							{
								pathData: linkPath(source, target, d),
								marker,
								markerStart,
								markerMid,
								markerEnd
							},
							restProps,
							{
								stroke: resolvedStroke,
								fill: resolvePerDatum(fillProp(), d),
								"stroke-width": resolvePerDatum(strokeWidthProp(), d),
								class: clsx("lc-link", resolveClass(d))
							}
						]));
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				}
				$$renderer.push(`<!--]-->`);
			} else {
				$$renderer.push("<!--[-1-->");
				if (Path) {
					$$renderer.push("<!--[-->");
					Path($$renderer, spread_props([
						{
							pathData: getPathData,
							marker,
							markerStart,
							markerMid,
							markerEnd
						},
						restProps,
						{
							class: clsx("lc-link", typeof classProp === "string" ? classProp : void 0),
							get pathRef() {
								return pathRef;
							},
							set pathRef($$value) {
								pathRef = $$value;
								$$settled = false;
							}
						}
					]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			}
			$$renderer.push(`<!--]-->`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, { pathRef });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Link/Link.svg.svelte
function Link_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { pathRef = void 0, $$slots, $$events, ...rest } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			Link_base($$renderer, spread_props([
				{ Path: Path_svg },
				rest,
				{
					get pathRef() {
						return pathRef;
					},
					set pathRef($$value) {
						pathRef = $$value;
						$$settled = false;
					}
				}
			]));
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, { pathRef });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Link/Link.canvas.svelte
function Link_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Link_base($$renderer, spread_props([{ Path: Path_canvas }, props]));
}
export { getPointLabelRect as i, Link_svg as n, getPointLabelLayout as r, Link_canvas as t };

//# sourceMappingURL=Link.canvas.js.map