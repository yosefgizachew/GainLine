import { $ as current_renderer, A as render_effect, Bt as run, G as remove_event_listener, Ht as escape_html, J as set, Lt as noop$2, M as add_event_listener, Mt as define_property, Nt as exclude_from_object, Ot as attr, Pt as fallback, S as without_reactive_context, Tt as EFFECT_TRANSPARENT, Vt as clsx, Y as state, _ as active_effect, a as bind_props, b as set_active_effect, d as spread_props, f as stringify, i as await_block, jt as deferred, kt as clsx$1, l as props_id, m as createContext, n as attr_style, o as derived, r as attributes, s as ensure_array_like, t as attr_class, v as active_reaction, wt as EFFECT_PRESERVED, x as set_active_reaction, y as get$1 } from "./server2.js";
import { t as snapshot } from "./clone.js";
import "./index-server.js";
// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/transition/index.js
/** @param {number} x */
var linear$3 = (x) => x;
/**
* @param {number} t
* @returns {number}
*/
function cubic_in_out(t) {
	return t < .5 ? 4 * t * t * t : .5 * Math.pow(2 * t - 2, 3) + 1;
}
/**
* Animates the opacity of an element from 0 to the current opacity for `in` transitions and from the current opacity to 0 for `out` transitions.
*
* @param {Element} node
* @param {FadeParams} [params]
* @returns {TransitionConfig}
*/
function fade(node, { delay = 0, duration = 400, easing = linear$3 } = {}) {
	const o = +getComputedStyle(node).opacity;
	return {
		delay,
		duration,
		easing,
		css: (t) => `opacity: ${t * o}`
	};
}
/**
* Animates the stroke of an SVG element, like a snake in a tube. `in` transitions begin with the path invisible and draw the path to the screen over time. `out` transitions start in a visible state and gradually erase the path. `draw` only works with elements that have a `getTotalLength` method, like `<path>` and `<polyline>`.
*
* @param {SVGElement & { getTotalLength(): number }} node
* @param {DrawParams} [params]
* @returns {TransitionConfig}
*/
function draw(node, { delay = 0, speed, duration, easing = cubic_in_out } = {}) {
	let len = node.getTotalLength();
	const style = getComputedStyle(node);
	if (style.strokeLinecap !== "butt") len += parseInt(style.strokeWidth);
	if (duration === void 0) {
		if (speed === void 0) duration = 800;
		else duration = len / speed;
	} else if (typeof duration === "function") duration = duration(len);
	return {
		delay,
		duration,
		easing,
		css: (_, u) => `
			stroke-dasharray: ${len};
			stroke-dashoffset: ${u * len};
		`
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/layer.js
var [_getLayer, _setLayer, _hasLayer] = createContext();
/**
* The layer marks here draw in, or `undefined` outside `Svg`, `Canvas`, and `Html` (ex. in a
* layer of another package's, where a mark of LayerChart's then draws nothing rather than throw)
*/
function getLayerContext() {
	return _hasLayer() ? _getLayer() : void 0;
}
function setLayerContext(context) {
	return _setLayer(context);
}
var [_getLayerStretch, _setLayerStretch, _hasLayerStretch] = createContext();
/**
* A getter for how much the enclosing layer stretches what's drawn in it along one axis (following
* the chart's zoom along it only, as `ignoreTransform="x"` / `"y"` does), for text to keep its
* size: `null` where it scales evenly, or not at all.
*/
function getLayerStretch() {
	return _hasLayerStretch() ? _getLayerStretch() : () => null;
}
function setLayerStretch(getStretch) {
	return _setLayerStretch(getStretch);
}
/** The stretch of a layer `matrix` (scaling, unrotated), or `null` when it scales evenly */
function stretchOf(matrix) {
	if (!matrix || matrix.b || matrix.c || matrix.a === matrix.d) return null;
	return {
		x: matrix.a,
		y: matrix.d
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/chart.js
var [_getChartContext, _setChartContext, _hasChartContext] = createContext();
/**
* Fallback context when used outside of a Chart component.
* Provides safe defaults to prevent runtime errors.
*/
var fallbackContext = {
	id: Symbol("FallbackChart"),
	registerMark: () => () => {},
	registerComponent: (_options) => ({
		id: Symbol("noop"),
		kind: "mark",
		name: "noop",
		parent: null,
		children: [],
		insideCompositeMark: false
	}),
	series: {
		series: [],
		visibleSeries: [],
		highlightKey: null,
		isVisible: () => true,
		isHighlighted: () => false,
		isDefaultSeries: true,
		allSeriesData: [],
		allSeriesColors: [],
		selectedKeys: {
			isEmpty: () => true,
			isSelected: () => false
		}
	},
	tooltip: {
		x: 0,
		y: 0,
		data: null,
		series: [],
		config: {},
		isHoveringTooltipArea: false,
		isHoveringTooltipContent: false,
		mode: "manual",
		source: null,
		suppressed: false,
		show: () => {},
		hide: () => {}
	}
};
function getChartContext() {
	return _hasChartContext() ? _getChartContext() : fallbackContext;
}
function setChartContext(context) {
	return _setChartContext(context);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/attributes.js
function isObjectWithClass(val) {
	return typeof val === "object" && val !== null && typeof val !== "function";
}
/**
* Pulls out the props from an arbitrary object/function/boolean and appends
* a class name to its class property to identify the layer for CSS targeting.
*
* @param props The props to be extracted, can be an object, function or any other type
* @param className The class name to be applied to the layer for targeting styling (e.g. 'lc-layer')
* @param extraClasses Additional classes to be applied to the layer if they don't exist in the props already
* @returns a typed spreadable object with props for the layer
*/
function extractLayerProps(props, className, ...extraClasses) {
	if (isObjectWithClass(props)) return {
		...props,
		class: clsx(className, ...extraClasses, props.class)
	};
	return { class: clsx(className, ...extraClasses) };
}
// node_modules/.pnpm/d3-path@3.1.1/node_modules/d3-path/dist/d3-path.mjs
var pi$2 = Math.PI;
var tau$2 = 2 * pi$2;
var epsilon$2 = 1e-6;
var tauEpsilon = tau$2 - epsilon$2;
function append$2(strings) {
	this._ += strings[0];
	for (let i = 1, n = strings.length; i < n; ++i) this._ += arguments[i] + strings[i];
}
function appendRound$1(digits) {
	let d = Math.floor(digits);
	if (!(d >= 0)) throw new Error(`invalid digits: ${digits}`);
	if (d > 15) return append$2;
	const k = 10 ** d;
	return function(strings) {
		this._ += strings[0];
		for (let i = 1, n = strings.length; i < n; ++i) this._ += Math.round(arguments[i] * k) / k + strings[i];
	};
}
function equal(x0, y0, x1, y1) {
	return x0 === x1 && y0 === y1;
}
function equalRound(digits) {
	const d = Math.floor(digits);
	if (!(d <= 15)) return equal;
	const k = 10 ** d;
	const r = function(value) {
		return Math.round(value * k);
	};
	return function(x0, y0, x1, y1) {
		return r(x0) === r(x1) && r(y0) === r(y1);
	};
}
var Path = class {
	constructor(digits) {
		this._x0 = this._y0 = this._x1 = this._y1 = null;
		this._ = "";
		this._append = digits == null ? append$2 : appendRound$1(digits);
		this._equal = digits == null ? equal : equalRound(digits);
	}
	moveTo(x, y) {
		this._append`M${this._x0 = this._x1 = +x},${this._y0 = this._y1 = +y}`;
	}
	closePath() {
		if (this._x1 !== null) {
			this._x1 = this._x0, this._y1 = this._y0;
			this._append`Z`;
		}
	}
	lineTo(x, y) {
		this._append`L${this._x1 = +x},${this._y1 = +y}`;
	}
	quadraticCurveTo(x1, y1, x, y) {
		this._append`Q${+x1},${+y1},${this._x1 = +x},${this._y1 = +y}`;
	}
	bezierCurveTo(x1, y1, x2, y2, x, y) {
		this._append`C${+x1},${+y1},${+x2},${+y2},${this._x1 = +x},${this._y1 = +y}`;
	}
	arcTo(x1, y1, x2, y2, r) {
		x1 = +x1, y1 = +y1, x2 = +x2, y2 = +y2, r = +r;
		if (r < 0) throw new Error(`negative radius: ${r}`);
		let x0 = this._x1, y0 = this._y1, x21 = x2 - x1, y21 = y2 - y1, x01 = x0 - x1, y01 = y0 - y1, l01_2 = x01 * x01 + y01 * y01;
		if (this._x1 === null) this._append`M${this._x1 = x1},${this._y1 = y1}`;
		else if (!(l01_2 > epsilon$2));
		else if (!(Math.abs(y01 * x21 - y21 * x01) > epsilon$2) || !r) this._append`L${this._x1 = x1},${this._y1 = y1}`;
		else {
			let x20 = x2 - x0, y20 = y2 - y0, l21_2 = x21 * x21 + y21 * y21, l20_2 = x20 * x20 + y20 * y20, l21 = Math.sqrt(l21_2), l01 = Math.sqrt(l01_2), l = r * Math.tan((pi$2 - Math.acos((l21_2 + l01_2 - l20_2) / (2 * l21 * l01))) / 2), t01 = l / l01, t21 = l / l21;
			if (Math.abs(t01 - 1) > epsilon$2) this._append`L${x1 + t01 * x01},${y1 + t01 * y01}`;
			this._append`A${r},${r},0,0,${+(y01 * x20 > x01 * y20)},${this._x1 = x1 + t21 * x21},${this._y1 = y1 + t21 * y21}`;
		}
	}
	arc(x, y, r, a0, a1, ccw) {
		x = +x, y = +y, r = +r, ccw = !!ccw;
		if (r < 0) throw new Error(`negative radius: ${r}`);
		let dx = r * Math.cos(a0), dy = r * Math.sin(a0), x0 = x + dx, y0 = y + dy, cw = 1 ^ ccw, da = ccw ? a0 - a1 : a1 - a0;
		if (this._x1 === null) this._append`M${x0},${y0}`;
		else if (Math.abs(this._x1 - x0) > epsilon$2 || Math.abs(this._y1 - y0) > epsilon$2) this._append`L${x0},${y0}`;
		if (!r) return;
		if (da < 0) da = da % tau$2 + tau$2;
		if (da > tauEpsilon) this._append`A${r},${r},0,1,${cw},${x - dx},${y - dy}A${r},${r},0,1,${cw},${this._x1 = x0},${this._y1 = y0}`;
		else if (da > epsilon$2) {
			const x1 = x + r * Math.cos(a1);
			const y1 = y + r * Math.sin(a1);
			if (da >= pi$2 && this._equal(x0, y0, x1, y1)) {
				da /= 2;
				let a00 = a0 + da;
				this._append`A${r},${r},0,${+(da >= pi$2)},${cw},${x + r * Math.cos(a00)},${y + r * Math.sin(a00)}`;
			}
			this._append`A${r},${r},0,${+(da >= pi$2)},${cw},${this._x1 = x1},${this._y1 = y1}`;
		}
	}
	rect(x, y, w, h) {
		this._append`M${this._x0 = this._x1 = +x},${this._y0 = this._y1 = +y}h${w = +w}v${+h}h${-w}Z`;
	}
	toString() {
		return this._;
	}
};
function path() {
	return new Path();
}
path.prototype = Path.prototype;
// node_modules/.pnpm/d3-shape@3.2.1/node_modules/d3-shape/dist/d3-shape.mjs
function constant$1(x) {
	return function constant() {
		return x;
	};
}
var abs$1 = Math.abs;
var atan2$1 = Math.atan2;
var cos$1 = Math.cos;
var max$1 = Math.max;
var min$1 = Math.min;
var sin$1 = Math.sin;
var sqrt$2 = Math.sqrt;
var epsilon$1 = 1e-12;
var pi$1 = Math.PI;
var halfPi$1 = pi$1 / 2;
var tau$1 = 2 * pi$1;
function acos$1(x) {
	return x > 1 ? 0 : x < -1 ? pi$1 : Math.acos(x);
}
function asin$1(x) {
	return x >= 1 ? halfPi$1 : x <= -1 ? -halfPi$1 : Math.asin(x);
}
function withPath(shape) {
	let digits = 3;
	shape.digits = function(_) {
		if (!arguments.length) return digits;
		if (_ == null) digits = null;
		else {
			const d = Math.floor(_);
			if (!(d >= 0)) throw new RangeError(`invalid digits: ${_}`);
			digits = d;
		}
		return shape;
	};
	return () => new Path(digits);
}
function arcInnerRadius(d) {
	return d.innerRadius;
}
function arcOuterRadius(d) {
	return d.outerRadius;
}
function arcStartAngle(d) {
	return d.startAngle;
}
function arcEndAngle(d) {
	return d.endAngle;
}
function arcPadAngle(d) {
	return d && d.padAngle;
}
function intersect(x0, y0, x1, y1, x2, y2, x3, y3) {
	var x10 = x1 - x0, y10 = y1 - y0, x32 = x3 - x2, y32 = y3 - y2, t = y32 * x10 - x32 * y10;
	if (t * t < epsilon$1) return;
	t = (x32 * (y0 - y2) - y32 * (x0 - x2)) / t;
	return [x0 + t * x10, y0 + t * y10];
}
function cornerTangents(x0, y0, x1, y1, r1, rc, cw) {
	var x01 = x0 - x1, y01 = y0 - y1, lo = (cw ? rc : -rc) / sqrt$2(x01 * x01 + y01 * y01), ox = lo * y01, oy = -lo * x01, x11 = x0 + ox, y11 = y0 + oy, x10 = x1 + ox, y10 = y1 + oy, x00 = (x11 + x10) / 2, y00 = (y11 + y10) / 2, dx = x10 - x11, dy = y10 - y11, d2 = dx * dx + dy * dy, r = r1 - rc, D = x11 * y10 - x10 * y11, d = (dy < 0 ? -1 : 1) * sqrt$2(max$1(0, r * r * d2 - D * D)), cx0 = (D * dy - dx * d) / d2, cy0 = (-D * dx - dy * d) / d2, cx1 = (D * dy + dx * d) / d2, cy1 = (-D * dx + dy * d) / d2, dx0 = cx0 - x00, dy0 = cy0 - y00, dx1 = cx1 - x00, dy1 = cy1 - y00;
	if (dx0 * dx0 + dy0 * dy0 > dx1 * dx1 + dy1 * dy1) cx0 = cx1, cy0 = cy1;
	return {
		cx: cx0,
		cy: cy0,
		x01: -ox,
		y01: -oy,
		x11: cx0 * (r1 / r - 1),
		y11: cy0 * (r1 / r - 1)
	};
}
function arc() {
	var innerRadius = arcInnerRadius, outerRadius = arcOuterRadius, cornerRadius = constant$1(0), padRadius = null, startAngle = arcStartAngle, endAngle = arcEndAngle, padAngle = arcPadAngle, context = null, path = withPath(arc);
	function arc() {
		var buffer, r, r0 = +innerRadius.apply(this, arguments), r1 = +outerRadius.apply(this, arguments), a0 = startAngle.apply(this, arguments) - halfPi$1, a1 = endAngle.apply(this, arguments) - halfPi$1, da = abs$1(a1 - a0), cw = a1 > a0;
		if (!context) context = buffer = path();
		if (r1 < r0) r = r1, r1 = r0, r0 = r;
		if (!(r1 > epsilon$1)) context.moveTo(0, 0);
		else if (da > tau$1 - epsilon$1) {
			context.moveTo(r1 * cos$1(a0), r1 * sin$1(a0));
			context.arc(0, 0, r1, a0, a1, !cw);
			if (r0 > epsilon$1) {
				context.moveTo(r0 * cos$1(a1), r0 * sin$1(a1));
				context.arc(0, 0, r0, a1, a0, cw);
			}
		} else {
			var a01 = a0, a11 = a1, a00 = a0, a10 = a1, da0 = da, da1 = da, ap = padAngle.apply(this, arguments) / 2, rp = ap > epsilon$1 && (padRadius ? +padRadius.apply(this, arguments) : sqrt$2(r0 * r0 + r1 * r1)), rc = min$1(abs$1(r1 - r0) / 2, +cornerRadius.apply(this, arguments)), rc0 = rc, rc1 = rc, t0, t1;
			if (rp > epsilon$1) {
				var p0 = asin$1(rp / r0 * sin$1(ap)), p1 = asin$1(rp / r1 * sin$1(ap));
				if ((da0 -= p0 * 2) > epsilon$1) p0 *= cw ? 1 : -1, a00 += p0, a10 -= p0;
				else da0 = 0, a00 = a10 = (a0 + a1) / 2;
				if ((da1 -= p1 * 2) > epsilon$1) p1 *= cw ? 1 : -1, a01 += p1, a11 -= p1;
				else da1 = 0, a01 = a11 = (a0 + a1) / 2;
			}
			var x01 = r1 * cos$1(a01), y01 = r1 * sin$1(a01), x10 = r0 * cos$1(a10), y10 = r0 * sin$1(a10);
			if (rc > epsilon$1) {
				var x11 = r1 * cos$1(a11), y11 = r1 * sin$1(a11), x00 = r0 * cos$1(a00), y00 = r0 * sin$1(a00), oc;
				if (da < pi$1) {
					if (oc = intersect(x01, y01, x00, y00, x11, y11, x10, y10)) {
						var ax = x01 - oc[0], ay = y01 - oc[1], bx = x11 - oc[0], by = y11 - oc[1], kc = 1 / sin$1(acos$1((ax * bx + ay * by) / (sqrt$2(ax * ax + ay * ay) * sqrt$2(bx * bx + by * by))) / 2), lc = sqrt$2(oc[0] * oc[0] + oc[1] * oc[1]);
						rc0 = min$1(rc, (r0 - lc) / (kc - 1));
						rc1 = min$1(rc, (r1 - lc) / (kc + 1));
					} else rc0 = rc1 = 0;
				}
			}
			if (!(da1 > epsilon$1)) context.moveTo(x01, y01);
			else if (rc1 > epsilon$1) {
				t0 = cornerTangents(x00, y00, x01, y01, r1, rc1, cw);
				t1 = cornerTangents(x11, y11, x10, y10, r1, rc1, cw);
				context.moveTo(t0.cx + t0.x01, t0.cy + t0.y01);
				if (rc1 < rc) context.arc(t0.cx, t0.cy, rc1, atan2$1(t0.y01, t0.x01), atan2$1(t1.y01, t1.x01), !cw);
				else {
					context.arc(t0.cx, t0.cy, rc1, atan2$1(t0.y01, t0.x01), atan2$1(t0.y11, t0.x11), !cw);
					context.arc(0, 0, r1, atan2$1(t0.cy + t0.y11, t0.cx + t0.x11), atan2$1(t1.cy + t1.y11, t1.cx + t1.x11), !cw);
					context.arc(t1.cx, t1.cy, rc1, atan2$1(t1.y11, t1.x11), atan2$1(t1.y01, t1.x01), !cw);
				}
			} else context.moveTo(x01, y01), context.arc(0, 0, r1, a01, a11, !cw);
			if (!(r0 > epsilon$1) || !(da0 > epsilon$1)) context.lineTo(x10, y10);
			else if (rc0 > epsilon$1) {
				t0 = cornerTangents(x10, y10, x11, y11, r0, -rc0, cw);
				t1 = cornerTangents(x01, y01, x00, y00, r0, -rc0, cw);
				context.lineTo(t0.cx + t0.x01, t0.cy + t0.y01);
				if (rc0 < rc) context.arc(t0.cx, t0.cy, rc0, atan2$1(t0.y01, t0.x01), atan2$1(t1.y01, t1.x01), !cw);
				else {
					context.arc(t0.cx, t0.cy, rc0, atan2$1(t0.y01, t0.x01), atan2$1(t0.y11, t0.x11), !cw);
					context.arc(0, 0, r0, atan2$1(t0.cy + t0.y11, t0.cx + t0.x11), atan2$1(t1.cy + t1.y11, t1.cx + t1.x11), cw);
					context.arc(t1.cx, t1.cy, rc0, atan2$1(t1.y11, t1.x11), atan2$1(t1.y01, t1.x01), !cw);
				}
			} else context.arc(0, 0, r0, a10, a00, cw);
		}
		context.closePath();
		if (buffer) return context = null, buffer + "" || null;
	}
	arc.centroid = function() {
		var r = (+innerRadius.apply(this, arguments) + +outerRadius.apply(this, arguments)) / 2, a = (+startAngle.apply(this, arguments) + +endAngle.apply(this, arguments)) / 2 - pi$1 / 2;
		return [cos$1(a) * r, sin$1(a) * r];
	};
	arc.innerRadius = function(_) {
		return arguments.length ? (innerRadius = typeof _ === "function" ? _ : constant$1(+_), arc) : innerRadius;
	};
	arc.outerRadius = function(_) {
		return arguments.length ? (outerRadius = typeof _ === "function" ? _ : constant$1(+_), arc) : outerRadius;
	};
	arc.cornerRadius = function(_) {
		return arguments.length ? (cornerRadius = typeof _ === "function" ? _ : constant$1(+_), arc) : cornerRadius;
	};
	arc.padRadius = function(_) {
		return arguments.length ? (padRadius = _ == null ? null : typeof _ === "function" ? _ : constant$1(+_), arc) : padRadius;
	};
	arc.startAngle = function(_) {
		return arguments.length ? (startAngle = typeof _ === "function" ? _ : constant$1(+_), arc) : startAngle;
	};
	arc.endAngle = function(_) {
		return arguments.length ? (endAngle = typeof _ === "function" ? _ : constant$1(+_), arc) : endAngle;
	};
	arc.padAngle = function(_) {
		return arguments.length ? (padAngle = typeof _ === "function" ? _ : constant$1(+_), arc) : padAngle;
	};
	arc.context = function(_) {
		return arguments.length ? (context = _ == null ? null : _, arc) : context;
	};
	return arc;
}
var slice = Array.prototype.slice;
function array(x) {
	return typeof x === "object" && "length" in x ? x : Array.from(x);
}
function Linear(context) {
	this._context = context;
}
Linear.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._point = 0;
	},
	lineEnd: function() {
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._line ? this._context.lineTo(x, y) : this._context.moveTo(x, y);
				break;
			case 1: this._point = 2;
			default: this._context.lineTo(x, y);
		}
	}
};
function curveLinear(context) {
	return new Linear(context);
}
function x(p) {
	return p[0];
}
function y(p) {
	return p[1];
}
function line(x$1, y$1) {
	var defined = constant$1(true), context = null, curve = curveLinear, output = null, path = withPath(line);
	x$1 = typeof x$1 === "function" ? x$1 : x$1 === void 0 ? x : constant$1(x$1);
	y$1 = typeof y$1 === "function" ? y$1 : y$1 === void 0 ? y : constant$1(y$1);
	function line(data) {
		var i, n = (data = array(data)).length, d, defined0 = false, buffer;
		if (context == null) output = curve(buffer = path());
		for (i = 0; i <= n; ++i) {
			if (!(i < n && defined(d = data[i], i, data)) === defined0) {
				if (defined0 = !defined0) output.lineStart();
				else output.lineEnd();
			}
			if (defined0) output.point(+x$1(d, i, data), +y$1(d, i, data));
		}
		if (buffer) return output = null, buffer + "" || null;
	}
	line.x = function(_) {
		return arguments.length ? (x$1 = typeof _ === "function" ? _ : constant$1(+_), line) : x$1;
	};
	line.y = function(_) {
		return arguments.length ? (y$1 = typeof _ === "function" ? _ : constant$1(+_), line) : y$1;
	};
	line.defined = function(_) {
		return arguments.length ? (defined = typeof _ === "function" ? _ : constant$1(!!_), line) : defined;
	};
	line.curve = function(_) {
		return arguments.length ? (curve = _, context != null && (output = curve(context)), line) : curve;
	};
	line.context = function(_) {
		return arguments.length ? (_ == null ? context = output = null : output = curve(context = _), line) : context;
	};
	return line;
}
var curveRadialLinear = curveRadial(curveLinear);
function Radial(curve) {
	this._curve = curve;
}
Radial.prototype = {
	areaStart: function() {
		this._curve.areaStart();
	},
	areaEnd: function() {
		this._curve.areaEnd();
	},
	lineStart: function() {
		this._curve.lineStart();
	},
	lineEnd: function() {
		this._curve.lineEnd();
	},
	point: function(a, r) {
		this._curve.point(r * Math.sin(a), r * -Math.cos(a));
	}
};
function curveRadial(curve) {
	function radial(context) {
		return new Radial(curve(context));
	}
	radial._curve = curve;
	return radial;
}
function lineRadial(l) {
	var c = l.curve;
	l.angle = l.x, delete l.x;
	l.radius = l.y, delete l.y;
	l.curve = function(_) {
		return arguments.length ? c(curveRadial(_)) : c()._curve;
	};
	return l;
}
function lineRadial_default() {
	return lineRadial(line().curve(curveRadialLinear));
}
function pointRadial(x, y) {
	return [(y = +y) * Math.cos(x -= Math.PI / 2), y * Math.sin(x)];
}
var Bump = class {
	constructor(context, x) {
		this._context = context;
		this._x = x;
	}
	areaStart() {
		this._line = 0;
	}
	areaEnd() {
		this._line = NaN;
	}
	lineStart() {
		this._point = 0;
	}
	lineEnd() {
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		this._line = 1 - this._line;
	}
	point(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				if (this._line) this._context.lineTo(x, y);
				else this._context.moveTo(x, y);
				break;
			case 1: this._point = 2;
			default: if (this._x) this._context.bezierCurveTo(this._x0 = (this._x0 + x) / 2, this._y0, this._x0, y, x, y);
			else this._context.bezierCurveTo(this._x0, this._y0 = (this._y0 + y) / 2, x, this._y0, x, y);
		}
		this._x0 = x, this._y0 = y;
	}
};
var BumpRadial = class {
	constructor(context) {
		this._context = context;
	}
	lineStart() {
		this._point = 0;
	}
	lineEnd() {}
	point(x, y) {
		x = +x, y = +y;
		if (this._point === 0) this._point = 1;
		else {
			const p0 = pointRadial(this._x0, this._y0);
			const p1 = pointRadial(this._x0, this._y0 = (this._y0 + y) / 2);
			const p2 = pointRadial(x, this._y0);
			const p3 = pointRadial(x, y);
			this._context.moveTo(...p0);
			this._context.bezierCurveTo(...p1, ...p2, ...p3);
		}
		this._x0 = x, this._y0 = y;
	}
};
function bumpX(context) {
	return new Bump(context, true);
}
function bumpY(context) {
	return new Bump(context, false);
}
function bumpRadial(context) {
	return new BumpRadial(context);
}
function linkSource(d) {
	return d.source;
}
function linkTarget(d) {
	return d.target;
}
function link$1(curve) {
	let source = linkSource, target = linkTarget, x$1 = x, y$1 = y, context = null, output = null, path = withPath(link);
	function link() {
		let buffer;
		const argv = slice.call(arguments);
		const s = source.apply(this, argv);
		const t = target.apply(this, argv);
		if (context == null) output = curve(buffer = path());
		output.lineStart();
		argv[0] = s, output.point(+x$1.apply(this, argv), +y$1.apply(this, argv));
		argv[0] = t, output.point(+x$1.apply(this, argv), +y$1.apply(this, argv));
		output.lineEnd();
		if (buffer) return output = null, buffer + "" || null;
	}
	link.source = function(_) {
		return arguments.length ? (source = _, link) : source;
	};
	link.target = function(_) {
		return arguments.length ? (target = _, link) : target;
	};
	link.x = function(_) {
		return arguments.length ? (x$1 = typeof _ === "function" ? _ : constant$1(+_), link) : x$1;
	};
	link.y = function(_) {
		return arguments.length ? (y$1 = typeof _ === "function" ? _ : constant$1(+_), link) : y$1;
	};
	link.context = function(_) {
		return arguments.length ? (_ == null ? context = output = null : output = curve(context = _), link) : context;
	};
	return link;
}
function linkRadial() {
	const l = link$1(bumpRadial);
	l.angle = l.x, delete l.x;
	l.radius = l.y, delete l.y;
	return l;
}
sqrt$2(3);
sqrt$2(1 / 3) * 2;
var kr = sin$1(pi$1 / 10) / sin$1(7 * pi$1 / 10);
sin$1(tau$1 / 10) * kr;
-cos$1(tau$1 / 10) * kr;
sqrt$2(3);
sqrt$2(3);
sqrt$2(3) / 2;
(1 / sqrt$2(12) / 2 + 1) * 3;
function noop$1() {}
function point$3(that, x, y) {
	that._context.bezierCurveTo((2 * that._x0 + that._x1) / 3, (2 * that._y0 + that._y1) / 3, (that._x0 + 2 * that._x1) / 3, (that._y0 + 2 * that._y1) / 3, (that._x0 + 4 * that._x1 + x) / 6, (that._y0 + 4 * that._y1 + y) / 6);
}
function Basis(context) {
	this._context = context;
}
Basis.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._y0 = this._y1 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 3: point$3(this, this._x1, this._y1);
			case 2: this._context.lineTo(this._x1, this._y1);
		}
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._line ? this._context.lineTo(x, y) : this._context.moveTo(x, y);
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3;
				this._context.lineTo((5 * this._x0 + this._x1) / 6, (5 * this._y0 + this._y1) / 6);
			default: point$3(this, x, y);
		}
		this._x0 = this._x1, this._x1 = x;
		this._y0 = this._y1, this._y1 = y;
	}
};
function BasisClosed(context) {
	this._context = context;
}
BasisClosed.prototype = {
	areaStart: noop$1,
	areaEnd: noop$1,
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._x3 = this._x4 = this._y0 = this._y1 = this._y2 = this._y3 = this._y4 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 1:
				this._context.moveTo(this._x2, this._y2);
				this._context.closePath();
				break;
			case 2:
				this._context.moveTo((this._x2 + 2 * this._x3) / 3, (this._y2 + 2 * this._y3) / 3);
				this._context.lineTo((this._x3 + 2 * this._x2) / 3, (this._y3 + 2 * this._y2) / 3);
				this._context.closePath();
				break;
			case 3:
				this.point(this._x2, this._y2);
				this.point(this._x3, this._y3);
				this.point(this._x4, this._y4);
		}
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._x2 = x, this._y2 = y;
				break;
			case 1:
				this._point = 2;
				this._x3 = x, this._y3 = y;
				break;
			case 2:
				this._point = 3;
				this._x4 = x, this._y4 = y;
				this._context.moveTo((this._x0 + 4 * this._x1 + x) / 6, (this._y0 + 4 * this._y1 + y) / 6);
				break;
			default: point$3(this, x, y);
		}
		this._x0 = this._x1, this._x1 = x;
		this._y0 = this._y1, this._y1 = y;
	}
};
function BasisOpen(context) {
	this._context = context;
}
BasisOpen.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._y0 = this._y1 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		if (this._line || this._line !== 0 && this._point === 3) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3;
				var x0 = (this._x0 + 4 * this._x1 + x) / 6, y0 = (this._y0 + 4 * this._y1 + y) / 6;
				this._line ? this._context.lineTo(x0, y0) : this._context.moveTo(x0, y0);
				break;
			case 3: this._point = 4;
			default: point$3(this, x, y);
		}
		this._x0 = this._x1, this._x1 = x;
		this._y0 = this._y1, this._y1 = y;
	}
};
function Bundle(context, beta) {
	this._basis = new Basis(context);
	this._beta = beta;
}
Bundle.prototype = {
	lineStart: function() {
		this._x = [];
		this._y = [];
		this._basis.lineStart();
	},
	lineEnd: function() {
		var x = this._x, y = this._y, j = x.length - 1;
		if (j > 0) {
			var x0 = x[0], y0 = y[0], dx = x[j] - x0, dy = y[j] - y0, i = -1, t;
			while (++i <= j) {
				t = i / j;
				this._basis.point(this._beta * x[i] + (1 - this._beta) * (x0 + t * dx), this._beta * y[i] + (1 - this._beta) * (y0 + t * dy));
			}
		}
		this._x = this._y = null;
		this._basis.lineEnd();
	},
	point: function(x, y) {
		this._x.push(+x);
		this._y.push(+y);
	}
};
(function custom(beta) {
	function bundle(context) {
		return beta === 1 ? new Basis(context) : new Bundle(context, beta);
	}
	bundle.beta = function(beta) {
		return custom(+beta);
	};
	return bundle;
})(.85);
function point$2(that, x, y) {
	that._context.bezierCurveTo(that._x1 + that._k * (that._x2 - that._x0), that._y1 + that._k * (that._y2 - that._y0), that._x2 + that._k * (that._x1 - x), that._y2 + that._k * (that._y1 - y), that._x2, that._y2);
}
function Cardinal(context, tension) {
	this._context = context;
	this._k = (1 - tension) / 6;
}
Cardinal.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 2:
				this._context.lineTo(this._x2, this._y2);
				break;
			case 3: point$2(this, this._x1, this._y1);
		}
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._line ? this._context.lineTo(x, y) : this._context.moveTo(x, y);
				break;
			case 1:
				this._point = 2;
				this._x1 = x, this._y1 = y;
				break;
			case 2: this._point = 3;
			default: point$2(this, x, y);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = x;
		this._y0 = this._y1, this._y1 = this._y2, this._y2 = y;
	}
};
(function custom(tension) {
	function cardinal(context) {
		return new Cardinal(context, tension);
	}
	cardinal.tension = function(tension) {
		return custom(+tension);
	};
	return cardinal;
})(0);
function CardinalClosed(context, tension) {
	this._context = context;
	this._k = (1 - tension) / 6;
}
CardinalClosed.prototype = {
	areaStart: noop$1,
	areaEnd: noop$1,
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._x3 = this._x4 = this._x5 = this._y0 = this._y1 = this._y2 = this._y3 = this._y4 = this._y5 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 1:
				this._context.moveTo(this._x3, this._y3);
				this._context.closePath();
				break;
			case 2:
				this._context.lineTo(this._x3, this._y3);
				this._context.closePath();
				break;
			case 3:
				this.point(this._x3, this._y3);
				this.point(this._x4, this._y4);
				this.point(this._x5, this._y5);
		}
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._x3 = x, this._y3 = y;
				break;
			case 1:
				this._point = 2;
				this._context.moveTo(this._x4 = x, this._y4 = y);
				break;
			case 2:
				this._point = 3;
				this._x5 = x, this._y5 = y;
				break;
			default: point$2(this, x, y);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = x;
		this._y0 = this._y1, this._y1 = this._y2, this._y2 = y;
	}
};
(function custom(tension) {
	function cardinal(context) {
		return new CardinalClosed(context, tension);
	}
	cardinal.tension = function(tension) {
		return custom(+tension);
	};
	return cardinal;
})(0);
function CardinalOpen(context, tension) {
	this._context = context;
	this._k = (1 - tension) / 6;
}
CardinalOpen.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		if (this._line || this._line !== 0 && this._point === 3) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3;
				this._line ? this._context.lineTo(this._x2, this._y2) : this._context.moveTo(this._x2, this._y2);
				break;
			case 3: this._point = 4;
			default: point$2(this, x, y);
		}
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = x;
		this._y0 = this._y1, this._y1 = this._y2, this._y2 = y;
	}
};
(function custom(tension) {
	function cardinal(context) {
		return new CardinalOpen(context, tension);
	}
	cardinal.tension = function(tension) {
		return custom(+tension);
	};
	return cardinal;
})(0);
function point$1(that, x, y) {
	var x1 = that._x1, y1 = that._y1, x2 = that._x2, y2 = that._y2;
	if (that._l01_a > epsilon$1) {
		var a = 2 * that._l01_2a + 3 * that._l01_a * that._l12_a + that._l12_2a, n = 3 * that._l01_a * (that._l01_a + that._l12_a);
		x1 = (x1 * a - that._x0 * that._l12_2a + that._x2 * that._l01_2a) / n;
		y1 = (y1 * a - that._y0 * that._l12_2a + that._y2 * that._l01_2a) / n;
	}
	if (that._l23_a > epsilon$1) {
		var b = 2 * that._l23_2a + 3 * that._l23_a * that._l12_a + that._l12_2a, m = 3 * that._l23_a * (that._l23_a + that._l12_a);
		x2 = (x2 * b + that._x1 * that._l23_2a - x * that._l12_2a) / m;
		y2 = (y2 * b + that._y1 * that._l23_2a - y * that._l12_2a) / m;
	}
	that._context.bezierCurveTo(x1, y1, x2, y2, that._x2, that._y2);
}
function CatmullRom(context, alpha) {
	this._context = context;
	this._alpha = alpha;
}
CatmullRom.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN;
		this._l01_a = this._l12_a = this._l23_a = this._l01_2a = this._l12_2a = this._l23_2a = this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 2:
				this._context.lineTo(this._x2, this._y2);
				break;
			case 3: this.point(this._x2, this._y2);
		}
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		if (this._point) {
			var x23 = this._x2 - x, y23 = this._y2 - y;
			this._l23_a = Math.sqrt(this._l23_2a = Math.pow(x23 * x23 + y23 * y23, this._alpha));
		}
		switch (this._point) {
			case 0:
				this._point = 1;
				this._line ? this._context.lineTo(x, y) : this._context.moveTo(x, y);
				break;
			case 1:
				this._point = 2;
				break;
			case 2: this._point = 3;
			default: point$1(this, x, y);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a;
		this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a;
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = x;
		this._y0 = this._y1, this._y1 = this._y2, this._y2 = y;
	}
};
(function custom(alpha) {
	function catmullRom(context) {
		return alpha ? new CatmullRom(context, alpha) : new Cardinal(context, 0);
	}
	catmullRom.alpha = function(alpha) {
		return custom(+alpha);
	};
	return catmullRom;
})(.5);
function CatmullRomClosed(context, alpha) {
	this._context = context;
	this._alpha = alpha;
}
CatmullRomClosed.prototype = {
	areaStart: noop$1,
	areaEnd: noop$1,
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._x3 = this._x4 = this._x5 = this._y0 = this._y1 = this._y2 = this._y3 = this._y4 = this._y5 = NaN;
		this._l01_a = this._l12_a = this._l23_a = this._l01_2a = this._l12_2a = this._l23_2a = this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 1:
				this._context.moveTo(this._x3, this._y3);
				this._context.closePath();
				break;
			case 2:
				this._context.lineTo(this._x3, this._y3);
				this._context.closePath();
				break;
			case 3:
				this.point(this._x3, this._y3);
				this.point(this._x4, this._y4);
				this.point(this._x5, this._y5);
		}
	},
	point: function(x, y) {
		x = +x, y = +y;
		if (this._point) {
			var x23 = this._x2 - x, y23 = this._y2 - y;
			this._l23_a = Math.sqrt(this._l23_2a = Math.pow(x23 * x23 + y23 * y23, this._alpha));
		}
		switch (this._point) {
			case 0:
				this._point = 1;
				this._x3 = x, this._y3 = y;
				break;
			case 1:
				this._point = 2;
				this._context.moveTo(this._x4 = x, this._y4 = y);
				break;
			case 2:
				this._point = 3;
				this._x5 = x, this._y5 = y;
				break;
			default: point$1(this, x, y);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a;
		this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a;
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = x;
		this._y0 = this._y1, this._y1 = this._y2, this._y2 = y;
	}
};
(function custom(alpha) {
	function catmullRom(context) {
		return alpha ? new CatmullRomClosed(context, alpha) : new CardinalClosed(context, 0);
	}
	catmullRom.alpha = function(alpha) {
		return custom(+alpha);
	};
	return catmullRom;
})(.5);
function CatmullRomOpen(context, alpha) {
	this._context = context;
	this._alpha = alpha;
}
CatmullRomOpen.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._x2 = this._y0 = this._y1 = this._y2 = NaN;
		this._l01_a = this._l12_a = this._l23_a = this._l01_2a = this._l12_2a = this._l23_2a = this._point = 0;
	},
	lineEnd: function() {
		if (this._line || this._line !== 0 && this._point === 3) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		if (this._point) {
			var x23 = this._x2 - x, y23 = this._y2 - y;
			this._l23_a = Math.sqrt(this._l23_2a = Math.pow(x23 * x23 + y23 * y23, this._alpha));
		}
		switch (this._point) {
			case 0:
				this._point = 1;
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3;
				this._line ? this._context.lineTo(this._x2, this._y2) : this._context.moveTo(this._x2, this._y2);
				break;
			case 3: this._point = 4;
			default: point$1(this, x, y);
		}
		this._l01_a = this._l12_a, this._l12_a = this._l23_a;
		this._l01_2a = this._l12_2a, this._l12_2a = this._l23_2a;
		this._x0 = this._x1, this._x1 = this._x2, this._x2 = x;
		this._y0 = this._y1, this._y1 = this._y2, this._y2 = y;
	}
};
(function custom(alpha) {
	function catmullRom(context) {
		return alpha ? new CatmullRomOpen(context, alpha) : new CardinalOpen(context, 0);
	}
	catmullRom.alpha = function(alpha) {
		return custom(+alpha);
	};
	return catmullRom;
})(.5);
function LinearClosed(context) {
	this._context = context;
}
LinearClosed.prototype = {
	areaStart: noop$1,
	areaEnd: noop$1,
	lineStart: function() {
		this._point = 0;
	},
	lineEnd: function() {
		if (this._point) this._context.closePath();
	},
	point: function(x, y) {
		x = +x, y = +y;
		if (this._point) this._context.lineTo(x, y);
		else this._point = 1, this._context.moveTo(x, y);
	}
};
function linearClosed(context) {
	return new LinearClosed(context);
}
function sign$1(x) {
	return x < 0 ? -1 : 1;
}
function slope3(that, x2, y2) {
	var h0 = that._x1 - that._x0, h1 = x2 - that._x1, s0 = (that._y1 - that._y0) / (h0 || h1 < 0 && -0), s1 = (y2 - that._y1) / (h1 || h0 < 0 && -0), p = (s0 * h1 + s1 * h0) / (h0 + h1);
	return (sign$1(s0) + sign$1(s1)) * Math.min(Math.abs(s0), Math.abs(s1), .5 * Math.abs(p)) || 0;
}
function slope2(that, t) {
	var h = that._x1 - that._x0;
	return h ? (3 * (that._y1 - that._y0) / h - t) / 2 : t;
}
function point(that, t0, t1) {
	var x0 = that._x0, y0 = that._y0, x1 = that._x1, y1 = that._y1, dx = (x1 - x0) / 3;
	that._context.bezierCurveTo(x0 + dx, y0 + dx * t0, x1 - dx, y1 - dx * t1, x1, y1);
}
function MonotoneX(context) {
	this._context = context;
}
MonotoneX.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x0 = this._x1 = this._y0 = this._y1 = this._t0 = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		switch (this._point) {
			case 2:
				this._context.lineTo(this._x1, this._y1);
				break;
			case 3: point(this, this._t0, slope2(this, this._t0));
		}
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		this._line = 1 - this._line;
	},
	point: function(x, y) {
		var t1 = NaN;
		x = +x, y = +y;
		if (x === this._x1 && y === this._y1) return;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._line ? this._context.lineTo(x, y) : this._context.moveTo(x, y);
				break;
			case 1:
				this._point = 2;
				break;
			case 2:
				this._point = 3;
				point(this, slope2(this, t1 = slope3(this, x, y)), t1);
				break;
			default: point(this, this._t0, t1 = slope3(this, x, y));
		}
		this._x0 = this._x1, this._x1 = x;
		this._y0 = this._y1, this._y1 = y;
		this._t0 = t1;
	}
};
function MonotoneY(context) {
	this._context = new ReflectContext(context);
}
(MonotoneY.prototype = Object.create(MonotoneX.prototype)).point = function(x, y) {
	MonotoneX.prototype.point.call(this, y, x);
};
function ReflectContext(context) {
	this._context = context;
}
ReflectContext.prototype = {
	moveTo: function(x, y) {
		this._context.moveTo(y, x);
	},
	closePath: function() {
		this._context.closePath();
	},
	lineTo: function(x, y) {
		this._context.lineTo(y, x);
	},
	bezierCurveTo: function(x1, y1, x2, y2, x, y) {
		this._context.bezierCurveTo(y1, x1, y2, x2, y, x);
	}
};
function Natural(context) {
	this._context = context;
}
Natural.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x = [];
		this._y = [];
	},
	lineEnd: function() {
		var x = this._x, y = this._y, n = x.length;
		if (n) {
			this._line ? this._context.lineTo(x[0], y[0]) : this._context.moveTo(x[0], y[0]);
			if (n === 2) this._context.lineTo(x[1], y[1]);
			else {
				var px = controlPoints(x), py = controlPoints(y);
				for (var i0 = 0, i1 = 1; i1 < n; ++i0, ++i1) this._context.bezierCurveTo(px[0][i0], py[0][i0], px[1][i0], py[1][i0], x[i1], y[i1]);
			}
		}
		if (this._line || this._line !== 0 && n === 1) this._context.closePath();
		this._line = 1 - this._line;
		this._x = this._y = null;
	},
	point: function(x, y) {
		this._x.push(+x);
		this._y.push(+y);
	}
};
function controlPoints(x) {
	var i, n = x.length - 1, m, a = new Array(n), b = new Array(n), r = new Array(n);
	a[0] = 0, b[0] = 2, r[0] = x[0] + 2 * x[1];
	for (i = 1; i < n - 1; ++i) a[i] = 1, b[i] = 4, r[i] = 4 * x[i] + 2 * x[i + 1];
	a[n - 1] = 2, b[n - 1] = 7, r[n - 1] = 8 * x[n - 1] + x[n];
	for (i = 1; i < n; ++i) m = a[i] / b[i - 1], b[i] -= m, r[i] -= m * r[i - 1];
	a[n - 1] = r[n - 1] / b[n - 1];
	for (i = n - 2; i >= 0; --i) a[i] = (r[i] - a[i + 1]) / b[i];
	b[n - 1] = (x[n] + a[n - 1]) / 2;
	for (i = 0; i < n - 1; ++i) b[i] = 2 * x[i + 1] - a[i + 1];
	return [a, b];
}
function Step(context, t) {
	this._context = context;
	this._t = t;
}
Step.prototype = {
	areaStart: function() {
		this._line = 0;
	},
	areaEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._x = this._y = NaN;
		this._point = 0;
	},
	lineEnd: function() {
		if (0 < this._t && this._t < 1 && this._point === 2) this._context.lineTo(this._x, this._y);
		if (this._line || this._line !== 0 && this._point === 1) this._context.closePath();
		if (this._line >= 0) this._t = 1 - this._t, this._line = 1 - this._line;
	},
	point: function(x, y) {
		x = +x, y = +y;
		switch (this._point) {
			case 0:
				this._point = 1;
				this._line ? this._context.lineTo(x, y) : this._context.moveTo(x, y);
				break;
			case 1: this._point = 2;
			default: if (this._t <= 0) {
				this._context.lineTo(this._x, y);
				this._context.lineTo(x, y);
			} else {
				var x1 = this._x * (1 - this._t) + x * this._t;
				this._context.lineTo(x1, this._y);
				this._context.lineTo(x1, y);
			}
		}
		this._x = x, this._y = y;
	}
};
function step(context) {
	return new Step(context, .5);
}
function stepBefore(context) {
	return new Step(context, 0);
}
function stepAfter(context) {
	return new Step(context, 1);
}
function none$1(series, order) {
	if (!((n = series.length) > 1)) return;
	for (var i = 1, j, s0, s1 = series[order[0]], n, m = s1.length; i < n; ++i) {
		s0 = s1, s1 = series[order[i]];
		for (j = 0; j < m; ++j) s1[j][1] += s1[j][0] = isNaN(s0[j][1]) ? s0[j][0] : s0[j][1];
	}
}
function none(series) {
	var n = series.length, o = new Array(n);
	while (--n >= 0) o[n] = n;
	return o;
}
function stackValue(d, key) {
	return d[key];
}
function stackSeries(key) {
	const series = [];
	series.key = key;
	return series;
}
function stack() {
	var keys = constant$1([]), order = none, offset = none$1, value = stackValue;
	function stack(data) {
		var sz = Array.from(keys.apply(this, arguments), stackSeries), i, n = sz.length, j = -1, oz;
		for (const d of data) for (i = 0, ++j; i < n; ++i) (sz[i][j] = [0, +value(d, sz[i].key, j, data)]).data = d;
		for (i = 0, oz = array(order(sz)); i < n; ++i) sz[oz[i]].index = i;
		offset(sz, oz);
		return sz;
	}
	stack.keys = function(_) {
		return arguments.length ? (keys = typeof _ === "function" ? _ : constant$1(Array.from(_)), stack) : keys;
	};
	stack.value = function(_) {
		return arguments.length ? (value = typeof _ === "function" ? _ : constant$1(+_), stack) : value;
	};
	stack.order = function(_) {
		return arguments.length ? (order = _ == null ? none : typeof _ === "function" ? _ : constant$1(Array.from(_)), stack) : order;
	};
	stack.offset = function(_) {
		return arguments.length ? (offset = _ == null ? none$1 : _, stack) : offset;
	};
	return stack;
}
function expand(series, order) {
	if (!((n = series.length) > 0)) return;
	for (var i, n, j = 0, m = series[0].length, y; j < m; ++j) {
		for (y = i = 0; i < n; ++i) y += series[i][j][1] || 0;
		if (y) for (i = 0; i < n; ++i) series[i][j][1] /= y;
	}
	none$1(series, order);
}
function diverging(series, order) {
	if (!((n = series.length) > 0)) return;
	for (var i, j = 0, d, dy, yp, yn, n, m = series[order[0]].length; j < m; ++j) for (yp = yn = 0, i = 0; i < n; ++i) if ((dy = (d = series[order[i]][j])[1] - d[0]) > 0) d[0] = yp, d[1] = yp += dy;
	else if (dy < 0) d[1] = yn, d[0] = yn += dy;
	else d[0] = 0, d[1] = dy;
}
// node_modules/.pnpm/d3-array@3.2.5/node_modules/d3-array/dist/d3-array.mjs
function ascending(a, b) {
	return a == null || b == null ? NaN : a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN;
}
function descending(a, b) {
	return a == null || b == null ? NaN : b < a ? -1 : b > a ? 1 : b >= a ? 0 : NaN;
}
function bisector(f) {
	let compare1, compare2, delta;
	if (f.length !== 2) {
		compare1 = ascending;
		compare2 = (d, x) => ascending(f(d), x);
		delta = (d, x) => f(d) - x;
	} else {
		compare1 = f === ascending || f === descending ? f : zero$1;
		compare2 = f;
		delta = f;
	}
	function left(a, x, lo = 0, hi = a.length) {
		if (lo < hi) {
			if (compare1(x, x) !== 0) return hi;
			do {
				const mid = lo + hi >>> 1;
				if (compare2(a[mid], x) < 0) lo = mid + 1;
				else hi = mid;
			} while (lo < hi);
		}
		return lo;
	}
	function right(a, x, lo = 0, hi = a.length) {
		if (lo < hi) {
			if (compare1(x, x) !== 0) return hi;
			do {
				const mid = lo + hi >>> 1;
				if (compare2(a[mid], x) <= 0) lo = mid + 1;
				else hi = mid;
			} while (lo < hi);
		}
		return lo;
	}
	function center(a, x, lo = 0, hi = a.length) {
		const i = left(a, x, lo, hi - 1);
		return i > lo && delta(a[i - 1], x) > -delta(a[i], x) ? i - 1 : i;
	}
	return {
		left,
		center,
		right
	};
}
function zero$1() {
	return 0;
}
function number$3(x) {
	return x === null ? NaN : +x;
}
function* numbers(values, valueof) {
	if (valueof === void 0) {
		for (let value of values) if (value != null && (value = +value) >= value) yield value;
	} else {
		let index = -1;
		for (let value of values) if ((value = valueof(value, ++index, values)) != null && (value = +value) >= value) yield value;
	}
}
var ascendingBisect = bisector(ascending);
var bisectRight = ascendingBisect.right;
ascendingBisect.left;
bisector(number$3).center;
function extent(values, valueof) {
	let min;
	let max;
	if (valueof === void 0) {
		for (const value of values) if (value != null) {
			if (min === void 0) {
				if (value >= value) min = max = value;
			} else {
				if (min > value) min = value;
				if (max < value) max = value;
			}
		}
	} else {
		let index = -1;
		for (let value of values) if ((value = valueof(value, ++index, values)) != null) {
			if (min === void 0) {
				if (value >= value) min = max = value;
			} else {
				if (min > value) min = value;
				if (max < value) max = value;
			}
		}
	}
	return [min, max];
}
var Adder = class {
	constructor() {
		this._partials = /* @__PURE__ */ new Float64Array(32);
		this._n = 0;
	}
	add(x) {
		const p = this._partials;
		let i = 0;
		for (let j = 0; j < this._n && j < 32; j++) {
			const y = p[j], hi = x + y, lo = Math.abs(x) < Math.abs(y) ? x - (hi - y) : y - (hi - x);
			if (lo) p[i++] = lo;
			x = hi;
		}
		p[i] = x;
		this._n = i + 1;
		return this;
	}
	valueOf() {
		const p = this._partials;
		let n = this._n, x, y, lo, hi = 0;
		if (n > 0) {
			hi = p[--n];
			while (n > 0) {
				x = hi;
				y = p[--n];
				hi = x + y;
				lo = y - (hi - x);
				if (lo) break;
			}
			if (n > 0 && (lo < 0 && p[n - 1] < 0 || lo > 0 && p[n - 1] > 0)) {
				y = lo * 2;
				x = hi + y;
				if (y == x - hi) hi = x;
			}
		}
		return hi;
	}
};
var InternMap = class extends Map {
	constructor(entries, key = keyof) {
		super();
		Object.defineProperties(this, {
			_intern: { value: /* @__PURE__ */ new Map() },
			_key: { value: key }
		});
		if (entries != null) for (const [key, value] of entries) this.set(key, value);
	}
	get(key) {
		return super.get(intern_get(this, key));
	}
	has(key) {
		return super.has(intern_get(this, key));
	}
	set(key, value) {
		return super.set(intern_set(this, key), value);
	}
	delete(key) {
		return super.delete(intern_delete(this, key));
	}
};
var InternSet = class extends Set {
	constructor(values, key = keyof) {
		super();
		Object.defineProperties(this, {
			_intern: { value: /* @__PURE__ */ new Map() },
			_key: { value: key }
		});
		if (values != null) for (const value of values) this.add(value);
	}
	has(value) {
		return super.has(intern_get(this, value));
	}
	add(value) {
		return super.add(intern_set(this, value));
	}
	delete(value) {
		return super.delete(intern_delete(this, value));
	}
};
function intern_get({ _intern, _key }, value) {
	const key = _key(value);
	return _intern.has(key) ? _intern.get(key) : value;
}
function intern_set({ _intern, _key }, value) {
	const key = _key(value);
	if (_intern.has(key)) return _intern.get(key);
	_intern.set(key, value);
	return value;
}
function intern_delete({ _intern, _key }, value) {
	const key = _key(value);
	if (_intern.has(key)) {
		value = _intern.get(key);
		_intern.delete(key);
	}
	return value;
}
function keyof(value) {
	return value !== null && typeof value === "object" ? value.valueOf() : value;
}
function identity$4(x) {
	return x;
}
function group(values, ...keys) {
	return nest(values, identity$4, identity$4, keys);
}
function nest(values, map, reduce, keys) {
	return (function regroup(values, i) {
		if (i >= keys.length) return reduce(values);
		const groups = new InternMap();
		const keyof = keys[i++];
		let index = -1;
		for (const value of values) {
			const key = keyof(value, ++index, values);
			const group = groups.get(key);
			if (group) group.push(value);
			else groups.set(key, [value]);
		}
		for (const [key, values] of groups) groups.set(key, regroup(values, i));
		return map(groups);
	})(values, 0);
}
function compareDefined(compare = ascending) {
	if (compare === ascending) return ascendingDefined;
	if (typeof compare !== "function") throw new TypeError("compare is not a function");
	return (a, b) => {
		const x = compare(a, b);
		if (x || x === 0) return x;
		return (compare(b, b) === 0) - (compare(a, a) === 0);
	};
}
function ascendingDefined(a, b) {
	return (a == null || !(a >= a)) - (b == null || !(b >= b)) || (a < b ? -1 : a > b ? 1 : 0);
}
var e10 = Math.sqrt(50);
var e5 = Math.sqrt(10);
var e2 = Math.sqrt(2);
function tickSpec(start, stop, count) {
	const step = (stop - start) / Math.max(0, count), power = Math.floor(Math.log10(step)), error = step / Math.pow(10, power), factor = error >= e10 ? 10 : error >= e5 ? 5 : error >= e2 ? 2 : 1;
	let i1, i2, inc;
	if (power < 0) {
		inc = Math.pow(10, -power) / factor;
		i1 = Math.round(start * inc);
		i2 = Math.round(stop * inc);
		if (i1 / inc < start) ++i1;
		if (i2 / inc > stop) --i2;
		inc = -inc;
	} else {
		inc = Math.pow(10, power) * factor;
		i1 = Math.round(start / inc);
		i2 = Math.round(stop / inc);
		if (i1 * inc < start) ++i1;
		if (i2 * inc > stop) --i2;
	}
	if (i2 < i1 && .5 <= count && count < 2) return tickSpec(start, stop, count * 2);
	return [
		i1,
		i2,
		inc
	];
}
function ticks(start, stop, count) {
	stop = +stop, start = +start, count = +count;
	if (!(count > 0)) return [];
	if (start === stop) return [start];
	const reverse = stop < start, [i1, i2, inc] = reverse ? tickSpec(stop, start, count) : tickSpec(start, stop, count);
	if (!(i2 >= i1)) return [];
	const n = i2 - i1 + 1, ticks = new Array(n);
	if (reverse) {
		if (inc < 0) for (let i = 0; i < n; ++i) ticks[i] = (i2 - i) / -inc;
		else for (let i = 0; i < n; ++i) ticks[i] = (i2 - i) * inc;
	} else if (inc < 0) for (let i = 0; i < n; ++i) ticks[i] = (i1 + i) / -inc;
	else for (let i = 0; i < n; ++i) ticks[i] = (i1 + i) * inc;
	return ticks;
}
function tickIncrement(start, stop, count) {
	stop = +stop, start = +start, count = +count;
	return tickSpec(start, stop, count)[2];
}
function tickStep(start, stop, count) {
	stop = +stop, start = +start, count = +count;
	const reverse = stop < start, inc = reverse ? tickIncrement(stop, start, count) : tickIncrement(start, stop, count);
	return (reverse ? -1 : 1) * (inc < 0 ? 1 / -inc : inc);
}
function max(values, valueof) {
	let max;
	if (valueof === void 0) {
		for (const value of values) if (value != null && (max < value || max === void 0 && value >= value)) max = value;
	} else {
		let index = -1;
		for (let value of values) if ((value = valueof(value, ++index, values)) != null && (max < value || max === void 0 && value >= value)) max = value;
	}
	return max;
}
function min(values, valueof) {
	let min;
	if (valueof === void 0) {
		for (const value of values) if (value != null && (min > value || min === void 0 && value >= value)) min = value;
	} else {
		let index = -1;
		for (let value of values) if ((value = valueof(value, ++index, values)) != null && (min > value || min === void 0 && value >= value)) min = value;
	}
	return min;
}
function quickselect(array, k, left = 0, right = 1e400, compare) {
	k = Math.floor(k);
	left = Math.floor(Math.max(0, left));
	right = Math.floor(Math.min(array.length - 1, right));
	if (!(left <= k && k <= right)) return array;
	compare = compare === void 0 ? ascendingDefined : compareDefined(compare);
	while (right > left) {
		if (right - left > 600) {
			const n = right - left + 1;
			const m = k - left + 1;
			const z = Math.log(n);
			const s = .5 * Math.exp(2 * z / 3);
			const sd = .5 * Math.sqrt(z * s * (n - s) / n) * (m - n / 2 < 0 ? -1 : 1);
			const newLeft = Math.max(left, Math.floor(k - m * s / n + sd));
			const newRight = Math.min(right, Math.floor(k + (n - m) * s / n + sd));
			quickselect(array, k, newLeft, newRight, compare);
		}
		const t = array[k];
		let i = left;
		let j = right;
		swap(array, left, k);
		if (compare(array[right], t) > 0) swap(array, left, right);
		while (i < j) {
			swap(array, i, j), ++i, --j;
			while (compare(array[i], t) < 0) ++i;
			while (compare(array[j], t) > 0) --j;
		}
		if (compare(array[left], t) === 0) swap(array, left, j);
		else ++j, swap(array, j, right);
		if (j <= k) left = j + 1;
		if (k <= j) right = j - 1;
	}
	return array;
}
function swap(array, i, j) {
	const t = array[i];
	array[i] = array[j];
	array[j] = t;
}
function greatest(values, compare = ascending) {
	let max;
	let defined = false;
	if (compare.length === 1) {
		let maxValue;
		for (const element of values) {
			const value = compare(element);
			if (defined ? ascending(value, maxValue) > 0 : ascending(value, value) === 0) {
				max = element;
				maxValue = value;
				defined = true;
			}
		}
	} else for (const value of values) if (defined ? compare(value, max) > 0 : compare(value, value) === 0) {
		max = value;
		defined = true;
	}
	return max;
}
function quantile(values, p, valueof) {
	values = Float64Array.from(numbers(values, valueof));
	if (!(n = values.length) || isNaN(p = +p)) return;
	if (p <= 0 || n < 2) return min(values);
	if (p >= 1) return max(values);
	var n, i = (n - 1) * p, i0 = Math.floor(i), value0 = max(quickselect(values, i0).subarray(0, i0 + 1));
	return value0 + (min(values.subarray(i0 + 1)) - value0) * (i - i0);
}
function* flatten(arrays) {
	for (const array of arrays) yield* array;
}
function merge$1(arrays) {
	return Array.from(flatten(arrays));
}
function range$1(start, stop, step) {
	start = +start, stop = +stop, step = (n = arguments.length) < 2 ? (stop = start, start = 0, 1) : n < 3 ? 1 : +step;
	var i = -1, n = Math.max(0, Math.ceil((stop - start) / step)) | 0, range = new Array(n);
	while (++i < n) range[i] = start + i * step;
	return range;
}
function sum(values, valueof) {
	let sum = 0;
	if (valueof === void 0) {
		for (let value of values) if (value = +value) sum += value;
	} else {
		let index = -1;
		for (let value of values) if (value = +valueof(value, ++index, values)) sum += value;
	}
	return sum;
}
// node_modules/.pnpm/d3-color@3.1.1/node_modules/d3-color/dist/d3-color.mjs
function define(constructor, factory, prototype) {
	constructor.prototype = factory.prototype = prototype;
	prototype.constructor = constructor;
}
function extend$1(parent, definition) {
	var prototype = Object.create(parent.prototype);
	for (var key in definition) prototype[key] = definition[key];
	return prototype;
}
function Color() {}
var darker = .7;
var brighter = 1 / darker;
var reI = "\\s*([+-]?\\d+)\\s*";
var reN = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*";
var reP = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*";
var reHex = /^#([0-9a-f]{3,8})$/;
var reRgbInteger = new RegExp(`^rgb\\(${reI},${reI},${reI}\\)$`);
var reRgbPercent = new RegExp(`^rgb\\(${reP},${reP},${reP}\\)$`);
var reRgbaInteger = new RegExp(`^rgba\\(${reI},${reI},${reI},${reN}\\)$`);
var reRgbaPercent = new RegExp(`^rgba\\(${reP},${reP},${reP},${reN}\\)$`);
var reHslPercent = new RegExp(`^hsl\\(${reN},${reP},${reP}\\)$`);
var reHslaPercent = new RegExp(`^hsla\\(${reN},${reP},${reP},${reN}\\)$`);
var named = {
	aliceblue: 0xf0f8ff,
	antiquewhite: 0xfaebd7,
	aqua: 65535,
	aquamarine: 8388564,
	azure: 0xf0ffff,
	beige: 0xf5f5dc,
	bisque: 0xffe4c4,
	black: 0,
	blanchedalmond: 0xffebcd,
	blue: 255,
	blueviolet: 9055202,
	brown: 0xa52a2a,
	burlywood: 0xdeb887,
	cadetblue: 6266528,
	chartreuse: 8388352,
	chocolate: 0xd2691e,
	coral: 0xff7f50,
	cornflowerblue: 6591981,
	cornsilk: 0xfff8dc,
	crimson: 0xdc143c,
	cyan: 65535,
	darkblue: 139,
	darkcyan: 35723,
	darkgoldenrod: 0xb8860b,
	darkgray: 0xa9a9a9,
	darkgreen: 25600,
	darkgrey: 0xa9a9a9,
	darkkhaki: 0xbdb76b,
	darkmagenta: 9109643,
	darkolivegreen: 5597999,
	darkorange: 0xff8c00,
	darkorchid: 0x9932cc,
	darkred: 9109504,
	darksalmon: 0xe9967a,
	darkseagreen: 9419919,
	darkslateblue: 4734347,
	darkslategray: 3100495,
	darkslategrey: 3100495,
	darkturquoise: 52945,
	darkviolet: 9699539,
	deeppink: 0xff1493,
	deepskyblue: 49151,
	dimgray: 6908265,
	dimgrey: 6908265,
	dodgerblue: 2003199,
	firebrick: 0xb22222,
	floralwhite: 0xfffaf0,
	forestgreen: 2263842,
	fuchsia: 0xff00ff,
	gainsboro: 0xdcdcdc,
	ghostwhite: 0xf8f8ff,
	gold: 0xffd700,
	goldenrod: 0xdaa520,
	gray: 8421504,
	green: 32768,
	greenyellow: 0xadff2f,
	grey: 8421504,
	honeydew: 0xf0fff0,
	hotpink: 0xff69b4,
	indianred: 0xcd5c5c,
	indigo: 4915330,
	ivory: 0xfffff0,
	khaki: 0xf0e68c,
	lavender: 0xe6e6fa,
	lavenderblush: 0xfff0f5,
	lawngreen: 8190976,
	lemonchiffon: 0xfffacd,
	lightblue: 0xadd8e6,
	lightcoral: 0xf08080,
	lightcyan: 0xe0ffff,
	lightgoldenrodyellow: 0xfafad2,
	lightgray: 0xd3d3d3,
	lightgreen: 9498256,
	lightgrey: 0xd3d3d3,
	lightpink: 0xffb6c1,
	lightsalmon: 0xffa07a,
	lightseagreen: 2142890,
	lightskyblue: 8900346,
	lightslategray: 7833753,
	lightslategrey: 7833753,
	lightsteelblue: 0xb0c4de,
	lightyellow: 0xffffe0,
	lime: 65280,
	limegreen: 3329330,
	linen: 0xfaf0e6,
	magenta: 0xff00ff,
	maroon: 8388608,
	mediumaquamarine: 6737322,
	mediumblue: 205,
	mediumorchid: 0xba55d3,
	mediumpurple: 9662683,
	mediumseagreen: 3978097,
	mediumslateblue: 8087790,
	mediumspringgreen: 64154,
	mediumturquoise: 4772300,
	mediumvioletred: 0xc71585,
	midnightblue: 1644912,
	mintcream: 0xf5fffa,
	mistyrose: 0xffe4e1,
	moccasin: 0xffe4b5,
	navajowhite: 0xffdead,
	navy: 128,
	oldlace: 0xfdf5e6,
	olive: 8421376,
	olivedrab: 7048739,
	orange: 0xffa500,
	orangered: 0xff4500,
	orchid: 0xda70d6,
	palegoldenrod: 0xeee8aa,
	palegreen: 0x98fb98,
	paleturquoise: 0xafeeee,
	palevioletred: 0xdb7093,
	papayawhip: 0xffefd5,
	peachpuff: 0xffdab9,
	peru: 0xcd853f,
	pink: 0xffc0cb,
	plum: 0xdda0dd,
	powderblue: 0xb0e0e6,
	purple: 8388736,
	rebeccapurple: 6697881,
	red: 0xff0000,
	rosybrown: 0xbc8f8f,
	royalblue: 4286945,
	saddlebrown: 9127187,
	salmon: 0xfa8072,
	sandybrown: 0xf4a460,
	seagreen: 3050327,
	seashell: 0xfff5ee,
	sienna: 0xa0522d,
	silver: 0xc0c0c0,
	skyblue: 8900331,
	slateblue: 6970061,
	slategray: 7372944,
	slategrey: 7372944,
	snow: 0xfffafa,
	springgreen: 65407,
	steelblue: 4620980,
	tan: 0xd2b48c,
	teal: 32896,
	thistle: 0xd8bfd8,
	tomato: 0xff6347,
	turquoise: 4251856,
	violet: 0xee82ee,
	wheat: 0xf5deb3,
	white: 0xffffff,
	whitesmoke: 0xf5f5f5,
	yellow: 0xffff00,
	yellowgreen: 0x9acd32
};
define(Color, color, {
	copy(channels) {
		return Object.assign(new this.constructor(), this, channels);
	},
	displayable() {
		return this.rgb().displayable();
	},
	hex: color_formatHex,
	formatHex: color_formatHex,
	formatHex8: color_formatHex8,
	formatHsl: color_formatHsl,
	formatRgb: color_formatRgb,
	toString: color_formatRgb
});
function color_formatHex() {
	return this.rgb().formatHex();
}
function color_formatHex8() {
	return this.rgb().formatHex8();
}
function color_formatHsl() {
	return hslConvert(this).formatHsl();
}
function color_formatRgb() {
	return this.rgb().formatRgb();
}
function color(format) {
	var m, l;
	format = (format + "").trim().toLowerCase();
	return (m = reHex.exec(format)) ? (l = m[1].length, m = parseInt(m[1], 16), l === 6 ? rgbn(m) : l === 3 ? new Rgb(m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, (m & 15) << 4 | m & 15, 1) : l === 8 ? rgba(m >> 24 & 255, m >> 16 & 255, m >> 8 & 255, (m & 255) / 255) : l === 4 ? rgba(m >> 12 & 15 | m >> 8 & 240, m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, ((m & 15) << 4 | m & 15) / 255) : null) : (m = reRgbInteger.exec(format)) ? new Rgb(m[1], m[2], m[3], 1) : (m = reRgbPercent.exec(format)) ? new Rgb(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, 1) : (m = reRgbaInteger.exec(format)) ? rgba(m[1], m[2], m[3], m[4]) : (m = reRgbaPercent.exec(format)) ? rgba(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, m[4]) : (m = reHslPercent.exec(format)) ? hsla(m[1], m[2] / 100, m[3] / 100, 1) : (m = reHslaPercent.exec(format)) ? hsla(m[1], m[2] / 100, m[3] / 100, m[4]) : named.hasOwnProperty(format) ? rgbn(named[format]) : format === "transparent" ? new Rgb(NaN, NaN, NaN, 0) : null;
}
function rgbn(n) {
	return new Rgb(n >> 16 & 255, n >> 8 & 255, n & 255, 1);
}
function rgba(r, g, b, a) {
	if (a <= 0) r = g = b = NaN;
	return new Rgb(r, g, b, a);
}
function rgbConvert(o) {
	if (!(o instanceof Color)) o = color(o);
	if (!o) return new Rgb();
	o = o.rgb();
	return new Rgb(o.r, o.g, o.b, o.opacity);
}
function rgb$1(r, g, b, opacity) {
	return arguments.length === 1 ? rgbConvert(r) : new Rgb(r, g, b, opacity == null ? 1 : opacity);
}
function Rgb(r, g, b, opacity) {
	this.r = +r;
	this.g = +g;
	this.b = +b;
	this.opacity = +opacity;
}
define(Rgb, rgb$1, extend$1(Color, {
	brighter(k) {
		k = k == null ? brighter : Math.pow(brighter, k);
		return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
	},
	darker(k) {
		k = k == null ? darker : Math.pow(darker, k);
		return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
	},
	rgb() {
		return this;
	},
	clamp() {
		return new Rgb(clampi(this.r), clampi(this.g), clampi(this.b), clampa(this.opacity));
	},
	displayable() {
		return -.5 <= this.r && this.r < 255.5 && -.5 <= this.g && this.g < 255.5 && -.5 <= this.b && this.b < 255.5 && 0 <= this.opacity && this.opacity <= 1;
	},
	hex: rgb_formatHex,
	formatHex: rgb_formatHex,
	formatHex8: rgb_formatHex8,
	formatRgb: rgb_formatRgb,
	toString: rgb_formatRgb
}));
function rgb_formatHex() {
	return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}`;
}
function rgb_formatHex8() {
	return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}${hex((isNaN(this.opacity) ? 1 : this.opacity) * 255)}`;
}
function rgb_formatRgb() {
	const a = clampa(this.opacity);
	return `${a === 1 ? "rgb(" : "rgba("}${clampi(this.r)}, ${clampi(this.g)}, ${clampi(this.b)}${a === 1 ? ")" : `, ${a})`}`;
}
function clampa(opacity) {
	return isNaN(opacity) ? 1 : Math.max(0, Math.min(1, opacity));
}
function clampi(value) {
	return Math.max(0, Math.min(255, Math.round(value) || 0));
}
function hex(value) {
	value = clampi(value);
	return (value < 16 ? "0" : "") + value.toString(16);
}
function hsla(h, s, l, a) {
	if (a <= 0) h = s = l = NaN;
	else if (l <= 0 || l >= 1) h = s = NaN;
	else if (s <= 0) h = NaN;
	return new Hsl(h, s, l, a);
}
function hslConvert(o) {
	if (o instanceof Hsl) return new Hsl(o.h, o.s, o.l, o.opacity);
	if (!(o instanceof Color)) o = color(o);
	if (!o) return new Hsl();
	if (o instanceof Hsl) return o;
	o = o.rgb();
	var r = o.r / 255, g = o.g / 255, b = o.b / 255, min = Math.min(r, g, b), max = Math.max(r, g, b), h = NaN, s = max - min, l = (max + min) / 2;
	if (s) {
		if (r === max) h = (g - b) / s + (g < b) * 6;
		else if (g === max) h = (b - r) / s + 2;
		else h = (r - g) / s + 4;
		s /= l < .5 ? max + min : 2 - max - min;
		h *= 60;
	} else s = l > 0 && l < 1 ? 0 : h;
	return new Hsl(h, s, l, o.opacity);
}
function hsl$1(h, s, l, opacity) {
	return arguments.length === 1 ? hslConvert(h) : new Hsl(h, s, l, opacity == null ? 1 : opacity);
}
function Hsl(h, s, l, opacity) {
	this.h = +h;
	this.s = +s;
	this.l = +l;
	this.opacity = +opacity;
}
define(Hsl, hsl$1, extend$1(Color, {
	brighter(k) {
		k = k == null ? brighter : Math.pow(brighter, k);
		return new Hsl(this.h, this.s, this.l * k, this.opacity);
	},
	darker(k) {
		k = k == null ? darker : Math.pow(darker, k);
		return new Hsl(this.h, this.s, this.l * k, this.opacity);
	},
	rgb() {
		var h = this.h % 360 + (this.h < 0) * 360, s = isNaN(h) || isNaN(this.s) ? 0 : this.s, l = this.l, m2 = l + (l < .5 ? l : 1 - l) * s, m1 = 2 * l - m2;
		return new Rgb(hsl2rgb(h >= 240 ? h - 240 : h + 120, m1, m2), hsl2rgb(h, m1, m2), hsl2rgb(h < 120 ? h + 240 : h - 120, m1, m2), this.opacity);
	},
	clamp() {
		return new Hsl(clamph(this.h), clampt(this.s), clampt(this.l), clampa(this.opacity));
	},
	displayable() {
		return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && 0 <= this.l && this.l <= 1 && 0 <= this.opacity && this.opacity <= 1;
	},
	formatHsl() {
		const a = clampa(this.opacity);
		return `${a === 1 ? "hsl(" : "hsla("}${clamph(this.h)}, ${clampt(this.s) * 100}%, ${clampt(this.l) * 100}%${a === 1 ? ")" : `, ${a})`}`;
	}
}));
function clamph(value) {
	value = (value || 0) % 360;
	return value < 0 ? value + 360 : value;
}
function clampt(value) {
	return Math.max(0, Math.min(1, value || 0));
}
function hsl2rgb(h, m1, m2) {
	return (h < 60 ? m1 + (m2 - m1) * h / 60 : h < 180 ? m2 : h < 240 ? m1 + (m2 - m1) * (240 - h) / 60 : m1) * 255;
}
var radians$1 = Math.PI / 180;
var degrees$2 = 180 / Math.PI;
var K = 18;
var Xn = .96422;
var Yn = 1;
var Zn = .82521;
var t0$1 = 4 / 29;
var t1$1 = 6 / 29;
var t2 = 3 * t1$1 * t1$1;
var t3 = t1$1 * t1$1 * t1$1;
function labConvert(o) {
	if (o instanceof Lab) return new Lab(o.l, o.a, o.b, o.opacity);
	if (o instanceof Hcl) return hcl2lab(o);
	if (!(o instanceof Rgb)) o = rgbConvert(o);
	var r = rgb2lrgb(o.r), g = rgb2lrgb(o.g), b = rgb2lrgb(o.b), y = xyz2lab((.2225045 * r + .7168786 * g + .0606169 * b) / Yn), x, z;
	if (r === g && g === b) x = z = y;
	else {
		x = xyz2lab((.4360747 * r + .3850649 * g + .1430804 * b) / Xn);
		z = xyz2lab((.0139322 * r + .0971045 * g + .7141733 * b) / Zn);
	}
	return new Lab(116 * y - 16, 500 * (x - y), 200 * (y - z), o.opacity);
}
function lab(l, a, b, opacity) {
	return arguments.length === 1 ? labConvert(l) : new Lab(l, a, b, opacity == null ? 1 : opacity);
}
function Lab(l, a, b, opacity) {
	this.l = +l;
	this.a = +a;
	this.b = +b;
	this.opacity = +opacity;
}
define(Lab, lab, extend$1(Color, {
	brighter(k) {
		return new Lab(this.l + K * (k == null ? 1 : k), this.a, this.b, this.opacity);
	},
	darker(k) {
		return new Lab(this.l - K * (k == null ? 1 : k), this.a, this.b, this.opacity);
	},
	rgb() {
		var y = (this.l + 16) / 116, x = isNaN(this.a) ? y : y + this.a / 500, z = isNaN(this.b) ? y : y - this.b / 200;
		x = Xn * lab2xyz(x);
		y = Yn * lab2xyz(y);
		z = Zn * lab2xyz(z);
		return new Rgb(lrgb2rgb(3.1338561 * x - 1.6168667 * y - .4906146 * z), lrgb2rgb(-.9787684 * x + 1.9161415 * y + .033454 * z), lrgb2rgb(.0719453 * x - .2289914 * y + 1.4052427 * z), this.opacity);
	}
}));
function xyz2lab(t) {
	return t > t3 ? Math.pow(t, 1 / 3) : t / t2 + t0$1;
}
function lab2xyz(t) {
	return t > t1$1 ? t * t * t : t2 * (t - t0$1);
}
function lrgb2rgb(x) {
	return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055);
}
function rgb2lrgb(x) {
	return (x /= 255) <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4);
}
function hclConvert(o) {
	if (o instanceof Hcl) return new Hcl(o.h, o.c, o.l, o.opacity);
	if (!(o instanceof Lab)) o = labConvert(o);
	if (o.a === 0 && o.b === 0) return new Hcl(NaN, 0 < o.l && o.l < 100 ? 0 : NaN, o.l, o.opacity);
	var h = Math.atan2(o.b, o.a) * degrees$2;
	return new Hcl(h < 0 ? h + 360 : h, Math.sqrt(o.a * o.a + o.b * o.b), o.l, o.opacity);
}
function hcl$1(h, c, l, opacity) {
	return arguments.length === 1 ? hclConvert(h) : new Hcl(h, c, l, opacity == null ? 1 : opacity);
}
function Hcl(h, c, l, opacity) {
	this.h = +h;
	this.c = +c;
	this.l = +l;
	this.opacity = +opacity;
}
function hcl2lab(o) {
	if (isNaN(o.h)) return new Lab(o.l, 0, 0, o.opacity);
	var h = o.h * radians$1;
	return new Lab(o.l, Math.cos(h) * o.c, Math.sin(h) * o.c, o.opacity);
}
define(Hcl, hcl$1, extend$1(Color, {
	brighter(k) {
		return new Hcl(this.h, this.c, this.l + K * (k == null ? 1 : k), this.opacity);
	},
	darker(k) {
		return new Hcl(this.h, this.c, this.l - K * (k == null ? 1 : k), this.opacity);
	},
	rgb() {
		return hcl2lab(this).rgb();
	}
}));
var A = -.14861;
var B = 1.78277;
var C = -.29227;
var D = -.90649;
var E = 1.97294;
var ED = E * D;
var EB = E * B;
var BC_DA = B * C - D * A;
function cubehelixConvert(o) {
	if (o instanceof Cubehelix) return new Cubehelix(o.h, o.s, o.l, o.opacity);
	if (!(o instanceof Rgb)) o = rgbConvert(o);
	var r = o.r / 255, g = o.g / 255, b = o.b / 255, l = (BC_DA * b + ED * r - EB * g) / (BC_DA + ED - EB), bl = b - l, k = (E * (g - l) - C * bl) / D, s = Math.sqrt(k * k + bl * bl) / (E * l * (1 - l)), h = s ? Math.atan2(k, bl) * degrees$2 - 120 : NaN;
	return new Cubehelix(h < 0 ? h + 360 : h, s, l, o.opacity);
}
function cubehelix$1(h, s, l, opacity) {
	return arguments.length === 1 ? cubehelixConvert(h) : new Cubehelix(h, s, l, opacity == null ? 1 : opacity);
}
function Cubehelix(h, s, l, opacity) {
	this.h = +h;
	this.s = +s;
	this.l = +l;
	this.opacity = +opacity;
}
define(Cubehelix, cubehelix$1, extend$1(Color, {
	brighter(k) {
		k = k == null ? brighter : Math.pow(brighter, k);
		return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
	},
	darker(k) {
		k = k == null ? darker : Math.pow(darker, k);
		return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
	},
	rgb() {
		var h = isNaN(this.h) ? 0 : (this.h + 120) * radians$1, l = +this.l, a = isNaN(this.s) ? 0 : this.s * l * (1 - l), cosh = Math.cos(h), sinh = Math.sin(h);
		return new Rgb(255 * (l + a * (A * cosh + B * sinh)), 255 * (l + a * (C * cosh + D * sinh)), 255 * (l + a * (E * cosh)), this.opacity);
	}
}));
var constant = (x) => () => x;
function linear$2(a, d) {
	return function(t) {
		return a + t * d;
	};
}
function exponential(a, b, y) {
	return a = Math.pow(a, y), b = Math.pow(b, y) - a, y = 1 / y, function(t) {
		return Math.pow(a + t * b, y);
	};
}
function hue$1(a, b) {
	var d = b - a;
	return d ? linear$2(a, d > 180 || d < -180 ? d - 360 * Math.round(d / 360) : d) : constant(isNaN(a) ? b : a);
}
function gamma(y) {
	return (y = +y) === 1 ? nogamma : function(a, b) {
		return b - a ? exponential(a, b, y) : constant(isNaN(a) ? b : a);
	};
}
function nogamma(a, b) {
	var d = b - a;
	return d ? linear$2(a, d) : constant(isNaN(a) ? b : a);
}
var rgb = (function rgbGamma(y) {
	var color = gamma(y);
	function rgb(start, end) {
		var r = color((start = rgb$1(start)).r, (end = rgb$1(end)).r), g = color(start.g, end.g), b = color(start.b, end.b), opacity = nogamma(start.opacity, end.opacity);
		return function(t) {
			start.r = r(t);
			start.g = g(t);
			start.b = b(t);
			start.opacity = opacity(t);
			return start + "";
		};
	}
	rgb.gamma = rgbGamma;
	return rgb;
})(1);
function numberArray(a, b) {
	if (!b) b = [];
	var n = a ? Math.min(b.length, a.length) : 0, c = b.slice(), i;
	return function(t) {
		for (i = 0; i < n; ++i) c[i] = a[i] * (1 - t) + b[i] * t;
		return c;
	};
}
function isNumberArray(x) {
	return ArrayBuffer.isView(x) && !(x instanceof DataView);
}
function genericArray(a, b) {
	var nb = b ? b.length : 0, na = a ? Math.min(nb, a.length) : 0, x = new Array(na), c = new Array(nb), i = 0;
	for (; i < na; ++i) x[i] = value(a[i], b[i]);
	for (; i < nb; ++i) c[i] = b[i];
	return function(t) {
		for (i = 0; i < na; ++i) c[i] = x[i](t);
		return c;
	};
}
function date$1(a, b) {
	var d = /* @__PURE__ */ new Date();
	return a = +a, b = +b, function(t) {
		return d.setTime(a * (1 - t) + b * t), d;
	};
}
function number$2(a, b) {
	return a = +a, b = +b, function(t) {
		return a * (1 - t) + b * t;
	};
}
function object$1(a, b) {
	var i = {}, c = {}, k;
	if (a === null || typeof a !== "object") a = {};
	if (b === null || typeof b !== "object") b = {};
	for (k in b) if (k in a) i[k] = value(a[k], b[k]);
	else c[k] = b[k];
	return function(t) {
		for (k in i) c[k] = i[k](t);
		return c;
	};
}
var reA = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g;
var reB = new RegExp(reA.source, "g");
function zero(b) {
	return function() {
		return b;
	};
}
function one(b) {
	return function(t) {
		return b(t) + "";
	};
}
function string(a, b) {
	var bi = reA.lastIndex = reB.lastIndex = 0, am, bm, bs, i = -1, s = [], q = [];
	a = a + "", b = b + "";
	while ((am = reA.exec(a)) && (bm = reB.exec(b))) {
		if ((bs = bm.index) > bi) {
			bs = b.slice(bi, bs);
			if (s[i]) s[i] += bs;
			else s[++i] = bs;
		}
		if ((am = am[0]) === (bm = bm[0])) {
			if (s[i]) s[i] += bm;
			else s[++i] = bm;
		} else {
			s[++i] = null;
			q.push({
				i,
				x: number$2(am, bm)
			});
		}
		bi = reB.lastIndex;
	}
	if (bi < b.length) {
		bs = b.slice(bi);
		if (s[i]) s[i] += bs;
		else s[++i] = bs;
	}
	return s.length < 2 ? q[0] ? one(q[0].x) : zero(b) : (b = q.length, function(t) {
		for (var i = 0, o; i < b; ++i) s[(o = q[i]).i] = o.x(t);
		return s.join("");
	});
}
function value(a, b) {
	var t = typeof b, c;
	return b == null || t === "boolean" ? constant(b) : (t === "number" ? number$2 : t === "string" ? (c = color(b)) ? (b = c, rgb) : string : b instanceof color ? rgb : b instanceof Date ? date$1 : isNumberArray(b) ? numberArray : Array.isArray(b) ? genericArray : typeof b.valueOf !== "function" && typeof b.toString !== "function" || isNaN(b) ? object$1 : number$2)(a, b);
}
function round$1(a, b) {
	return a = +a, b = +b, function(t) {
		return Math.round(a * (1 - t) + b * t);
	};
}
var epsilon2$1 = 1e-12;
function cosh(x) {
	return ((x = Math.exp(x)) + 1 / x) / 2;
}
function sinh(x) {
	return ((x = Math.exp(x)) - 1 / x) / 2;
}
function tanh(x) {
	return ((x = Math.exp(2 * x)) - 1) / (x + 1);
}
(function zoomRho(rho, rho2, rho4) {
	function zoom(p0, p1) {
		var ux0 = p0[0], uy0 = p0[1], w0 = p0[2], ux1 = p1[0], uy1 = p1[1], w1 = p1[2], dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy, i, S;
		if (d2 < epsilon2$1) {
			S = Math.log(w1 / w0) / rho;
			i = function(t) {
				return [
					ux0 + t * dx,
					uy0 + t * dy,
					w0 * Math.exp(rho * t * S)
				];
			};
		} else {
			var d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1), b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
			S = (Math.log(Math.sqrt(b1 * b1 + 1) - b1) - r0) / rho;
			i = function(t) {
				var s = t * S, coshr0 = cosh(r0), u = w0 / (rho2 * d1) * (coshr0 * tanh(rho * s + r0) - sinh(r0));
				return [
					ux0 + u * dx,
					uy0 + u * dy,
					w0 * coshr0 / cosh(rho * s + r0)
				];
			};
		}
		i.duration = Math.abs(S) * 1e3 * rho / Math.SQRT2;
		return i;
	}
	zoom.rho = function(_) {
		var _1 = Math.max(.001, +_), _2 = _1 * _1;
		return zoomRho(_1, _2, _2 * _2);
	};
	return zoom;
})(Math.SQRT2, 2, 4);
function cubehelix(hue) {
	return (function cubehelixGamma(y) {
		y = +y;
		function cubehelix(start, end) {
			var h = hue((start = cubehelix$1(start)).h, (end = cubehelix$1(end)).h), s = nogamma(start.s, end.s), l = nogamma(start.l, end.l), opacity = nogamma(start.opacity, end.opacity);
			return function(t) {
				start.h = h(t);
				start.s = s(t);
				start.l = l(Math.pow(t, y));
				start.opacity = opacity(t);
				return start + "";
			};
		}
		cubehelix.gamma = cubehelixGamma;
		return cubehelix;
	})(1);
}
cubehelix(hue$1);
cubehelix(nogamma);
function quantize(interpolator, n) {
	var samples = new Array(n);
	for (var i = 0; i < n; ++i) samples[i] = interpolator(i / (n - 1));
	return samples;
}
// node_modules/.pnpm/d3-format@3.1.3/node_modules/d3-format/dist/d3-format.mjs
function formatDecimal(x) {
	return Math.abs(x = Math.round(x)) >= 1e21 ? x.toLocaleString("en").replace(/,/g, "") : x.toString(10);
}
function formatDecimalParts(x, p) {
	if (!isFinite(x) || x === 0) return null;
	var i = (x = p ? x.toExponential(p - 1) : x.toExponential()).indexOf("e"), coefficient = x.slice(0, i);
	return [coefficient.length > 1 ? coefficient[0] + coefficient.slice(2) : coefficient, +x.slice(i + 1)];
}
function exponent(x) {
	return x = formatDecimalParts(Math.abs(x)), x ? x[1] : NaN;
}
function formatGroup(grouping, thousands) {
	return function(value, width) {
		var i = value.length, t = [], j = 0, g = grouping[0], length = 0;
		while (i > 0 && g > 0) {
			if (length + g + 1 > width) g = Math.max(1, width - length);
			t.push(value.substring(i -= g, i + g));
			if ((length += g + 1) > width) break;
			g = grouping[j = (j + 1) % grouping.length];
		}
		return t.reverse().join(thousands);
	};
}
function formatNumerals(numerals) {
	return function(value) {
		return value.replace(/[0-9]/g, function(i) {
			return numerals[+i];
		});
	};
}
var re = /^(?:(.)?([<>=^]))?([+\-( ])?([$#])?(0)?(\d+)?(,)?(\.\d+)?(~)?([a-z%])?$/i;
function formatSpecifier(specifier) {
	if (!(match = re.exec(specifier))) throw new Error("invalid format: " + specifier);
	var match;
	return new FormatSpecifier({
		fill: match[1],
		align: match[2],
		sign: match[3],
		symbol: match[4],
		zero: match[5],
		width: match[6],
		comma: match[7],
		precision: match[8] && match[8].slice(1),
		trim: match[9],
		type: match[10]
	});
}
formatSpecifier.prototype = FormatSpecifier.prototype;
function FormatSpecifier(specifier) {
	this.fill = specifier.fill === void 0 ? " " : specifier.fill + "";
	this.align = specifier.align === void 0 ? ">" : specifier.align + "";
	this.sign = specifier.sign === void 0 ? "-" : specifier.sign + "";
	this.symbol = specifier.symbol === void 0 ? "" : specifier.symbol + "";
	this.zero = !!specifier.zero;
	this.width = specifier.width === void 0 ? void 0 : +specifier.width;
	this.comma = !!specifier.comma;
	this.precision = specifier.precision === void 0 ? void 0 : +specifier.precision;
	this.trim = !!specifier.trim;
	this.type = specifier.type === void 0 ? "" : specifier.type + "";
}
FormatSpecifier.prototype.toString = function() {
	return this.fill + this.align + this.sign + this.symbol + (this.zero ? "0" : "") + (this.width === void 0 ? "" : Math.max(1, this.width | 0)) + (this.comma ? "," : "") + (this.precision === void 0 ? "" : "." + Math.max(0, this.precision | 0)) + (this.trim ? "~" : "") + this.type;
};
function formatTrim(s) {
	out: for (var n = s.length, i = 1, i0 = -1, i1; i < n; ++i) switch (s[i]) {
		case ".":
			i0 = i1 = i;
			break;
		case "0":
			if (i0 === 0) i0 = i;
			i1 = i;
			break;
		default:
			if (!+s[i]) break out;
			if (i0 > 0) i0 = 0;
	}
	return i0 > 0 ? s.slice(0, i0) + s.slice(i1 + 1) : s;
}
var prefixExponent;
function formatPrefixAuto(x, p) {
	var d = formatDecimalParts(x, p);
	if (!d) return prefixExponent = void 0, x.toPrecision(p);
	var coefficient = d[0], exponent = d[1], i = exponent - (prefixExponent = Math.max(-8, Math.min(8, Math.floor(exponent / 3))) * 3) + 1, n = coefficient.length;
	return i === n ? coefficient : i > n ? coefficient + new Array(i - n + 1).join("0") : i > 0 ? coefficient.slice(0, i) + "." + coefficient.slice(i) : "0." + new Array(1 - i).join("0") + formatDecimalParts(x, Math.max(0, p + i - 1))[0];
}
function formatRounded(x, p) {
	var d = formatDecimalParts(x, p);
	if (!d) return x + "";
	var coefficient = d[0], exponent = d[1];
	return exponent < 0 ? "0." + new Array(-exponent).join("0") + coefficient : coefficient.length > exponent + 1 ? coefficient.slice(0, exponent + 1) + "." + coefficient.slice(exponent + 1) : coefficient + new Array(exponent - coefficient.length + 2).join("0");
}
var formatTypes = {
	"%": (x, p) => (x * 100).toFixed(p),
	"b": (x) => Math.round(x).toString(2),
	"c": (x) => x + "",
	"d": formatDecimal,
	"e": (x, p) => x.toExponential(p),
	"f": (x, p) => x.toFixed(p),
	"g": (x, p) => x.toPrecision(p),
	"o": (x) => Math.round(x).toString(8),
	"p": (x, p) => formatRounded(x * 100, p),
	"r": formatRounded,
	"s": formatPrefixAuto,
	"X": (x) => Math.round(x).toString(16).toUpperCase(),
	"x": (x) => Math.round(x).toString(16)
};
function identity$2(x) {
	return x;
}
var map = Array.prototype.map;
var prefixes = [
	"y",
	"z",
	"a",
	"f",
	"p",
	"n",
	"µ",
	"m",
	"",
	"k",
	"M",
	"G",
	"T",
	"P",
	"E",
	"Z",
	"Y"
];
function formatLocale$1(locale) {
	var group = locale.grouping === void 0 || locale.thousands === void 0 ? identity$2 : formatGroup(map.call(locale.grouping, Number), locale.thousands + ""), currencyPrefix = locale.currency === void 0 ? "" : locale.currency[0] + "", currencySuffix = locale.currency === void 0 ? "" : locale.currency[1] + "", decimal = locale.decimal === void 0 ? "." : locale.decimal + "", numerals = locale.numerals === void 0 ? identity$2 : formatNumerals(map.call(locale.numerals, String)), percent = locale.percent === void 0 ? "%" : locale.percent + "", minus = locale.minus === void 0 ? "−" : locale.minus + "", nan = locale.nan === void 0 ? "NaN" : locale.nan + "";
	function newFormat(specifier, options) {
		specifier = formatSpecifier(specifier);
		var fill = specifier.fill, align = specifier.align, sign = specifier.sign, symbol = specifier.symbol, zero = specifier.zero, width = specifier.width, comma = specifier.comma, precision = specifier.precision, trim = specifier.trim, type = specifier.type;
		if (type === "n") comma = true, type = "g";
		else if (!formatTypes[type]) precision === void 0 && (precision = 12), trim = true, type = "g";
		if (zero || fill === "0" && align === "=") zero = true, fill = "0", align = "=";
		var prefix = (options && options.prefix !== void 0 ? options.prefix : "") + (symbol === "$" ? currencyPrefix : symbol === "#" && /[boxX]/.test(type) ? "0" + type.toLowerCase() : ""), suffix = (symbol === "$" ? currencySuffix : /[%p]/.test(type) ? percent : "") + (options && options.suffix !== void 0 ? options.suffix : "");
		var formatType = formatTypes[type], maybeSuffix = /[defgprs%]/.test(type);
		precision = precision === void 0 ? 6 : /[gprs]/.test(type) ? Math.max(1, Math.min(21, precision)) : Math.max(0, Math.min(20, precision));
		function format(value) {
			var valuePrefix = prefix, valueSuffix = suffix, i, n, c;
			if (type === "c") {
				valueSuffix = formatType(value) + valueSuffix;
				value = "";
			} else {
				value = +value;
				var valueNegative = value < 0 || 1 / value < 0;
				value = isNaN(value) ? nan : formatType(Math.abs(value), precision);
				if (trim) value = formatTrim(value);
				if (valueNegative && +value === 0 && sign !== "+") valueNegative = false;
				valuePrefix = (valueNegative ? sign === "(" ? sign : minus : sign === "-" || sign === "(" ? "" : sign) + valuePrefix;
				valueSuffix = (type === "s" && !isNaN(value) && prefixExponent !== void 0 ? prefixes[8 + prefixExponent / 3] : "") + valueSuffix + (valueNegative && sign === "(" ? ")" : "");
				if (maybeSuffix) {
					i = -1, n = value.length;
					while (++i < n) if (c = value.charCodeAt(i), 48 > c || c > 57) {
						valueSuffix = (c === 46 ? decimal + value.slice(i + 1) : value.slice(i)) + valueSuffix;
						value = value.slice(0, i);
						break;
					}
				}
			}
			if (comma && !zero) value = group(value, 1e400);
			var length = valuePrefix.length + value.length + valueSuffix.length, padding = length < width ? new Array(width - length + 1).join(fill) : "";
			if (comma && zero) value = group(padding + value, padding.length ? width - valueSuffix.length : 1e400), padding = "";
			switch (align) {
				case "<":
					value = valuePrefix + value + valueSuffix + padding;
					break;
				case "=":
					value = valuePrefix + padding + value + valueSuffix;
					break;
				case "^":
					value = padding.slice(0, length = padding.length >> 1) + valuePrefix + value + valueSuffix + padding.slice(length);
					break;
				default: value = padding + valuePrefix + value + valueSuffix;
			}
			return numerals(value);
		}
		format.toString = function() {
			return specifier + "";
		};
		return format;
	}
	function formatPrefix(specifier, value) {
		var e = Math.max(-8, Math.min(8, Math.floor(exponent(value) / 3))) * 3, k = Math.pow(10, -e), f = newFormat((specifier = formatSpecifier(specifier), specifier.type = "f", specifier), { suffix: prefixes[8 + e / 3] });
		return function(value) {
			return f(k * value);
		};
	}
	return {
		format: newFormat,
		formatPrefix
	};
}
var locale$1;
var format$1;
var formatPrefix;
defaultLocale$2({
	thousands: ",",
	grouping: [3],
	currency: ["$", ""]
});
function defaultLocale$2(definition) {
	locale$1 = formatLocale$1(definition);
	format$1 = locale$1.format;
	formatPrefix = locale$1.formatPrefix;
	return locale$1;
}
function precisionFixed(step) {
	return Math.max(0, -exponent(Math.abs(step)));
}
function precisionPrefix(step, value) {
	return Math.max(0, Math.max(-8, Math.min(8, Math.floor(exponent(value) / 3))) * 3 - exponent(Math.abs(step)));
}
function precisionRound(step, max) {
	step = Math.abs(step), max = Math.abs(max) - step;
	return Math.max(0, exponent(max) - exponent(step)) + 1;
}
// node_modules/.pnpm/d3-time@3.1.1/node_modules/d3-time/dist/d3-time.mjs
var t0 = /* @__PURE__ */ new Date();
var t1 = /* @__PURE__ */ new Date();
function timeInterval$1(floori, offseti, count, field) {
	function interval(date) {
		return floori(date = arguments.length === 0 ? /* @__PURE__ */ new Date() : /* @__PURE__ */ new Date(+date)), date;
	}
	interval.floor = (date) => {
		return floori(date = /* @__PURE__ */ new Date(+date)), date;
	};
	interval.ceil = (date) => {
		return floori(date = /* @__PURE__ */ new Date(date - 1)), offseti(date, 1), floori(date), date;
	};
	interval.round = (date) => {
		const d0 = interval(date), d1 = interval.ceil(date);
		return date - d0 < d1 - date ? d0 : d1;
	};
	interval.offset = (date, step) => {
		return offseti(date = /* @__PURE__ */ new Date(+date), step == null ? 1 : Math.floor(step)), date;
	};
	interval.range = (start, stop, step) => {
		const range = [];
		start = interval.ceil(start);
		step = step == null ? 1 : Math.floor(step);
		if (!(start < stop) || !(step > 0)) return range;
		let previous;
		do
			range.push(previous = /* @__PURE__ */ new Date(+start)), offseti(start, step), floori(start);
		while (previous < start && start < stop);
		return range;
	};
	interval.filter = (test) => {
		return timeInterval$1((date) => {
			if (date >= date) while (floori(date), !test(date)) date.setTime(date - 1);
		}, (date, step) => {
			if (date >= date) {
				if (step < 0) while (++step <= 0) while (offseti(date, -1), !test(date));
				else while (--step >= 0) while (offseti(date, 1), !test(date));
			}
		});
	};
	if (count) {
		interval.count = (start, end) => {
			t0.setTime(+start), t1.setTime(+end);
			floori(t0), floori(t1);
			return Math.floor(count(t0, t1));
		};
		interval.every = (step) => {
			step = Math.floor(step);
			return !isFinite(step) || !(step > 0) ? null : !(step > 1) ? interval : interval.filter(field ? (d) => field(d) % step === 0 : (d) => interval.count(0, d) % step === 0);
		};
	}
	return interval;
}
var millisecond = timeInterval$1(() => {}, (date, step) => {
	date.setTime(+date + step);
}, (start, end) => {
	return end - start;
});
millisecond.every = (k) => {
	k = Math.floor(k);
	if (!isFinite(k) || !(k > 0)) return null;
	if (!(k > 1)) return millisecond;
	return timeInterval$1((date) => {
		date.setTime(Math.floor(date / k) * k);
	}, (date, step) => {
		date.setTime(+date + step * k);
	}, (start, end) => {
		return (end - start) / k;
	});
};
millisecond.range;
var durationSecond = 1e3;
var durationMinute = durationSecond * 60;
var durationHour = durationMinute * 60;
var durationDay = durationHour * 24;
var durationWeek = durationDay * 7;
var durationMonth = durationDay * 30;
var durationYear = durationDay * 365;
var second = timeInterval$1((date) => {
	date.setTime(date - date.getMilliseconds());
}, (date, step) => {
	date.setTime(+date + step * durationSecond);
}, (start, end) => {
	return (end - start) / durationSecond;
}, (date) => {
	return date.getUTCSeconds();
});
second.range;
var timeMinute = timeInterval$1((date) => {
	date.setTime(date - date.getMilliseconds() - date.getSeconds() * durationSecond);
}, (date, step) => {
	date.setTime(+date + step * durationMinute);
}, (start, end) => {
	return (end - start) / durationMinute;
}, (date) => {
	return date.getMinutes();
});
timeMinute.range;
var utcMinute = timeInterval$1((date) => {
	date.setUTCSeconds(0, 0);
}, (date, step) => {
	date.setTime(+date + step * durationMinute);
}, (start, end) => {
	return (end - start) / durationMinute;
}, (date) => {
	return date.getUTCMinutes();
});
utcMinute.range;
var timeHour = timeInterval$1((date) => {
	date.setTime(date - date.getMilliseconds() - date.getSeconds() * durationSecond - date.getMinutes() * durationMinute);
}, (date, step) => {
	date.setTime(+date + step * durationHour);
}, (start, end) => {
	return (end - start) / durationHour;
}, (date) => {
	return date.getHours();
});
timeHour.range;
var utcHour = timeInterval$1((date) => {
	date.setUTCMinutes(0, 0, 0);
}, (date, step) => {
	date.setTime(+date + step * durationHour);
}, (start, end) => {
	return (end - start) / durationHour;
}, (date) => {
	return date.getUTCHours();
});
utcHour.range;
var timeDay = timeInterval$1((date) => date.setHours(0, 0, 0, 0), (date, step) => date.setDate(date.getDate() + step), (start, end) => (end - start - (end.getTimezoneOffset() - start.getTimezoneOffset()) * durationMinute) / durationDay, (date) => date.getDate() - 1);
timeDay.range;
var utcDay = timeInterval$1((date) => {
	date.setUTCHours(0, 0, 0, 0);
}, (date, step) => {
	date.setUTCDate(date.getUTCDate() + step);
}, (start, end) => {
	return (end - start) / durationDay;
}, (date) => {
	return date.getUTCDate() - 1;
});
utcDay.range;
var unixDay = timeInterval$1((date) => {
	date.setUTCHours(0, 0, 0, 0);
}, (date, step) => {
	date.setUTCDate(date.getUTCDate() + step);
}, (start, end) => {
	return (end - start) / durationDay;
}, (date) => {
	return Math.floor(date / durationDay);
});
unixDay.range;
function timeWeekday(i) {
	return timeInterval$1((date) => {
		date.setDate(date.getDate() - (date.getDay() + 7 - i) % 7);
		date.setHours(0, 0, 0, 0);
	}, (date, step) => {
		date.setDate(date.getDate() + step * 7);
	}, (start, end) => {
		return (end - start - (end.getTimezoneOffset() - start.getTimezoneOffset()) * durationMinute) / durationWeek;
	});
}
var timeSunday = timeWeekday(0);
var timeMonday = timeWeekday(1);
var timeTuesday = timeWeekday(2);
var timeWednesday = timeWeekday(3);
var timeThursday = timeWeekday(4);
var timeFriday = timeWeekday(5);
var timeSaturday = timeWeekday(6);
timeSunday.range;
timeMonday.range;
timeTuesday.range;
timeWednesday.range;
timeThursday.range;
timeFriday.range;
timeSaturday.range;
function utcWeekday(i) {
	return timeInterval$1((date) => {
		date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 7 - i) % 7);
		date.setUTCHours(0, 0, 0, 0);
	}, (date, step) => {
		date.setUTCDate(date.getUTCDate() + step * 7);
	}, (start, end) => {
		return (end - start) / durationWeek;
	});
}
var utcSunday = utcWeekday(0);
var utcMonday = utcWeekday(1);
var utcTuesday = utcWeekday(2);
var utcWednesday = utcWeekday(3);
var utcThursday = utcWeekday(4);
var utcFriday = utcWeekday(5);
var utcSaturday = utcWeekday(6);
utcSunday.range;
utcMonday.range;
utcTuesday.range;
utcWednesday.range;
utcThursday.range;
utcFriday.range;
utcSaturday.range;
var timeMonth = timeInterval$1((date) => {
	date.setDate(1);
	date.setHours(0, 0, 0, 0);
}, (date, step) => {
	date.setMonth(date.getMonth() + step);
}, (start, end) => {
	return end.getMonth() - start.getMonth() + (end.getFullYear() - start.getFullYear()) * 12;
}, (date) => {
	return date.getMonth();
});
timeMonth.range;
var utcMonth = timeInterval$1((date) => {
	date.setUTCDate(1);
	date.setUTCHours(0, 0, 0, 0);
}, (date, step) => {
	date.setUTCMonth(date.getUTCMonth() + step);
}, (start, end) => {
	return end.getUTCMonth() - start.getUTCMonth() + (end.getUTCFullYear() - start.getUTCFullYear()) * 12;
}, (date) => {
	return date.getUTCMonth();
});
utcMonth.range;
var timeYear = timeInterval$1((date) => {
	date.setMonth(0, 1);
	date.setHours(0, 0, 0, 0);
}, (date, step) => {
	date.setFullYear(date.getFullYear() + step);
}, (start, end) => {
	return end.getFullYear() - start.getFullYear();
}, (date) => {
	return date.getFullYear();
});
timeYear.every = (k) => {
	return !isFinite(k = Math.floor(k)) || !(k > 0) ? null : timeInterval$1((date) => {
		date.setFullYear(Math.floor(date.getFullYear() / k) * k);
		date.setMonth(0, 1);
		date.setHours(0, 0, 0, 0);
	}, (date, step) => {
		date.setFullYear(date.getFullYear() + step * k);
	});
};
timeYear.range;
var utcYear = timeInterval$1((date) => {
	date.setUTCMonth(0, 1);
	date.setUTCHours(0, 0, 0, 0);
}, (date, step) => {
	date.setUTCFullYear(date.getUTCFullYear() + step);
}, (start, end) => {
	return end.getUTCFullYear() - start.getUTCFullYear();
}, (date) => {
	return date.getUTCFullYear();
});
utcYear.every = (k) => {
	return !isFinite(k = Math.floor(k)) || !(k > 0) ? null : timeInterval$1((date) => {
		date.setUTCFullYear(Math.floor(date.getUTCFullYear() / k) * k);
		date.setUTCMonth(0, 1);
		date.setUTCHours(0, 0, 0, 0);
	}, (date, step) => {
		date.setUTCFullYear(date.getUTCFullYear() + step * k);
	});
};
utcYear.range;
function ticker(year, month, week, day, hour, minute) {
	const tickIntervals = [
		[
			second,
			1,
			durationSecond
		],
		[
			second,
			5,
			5 * durationSecond
		],
		[
			second,
			15,
			15 * durationSecond
		],
		[
			second,
			30,
			30 * durationSecond
		],
		[
			minute,
			1,
			durationMinute
		],
		[
			minute,
			5,
			5 * durationMinute
		],
		[
			minute,
			15,
			15 * durationMinute
		],
		[
			minute,
			30,
			30 * durationMinute
		],
		[
			hour,
			1,
			durationHour
		],
		[
			hour,
			3,
			3 * durationHour
		],
		[
			hour,
			6,
			6 * durationHour
		],
		[
			hour,
			12,
			12 * durationHour
		],
		[
			day,
			1,
			durationDay
		],
		[
			day,
			2,
			2 * durationDay
		],
		[
			week,
			1,
			durationWeek
		],
		[
			month,
			1,
			durationMonth
		],
		[
			month,
			3,
			3 * durationMonth
		],
		[
			year,
			1,
			durationYear
		]
	];
	function ticks(start, stop, count) {
		const reverse = stop < start;
		if (reverse) [start, stop] = [stop, start];
		const interval = count && typeof count.range === "function" ? count : tickInterval(start, stop, count);
		const ticks = interval ? interval.range(start, +stop + 1) : [];
		return reverse ? ticks.reverse() : ticks;
	}
	function tickInterval(start, stop, count) {
		const target = Math.abs(stop - start) / count;
		const i = bisector(([, , step]) => step).right(tickIntervals, target);
		if (i === tickIntervals.length) return year.every(tickStep(start / durationYear, stop / durationYear, count));
		if (i === 0) return millisecond.every(Math.max(tickStep(start, stop, count), 1));
		const [t, step] = tickIntervals[target / tickIntervals[i - 1][2] < tickIntervals[i][2] / target ? i - 1 : i];
		return t.every(step);
	}
	return [ticks, tickInterval];
}
var [utcTicks, utcTickInterval] = ticker(utcYear, utcMonth, utcSunday, unixDay, utcHour, utcMinute);
var [timeTicks, timeTickInterval] = ticker(timeYear, timeMonth, timeSunday, timeDay, timeHour, timeMinute);
// node_modules/.pnpm/d3-time-format@4.1.1/node_modules/d3-time-format/dist/d3-time-format.mjs
function localDate(d) {
	if (0 <= d.y && d.y < 100) {
		var date = new Date(-1, d.m, d.d, d.H, d.M, d.S, d.L);
		date.setFullYear(d.y);
		return date;
	}
	return new Date(d.y, d.m, d.d, d.H, d.M, d.S, d.L);
}
function utcDate(d) {
	if (0 <= d.y && d.y < 100) {
		var date = new Date(Date.UTC(-1, d.m, d.d, d.H, d.M, d.S, d.L));
		date.setUTCFullYear(d.y);
		return date;
	}
	return new Date(Date.UTC(d.y, d.m, d.d, d.H, d.M, d.S, d.L));
}
function newDate(y, m, d) {
	return {
		y,
		m,
		d,
		H: 0,
		M: 0,
		S: 0,
		L: 0
	};
}
function formatLocale(locale) {
	var locale_dateTime = locale.dateTime, locale_date = locale.date, locale_time = locale.time, locale_periods = locale.periods, locale_weekdays = locale.days, locale_shortWeekdays = locale.shortDays, locale_months = locale.months, locale_shortMonths = locale.shortMonths;
	var periodRe = formatRe(locale_periods), periodLookup = formatLookup(locale_periods), weekdayRe = formatRe(locale_weekdays), weekdayLookup = formatLookup(locale_weekdays), shortWeekdayRe = formatRe(locale_shortWeekdays), shortWeekdayLookup = formatLookup(locale_shortWeekdays), monthRe = formatRe(locale_months), monthLookup = formatLookup(locale_months), shortMonthRe = formatRe(locale_shortMonths), shortMonthLookup = formatLookup(locale_shortMonths);
	var formats = {
		"a": formatShortWeekday,
		"A": formatWeekday,
		"b": formatShortMonth,
		"B": formatMonth,
		"c": null,
		"d": formatDayOfMonth,
		"e": formatDayOfMonth,
		"f": formatMicroseconds,
		"g": formatYearISO,
		"G": formatFullYearISO,
		"H": formatHour24,
		"I": formatHour12,
		"j": formatDayOfYear,
		"L": formatMilliseconds,
		"m": formatMonthNumber,
		"M": formatMinutes,
		"p": formatPeriod,
		"q": formatQuarter,
		"Q": formatUnixTimestamp,
		"s": formatUnixTimestampSeconds,
		"S": formatSeconds,
		"u": formatWeekdayNumberMonday,
		"U": formatWeekNumberSunday,
		"V": formatWeekNumberISO,
		"w": formatWeekdayNumberSunday,
		"W": formatWeekNumberMonday,
		"x": null,
		"X": null,
		"y": formatYear,
		"Y": formatFullYear,
		"Z": formatZone,
		"%": formatLiteralPercent
	};
	var utcFormats = {
		"a": formatUTCShortWeekday,
		"A": formatUTCWeekday,
		"b": formatUTCShortMonth,
		"B": formatUTCMonth,
		"c": null,
		"d": formatUTCDayOfMonth,
		"e": formatUTCDayOfMonth,
		"f": formatUTCMicroseconds,
		"g": formatUTCYearISO,
		"G": formatUTCFullYearISO,
		"H": formatUTCHour24,
		"I": formatUTCHour12,
		"j": formatUTCDayOfYear,
		"L": formatUTCMilliseconds,
		"m": formatUTCMonthNumber,
		"M": formatUTCMinutes,
		"p": formatUTCPeriod,
		"q": formatUTCQuarter,
		"Q": formatUnixTimestamp,
		"s": formatUnixTimestampSeconds,
		"S": formatUTCSeconds,
		"u": formatUTCWeekdayNumberMonday,
		"U": formatUTCWeekNumberSunday,
		"V": formatUTCWeekNumberISO,
		"w": formatUTCWeekdayNumberSunday,
		"W": formatUTCWeekNumberMonday,
		"x": null,
		"X": null,
		"y": formatUTCYear,
		"Y": formatUTCFullYear,
		"Z": formatUTCZone,
		"%": formatLiteralPercent
	};
	var parses = {
		"a": parseShortWeekday,
		"A": parseWeekday,
		"b": parseShortMonth,
		"B": parseMonth,
		"c": parseLocaleDateTime,
		"d": parseDayOfMonth,
		"e": parseDayOfMonth,
		"f": parseMicroseconds,
		"g": parseYear,
		"G": parseFullYear,
		"H": parseHour24,
		"I": parseHour24,
		"j": parseDayOfYear,
		"L": parseMilliseconds,
		"m": parseMonthNumber,
		"M": parseMinutes,
		"p": parsePeriod,
		"q": parseQuarter,
		"Q": parseUnixTimestamp,
		"s": parseUnixTimestampSeconds,
		"S": parseSeconds,
		"u": parseWeekdayNumberMonday,
		"U": parseWeekNumberSunday,
		"V": parseWeekNumberISO,
		"w": parseWeekdayNumberSunday,
		"W": parseWeekNumberMonday,
		"x": parseLocaleDate,
		"X": parseLocaleTime,
		"y": parseYear,
		"Y": parseFullYear,
		"Z": parseZone,
		"%": parseLiteralPercent
	};
	formats.x = newFormat(locale_date, formats);
	formats.X = newFormat(locale_time, formats);
	formats.c = newFormat(locale_dateTime, formats);
	utcFormats.x = newFormat(locale_date, utcFormats);
	utcFormats.X = newFormat(locale_time, utcFormats);
	utcFormats.c = newFormat(locale_dateTime, utcFormats);
	function newFormat(specifier, formats) {
		return function(date) {
			var string = [], i = -1, j = 0, n = specifier.length, c, pad, format;
			if (!(date instanceof Date)) date = /* @__PURE__ */ new Date(+date);
			while (++i < n) if (specifier.charCodeAt(i) === 37) {
				string.push(specifier.slice(j, i));
				if ((pad = pads[c = specifier.charAt(++i)]) != null) c = specifier.charAt(++i);
				else pad = c === "e" ? " " : "0";
				if (format = formats[c]) c = format(date, pad);
				string.push(c);
				j = i + 1;
			}
			string.push(specifier.slice(j, i));
			return string.join("");
		};
	}
	function newParse(specifier, Z) {
		return function(string) {
			var d = newDate(1900, void 0, 1), i = parseSpecifier(d, specifier, string += "", 0), week, day;
			if (i != string.length) return null;
			if ("Q" in d) return new Date(d.Q);
			if ("s" in d) return new Date(d.s * 1e3 + ("L" in d ? d.L : 0));
			if (Z && !("Z" in d)) d.Z = 0;
			if ("p" in d) d.H = d.H % 12 + d.p * 12;
			if (d.m === void 0) d.m = "q" in d ? d.q : 0;
			if ("V" in d) {
				if (d.V < 1 || d.V > 53) return null;
				if (!("w" in d)) d.w = 1;
				if ("Z" in d) {
					week = utcDate(newDate(d.y, 0, 1)), day = week.getUTCDay();
					week = day > 4 || day === 0 ? utcMonday.ceil(week) : utcMonday(week);
					week = utcDay.offset(week, (d.V - 1) * 7);
					d.y = week.getUTCFullYear();
					d.m = week.getUTCMonth();
					d.d = week.getUTCDate() + (d.w + 6) % 7;
				} else {
					week = localDate(newDate(d.y, 0, 1)), day = week.getDay();
					week = day > 4 || day === 0 ? timeMonday.ceil(week) : timeMonday(week);
					week = timeDay.offset(week, (d.V - 1) * 7);
					d.y = week.getFullYear();
					d.m = week.getMonth();
					d.d = week.getDate() + (d.w + 6) % 7;
				}
			} else if ("W" in d || "U" in d) {
				if (!("w" in d)) d.w = "u" in d ? d.u % 7 : "W" in d ? 1 : 0;
				day = "Z" in d ? utcDate(newDate(d.y, 0, 1)).getUTCDay() : localDate(newDate(d.y, 0, 1)).getDay();
				d.m = 0;
				d.d = "W" in d ? (d.w + 6) % 7 + d.W * 7 - (day + 5) % 7 : d.w + d.U * 7 - (day + 6) % 7;
			}
			if ("Z" in d) {
				d.H += d.Z / 100 | 0;
				d.M += d.Z % 100;
				return utcDate(d);
			}
			return localDate(d);
		};
	}
	function parseSpecifier(d, specifier, string, j) {
		var i = 0, n = specifier.length, m = string.length, c, parse;
		while (i < n) {
			if (j >= m) return -1;
			c = specifier.charCodeAt(i++);
			if (c === 37) {
				c = specifier.charAt(i++);
				parse = parses[c in pads ? specifier.charAt(i++) : c];
				if (!parse || (j = parse(d, string, j)) < 0) return -1;
			} else if (c != string.charCodeAt(j++)) return -1;
		}
		return j;
	}
	function parsePeriod(d, string, i) {
		var n = periodRe.exec(string.slice(i));
		return n ? (d.p = periodLookup.get(n[0].toLowerCase()), i + n[0].length) : -1;
	}
	function parseShortWeekday(d, string, i) {
		var n = shortWeekdayRe.exec(string.slice(i));
		return n ? (d.w = shortWeekdayLookup.get(n[0].toLowerCase()), i + n[0].length) : -1;
	}
	function parseWeekday(d, string, i) {
		var n = weekdayRe.exec(string.slice(i));
		return n ? (d.w = weekdayLookup.get(n[0].toLowerCase()), i + n[0].length) : -1;
	}
	function parseShortMonth(d, string, i) {
		var n = shortMonthRe.exec(string.slice(i));
		return n ? (d.m = shortMonthLookup.get(n[0].toLowerCase()), i + n[0].length) : -1;
	}
	function parseMonth(d, string, i) {
		var n = monthRe.exec(string.slice(i));
		return n ? (d.m = monthLookup.get(n[0].toLowerCase()), i + n[0].length) : -1;
	}
	function parseLocaleDateTime(d, string, i) {
		return parseSpecifier(d, locale_dateTime, string, i);
	}
	function parseLocaleDate(d, string, i) {
		return parseSpecifier(d, locale_date, string, i);
	}
	function parseLocaleTime(d, string, i) {
		return parseSpecifier(d, locale_time, string, i);
	}
	function formatShortWeekday(d) {
		return locale_shortWeekdays[d.getDay()];
	}
	function formatWeekday(d) {
		return locale_weekdays[d.getDay()];
	}
	function formatShortMonth(d) {
		return locale_shortMonths[d.getMonth()];
	}
	function formatMonth(d) {
		return locale_months[d.getMonth()];
	}
	function formatPeriod(d) {
		return locale_periods[+(d.getHours() >= 12)];
	}
	function formatQuarter(d) {
		return 1 + ~~(d.getMonth() / 3);
	}
	function formatUTCShortWeekday(d) {
		return locale_shortWeekdays[d.getUTCDay()];
	}
	function formatUTCWeekday(d) {
		return locale_weekdays[d.getUTCDay()];
	}
	function formatUTCShortMonth(d) {
		return locale_shortMonths[d.getUTCMonth()];
	}
	function formatUTCMonth(d) {
		return locale_months[d.getUTCMonth()];
	}
	function formatUTCPeriod(d) {
		return locale_periods[+(d.getUTCHours() >= 12)];
	}
	function formatUTCQuarter(d) {
		return 1 + ~~(d.getUTCMonth() / 3);
	}
	return {
		format: function(specifier) {
			var f = newFormat(specifier += "", formats);
			f.toString = function() {
				return specifier;
			};
			return f;
		},
		parse: function(specifier) {
			var p = newParse(specifier += "", false);
			p.toString = function() {
				return specifier;
			};
			return p;
		},
		utcFormat: function(specifier) {
			var f = newFormat(specifier += "", utcFormats);
			f.toString = function() {
				return specifier;
			};
			return f;
		},
		utcParse: function(specifier) {
			var p = newParse(specifier += "", true);
			p.toString = function() {
				return specifier;
			};
			return p;
		}
	};
}
var pads = {
	"-": "",
	"_": " ",
	"0": "0"
};
var numberRe = /^\s*\d+/;
var percentRe = /^%/;
var requoteRe = /[\\^$*+?|[\]().{}]/g;
function pad(value, fill, width) {
	var sign = value < 0 ? "-" : "", string = (sign ? -value : value) + "", length = string.length;
	return sign + (length < width ? new Array(width - length + 1).join(fill) + string : string);
}
function requote(s) {
	return s.replace(requoteRe, "\\$&");
}
function formatRe(names) {
	return new RegExp("^(?:" + names.map(requote).join("|") + ")", "i");
}
function formatLookup(names) {
	return new Map(names.map((name, i) => [name.toLowerCase(), i]));
}
function parseWeekdayNumberSunday(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 1));
	return n ? (d.w = +n[0], i + n[0].length) : -1;
}
function parseWeekdayNumberMonday(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 1));
	return n ? (d.u = +n[0], i + n[0].length) : -1;
}
function parseWeekNumberSunday(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.U = +n[0], i + n[0].length) : -1;
}
function parseWeekNumberISO(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.V = +n[0], i + n[0].length) : -1;
}
function parseWeekNumberMonday(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.W = +n[0], i + n[0].length) : -1;
}
function parseFullYear(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 4));
	return n ? (d.y = +n[0], i + n[0].length) : -1;
}
function parseYear(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.y = +n[0] + (+n[0] > 68 ? 1900 : 2e3), i + n[0].length) : -1;
}
function parseZone(d, string, i) {
	var n = /^(Z)|([+-]\d\d)(?::?(\d\d))?/.exec(string.slice(i, i + 6));
	return n ? (d.Z = n[1] ? 0 : -(n[2] + (n[3] || "00")), i + n[0].length) : -1;
}
function parseQuarter(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 1));
	return n ? (d.q = n[0] * 3 - 3, i + n[0].length) : -1;
}
function parseMonthNumber(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.m = n[0] - 1, i + n[0].length) : -1;
}
function parseDayOfMonth(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.d = +n[0], i + n[0].length) : -1;
}
function parseDayOfYear(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 3));
	return n ? (d.m = 0, d.d = +n[0], i + n[0].length) : -1;
}
function parseHour24(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.H = +n[0], i + n[0].length) : -1;
}
function parseMinutes(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.M = +n[0], i + n[0].length) : -1;
}
function parseSeconds(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 2));
	return n ? (d.S = +n[0], i + n[0].length) : -1;
}
function parseMilliseconds(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 3));
	return n ? (d.L = +n[0], i + n[0].length) : -1;
}
function parseMicroseconds(d, string, i) {
	var n = numberRe.exec(string.slice(i, i + 6));
	return n ? (d.L = Math.floor(n[0] / 1e3), i + n[0].length) : -1;
}
function parseLiteralPercent(d, string, i) {
	var n = percentRe.exec(string.slice(i, i + 1));
	return n ? i + n[0].length : -1;
}
function parseUnixTimestamp(d, string, i) {
	var n = numberRe.exec(string.slice(i));
	return n ? (d.Q = +n[0], i + n[0].length) : -1;
}
function parseUnixTimestampSeconds(d, string, i) {
	var n = numberRe.exec(string.slice(i));
	return n ? (d.s = +n[0], i + n[0].length) : -1;
}
function formatDayOfMonth(d, p) {
	return pad(d.getDate(), p, 2);
}
function formatHour24(d, p) {
	return pad(d.getHours(), p, 2);
}
function formatHour12(d, p) {
	return pad(d.getHours() % 12 || 12, p, 2);
}
function formatDayOfYear(d, p) {
	return pad(1 + timeDay.count(timeYear(d), d), p, 3);
}
function formatMilliseconds(d, p) {
	return pad(d.getMilliseconds(), p, 3);
}
function formatMicroseconds(d, p) {
	return formatMilliseconds(d, p) + "000";
}
function formatMonthNumber(d, p) {
	return pad(d.getMonth() + 1, p, 2);
}
function formatMinutes(d, p) {
	return pad(d.getMinutes(), p, 2);
}
function formatSeconds(d, p) {
	return pad(d.getSeconds(), p, 2);
}
function formatWeekdayNumberMonday(d) {
	var day = d.getDay();
	return day === 0 ? 7 : day;
}
function formatWeekNumberSunday(d, p) {
	return pad(timeSunday.count(timeYear(d) - 1, d), p, 2);
}
function dISO(d) {
	var day = d.getDay();
	return day >= 4 || day === 0 ? timeThursday(d) : timeThursday.ceil(d);
}
function formatWeekNumberISO(d, p) {
	d = dISO(d);
	return pad(timeThursday.count(timeYear(d), d) + (timeYear(d).getDay() === 4), p, 2);
}
function formatWeekdayNumberSunday(d) {
	return d.getDay();
}
function formatWeekNumberMonday(d, p) {
	return pad(timeMonday.count(timeYear(d) - 1, d), p, 2);
}
function formatYear(d, p) {
	return pad(d.getFullYear() % 100, p, 2);
}
function formatYearISO(d, p) {
	d = dISO(d);
	return pad(d.getFullYear() % 100, p, 2);
}
function formatFullYear(d, p) {
	return pad(d.getFullYear() % 1e4, p, 4);
}
function formatFullYearISO(d, p) {
	var day = d.getDay();
	d = day >= 4 || day === 0 ? timeThursday(d) : timeThursday.ceil(d);
	return pad(d.getFullYear() % 1e4, p, 4);
}
function formatZone(d) {
	var z = d.getTimezoneOffset();
	return (z > 0 ? "-" : (z *= -1, "+")) + pad(z / 60 | 0, "0", 2) + pad(z % 60, "0", 2);
}
function formatUTCDayOfMonth(d, p) {
	return pad(d.getUTCDate(), p, 2);
}
function formatUTCHour24(d, p) {
	return pad(d.getUTCHours(), p, 2);
}
function formatUTCHour12(d, p) {
	return pad(d.getUTCHours() % 12 || 12, p, 2);
}
function formatUTCDayOfYear(d, p) {
	return pad(1 + utcDay.count(utcYear(d), d), p, 3);
}
function formatUTCMilliseconds(d, p) {
	return pad(d.getUTCMilliseconds(), p, 3);
}
function formatUTCMicroseconds(d, p) {
	return formatUTCMilliseconds(d, p) + "000";
}
function formatUTCMonthNumber(d, p) {
	return pad(d.getUTCMonth() + 1, p, 2);
}
function formatUTCMinutes(d, p) {
	return pad(d.getUTCMinutes(), p, 2);
}
function formatUTCSeconds(d, p) {
	return pad(d.getUTCSeconds(), p, 2);
}
function formatUTCWeekdayNumberMonday(d) {
	var dow = d.getUTCDay();
	return dow === 0 ? 7 : dow;
}
function formatUTCWeekNumberSunday(d, p) {
	return pad(utcSunday.count(utcYear(d) - 1, d), p, 2);
}
function UTCdISO(d) {
	var day = d.getUTCDay();
	return day >= 4 || day === 0 ? utcThursday(d) : utcThursday.ceil(d);
}
function formatUTCWeekNumberISO(d, p) {
	d = UTCdISO(d);
	return pad(utcThursday.count(utcYear(d), d) + (utcYear(d).getUTCDay() === 4), p, 2);
}
function formatUTCWeekdayNumberSunday(d) {
	return d.getUTCDay();
}
function formatUTCWeekNumberMonday(d, p) {
	return pad(utcMonday.count(utcYear(d) - 1, d), p, 2);
}
function formatUTCYear(d, p) {
	return pad(d.getUTCFullYear() % 100, p, 2);
}
function formatUTCYearISO(d, p) {
	d = UTCdISO(d);
	return pad(d.getUTCFullYear() % 100, p, 2);
}
function formatUTCFullYear(d, p) {
	return pad(d.getUTCFullYear() % 1e4, p, 4);
}
function formatUTCFullYearISO(d, p) {
	var day = d.getUTCDay();
	d = day >= 4 || day === 0 ? utcThursday(d) : utcThursday.ceil(d);
	return pad(d.getUTCFullYear() % 1e4, p, 4);
}
function formatUTCZone() {
	return "+0000";
}
function formatLiteralPercent() {
	return "%";
}
function formatUnixTimestamp(d) {
	return +d;
}
function formatUnixTimestampSeconds(d) {
	return Math.floor(+d / 1e3);
}
var locale;
var timeFormat;
var timeParse;
var utcFormat;
var utcParse;
defaultLocale$1({
	dateTime: "%x, %X",
	date: "%-m/%-d/%Y",
	time: "%-I:%M:%S %p",
	periods: ["AM", "PM"],
	days: [
		"Sunday",
		"Monday",
		"Tuesday",
		"Wednesday",
		"Thursday",
		"Friday",
		"Saturday"
	],
	shortDays: [
		"Sun",
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri",
		"Sat"
	],
	months: [
		"January",
		"February",
		"March",
		"April",
		"May",
		"June",
		"July",
		"August",
		"September",
		"October",
		"November",
		"December"
	],
	shortMonths: [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec"
	]
});
function defaultLocale$1(definition) {
	locale = formatLocale(definition);
	timeFormat = locale.format;
	timeParse = locale.parse;
	utcFormat = locale.utcFormat;
	utcParse = locale.utcParse;
	return locale;
}
var isoSpecifier = "%Y-%m-%dT%H:%M:%S.%LZ";
Date.prototype.toISOString || utcFormat(isoSpecifier);
+/* @__PURE__ */ new Date("2000-01-01T00:00:00.000Z") || utcParse(isoSpecifier);
// node_modules/.pnpm/d3-scale@4.0.3/node_modules/d3-scale/dist/d3-scale.mjs
function initRange(domain, range) {
	switch (arguments.length) {
		case 0: break;
		case 1:
			this.range(domain);
			break;
		default: this.range(range).domain(domain);
	}
	return this;
}
var implicit = Symbol("implicit");
function ordinal() {
	var index = new InternMap(), domain = [], range = [], unknown = implicit;
	function scale(d) {
		let i = index.get(d);
		if (i === void 0) {
			if (unknown !== implicit) return unknown;
			index.set(d, i = domain.push(d) - 1);
		}
		return range[i % range.length];
	}
	scale.domain = function(_) {
		if (!arguments.length) return domain.slice();
		domain = [], index = new InternMap();
		for (const value of _) {
			if (index.has(value)) continue;
			index.set(value, domain.push(value) - 1);
		}
		return scale;
	};
	scale.range = function(_) {
		return arguments.length ? (range = Array.from(_), scale) : range.slice();
	};
	scale.unknown = function(_) {
		return arguments.length ? (unknown = _, scale) : unknown;
	};
	scale.copy = function() {
		return ordinal(domain, range).unknown(unknown);
	};
	initRange.apply(scale, arguments);
	return scale;
}
function band() {
	var scale = ordinal().unknown(void 0), domain = scale.domain, ordinalRange = scale.range, r0 = 0, r1 = 1, step, bandwidth, round = false, paddingInner = 0, paddingOuter = 0, align = .5;
	delete scale.unknown;
	function rescale() {
		var n = domain().length, reverse = r1 < r0, start = reverse ? r1 : r0, stop = reverse ? r0 : r1;
		step = (stop - start) / Math.max(1, n - paddingInner + paddingOuter * 2);
		if (round) step = Math.floor(step);
		start += (stop - start - step * (n - paddingInner)) * align;
		bandwidth = step * (1 - paddingInner);
		if (round) start = Math.round(start), bandwidth = Math.round(bandwidth);
		var values = range$1(n).map(function(i) {
			return start + step * i;
		});
		return ordinalRange(reverse ? values.reverse() : values);
	}
	scale.domain = function(_) {
		return arguments.length ? (domain(_), rescale()) : domain();
	};
	scale.range = function(_) {
		return arguments.length ? ([r0, r1] = _, r0 = +r0, r1 = +r1, rescale()) : [r0, r1];
	};
	scale.rangeRound = function(_) {
		return [r0, r1] = _, r0 = +r0, r1 = +r1, round = true, rescale();
	};
	scale.bandwidth = function() {
		return bandwidth;
	};
	scale.step = function() {
		return step;
	};
	scale.round = function(_) {
		return arguments.length ? (round = !!_, rescale()) : round;
	};
	scale.padding = function(_) {
		return arguments.length ? (paddingInner = Math.min(1, paddingOuter = +_), rescale()) : paddingInner;
	};
	scale.paddingInner = function(_) {
		return arguments.length ? (paddingInner = Math.min(1, _), rescale()) : paddingInner;
	};
	scale.paddingOuter = function(_) {
		return arguments.length ? (paddingOuter = +_, rescale()) : paddingOuter;
	};
	scale.align = function(_) {
		return arguments.length ? (align = Math.max(0, Math.min(1, _)), rescale()) : align;
	};
	scale.copy = function() {
		return band(domain(), [r0, r1]).round(round).paddingInner(paddingInner).paddingOuter(paddingOuter).align(align);
	};
	return initRange.apply(rescale(), arguments);
}
function constants(x) {
	return function() {
		return x;
	};
}
function number$1(x) {
	return +x;
}
var unit = [0, 1];
function identity$1$1(x) {
	return x;
}
function normalize(a, b) {
	return (b -= a = +a) ? function(x) {
		return (x - a) / b;
	} : constants(isNaN(b) ? NaN : .5);
}
function clamper(a, b) {
	var t;
	if (a > b) t = a, a = b, b = t;
	return function(x) {
		return Math.max(a, Math.min(b, x));
	};
}
function bimap(domain, range, interpolate) {
	var d0 = domain[0], d1 = domain[1], r0 = range[0], r1 = range[1];
	if (d1 < d0) d0 = normalize(d1, d0), r0 = interpolate(r1, r0);
	else d0 = normalize(d0, d1), r0 = interpolate(r0, r1);
	return function(x) {
		return r0(d0(x));
	};
}
function polymap(domain, range, interpolate) {
	var j = Math.min(domain.length, range.length) - 1, d = new Array(j), r = new Array(j), i = -1;
	if (domain[j] < domain[0]) {
		domain = domain.slice().reverse();
		range = range.slice().reverse();
	}
	while (++i < j) {
		d[i] = normalize(domain[i], domain[i + 1]);
		r[i] = interpolate(range[i], range[i + 1]);
	}
	return function(x) {
		var i = bisectRight(domain, x, 1, j) - 1;
		return r[i](d[i](x));
	};
}
function copy$1(source, target) {
	return target.domain(source.domain()).range(source.range()).interpolate(source.interpolate()).clamp(source.clamp()).unknown(source.unknown());
}
function transformer$2() {
	var domain = unit, range = unit, interpolate$1 = value, transform, untransform, unknown, clamp = identity$1$1, piecewise, output, input;
	function rescale() {
		var n = Math.min(domain.length, range.length);
		if (clamp !== identity$1$1) clamp = clamper(domain[0], domain[n - 1]);
		piecewise = n > 2 ? polymap : bimap;
		output = input = null;
		return scale;
	}
	function scale(x) {
		return x == null || isNaN(x = +x) ? unknown : (output || (output = piecewise(domain.map(transform), range, interpolate$1)))(transform(clamp(x)));
	}
	scale.invert = function(y) {
		return clamp(untransform((input || (input = piecewise(range, domain.map(transform), number$2)))(y)));
	};
	scale.domain = function(_) {
		return arguments.length ? (domain = Array.from(_, number$1), rescale()) : domain.slice();
	};
	scale.range = function(_) {
		return arguments.length ? (range = Array.from(_), rescale()) : range.slice();
	};
	scale.rangeRound = function(_) {
		return range = Array.from(_), interpolate$1 = round$1, rescale();
	};
	scale.clamp = function(_) {
		return arguments.length ? (clamp = _ ? true : identity$1$1, rescale()) : clamp !== identity$1$1;
	};
	scale.interpolate = function(_) {
		return arguments.length ? (interpolate$1 = _, rescale()) : interpolate$1;
	};
	scale.unknown = function(_) {
		return arguments.length ? (unknown = _, scale) : unknown;
	};
	return function(t, u) {
		transform = t, untransform = u;
		return rescale();
	};
}
function continuous() {
	return transformer$2()(identity$1$1, identity$1$1);
}
function tickFormat(start, stop, count, specifier) {
	var step = tickStep(start, stop, count), precision;
	specifier = formatSpecifier(specifier == null ? ",f" : specifier);
	switch (specifier.type) {
		case "s":
			var value = Math.max(Math.abs(start), Math.abs(stop));
			if (specifier.precision == null && !isNaN(precision = precisionPrefix(step, value))) specifier.precision = precision;
			return formatPrefix(specifier, value);
		case "":
		case "e":
		case "g":
		case "p":
		case "r":
			if (specifier.precision == null && !isNaN(precision = precisionRound(step, Math.max(Math.abs(start), Math.abs(stop))))) specifier.precision = precision - (specifier.type === "e");
			break;
		case "f":
		case "%": if (specifier.precision == null && !isNaN(precision = precisionFixed(step))) specifier.precision = precision - (specifier.type === "%") * 2;
	}
	return format$1(specifier);
}
function linearish(scale) {
	var domain = scale.domain;
	scale.ticks = function(count) {
		var d = domain();
		return ticks(d[0], d[d.length - 1], count == null ? 10 : count);
	};
	scale.tickFormat = function(count, specifier) {
		var d = domain();
		return tickFormat(d[0], d[d.length - 1], count == null ? 10 : count, specifier);
	};
	scale.nice = function(count) {
		if (count == null) count = 10;
		var d = domain();
		var i0 = 0;
		var i1 = d.length - 1;
		var start = d[i0];
		var stop = d[i1];
		var prestep;
		var step;
		var maxIter = 10;
		if (stop < start) {
			step = start, start = stop, stop = step;
			step = i0, i0 = i1, i1 = step;
		}
		while (maxIter-- > 0) {
			step = tickIncrement(start, stop, count);
			if (step === prestep) {
				d[i0] = start;
				d[i1] = stop;
				return domain(d);
			} else if (step > 0) {
				start = Math.floor(start / step) * step;
				stop = Math.ceil(stop / step) * step;
			} else if (step < 0) {
				start = Math.ceil(start * step) / step;
				stop = Math.floor(stop * step) / step;
			} else break;
			prestep = step;
		}
		return scale;
	};
	return scale;
}
function linear$1() {
	var scale = continuous();
	scale.copy = function() {
		return copy$1(scale, linear$1());
	};
	initRange.apply(scale, arguments);
	return linearish(scale);
}
function nice(domain, interval) {
	domain = domain.slice();
	var i0 = 0, i1 = domain.length - 1, x0 = domain[i0], x1 = domain[i1], t;
	if (x1 < x0) {
		t = i0, i0 = i1, i1 = t;
		t = x0, x0 = x1, x1 = t;
	}
	domain[i0] = interval.floor(x0);
	domain[i1] = interval.ceil(x1);
	return domain;
}
function transformPow(exponent) {
	return function(x) {
		return x < 0 ? -Math.pow(-x, exponent) : Math.pow(x, exponent);
	};
}
function transformSqrt(x) {
	return x < 0 ? -Math.sqrt(-x) : Math.sqrt(x);
}
function transformSquare(x) {
	return x < 0 ? -x * x : x * x;
}
function powish(transform) {
	var scale = transform(identity$1$1, identity$1$1), exponent = 1;
	function rescale() {
		return exponent === 1 ? transform(identity$1$1, identity$1$1) : exponent === .5 ? transform(transformSqrt, transformSquare) : transform(transformPow(exponent), transformPow(1 / exponent));
	}
	scale.exponent = function(_) {
		return arguments.length ? (exponent = +_, rescale()) : exponent;
	};
	return linearish(scale);
}
function pow$1() {
	var scale = powish(transformer$2());
	scale.copy = function() {
		return copy$1(scale, pow$1()).exponent(scale.exponent());
	};
	initRange.apply(scale, arguments);
	return scale;
}
function sqrt$1() {
	return pow$1.apply(null, arguments).exponent(.5);
}
function date(t) {
	return new Date(t);
}
function number(t) {
	return t instanceof Date ? +t : Math.round(t);
}
function calendar(ticks, tickInterval, year, month, week, day, hour, minute, second, format) {
	var scale = continuous(), invert = scale.invert, domain = scale.domain;
	var formatMillisecond = format(".%L"), formatSecond = format(":%S"), formatMinute = format("%I:%M"), formatHour = format("%I %p"), formatDay = format("%a %d"), formatWeek = format("%b %d"), formatMonth = format("%B"), formatYear = format("%Y");
	function tickFormat(date) {
		return (second(date) < date ? formatMillisecond : minute(date) < date ? formatSecond : hour(date) < date ? formatMinute : day(date) < date ? formatHour : month(date) < date ? week(date) < date ? formatDay : formatWeek : year(date) < date ? formatMonth : formatYear)(date);
	}
	scale.invert = function(y) {
		return new Date(Math.round(invert(y)));
	};
	scale.domain = function(_) {
		return arguments.length ? domain(Array.from(_, number)) : domain().map(date);
	};
	scale.ticks = function(interval) {
		var d = domain();
		return ticks(d[0], d[d.length - 1], interval == null ? 10 : interval);
	};
	scale.tickFormat = function(count, specifier) {
		return specifier == null ? tickFormat : format(specifier);
	};
	scale.nice = function(interval) {
		var d = domain();
		if (!interval || typeof interval.range !== "function") interval = tickInterval(d[0], d[d.length - 1], interval == null ? 10 : interval);
		return interval ? domain(nice(d, interval)) : scale;
	};
	scale.copy = function() {
		return copy$1(scale, calendar(ticks, tickInterval, year, month, week, day, hour, minute, second, format));
	};
	return scale;
}
function time() {
	return initRange.apply(calendar(timeTicks, timeTickInterval, timeYear, timeMonth, timeSunday, timeDay, timeHour, timeMinute, second, timeFormat).domain([new Date(2e3, 0, 1), new Date(2e3, 0, 2)]), arguments);
}
globalThis.Date;
var SvelteSet = globalThis.Set;
globalThis.Map;
globalThis.URL;
globalThis.URLSearchParams;
var MediaQuery = class {
	current;
	/**
	* @param {string} query
	* @param {boolean} [matches]
	*/
	constructor(query, matches = false) {
		this.current = matches;
	}
};
/**
* @param {any} _
*/
function createSubscriber(_) {
	return () => {};
}
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/internal/client/timing.js
/** @import { Raf } from '#client' */
var now = (0, () => Date.now());
/** @type {Raf} */
var raf = {
	tick: /** @param {any} _ */ (_) => {
		return noop$2(_);
	},
	now: () => now(),
	tasks: /* @__PURE__ */ new Set()
};
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/internal/client/loop.js
/** @import { TaskCallback, Task, TaskEntry } from '#client' */
/**
* @returns {void}
*/
function run_tasks() {
	const now = raf.now();
	raf.tasks.forEach((task) => {
		if (!task.c(now)) {
			raf.tasks.delete(task);
			task.f();
		}
	});
	if (raf.tasks.size !== 0) raf.tick(run_tasks);
}
/**
* Creates a new task that runs on each raf frame
* until it returns a falsy value or is aborted
* @param {TaskCallback} callback
* @returns {Task}
*/
function loop(callback) {
	/** @type {TaskEntry} */
	let task;
	if (raf.tasks.size === 0) raf.tick(run_tasks);
	return {
		promise: new Promise((fulfill) => {
			raf.tasks.add(task = {
				c: callback,
				f: fulfill
			});
		}),
		abort() {
			raf.tasks.delete(task);
		}
	};
}
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/motion/utils.js
/**
* @param {any} obj
* @returns {obj is Date}
*/
function is_date(obj) {
	return Object.prototype.toString.call(obj) === "[object Date]";
}
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/motion/spring.js
/**
* @template T
* @param {TickContext} ctx
* @param {T} last_value
* @param {T} current_value
* @param {T} target_value
* @returns {T}
*/
function tick_spring(ctx, last_value, current_value, target_value) {
	if (typeof current_value === "number" || is_date(current_value)) {
		const delta = target_value - current_value;
		const velocity = (current_value - last_value) / (ctx.dt || 1 / 60);
		const d = (velocity + (ctx.opts.stiffness * delta - ctx.opts.damping * velocity) * ctx.inv_mass) * ctx.dt;
		if (Math.abs(d) < ctx.opts.precision && Math.abs(delta) < ctx.opts.precision) return target_value;
		else {
			ctx.settled = false;
			return is_date(current_value) ? new Date(current_value.getTime() + d) : current_value + d;
		}
	} else if (Array.isArray(current_value)) return current_value.map((_, i) => tick_spring(ctx, last_value[i], current_value[i], target_value[i]));
	else if (typeof current_value === "object") {
		const next_value = {};
		for (const k in current_value) next_value[k] = tick_spring(ctx, last_value[k], current_value[k], target_value[k]);
		return next_value;
	} else throw new Error(`Cannot spring ${typeof current_value} values`);
}
/**
* A wrapper for a value that behaves in a spring-like fashion. Changes to `spring.target` will cause `spring.current` to
* move towards it over time, taking account of the `spring.stiffness` and `spring.damping` parameters.
*
* ```svelte
* <script>
* 	import { Spring } from 'svelte/motion';
*
* 	const spring = new Spring(0);
* <\/script>
*
* <input type="range" bind:value={spring.target} />
* <input type="range" value={spring.current} disabled />
* ```
* @template T
* @since 5.8.0
*/
var Spring = class Spring {
	#stiffness = /* @__PURE__ */ state(.15);
	#damping = /* @__PURE__ */ state(.8);
	#precision = /* @__PURE__ */ state(.01);
	#current;
	#target;
	#last_value = void 0;
	#last_time = 0;
	#inverse_mass = 1;
	#momentum = 0;
	/** @type {import('../internal/client/types').Task | null} */
	#task = null;
	/** @type {ReturnType<typeof deferred> | null} */
	#deferred = null;
	/**
	* @param {T} value
	* @param {SpringOptions} [options]
	*/
	constructor(value, options = {}) {
		this.#current = /* @__PURE__ */ state(value);
		this.#target = /* @__PURE__ */ state(value);
		if (typeof options.stiffness === "number") this.#stiffness.v = clamp(options.stiffness, 0, 1);
		if (typeof options.damping === "number") this.#damping.v = clamp(options.damping, 0, 1);
		if (typeof options.precision === "number") this.#precision.v = options.precision;
	}
	/**
	* Create a spring whose value is bound to the return value of `fn`. This must be called
	* inside an effect root (for example, during component initialisation).
	*
	* ```svelte
	* <script>
	* 	import { Spring } from 'svelte/motion';
	*
	* 	let { number } = $props();
	*
	* 	const spring = Spring.of(() => number);
	* <\/script>
	* ```
	* @template U
	* @param {() => U} fn
	* @param {SpringOptions} [options]
	*/
	static of(fn, options) {
		const spring = new Spring(fn(), options);
		render_effect(() => {
			spring.set(fn());
		});
		return spring;
	}
	/** @param {T} value */
	#update(value) {
		set(this.#target, value);
		this.#current.v ??= value;
		this.#last_value ??= this.#current.v;
		if (!this.#task) {
			this.#last_time = raf.now();
			this.#task ??= loop((now) => {
				var inv_mass_recovery_rate = 1e3 / (this.#momentum * 60);
				this.#inverse_mass = Math.min(this.#inverse_mass + inv_mass_recovery_rate, 1);
				const elapsed = Math.min(now - this.#last_time, 1e3 / 30);
				/** @type {import('./private').TickContext} */
				const ctx = {
					inv_mass: this.#inverse_mass,
					opts: {
						stiffness: this.#stiffness.v,
						damping: this.#damping.v,
						precision: this.#precision.v
					},
					settled: true,
					dt: elapsed * 60 / 1e3
				};
				var next = tick_spring(ctx, this.#last_value, this.#current.v, this.#target.v);
				this.#last_value = this.#current.v;
				this.#last_time = now;
				set(this.#current, next);
				if (ctx.settled) this.#task = null;
				return !ctx.settled;
			});
		}
		return this.#task.promise;
	}
	/**
	* Sets `spring.target` to `value` and returns a `Promise` that resolves if and when `spring.current` catches up to it.
	*
	* If `options.instant` is `true`, `spring.current` immediately matches `spring.target`.
	*
	* If `options.preserveMomentum` is provided, the spring will continue on its current trajectory for
	* the specified number of milliseconds. This is useful for things like 'fling' gestures.
	*
	* @param {T} value
	* @param {SpringUpdateOptions} [options]
	*/
	set(value, options) {
		this.#deferred?.reject(/* @__PURE__ */ new Error("Aborted"));
		if (options?.instant || this.#current.v === void 0) {
			this.#task?.abort();
			this.#task = null;
			set(this.#current, set(this.#target, value));
			this.#last_value = value;
			return Promise.resolve();
		}
		if (options?.preserveMomentum) {
			this.#inverse_mass = 0;
			this.#momentum = options.preserveMomentum;
		}
		var d = this.#deferred = deferred();
		d.promise.catch(noop$2);
		this.#update(value).then(() => {
			if (d !== this.#deferred) return;
			d.resolve(void 0);
		});
		return d.promise;
	}
	get current() {
		return get$1(this.#current);
	}
	get damping() {
		return get$1(this.#damping);
	}
	set damping(v) {
		set(this.#damping, clamp(v, 0, 1));
	}
	get precision() {
		return get$1(this.#precision);
	}
	set precision(v) {
		set(this.#precision, v);
	}
	get stiffness() {
		return get$1(this.#stiffness);
	}
	set stiffness(v) {
		set(this.#stiffness, clamp(v, 0, 1));
	}
	get target() {
		return get$1(this.#target);
	}
	set target(v) {
		this.set(v);
	}
};
/**
* @param {number} n
* @param {number} min
* @param {number} max
*/
function clamp(n, min, max) {
	return Math.max(min, Math.min(max, n));
}
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/easing/index.js
/**
* Returns value as is.
*
* @param {number} t
* @returns {number}
*/
function linear(t) {
	return t;
}
/**
* Cubic scaling, accelerate on start, decelerate towards end.
*
* @param {number} t
* @returns {number}
*/
function cubicInOut(t) {
	return t < .5 ? 4 * t * t * t : .5 * Math.pow(2 * t - 2, 3) + 1;
}
/**
* Cubic scaling, accelerate on start
*
* @param {number} t
* @returns {number}
*/
function cubicIn(t) {
	return t * t * t;
}
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/internal/client/dom/elements/events.js
/**
* Used on elements, as a map of event type -> event handler,
* and on events themselves to track which element handled an event
*/
var event_symbol = Symbol("events");
var propagation_stopped_at = Symbol("propagation stopped at");
/**
* @param {string} event_name
* @param {EventTarget} dom
* @param {EventListener} [handler]
* @param {AddEventListenerOptions} [options]
*/
function create_event(event_name, dom, handler, options = {}) {
	var is_custom_renderer = current_renderer != null;
	/**
	* @this {EventTarget}
	* @param  {...any} args
	*/
	function target_handler(...args) {
		if (is_custom_renderer) return without_reactive_context(() => {
			return handler?.apply(this, args);
		});
		var event = args[0];
		if (!options.capture) handle_event_propagation.call(dom, event);
		if (options.capture || event[propagation_stopped_at] !== dom) return without_reactive_context(() => {
			return handler?.call(this, event);
		});
	}
	add_event_listener(dom, event_name, target_handler, options);
	return target_handler;
}
/**
* Attaches an event handler to an element and returns a function that removes the handler. Using this
* rather than `addEventListener` will preserve the correct order relative to handlers added declaratively
* (with attributes like `onclick`), which use event delegation for performance reasons
*
* @param {EventTarget} element
* @param {string} type
* @param {EventListener} handler
* @param {AddEventListenerOptions} [options]
*/
function on(element, type, handler, options = {}) {
	var target_handler = create_event(type, element, handler, options);
	return () => {
		remove_event_listener(element, type, target_handler, options);
	};
}
var last_propagated_event = null;
var last_propagated_event_clear_scheduled = false;
/**
* @this {EventTarget}
* @param {Event} event
* @returns {void}
*/
function handle_event_propagation(event) {
	var handler_element = this;
	var was_stopped = event.cancelBubble;
	if (was_stopped && event[propagation_stopped_at] === handler_element) return;
	if (!was_stopped) delete event[propagation_stopped_at];
	var owner_document = handler_element.ownerDocument;
	var event_name = event.type;
	var path = event.composedPath?.() || [];
	var current_target = path[0] || event.target;
	last_propagated_event = event;
	if (!last_propagated_event_clear_scheduled) {
		last_propagated_event_clear_scheduled = true;
		setTimeout(() => {
			last_propagated_event_clear_scheduled = false;
			last_propagated_event = null;
		});
	}
	var path_idx = 0;
	var handled_at = last_propagated_event === event && event[event_symbol];
	if (handled_at) {
		var at_idx = path.indexOf(handled_at);
		if (at_idx !== -1 && (handler_element === document || handler_element === window)) {
			event[event_symbol] = handler_element;
			return;
		}
		var handler_idx = path.indexOf(handler_element);
		if (handler_idx === -1) return;
		if (at_idx <= handler_idx) path_idx = at_idx;
	}
	current_target = path[path_idx] || event.target;
	if (current_target === handler_element) return;
	define_property(event, "currentTarget", {
		configurable: true,
		get() {
			return current_target || owner_document;
		}
	});
	var previous_reaction = active_reaction;
	var previous_effect = active_effect;
	set_active_reaction(null);
	set_active_effect(null);
	try {
		/**
		* @type {unknown}
		*/
		var throw_error;
		/**
		* @type {unknown[]}
		*/
		var other_errors = [];
		while (current_target !== null) {
			if (current_target === handler_element) break;
			try {
				var delegated = current_target[event_symbol]?.[event_name];
				if (delegated != null && (!current_target.disabled || event.target === current_target)) delegated.call(current_target, event);
			} catch (error) {
				if (throw_error) other_errors.push(error);
				else throw_error = error;
			}
			if (event.cancelBubble) {
				if (!was_stopped) event[propagation_stopped_at] = handler_element;
				break;
			}
			path_idx++;
			current_target = path_idx < path.length ? path[path_idx] : null;
		}
		if (throw_error) {
			for (let error of other_errors) queueMicrotask(() => {
				throw error;
			});
			throw throw_error;
		}
	} finally {
		current_target = null;
		event[event_symbol] = handler_element;
		delete event.currentTarget;
		set_active_reaction(previous_reaction);
		set_active_effect(previous_effect);
	}
}
globalThis?.window?.trustedTypes;
EFFECT_TRANSPARENT | EFFECT_PRESERVED;
// node_modules/.pnpm/svelte@5.61.1/node_modules/svelte/src/motion/tweened.js
/**
* @template T
* @param {T} a
* @param {T} b
* @returns {(t: number) => T}
*/
function get_interpolator(a, b) {
	if (a === b || a !== a) return () => a;
	const type = typeof a;
	if (type !== typeof b || Array.isArray(a) !== Array.isArray(b)) throw new Error("Cannot interpolate values of different type");
	if (Array.isArray(a)) {
		const arr = b.map((bi, i) => {
			return get_interpolator(
				/** @type {Array<any>} */
				a[i],
				bi
			);
		});
		return (t) => arr.map((fn) => fn(t));
	}
	if (type === "object") {
		if (!a || !b) throw new Error("Object cannot be null");
		if (is_date(a) && is_date(b)) {
			const an = a.getTime();
			const delta = b.getTime() - an;
			return (t) => new Date(an + t * delta);
		}
		const keys = Object.keys(b);
		/** @type {Record<string, (t: number) => T>} */
		const interpolators = {};
		keys.forEach((key) => {
			interpolators[key] = get_interpolator(a[key], b[key]);
		});
		return (t) => {
			/** @type {Record<string, any>} */
			const result = {};
			keys.forEach((key) => {
				result[key] = interpolators[key](t);
			});
			return result;
		};
	}
	if (type === "number") {
		const delta = b - a;
		return (t) => a + t * delta;
	}
	return () => b;
}
/**
* A wrapper for a value that tweens smoothly to its target value. Changes to `tween.target` will cause `tween.current` to
* move towards it over time, taking account of the `delay`, `duration` and `easing` options.
*
* ```svelte
* <script>
* 	import { Tween } from 'svelte/motion';
*
* 	const tween = new Tween(0);
* <\/script>
*
* <input type="range" bind:value={tween.target} />
* <input type="range" value={tween.current} disabled />
* ```
* @template T
* @since 5.8.0
*/
var Tween = class Tween {
	#current;
	#target;
	/** @type {TweenOptions<T>} */
	#defaults;
	/** @type {import('../internal/client/types').Task | null} */
	#task = null;
	/**
	* @param {T} value
	* @param {TweenOptions<T>} options
	*/
	constructor(value, options = {}) {
		this.#current = /* @__PURE__ */ state(value);
		this.#target = /* @__PURE__ */ state(value);
		this.#defaults = options;
	}
	/**
	* Create a tween whose value is bound to the return value of `fn`. This must be called
	* inside an effect root (for example, during component initialisation).
	*
	* ```svelte
	* <script>
	* 	import { Tween } from 'svelte/motion';
	*
	* 	let { number } = $props();
	*
	* 	const tween = Tween.of(() => number);
	* <\/script>
	* ```
	* @template U
	* @param {() => U} fn
	* @param {TweenOptions<U>} [options]
	*/
	static of(fn, options) {
		const tween = new Tween(fn(), options);
		render_effect(() => {
			tween.set(fn());
		});
		return tween;
	}
	/**
	* Sets `tween.target` to `value` and returns a `Promise` that resolves if and when `tween.current` catches up to it.
	*
	* If `options` are provided, they will override the tween's defaults.
	* @param {T} value
	* @param {TweenOptions<T>} [options]
	* @returns
	*/
	set(value, options) {
		set(this.#target, value);
		let { delay = 0, duration = 400, easing = linear, interpolate = get_interpolator } = {
			...this.#defaults,
			...options
		};
		if (duration === 0) {
			this.#task?.abort();
			set(this.#current, value);
			return Promise.resolve();
		}
		const start = raf.now() + delay;
		/** @type {(t: number) => T} */
		let fn;
		let started = false;
		let previous_task = this.#task;
		this.#task = loop((now) => {
			if (now < start) return true;
			if (!started) {
				started = true;
				const prev = this.#current.v;
				fn = interpolate(prev, value);
				if (typeof duration === "function") duration = duration(prev, value);
				previous_task?.abort();
				previous_task = null;
			}
			const elapsed = now - start;
			if (elapsed > duration) {
				set(this.#current, value);
				return false;
			}
			set(this.#current, fn(easing(elapsed / duration)));
			return true;
		});
		return this.#task.promise;
	}
	get current() {
		return get$1(this.#current);
	}
	get target() {
		return get$1(this.#target);
	}
	set target(v) {
		this.set(v);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/motion.svelte.js
var MotionSpring = class extends Spring {
	type = "spring";
	constructor(value, options) {
		super(value, options);
	}
};
/**
* Extended Tween class that adds a type discriminator to help with
* type narrowing in our motion system
*/
var MotionTween = class extends Tween {
	type = "tween";
	constructor(value, options) {
		super(value, options);
	}
};
/**
* MotionNone is a state container that provides the same interface as
* Spring and Tween but without any animation logic. Values update immediately.
*
* This allows components to use a consistent API regardless of whether
* animations are enabled or not.
*/
var MotionNone = class {
	type = "none";
	#current = null;
	#target = null;
	constructor(value, _options = {}) {
		this.#current = value;
		this.#target = value;
	}
	/**
	* Updates the value immediately and returns a resolved promise
	* to maintain API compatibility with animated motion classes
	*/
	set(value, _options = {}) {
		this.#current = value;
		this.#target = value;
		return Promise.resolve();
	}
	get current() {
		return this.#current;
	}
	get target() {
		return this.#target;
	}
	set target(v) {
		this.set(v);
	}
};
/**
* Sets up automatic tracking between a source value and a motion state.
* When the `controlled` option is `true`, the motion state will not update
* automatically and will only update when explicitly set.
*/
function setupTracking(motion, getValue, options) {
	if (options.controlled) return;
	if (typeof window === "undefined") {
		try {
			const value = getValue();
			if (value != null) motion.set(value, { instant: true });
		} catch {}
		return;
	}
}
function createMotion(initialValue, getValue, motionProp, options = {}) {
	if (motionProp === void 0) return {
		type: "none",
		get current() {
			return getValue();
		},
		get target() {
			return getValue();
		},
		set target(v) {},
		set(_value, _options) {
			return Promise.resolve();
		}
	};
	const motion = parseMotionProp(motionProp);
	const motionState = motion.type === "spring" ? new MotionSpring(initialValue, motion.options) : motion.type === "tween" ? new MotionTween(initialValue, motion.options) : new MotionNone(initialValue);
	setupTracking(motionState, getValue, options);
	return motionState;
}
/**
* Creates a controlled motion state that only updates when explicitly set
* rather than automatically tracking changes to the source value
*/
function createControlledMotion(initialValue, motionProp) {
	return createMotion(initialValue, () => initialValue, motionProp, { controlled: true });
}
/**
* Creates a motion state map for data mode rendering.
* Tracks per-item animated values keyed by the item key.
* Returns null if no motion is configured (type: 'none').
*/
function createDataMotionMap(motionProp) {
	if (motionProp === void 0) return null;
	const config = parseMotionProp(motionProp);
	if (config.type === "none") return null;
	const map = /* @__PURE__ */ new Map();
	function create(value) {
		return config.type === "spring" ? new MotionSpring(value, config.options) : new MotionTween(value, config.options);
	}
	return {
		/** Update motion targets for an item. Creates states on first call per key/prop. */
		update(key, values) {
			let itemMap = map.get(key);
			if (!itemMap) {
				itemMap = /* @__PURE__ */ new Map();
				map.set(key, itemMap);
			}
			for (const [prop, value] of Object.entries(values)) {
				let state = itemMap.get(prop);
				if (!state) {
					state = create(value);
					itemMap.set(prop, state);
				} else state.set(value);
			}
		},
		/** Get current animated values for an item, or null if not tracked yet. */
		get(key) {
			const itemMap = map.get(key);
			if (!itemMap) return null;
			const result = {};
			for (const [prop, state] of itemMap) result[prop] = state.current;
			return result;
		},
		/** Remove items no longer in the active set. */
		cleanup(activeKeys) {
			for (const key of map.keys()) if (!activeKeys.has(key)) map.delete(key);
		}
	};
}
/**
* Per-key path tweens, for marks that draw one path per group (`g`) instead of a single path.
*
* `createMotion` covers the single-path case, but a grouped mark's paths come and go with the
* data, so each group needs a tween of its own that survives across updates. Tween only: an
* interpolator walks two `d` strings, which a spring has no way to do — so `motion="spring"`
* leaves grouped paths unanimated, exactly as it already does for the ungrouped path.
*
* `interpolate` is a parameter rather than an import so the path interpolator stays out of the
* bundle of every mark that reaches for `motion`.
*/
function createPathMotionMap(motionProp, interpolate) {
	const tween = extractTweenConfig(motionProp);
	if (!tween) return null;
	const map = /* @__PURE__ */ new Map();
	return {
		/**
		* Point `key`'s path at `d`, creating its tween on first sight.
		*
		* `getInitial` supplies the value a newly seen group starts from — the flattened baseline,
		* so a group that appears grows in rather than popping. It is a thunk because building that
		* path is only worth doing on the update that actually creates the tween.  `instant` jumps
		* there rather than easing.
		*/
		update(key, d, getInitial, instant = false) {
			let state = map.get(key);
			if (!state) {
				state = new MotionTween(getInitial?.() ?? d, {
					interpolate,
					...tween.options
				});
				map.set(key, state);
			}
			state.set(d, instant ? { duration: 0 } : void 0);
		},
		/** Current animated `d` for `key`, or `null` until its first `update` */
		get(key) {
			return map.get(key)?.current ?? null;
		},
		/** Drop groups that are no longer in the data */
		cleanup(activeKeys) {
			for (const key of map.keys()) if (!activeKeys.has(key)) map.delete(key);
		}
	};
}
/**
* Extracts tween configuration from a motion prop
* @returns Resolved tween configuration or undefined if not a tween
*/
function extractTweenConfig(prop) {
	const resolved = parseMotionProp(prop);
	if (resolved.type === "tween") return resolved;
}
/**
* Parses and normalizes a motion configuration into a standard format
*
* @param config - The motion configuration to parse
* @param propertyKey - Optional property key when config is a map of properties
* @returns A standardized motion configuration object
*/
function parseMotionProp(config, accessor) {
	if (typeof config === "object" && "type" in config && "options" in config) {
		if (typeof config.options === "object") return config;
		return {
			type: config.type,
			options: {}
		};
	}
	if (config === void 0) return {
		type: "none",
		options: {}
	};
	if (typeof config === "string") {
		if (config === "spring") return {
			type: "spring",
			options: {}
		};
		else if (config === "tween") return {
			type: "tween",
			options: {}
		};
		return {
			type: "none",
			options: {}
		};
	}
	if (typeof config === "object" && "type" in config) {
		if (config.type === "spring") {
			const { type, ...options } = config;
			return {
				type: "spring",
				options
			};
		} else if (config.type === "tween") {
			const { type, ...options } = config;
			return {
				type: "tween",
				options
			};
		} else return {
			type: "none",
			options: {}
		};
	}
	if (accessor) {
		const propConfig = config[accessor];
		if (propConfig !== void 0) return parseMotionProp(propConfig);
	}
	return {
		type: "none",
		options: {}
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/math.js
/**
* Convert degrees to radians
*/
function degreesToRadians(degrees) {
	return degrees * Math.PI / 180;
}
/**
* Convert radians to degrees
*/
function radiansToDegrees(radians) {
	return radians * (180 / Math.PI);
}
/**
* Convert cartesian to polar coordinate system.  Angle in radians with 0 at the 12 o'clock position
*/
function cartesianToPolar(x, y) {
	let radians = Math.atan2(y, x);
	radians += Math.PI / 2;
	if (radians < 0) radians += 2 * Math.PI;
	return {
		radius: Math.sqrt(x ** 2 + y ** 2),
		radians
	};
}
/**
* Calculate the angle and length between two points
* @param point1 - First point
* @param point2 - Second point
* @returns Angle in degrees and length
*/
function pointsToAngleAndLength(point1, point2) {
	const dx = point2.x - point1.x;
	const dy = point2.y - point1.y;
	const radians = Math.atan2(dy, dx);
	const length = Math.sqrt(dx * dx + dy * dy);
	return {
		radians,
		angle: radiansToDegrees(radians),
		length
	};
}
/** Parse percent string (`50%`) to decimal (`0.5`) */
function parsePercent(percent) {
	if (typeof percent === "number") return percent;
	else return Number(percent.replace("%", "")) / 100;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/arcText.svelte.js
function extractOutsideArc(arcPath) {
	const matches = arcPath.match(/(^.+?)(L|Z)/);
	if (!matches || !matches[1]) return arcPath;
	return matches[1];
}
function normalizeAngle(angle) {
	return (angle % 360 + 360) % 360;
}
/**
* Calculates and generates a path in the middle/medial line of an arc.
*/
function getArcPathMiddle(props) {
	const centerRadius = derived(() => (props.innerRadius() + props.outerRadius()) / 2);
	const cornerAngleOffset = derived(() => {
		if (props.cornerRadius() <= 0 || centerRadius() <= 0) return 0;
		return Math.min(props.cornerRadius(), centerRadius()) * .5 / centerRadius();
	});
	const effectiveStartAngle = derived(() => {
		if (props.invertCorner()) return props.startAngle() - cornerAngleOffset();
		return props.startAngle() + cornerAngleOffset();
	});
	const effectiveEndAngle = derived(() => {
		if (props.invertCorner()) return props.endAngle() + cornerAngleOffset();
		return props.endAngle() - cornerAngleOffset();
	});
	const path = derived(() => extractOutsideArc(arc().outerRadius(centerRadius()).innerRadius(centerRadius() - .5).startAngle(effectiveStartAngle()).endAngle(effectiveEndAngle())() ?? ""));
	return { get current() {
		return path();
	} };
}
function getArcPathInner(props) {
	const cornerAngleOffset = derived(() => {
		if (props.cornerRadius() <= 0 || props.innerRadius() <= 0) return 0;
		if (props.cornerRadius() >= props.innerRadius()) return Math.PI / 4;
		return props.cornerRadius() * .5 / props.innerRadius();
	});
	const effectiveStartAngle = derived(() => {
		if (props.invertCorner()) return props.startAngle() - cornerAngleOffset();
		return props.startAngle() + cornerAngleOffset();
	});
	const effectiveEndAngle = derived(() => {
		if (props.invertCorner()) return props.endAngle() + cornerAngleOffset();
		return props.endAngle() - cornerAngleOffset();
	});
	const path = derived(() => extractOutsideArc(arc().innerRadius(props.innerRadius()).outerRadius(props.innerRadius() + .5).startAngle(effectiveStartAngle()).endAngle(effectiveEndAngle())() ?? ""));
	return { get current() {
		return path();
	} };
}
function getArcPathOuter(props) {
	const cornerAngleOffset = derived(() => {
		if (props.cornerRadius() <= 0 || props.outerRadius() <= 0) return 0;
		return props.cornerRadius() * .5 / props.outerRadius();
	});
	const effectiveStartAngle = derived(() => {
		if (props.invertCorner()) return props.startAngle() - cornerAngleOffset();
		return props.startAngle() + cornerAngleOffset();
	});
	const effectiveEndAngle = derived(() => {
		if (props.invertCorner()) return props.endAngle() + cornerAngleOffset();
		return props.endAngle() - cornerAngleOffset();
	});
	const path = derived(() => extractOutsideArc(arc().innerRadius(props.outerRadius() - .5).outerRadius(props.outerRadius()).startAngle(effectiveStartAngle()).endAngle(effectiveEndAngle())() ?? ""));
	return { get current() {
		return path();
	} };
}
function pointOnCircle(radius, angle) {
	const adjustedAngle = angle - Math.PI / 2;
	return [radius * Math.cos(adjustedAngle), radius * Math.sin(adjustedAngle)];
}
function createArcTextProps(props, opts = {}, position) {
	const effectiveStartAngleRadians = derived(() => {
		const start = props.startAngle();
		const end = props.endAngle();
		const offset = opts.startOffset;
		if (offset) try {
			const percentage = parseFloat(offset.slice(0, -1)) / 100;
			if (!isNaN(percentage) && percentage >= 0 && percentage <= 1) return start + (end - start) * percentage;
			else console.warn("Invalid percentage for startOffset:", offset);
		} catch (e) {
			console.warn("Could not parse startOffset percentage:", offset, e);
		}
		return start;
	});
	const effectiveStartDegrees = derived(() => radiansToDegrees(effectiveStartAngleRadians()));
	const normalizedStartDegrees = derived(() => normalizeAngle(effectiveStartDegrees()));
	const startDegrees = derived(() => radiansToDegrees(props.startAngle()));
	const endDegrees = derived(() => radiansToDegrees(props.endAngle()));
	const isClockwise = derived(() => startDegrees() < endDegrees());
	const isTopCw = derived(() => isClockwise() && (normalizedStartDegrees() >= 270 || normalizedStartDegrees() <= 90));
	const isTopCcw = derived(() => !isClockwise() && (normalizedStartDegrees() > 270 || normalizedStartDegrees() <= 90));
	const isBottomCw = derived(() => isClockwise() && normalizedStartDegrees() < 270 && normalizedStartDegrees() >= 90);
	const isBottomCcw = derived(() => !isClockwise() && normalizedStartDegrees() <= 270 && normalizedStartDegrees() > 90);
	const reverseText = derived(() => isTopCcw() || isBottomCw());
	const pathGenProps = {
		...props,
		startAngle: () => reverseText() ? props.endAngle() : props.startAngle(),
		endAngle: () => reverseText() ? props.startAngle() : props.endAngle(),
		invertCorner: () => isBottomCw() || isBottomCcw()
	};
	const innerPath = getArcPathInner(pathGenProps);
	const middlePath = getArcPathMiddle(pathGenProps);
	const outerPath = getArcPathOuter(pathGenProps);
	const innerDominantBaseline = derived(() => {
		if (isBottomCw() || isBottomCcw()) return "auto";
		if (isTopCw() || isTopCcw()) return "hanging";
		return "auto";
	});
	const outerDominantBaseline = derived(() => {
		if (isBottomCw() || isBottomCcw()) return "hanging";
	});
	const sharedProps = derived(() => {
		if (opts.startOffset != null) return {
			startOffset: opts.startOffset,
			textAnchor: "start"
		};
		return {
			startOffset: "50%",
			textAnchor: "middle"
		};
	});
	const radialPositionProps = derived(() => {
		if (position !== "outer-radial") return {};
		const midAngle = (props.startAngle() + props.endAngle()) / 2;
		const basePadding = opts.radialOffset ?? opts.outerPadding ?? 23;
		const midAngleDegrees = normalizeAngle(radiansToDegrees(midAngle));
		let textAnchor = "middle";
		let effectivePadding = basePadding;
		const isBottomZone = midAngleDegrees > 45 && midAngleDegrees < 135;
		const isTopZone = midAngleDegrees > 225 && midAngleDegrees < 315;
		const isRightZone = midAngleDegrees <= 45 || midAngleDegrees >= 315;
		const isLeftZone = midAngleDegrees >= 135 && midAngleDegrees <= 225;
		const [x, y] = pointOnCircle(props.outerRadius() + effectivePadding, midAngle);
		if (isRightZone) {
			textAnchor = "start";
			if (midAngleDegrees > 350 || midAngleDegrees < 10) textAnchor = "start";
		} else if (isLeftZone) {
			textAnchor = "end";
			if (midAngleDegrees > 170 && midAngleDegrees < 190) textAnchor = "end";
		} else if (isBottomZone) textAnchor = "middle";
		else if (isTopZone) textAnchor = "middle";
		return {
			x,
			y,
			textAnchor,
			dominantBaseline: "middle"
		};
	});
	const current = derived(() => {
		if (position === "inner") return {
			path: innerPath.current,
			...sharedProps(),
			dominantBaseline: innerDominantBaseline()
		};
		else if (position === "outer") return {
			path: outerPath.current,
			...sharedProps(),
			dominantBaseline: outerDominantBaseline()
		};
		else if (position === "middle") return {
			path: middlePath.current,
			...sharedProps(),
			dominantBaseline: "middle"
		};
		else if (position === "centroid") {
			const centroid = props.centroid();
			return {
				x: centroid[0],
				y: centroid[1],
				textAnchor: "middle",
				verticalAnchor: "middle"
			};
		} else return radialPositionProps();
	});
	return { get current() {
		return current();
	} };
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Arc/Arc.shared.svelte.js
function getOuterRadius(outerRadius, chartRadius) {
	if (!outerRadius) return chartRadius;
	if (outerRadius > 1) return outerRadius;
	if (outerRadius > 0) return chartRadius * outerRadius;
	if (outerRadius < 0) return chartRadius + outerRadius;
	return outerRadius;
}
/**
* Reactive state shared by every per-layer Arc variant. Derives the d3-arc
* generators (`arc`, `trackArc`), resolved radii/angles, and the centroid
* used for snippet props.
*/
var ArcState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	ctx = getChartContext();
	trackRef;
	#motionEndAngle;
	constructor(getProps) {
		this.#getProps = getProps;
		const initial = getProps();
		this.#motionEndAngle = createMotion(initial.initialValue ?? 0, () => this.#props().value ?? 0, initial.motion);
	}
	get motionEndAngleValue() {
		return this.#motionEndAngle.current;
	}
	#range = derived(() => this.#props().range ?? [0, 360]);
	get range() {
		return this.#range();
	}
	set range($$value) {
		return this.#range($$value);
	}
	#domain = derived(() => this.#props().domain ?? [0, 100]);
	get domain() {
		return this.#domain();
	}
	set domain($$value) {
		return this.#domain($$value);
	}
	#endAngle = derived(() => {
		return this.#props().endAngle ?? degreesToRadians(this.ctx.config.xRange ? max(this.ctx.config.xRange) : max(this.range));
	});
	get endAngle() {
		return this.#endAngle();
	}
	set endAngle($$value) {
		return this.#endAngle($$value);
	}
	#scale = derived(() => linear$1().domain(this.domain).range(this.range));
	get scale() {
		return this.#scale();
	}
	set scale($$value) {
		return this.#scale($$value);
	}
	#chartRadius = derived(() => (Math.min(this.ctx.width, this.ctx.height) ?? 0) / 2);
	get chartRadius() {
		return this.#chartRadius();
	}
	set chartRadius($$value) {
		return this.#chartRadius($$value);
	}
	#outerRadius = derived(() => getOuterRadius(this.#props().outerRadius, this.chartRadius));
	get outerRadius() {
		return this.#outerRadius();
	}
	set outerRadius($$value) {
		return this.#outerRadius($$value);
	}
	#trackOuterRadius = derived(() => {
		const trackOuterRadiusProp = this.#props().trackOuterRadius;
		return trackOuterRadiusProp ? getOuterRadius(trackOuterRadiusProp, this.chartRadius) : this.outerRadius;
	});
	get trackOuterRadius() {
		return this.#trackOuterRadius();
	}
	set trackOuterRadius($$value) {
		return this.#trackOuterRadius($$value);
	}
	#getInnerRadius(innerRadius, outerRadius) {
		if (innerRadius == null) return Math.min(...this.ctx.yRange);
		if (innerRadius > 1) return innerRadius;
		if (innerRadius > 0) return outerRadius * innerRadius;
		if (innerRadius < 0) return outerRadius + innerRadius;
		return innerRadius;
	}
	#innerRadius = derived(() => this.#getInnerRadius(this.#props().innerRadius, this.outerRadius));
	get innerRadius() {
		return this.#innerRadius();
	}
	set innerRadius($$value) {
		return this.#innerRadius($$value);
	}
	#trackInnerRadius = derived(() => {
		const trackInnerRadiusProp = this.#props().trackInnerRadius;
		return trackInnerRadiusProp ? this.#getInnerRadius(trackInnerRadiusProp, this.trackOuterRadius) : this.innerRadius;
	});
	get trackInnerRadius() {
		return this.#trackInnerRadius();
	}
	set trackInnerRadius($$value) {
		return this.#trackInnerRadius($$value);
	}
	#startAngle = derived(() => this.#props().startAngle ?? degreesToRadians(this.range[0]));
	get startAngle() {
		return this.#startAngle();
	}
	set startAngle($$value) {
		return this.#startAngle($$value);
	}
	#trackStartAngle = derived(() => this.#props().trackStartAngle ?? this.#props().startAngle ?? degreesToRadians(this.range[0]));
	get trackStartAngle() {
		return this.#trackStartAngle();
	}
	set trackStartAngle($$value) {
		return this.#trackStartAngle($$value);
	}
	#trackEndAngle = derived(() => this.#props().trackEndAngle ?? this.#props().endAngle ?? degreesToRadians(this.range[1]));
	get trackEndAngle() {
		return this.#trackEndAngle();
	}
	set trackEndAngle($$value) {
		return this.#trackEndAngle($$value);
	}
	#trackCornerRadius = derived(() => this.#props().trackCornerRadius ?? this.#props().cornerRadius ?? 0);
	get trackCornerRadius() {
		return this.#trackCornerRadius();
	}
	set trackCornerRadius($$value) {
		return this.#trackCornerRadius($$value);
	}
	#trackPadAngle = derived(() => this.#props().trackPadAngle ?? this.#props().padAngle ?? 0);
	get trackPadAngle() {
		return this.#trackPadAngle();
	}
	set trackPadAngle($$value) {
		return this.#trackPadAngle($$value);
	}
	#arcEndAngle = derived(() => this.#props().endAngle ?? degreesToRadians(this.scale(this.motionEndAngleValue)));
	get arcEndAngle() {
		return this.#arcEndAngle();
	}
	set arcEndAngle($$value) {
		return this.#arcEndAngle($$value);
	}
	#arc = derived(() => {
		const props = this.#props();
		return arc().innerRadius(this.innerRadius).outerRadius(this.outerRadius).startAngle(this.startAngle).endAngle(this.arcEndAngle).cornerRadius(props.cornerRadius ?? 0).padAngle(props.padAngle ?? 0);
	});
	get arc() {
		return this.#arc();
	}
	set arc($$value) {
		return this.#arc($$value);
	}
	#trackArc = derived(() => arc().innerRadius(this.trackInnerRadius).outerRadius(this.trackOuterRadius).startAngle(this.trackStartAngle).endAngle(this.trackEndAngle).cornerRadius(this.trackCornerRadius).padAngle(this.trackPadAngle));
	get trackArc() {
		return this.#trackArc();
	}
	set trackArc($$value) {
		return this.#trackArc($$value);
	}
	#angle = derived(() => ((this.startAngle ?? 0) + (this.endAngle ?? 0)) / 2);
	get angle() {
		return this.#angle();
	}
	set angle($$value) {
		return this.#angle($$value);
	}
	#xOffset = derived(() => Math.sin(this.angle) * (this.#props().offset ?? 0));
	get xOffset() {
		return this.#xOffset();
	}
	set xOffset($$value) {
		return this.#xOffset($$value);
	}
	#yOffset = derived(() => -Math.cos(this.angle) * (this.#props().offset ?? 0));
	get yOffset() {
		return this.#yOffset();
	}
	set yOffset($$value) {
		return this.#yOffset($$value);
	}
	#trackArcCentroid = derived(() => {
		const centroid = this.trackArc.centroid();
		return [centroid[0] + this.xOffset, centroid[1] + this.yOffset];
	});
	get trackArcCentroid() {
		return this.#trackArcCentroid();
	}
	set trackArcCentroid($$value) {
		return this.#trackArcCentroid($$value);
	}
	#boundingBox = derived(() => this.trackRef ? this.trackRef.getBBox() : {});
	get boundingBox() {
		return this.#boundingBox();
	}
	set boundingBox($$value) {
		return this.#boundingBox($$value);
	}
	getTrackTextProps = (position, opts = {}) => {
		return createArcTextProps({
			startAngle: () => this.trackStartAngle,
			endAngle: () => this.trackEndAngle,
			outerRadius: () => this.trackOuterRadius + (opts.outerPadding ?? 0),
			innerRadius: () => this.trackInnerRadius - (opts.innerPadding ?? 0),
			cornerRadius: () => this.trackCornerRadius,
			centroid: () => this.trackArcCentroid
		}, opts, position).current;
	};
	getArcTextProps = (position, opts = {}) => {
		return createArcTextProps({
			startAngle: () => this.startAngle,
			endAngle: () => this.arcEndAngle,
			outerRadius: () => this.outerRadius + (opts.outerPadding ?? 0),
			innerRadius: () => this.innerRadius - (opts.innerPadding ?? 0),
			cornerRadius: () => this.#props().cornerRadius ?? 0,
			centroid: () => this.trackArcCentroid
		}, opts, position).current;
	};
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Arc/Arc.base.svelte
function Arc_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Path, ref: refProp = void 0, trackRef: trackRefProp = void 0, stroke = "none", motion, value, initialValue, domain, range, startAngle, endAngle, innerRadius, outerRadius, cornerRadius, padAngle, trackStartAngle, trackEndAngle, trackInnerRadius, trackOuterRadius, trackCornerRadius, trackPadAngle, offset, data, tooltip, track = false, onpointerenter = () => {}, onpointermove = () => {}, onpointerleave = () => {}, ontouchmove = () => {}, children, class: className, $$slots, $$events, ...restProps } = $$props;
		const c = new ArcState(() => ({
			motion,
			value,
			initialValue,
			domain,
			range,
			startAngle,
			endAngle,
			innerRadius,
			outerRadius,
			cornerRadius,
			padAngle,
			trackStartAngle,
			trackEndAngle,
			trackInnerRadius,
			trackOuterRadius,
			trackCornerRadius,
			trackPadAngle,
			offset
		}));
		let ref = void 0;
		const onPointerEnter = (e) => {
			onpointerenter?.(e);
			if (tooltip) c.ctx.tooltip.show(e, data);
		};
		const onPointerMove = (e) => {
			onpointermove?.(e);
			if (tooltip) c.ctx.tooltip.show(e, data);
		};
		const onPointerLeave = (e) => {
			onpointerleave?.(e);
			if (tooltip) c.ctx.tooltip.hide();
		};
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (track) {
				$$renderer.push("<!--[0-->");
				var bind_get = () => c.trackRef;
				var bind_set = (v) => c.trackRef = v;
				if (Path) {
					$$renderer.push("<!--[-->");
					Path($$renderer, spread_props([{
						pathData: c.trackArc(),
						stroke: "none",
						get pathRef() {
							return bind_get();
						},
						set pathRef($$value) {
							bind_set($$value);
						}
					}, extractLayerProps(track, "lc-arc-track")]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (Path) {
				$$renderer.push("<!--[-->");
				Path($$renderer, spread_props([
					{
						pathData: c.arc(),
						transform: `translate(${stringify(c.xOffset)}, ${stringify(c.yOffset)})`,
						stroke
					},
					restProps,
					{
						class: clsx("lc-arc-line", className),
						onpointerenter: onPointerEnter,
						onpointermove: onPointerMove,
						onpointerleave: onPointerLeave,
						ontouchmove: (e) => {
							ontouchmove?.(e);
							if (tooltip) e.preventDefault();
						},
						get pathRef() {
							return ref;
						},
						set pathRef($$value) {
							ref = $$value;
							$$settled = false;
						}
					}
				]));
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
			$$renderer.push(` `);
			children?.($$renderer, {
				centroid: c.trackArcCentroid,
				boundingBox: c.boundingBox,
				value: c.motionEndAngleValue,
				startAngle: c.startAngle,
				endAngle: c.arcEndAngle,
				innerRadius: c.innerRadius,
				outerRadius: c.outerRadius,
				getTrackTextProps: c.getTrackTextProps,
				getArcTextProps: c.getArcTextProps
			});
			$$renderer.push(`<!---->`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, {
			ref: refProp,
			trackRef: trackRefProp
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/createId.js
/**
* Creates a unique ID for a given prefix and uid.
*
* @param prefix - prefix to use for the id
* @param uid - the uid generated by $props.id()
*/
function createId(prefix, uid) {
	return `${prefix}-${uid}`;
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/get.js
/**
* Parse a path string (with optional bracket notation) into an array of path segments.
* Supports both dot notation (a.b.c) and bracket notation (a[0].b, a["key"])
*/
function parsePath(path) {
	if (path === "") return [""];
	const segments = [];
	let current = "";
	let i = 0;
	while (i < path.length) {
		const char = path[i];
		if (char === ".") {
			if (current) {
				segments.push(current);
				current = "";
			}
			i++;
			continue;
		}
		if (char === "[") {
			if (current) {
				segments.push(current);
				current = "";
			}
			i++;
			if (path[i] === "\"" || path[i] === "'") {
				const quote = path[i];
				i++;
				let key = "";
				while (i < path.length && path[i] !== quote) {
					key += path[i];
					i++;
				}
				segments.push(key);
				i += 2;
				continue;
			}
			let index = "";
			while (i < path.length && path[i] !== "]") {
				index += path[i];
				i++;
			}
			segments.push(parseInt(index, 10));
			i++;
			continue;
		}
		current += char;
		i++;
	}
	if (current) segments.push(current);
	return segments;
}
/**
* Read a value by key or path (`a.b`, `a[0].b`, `a["key"]`).  A key spelled exactly as the path
* is read first, so `get({ "a.b": 1 }, "a.b")` is `1`.
*
* See: https://github.com/angus-c/just/blob/d8c5dd18941062d8db7e9310ecc8f53fd607df54/packages/object-safe-get/index.mjs#L33C1-L61C2
*/
function get(obj, propsArg, defaultValue) {
	if (!obj) return defaultValue;
	if (typeof propsArg === "string" && propsArg in Object(obj)) {
		const value = obj[propsArg];
		return value === void 0 ? defaultValue : value;
	}
	let props;
	if (Array.isArray(propsArg)) props = propsArg.slice(0);
	else if (typeof propsArg === "string") props = parsePath(propsArg);
	else if (typeof propsArg === "symbol") props = [propsArg];
	else if (typeof propsArg === "number") props = [propsArg];
	else throw new Error("props arg must be an array, a string, a number or a symbol");
	let result = obj;
	while (props.length) {
		const prop = props.shift();
		if (!result) return defaultValue;
		result = result[prop];
		if (result === void 0) return defaultValue;
	}
	return result;
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/mergeWith.js
function isObject(value) {
	return typeof value === "object" && value !== null;
}
function isPlainObject$1(value) {
	if (typeof value !== "object" || value === null) return false;
	const proto = Object.getPrototypeOf(value);
	return proto === null || proto === Object.prototype;
}
function mergeOne(target, source, customizer) {
	if (!isObject(target) || !isObject(source)) return target;
	for (const key in source) {
		const srcVal = source[key];
		const tgtVal = target[key];
		if (customizer) {
			const custom = customizer(tgtVal, srcVal, key);
			if (custom !== void 0) {
				target[key] = custom;
				continue;
			}
		}
		if (Array.isArray(srcVal)) {
			if (!Array.isArray(tgtVal)) target[key] = [];
			srcVal.forEach((item, i) => {
				if (isPlainObject$1(item) && isPlainObject$1(target[key][i])) target[key][i] = mergeOne(target[key][i], item, customizer);
				else target[key][i] = item;
			});
		} else if (isPlainObject$1(srcVal)) {
			if (!isPlainObject$1(tgtVal)) target[key] = {};
			mergeOne(target[key], srcVal, customizer);
		} else target[key] = srcVal;
	}
	return target;
}
function mergeWith(target, ...args) {
	const last = args[args.length - 1];
	const hasCustomizer = typeof last === "function";
	const customizer = hasCustomizer ? last : void 0;
	const sources = hasCustomizer ? args.slice(0, -1) : args;
	for (const source of sources) if (source) mergeOne(target, source, customizer);
	return target;
}
function merge(target, ...sources) {
	for (const source of sources) if (source) mergeOne(target, source);
	return target;
}
function defaultsDeep(target, ...sources) {
	return mergeWith(target, ...sources, (objValue, srcValue) => {
		if (objValue !== void 0) {
			if (isPlainObject$1(objValue) && isPlainObject$1(srcValue)) return;
			return objValue;
		}
	});
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/typeHelpers.js
function keys(o) {
	return Object.keys(o);
}
function entries(o) {
	if (o instanceof Map) return Array.from(o.entries());
	return Object.entries(o);
}
function fromEntries(entries) {
	return Object.fromEntries(entries);
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/string.js
var uppercaseChars = "[A-ZÀ-ÜÙ-Ý]";
new RegExp(uppercaseChars, "g");
new RegExp(`^${uppercaseChars}+$`);
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/object.js
function isLiteralObject(obj) {
	return obj && typeof obj === "object" && obj.constructor === Object;
}
function propAccessor(prop) {
	return typeof prop === "function" ? prop : typeof prop === "string" ? (d) => get(d, prop) : (x) => x;
}
/**
* Produce a unique Id for an object (helpful for debugging)
* See: https://stackoverflow.com/a/35306050/191902
*/
var objIdMap = /* @__PURE__ */ new WeakMap();
var objectCount = 0;
function objectId(object) {
	if (!objIdMap.has(object)) objIdMap.set(object, ++objectCount);
	return objIdMap.get(object);
}
/**
* Remove `null` or `undefined` properties from an object
*/
function omitNil(obj) {
	if (keys.length === 0) return obj;
	else return fromEntries(entries(obj).filter(([key, value]) => value != null));
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/array.js
/**
* Return the unique set of values (remove duplicates)
*/
function unique(values) {
	return Array.from(new Set(values));
}
/**
* Get the greatest absolute value in an array of numbers, and maintain sign of value
*/
function greatestAbs(array) {
	return greatest(array, (a, b) => Math.abs(a) - Math.abs(b));
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/typeGuards.js
/**
* Check if value is present (not `null`/`undefined`).  Useful with `arr.filter(notNull)`
*/
function notNull(value) {
	return value != null;
}
function isSVGElement(elem) {
	return !!elem && (elem instanceof SVGElement || "ownerSVGElement" in elem);
}
function isSVGSVGElement(elem) {
	return !!elem && "createSVGPoint" in elem;
}
function isSVGGraphicsElement(elem) {
	return !!elem && "getScreenCTM" in elem;
}
function isTouchEvent(event) {
	return !!event && "changedTouches" in event;
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/date_types.js
var PeriodType;
(function(PeriodType) {
	PeriodType[PeriodType["Custom"] = 1] = "Custom";
	PeriodType[PeriodType["Day"] = 10] = "Day";
	PeriodType[PeriodType["DayTime"] = 11] = "DayTime";
	PeriodType[PeriodType["TimeOnly"] = 15] = "TimeOnly";
	PeriodType[PeriodType["Hour"] = 16] = "Hour";
	PeriodType[PeriodType["Minute"] = 17] = "Minute";
	PeriodType[PeriodType["Second"] = 18] = "Second";
	PeriodType[PeriodType["Millisecond"] = 19] = "Millisecond";
	PeriodType[PeriodType["Week"] = 20] = "Week";
	PeriodType[PeriodType["WeekSun"] = 21] = "WeekSun";
	PeriodType[PeriodType["WeekMon"] = 22] = "WeekMon";
	PeriodType[PeriodType["WeekTue"] = 23] = "WeekTue";
	PeriodType[PeriodType["WeekWed"] = 24] = "WeekWed";
	PeriodType[PeriodType["WeekThu"] = 25] = "WeekThu";
	PeriodType[PeriodType["WeekFri"] = 26] = "WeekFri";
	PeriodType[PeriodType["WeekSat"] = 27] = "WeekSat";
	PeriodType[PeriodType["Month"] = 30] = "Month";
	PeriodType[PeriodType["MonthYear"] = 31] = "MonthYear";
	PeriodType[PeriodType["Quarter"] = 40] = "Quarter";
	PeriodType[PeriodType["CalendarYear"] = 50] = "CalendarYear";
	PeriodType[PeriodType["FiscalYearOctober"] = 60] = "FiscalYearOctober";
	PeriodType[PeriodType["BiWeek1"] = 70] = "BiWeek1";
	PeriodType[PeriodType["BiWeek1Sun"] = 71] = "BiWeek1Sun";
	PeriodType[PeriodType["BiWeek1Mon"] = 72] = "BiWeek1Mon";
	PeriodType[PeriodType["BiWeek1Tue"] = 73] = "BiWeek1Tue";
	PeriodType[PeriodType["BiWeek1Wed"] = 74] = "BiWeek1Wed";
	PeriodType[PeriodType["BiWeek1Thu"] = 75] = "BiWeek1Thu";
	PeriodType[PeriodType["BiWeek1Fri"] = 76] = "BiWeek1Fri";
	PeriodType[PeriodType["BiWeek1Sat"] = 77] = "BiWeek1Sat";
	PeriodType[PeriodType["BiWeek2"] = 80] = "BiWeek2";
	PeriodType[PeriodType["BiWeek2Sun"] = 81] = "BiWeek2Sun";
	PeriodType[PeriodType["BiWeek2Mon"] = 82] = "BiWeek2Mon";
	PeriodType[PeriodType["BiWeek2Tue"] = 83] = "BiWeek2Tue";
	PeriodType[PeriodType["BiWeek2Wed"] = 84] = "BiWeek2Wed";
	PeriodType[PeriodType["BiWeek2Thu"] = 85] = "BiWeek2Thu";
	PeriodType[PeriodType["BiWeek2Fri"] = 86] = "BiWeek2Fri";
	PeriodType[PeriodType["BiWeek2Sat"] = 87] = "BiWeek2Sat";
})(PeriodType || (PeriodType = {}));
var periodTypeMappings = {
	[PeriodType.Custom]: "custom",
	[PeriodType.Day]: "day",
	[PeriodType.DayTime]: "daytime",
	[PeriodType.TimeOnly]: "time",
	[PeriodType.Hour]: "hour",
	[PeriodType.Minute]: "minute",
	[PeriodType.Second]: "second",
	[PeriodType.Millisecond]: "millisecond",
	[PeriodType.WeekSun]: "week-sun",
	[PeriodType.WeekMon]: "week-mon",
	[PeriodType.WeekTue]: "week-tue",
	[PeriodType.WeekWed]: "week-wed",
	[PeriodType.WeekThu]: "week-thu",
	[PeriodType.WeekFri]: "week-fri",
	[PeriodType.WeekSat]: "week-sat",
	[PeriodType.Week]: "week",
	[PeriodType.Month]: "month",
	[PeriodType.MonthYear]: "month-year",
	[PeriodType.Quarter]: "quarter",
	[PeriodType.CalendarYear]: "year",
	[PeriodType.FiscalYearOctober]: "fiscal-year-october",
	[PeriodType.BiWeek1Sun]: "biweek1-sun",
	[PeriodType.BiWeek1Mon]: "biweek1-mon",
	[PeriodType.BiWeek1Tue]: "biweek1-tue",
	[PeriodType.BiWeek1Wed]: "biweek1-wed",
	[PeriodType.BiWeek1Thu]: "biweek1-thu",
	[PeriodType.BiWeek1Fri]: "biweek1-fri",
	[PeriodType.BiWeek1Sat]: "biweek1-sat",
	[PeriodType.BiWeek1]: "biweek1",
	[PeriodType.BiWeek2Sun]: "biweek2-sun",
	[PeriodType.BiWeek2Mon]: "biweek2-mon",
	[PeriodType.BiWeek2Tue]: "biweek2-tue",
	[PeriodType.BiWeek2Wed]: "biweek2-wed",
	[PeriodType.BiWeek2Thu]: "biweek2-thu",
	[PeriodType.BiWeek2Fri]: "biweek2-fri",
	[PeriodType.BiWeek2Sat]: "biweek2-sat",
	[PeriodType.BiWeek2]: "biweek2"
};
var DayOfWeek;
(function(DayOfWeek) {
	DayOfWeek[DayOfWeek["Sunday"] = 0] = "Sunday";
	DayOfWeek[DayOfWeek["Monday"] = 1] = "Monday";
	DayOfWeek[DayOfWeek["Tuesday"] = 2] = "Tuesday";
	DayOfWeek[DayOfWeek["Wednesday"] = 3] = "Wednesday";
	DayOfWeek[DayOfWeek["Thursday"] = 4] = "Thursday";
	DayOfWeek[DayOfWeek["Friday"] = 5] = "Friday";
	DayOfWeek[DayOfWeek["Saturday"] = 6] = "Saturday";
})(DayOfWeek || (DayOfWeek = {}));
var DateToken;
(function(DateToken) {
	/** `1982, 1986, 2024` */
	DateToken["Year_numeric"] = "yyy";
	/** `82, 86, 24` */
	DateToken["Year_2Digit"] = "yy";
	/** `January, February, ..., December` */
	DateToken["Month_long"] = "MMMM";
	/** `Jan, Feb, ..., Dec` */
	DateToken["Month_short"] = "MMM";
	/** `01, 02, ..., 12` */
	DateToken["Month_2Digit"] = "MM";
	/** `1, 2, ..., 12` */
	DateToken["Month_numeric"] = "M";
	/** `1, 2, ..., 11, 12` */
	DateToken["Hour_numeric"] = "h";
	/** `01, 02, ..., 11, 12` */
	DateToken["Hour_2Digit"] = "hh";
	/** You should probably not use this. Force with AM/PM (and the good locale), not specifying this will automatically take the good local */
	DateToken["Hour_wAMPM"] = "a";
	/** You should probably not use this. Force without AM/PM (and the good locale), not specifying this will automatically take the good local */
	DateToken["Hour_woAMPM"] = "aaaaaa";
	/** `0, 1, ..., 59` */
	DateToken["Minute_numeric"] = "m";
	/** `00, 01, ..., 59` */
	DateToken["Minute_2Digit"] = "mm";
	/** `0, 1, ..., 59` */
	DateToken["Second_numeric"] = "s";
	/** `00, 01, ..., 59` */
	DateToken["Second_2Digit"] = "ss";
	/** `000, 001, ..., 999` */
	DateToken["MiliSecond_3"] = "SSS";
	/** Minimize digit: `1, 2, 11, ...` */
	DateToken["DayOfMonth_numeric"] = "d";
	/** `01, 02, 11, ...` */
	DateToken["DayOfMonth_2Digit"] = "dd";
	/** `1st, 2nd, 11th, ...` You can have your local ordinal by passing `ordinalSuffixes` in options / settings */
	DateToken["DayOfMonth_withOrdinal"] = "do";
	/** `M, T, W, T, F, S, S` */
	DateToken["DayOfWeek_narrow"] = "eeeee";
	/** `Monday, Tuesday, ..., Sunday` */
	DateToken["DayOfWeek_long"] = "eeee";
	/** `Mon, Tue, Wed, ..., Sun` */
	DateToken["DayOfWeek_short"] = "eee";
})(DateToken || (DateToken = {}));
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/dateInternal.js
function getWeekStartsOnFromIntl(locales) {
	if (!locales) return DayOfWeek.Sunday;
	const locale = new Intl.Locale(locales);
	return ((locale.weekInfo ?? locale.getWeekInfo?.())?.firstDay ?? 0) % 7;
}
/**
* Unicode to strftime format mapping
* Based on Unicode TR35 Date Field Symbol Table and POSIX strftime
* @see https://unicode.org/reports/tr35/tr35-dates.html#Date_Field_Symbol_Table
* @see https://pubs.opengroup.org/onlinepubs/9699919799/functions/strftime.html
*/
var unicodeToStrftime = {
	y: "%y",
	yy: "%y",
	yyyy: "%Y",
	Y: "%Y",
	M: "%m",
	MM: "%m",
	MMM: "%b",
	MMMM: "%B",
	L: "%m",
	LL: "%m",
	LLL: "%b",
	LLLL: "%B",
	w: null,
	ww: null,
	W: "%W",
	d: "%d",
	dd: "%d",
	D: "%j",
	DD: "%j",
	DDD: "%j",
	E: "%a",
	EE: "%a",
	EEE: "%a",
	EEEE: "%A",
	EEEEE: null,
	EEEEEE: null,
	e: "%u",
	ee: "%u",
	eee: "%a",
	eeee: "%A",
	c: "%u",
	cc: "%u",
	ccc: "%a",
	cccc: "%A",
	a: "%p",
	aa: "%p",
	aaa: "%p",
	aaaa: "%p",
	aaaaa: null,
	h: "%I",
	hh: "%I",
	H: "%H",
	HH: "%H",
	K: null,
	KK: null,
	k: null,
	kk: null,
	m: "%M",
	mm: "%M",
	s: "%S",
	ss: "%S",
	S: null,
	SS: null,
	SSS: null,
	A: null,
	z: "%Z",
	zz: "%Z",
	zzz: "%Z",
	zzzz: "%Z",
	Z: "%z",
	ZZ: "%z",
	ZZZ: "%z",
	ZZZZ: null,
	ZZZZZ: null,
	O: null,
	OOOO: null,
	v: null,
	vvvv: null,
	V: null,
	VV: null,
	VVV: null,
	VVVV: null,
	X: null,
	XX: null,
	XXX: null,
	XXXX: null,
	XXXXX: null,
	x: null,
	xx: null,
	xxx: null,
	xxxx: null,
	xxxxx: null,
	Q: null,
	QQ: null,
	QQQ: null,
	QQQQ: null,
	QQQQQ: null,
	q: null,
	qq: null,
	qqq: null,
	qqqq: null,
	qqqqq: null,
	G: null,
	GG: null,
	GGG: null,
	GGGG: null,
	GGGGG: null
};
/**
* Convert a Unicode format string to strftime format
* @param unicodeFormat - The Unicode format string to convert
* @returns The strftime format string
*/
function convertUnicodeToStrftime(unicodeFormat) {
	let result = "";
	let i = 0;
	let unsupportedPatterns = [];
	while (i < unicodeFormat.length) {
		let matched = false;
		for (let len = Math.min(5, unicodeFormat.length - i); len >= 1; len--) {
			const pattern = unicodeFormat.substring(i, i + len);
			if (pattern in unicodeToStrftime) {
				const strftimeEquivalent = unicodeToStrftime[pattern];
				if (strftimeEquivalent === null) {
					unsupportedPatterns.push(pattern);
					result += pattern;
				} else result += strftimeEquivalent;
				i += len;
				matched = true;
				break;
			}
		}
		if (!matched) {
			result += unicodeFormat[i];
			i++;
		}
	}
	if (unsupportedPatterns.length > 0) console.warn("Unsupported patterns:", [...new Set(unsupportedPatterns)]);
	return result;
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/locale.js
var defaultLocaleSettings = {
	locale: "en",
	dictionary: {
		Ok: "Ok",
		Cancel: "Cancel",
		Date: {
			Start: "Start",
			End: "End",
			Empty: "Empty",
			Day: "Day",
			DayTime: "Day Time",
			Time: "Time",
			Hour: "Hour",
			Minute: "Minute",
			Second: "Second",
			Millisecond: "Millisecond",
			Week: "Week",
			BiWeek: "Bi-Week",
			Month: "Month",
			Quarter: "Quarter",
			CalendarYear: "Calendar Year",
			FiscalYearOct: "Fiscal Year (Oct)",
			PeriodDay: {
				Current: "Today",
				Last: "Yesterday",
				LastX: "Last {0} days"
			},
			PeriodWeek: {
				Current: "This week",
				Last: "Last week",
				LastX: "Last {0} weeks"
			},
			PeriodBiWeek: {
				Current: "This bi-week",
				Last: "Last bi-week",
				LastX: "Last {0} bi-weeks"
			},
			PeriodMonth: {
				Current: "This month",
				Last: "Last month",
				LastX: "Last {0} months"
			},
			PeriodQuarter: {
				Current: "This quarter",
				Last: "Last quarter",
				LastX: "Last {0} quarters"
			},
			PeriodQuarterSameLastyear: "Same quarter last year",
			PeriodYear: {
				Current: "This year",
				Last: "Last year",
				LastX: "Last {0} years"
			},
			PeriodFiscalYear: {
				Current: "This fiscal year",
				Last: "Last fiscal year",
				LastX: "Last {0} fiscal years"
			}
		}
	},
	formats: {
		numbers: { defaults: {
			currency: "USD",
			fractionDigits: 2,
			currencyDisplay: "symbol"
		} },
		dates: {
			baseParsing: "MM/dd/yyyy",
			weekStartsOn: DayOfWeek.Sunday,
			ordinalSuffixes: {
				one: "st",
				two: "nd",
				few: "rd",
				other: "th"
			},
			presets: {
				day: {
					short: [DateToken.DayOfMonth_numeric, DateToken.Month_numeric],
					default: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_numeric,
						DateToken.Year_numeric
					],
					long: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_short,
						DateToken.Year_numeric
					]
				},
				dayTime: {
					short: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_numeric,
						DateToken.Year_numeric,
						DateToken.Hour_numeric,
						DateToken.Minute_numeric
					],
					default: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_numeric,
						DateToken.Year_numeric,
						DateToken.Hour_2Digit,
						DateToken.Minute_2Digit
					],
					long: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_numeric,
						DateToken.Year_numeric,
						DateToken.Hour_2Digit,
						DateToken.Minute_2Digit,
						DateToken.Second_2Digit
					]
				},
				timeOnly: {
					short: [DateToken.Hour_numeric, DateToken.Minute_numeric],
					default: [
						DateToken.Hour_2Digit,
						DateToken.Minute_2Digit,
						DateToken.Second_2Digit
					],
					long: [
						DateToken.Hour_2Digit,
						DateToken.Minute_2Digit,
						DateToken.Second_2Digit,
						DateToken.MiliSecond_3
					]
				},
				hour: {
					short: [DateToken.Hour_numeric],
					default: [DateToken.Hour_numeric],
					long: [DateToken.Hour_2Digit]
				},
				minute: {
					short: [DateToken.Hour_numeric, DateToken.Minute_numeric],
					default: [DateToken.Hour_numeric, DateToken.Minute_numeric],
					long: [DateToken.Hour_2Digit, DateToken.Minute_2Digit]
				},
				second: {
					short: [
						DateToken.Hour_numeric,
						DateToken.Minute_numeric,
						DateToken.Second_numeric
					],
					default: [
						DateToken.Hour_numeric,
						DateToken.Minute_numeric,
						DateToken.Second_numeric
					],
					long: [
						DateToken.Hour_2Digit,
						DateToken.Minute_2Digit,
						DateToken.Second_2Digit
					]
				},
				millisecond: {
					short: [
						DateToken.Hour_numeric,
						DateToken.Minute_numeric,
						DateToken.Second_numeric,
						DateToken.MiliSecond_3
					],
					default: [
						DateToken.Hour_numeric,
						DateToken.Minute_numeric,
						DateToken.Second_numeric,
						DateToken.MiliSecond_3
					],
					long: [
						DateToken.Hour_2Digit,
						DateToken.Minute_2Digit,
						DateToken.Second_2Digit,
						DateToken.MiliSecond_3
					]
				},
				week: {
					short: [DateToken.DayOfMonth_numeric, DateToken.Month_numeric],
					default: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_numeric,
						DateToken.Year_numeric
					],
					long: [
						DateToken.DayOfMonth_numeric,
						DateToken.Month_numeric,
						DateToken.Year_numeric
					]
				},
				month: {
					short: DateToken.Month_short,
					default: DateToken.Month_long,
					long: [DateToken.Month_long, DateToken.Year_numeric]
				},
				monthsYear: {
					short: [DateToken.Month_short, DateToken.Year_2Digit],
					default: [DateToken.Month_long, DateToken.Year_numeric],
					long: [DateToken.Month_long, DateToken.Year_numeric]
				},
				year: {
					short: DateToken.Year_2Digit,
					default: DateToken.Year_numeric,
					long: DateToken.Year_numeric
				}
			}
		}
	}
};
/** Creates a locale settings object, using the `base` locale settings as defaults.
* If omitted, the `en` locale is used as the base. */
function createLocaleSettings(localeSettings, base = defaultLocaleSettings) {
	if (localeSettings.formats?.dates?.ordinalSuffixes) localeSettings.formats.dates.ordinalSuffixes = {
		one: "",
		two: "",
		few: "",
		other: "",
		zero: "",
		many: "",
		...localeSettings.formats.dates.ordinalSuffixes
	};
	if (localeSettings.formats?.dates?.weekStartsOn === void 0) localeSettings = defaultsDeep(localeSettings, { formats: { dates: { weekStartsOn: getWeekStartsOnFromIntl(localeSettings.locale) } } });
	return defaultsDeep(localeSettings, base);
}
var defaultLocale = createLocaleSettings({ locale: "en" });
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/date.js
function getPeriodTypeByCode(code) {
	const element = entries(periodTypeMappings).find((c) => c[1] === code);
	return parseInt(String(element?.[0] ?? "0"));
}
function getFiscalYear(date = /* @__PURE__ */ new Date(), options) {
	if (date === null) return NaN;
	const startMonth = options && options.startMonth || 10;
	const month = options?.utc ? date.getUTCMonth() : date.getMonth();
	const year = options?.utc ? date.getUTCFullYear() : date.getFullYear();
	return month >= startMonth - 1 ? year + 1 : year;
}
var biweekBaseDates = [/* @__PURE__ */ new Date("1799-12-22T00:00"), /* @__PURE__ */ new Date("1799-12-15T00:00")];
/** UTC counterparts of `biweekBaseDates` (the strings above parse as *local* midnight) */
var utcBiweekBaseDates = [new Date(Date.UTC(1799, 11, 22)), new Date(Date.UTC(1799, 11, 15))];
function startOfBiWeek(date, week, startOfWeek, options) {
	const dayInterval = options?.utc ? "utcDay" : "day";
	const baseDate = intervalOffset(dayInterval, (options?.utc ? utcBiweekBaseDates : biweekBaseDates)[week - 1], startOfWeek);
	return intervalOffset(dayInterval, baseDate, Math.floor(intervalDifference(dayInterval, baseDate, date) / 14) * 14);
}
function endOfBiWeek(date, week, startOfWeek, options) {
	return intervalOffset(options?.utc ? "utcDay" : "day", startOfBiWeek(date, week, startOfWeek, options), 13);
}
/** The d3 interval for a week beginning on `weekStartsOn`, local or UTC */
function weekInterval(weekStartsOn, utc = false) {
	switch (weekStartsOn) {
		case DayOfWeek.Sunday: return utc ? utcSunday : timeSunday;
		case DayOfWeek.Monday: return utc ? utcMonday : timeMonday;
		case DayOfWeek.Tuesday: return utc ? utcTuesday : timeTuesday;
		case DayOfWeek.Wednesday: return utc ? utcWednesday : timeWednesday;
		case DayOfWeek.Thursday: return utc ? utcThursday : timeThursday;
		case DayOfWeek.Friday: return utc ? utcFriday : timeFriday;
		case DayOfWeek.Saturday: return utc ? utcSaturday : timeSaturday;
	}
}
function startOfWeek(date, weekStartsOn, options) {
	return startOfInterval(weekInterval(weekStartsOn, options?.utc), date);
}
function endOfWeek(date, weekStartsOn, options) {
	return endOfInterval(weekInterval(weekStartsOn, options?.utc), date);
}
/**
* Format a date with `Intl.DateTimeFormat`.
*
* @param options.utc Render the date's UTC calendar fields rather than the local ones. An
*   explicit `timeZone` in `tokens_or_intlOptions` takes precedence.
*/
function formatIntl(settings, dt, tokens_or_intlOptions, options) {
	const { locale, formats: { dates: { ordinalSuffixes: suffixes } } } = settings;
	const timeZone = options?.utc ? "UTC" : void 0;
	function formatIntlOrdinal(formatter, with_ordinal = false) {
		if (with_ordinal) {
			const rules = new Intl.PluralRules(locale, { type: "ordinal" });
			return formatter.formatToParts(dt).map((c) => {
				if (c.type === "day") {
					const ordinal = rules.select(parseInt(c.value, 10));
					const suffix = suffixes[ordinal];
					return `${c.value}${suffix}`;
				}
				return c.value;
			}).join("");
		}
		return formatter.format(dt);
	}
	if (typeof tokens_or_intlOptions !== "string" && !Array.isArray(tokens_or_intlOptions)) return formatIntlOrdinal(new Intl.DateTimeFormat(locale, {
		timeZone,
		...tokens_or_intlOptions
	}), tokens_or_intlOptions.withOrdinal);
	const tokens = Array.isArray(tokens_or_intlOptions) ? tokens_or_intlOptions.join("") : tokens_or_intlOptions;
	return formatIntlOrdinal(new Intl.DateTimeFormat(locale, {
		timeZone,
		year: tokens.includes(DateToken.Year_numeric) ? "numeric" : tokens.includes(DateToken.Year_2Digit) ? "2-digit" : void 0,
		month: tokens.includes(DateToken.Month_long) ? "long" : tokens.includes(DateToken.Month_short) ? "short" : tokens.includes(DateToken.Month_2Digit) ? "2-digit" : tokens.includes(DateToken.Month_numeric) ? "numeric" : void 0,
		day: tokens.includes(DateToken.DayOfMonth_2Digit) ? "2-digit" : tokens.includes(DateToken.DayOfMonth_numeric) ? "numeric" : void 0,
		hour: tokens.includes(DateToken.Hour_2Digit) ? "2-digit" : tokens.includes(DateToken.Hour_numeric) ? "numeric" : void 0,
		hour12: tokens.includes(DateToken.Hour_woAMPM) ? false : tokens.includes(DateToken.Hour_wAMPM) ? true : void 0,
		minute: tokens.includes(DateToken.Minute_2Digit) ? "2-digit" : tokens.includes(DateToken.Minute_numeric) ? "numeric" : void 0,
		second: tokens.includes(DateToken.Second_2Digit) ? "2-digit" : tokens.includes(DateToken.Second_numeric) ? "numeric" : void 0,
		fractionalSecondDigits: tokens.includes(DateToken.MiliSecond_3) ? 3 : void 0,
		weekday: tokens.includes(DateToken.DayOfWeek_narrow) ? "narrow" : tokens.includes(DateToken.DayOfWeek_long) ? "long" : tokens.includes(DateToken.DayOfWeek_short) ? "short" : void 0
	}), tokens.includes(DateToken.DayOfMonth_withOrdinal));
}
function range(settings, date, weekStartsOn, formatToUse, biWeek = void 0, options) {
	const start = biWeek === void 0 ? startOfWeek(date, weekStartsOn, options) : startOfBiWeek(date, biWeek, weekStartsOn, options);
	const end = biWeek === void 0 ? endOfWeek(date, weekStartsOn, options) : endOfBiWeek(date, biWeek, weekStartsOn, options);
	return formatIntl(settings, start, formatToUse, options) + " - " + formatIntl(settings, end, formatToUse, options);
}
function updatePeriodTypeWithWeekStartsOn(weekStartsOn, periodType) {
	if (periodType === PeriodType.Week) periodType = [
		PeriodType.WeekSun,
		PeriodType.WeekMon,
		PeriodType.WeekTue,
		PeriodType.WeekWed,
		PeriodType.WeekThu,
		PeriodType.WeekFri,
		PeriodType.WeekSat
	][weekStartsOn];
	else if (periodType === PeriodType.BiWeek1) periodType = [
		PeriodType.BiWeek1Sun,
		PeriodType.BiWeek1Mon,
		PeriodType.BiWeek1Tue,
		PeriodType.BiWeek1Wed,
		PeriodType.BiWeek1Thu,
		PeriodType.BiWeek1Fri,
		PeriodType.BiWeek1Sat
	][weekStartsOn];
	else if (periodType === PeriodType.BiWeek2) periodType = [
		PeriodType.BiWeek2Sun,
		PeriodType.BiWeek2Mon,
		PeriodType.BiWeek2Tue,
		PeriodType.BiWeek2Wed,
		PeriodType.BiWeek2Thu,
		PeriodType.BiWeek2Fri,
		PeriodType.BiWeek2Sat
	][weekStartsOn];
	return periodType;
}
function formatDateWithLocale(settings, date, periodType, options = {}) {
	if (typeof date === "string") date = parseDate(date);
	if (date == null || isNaN(date)) return "";
	const weekStartsOn = options.weekStartsOn ?? settings.formats.dates.weekStartsOn;
	const { day, dayTime, timeOnly, hour, minute, second, millisecond, week, month, monthsYear, year } = settings.formats.dates.presets;
	periodType = typeof periodType === "string" ? getPeriodTypeByCode(periodType) : periodType ?? PeriodType.Day;
	periodType = updatePeriodTypeWithWeekStartsOn(weekStartsOn, periodType) ?? periodType;
	/** Resolve a preset given the chosen variant */
	function rv(preset) {
		if (options.variant === "custom") return options.custom ?? preset.default;
		else if (options.custom && !options.variant) return options.custom;
		return preset[options.variant ?? "default"];
	}
	const dt = date;
	const utcOptions = { utc: options.utc };
	const fmt = (value, format) => formatIntl(settings, value, format, utcOptions);
	const rng = (weekStartsOn, format, biWeek) => range(settings, dt, weekStartsOn, format, biWeek, utcOptions);
	switch (periodType) {
		case PeriodType.Custom: return fmt(date, options.custom);
		case PeriodType.Day: return fmt(date, rv(day));
		case PeriodType.DayTime: return fmt(date, rv(dayTime));
		case PeriodType.TimeOnly: return fmt(date, rv(timeOnly));
		case PeriodType.Hour: return fmt(date, rv(hour));
		case PeriodType.Minute: return fmt(date, rv(minute));
		case PeriodType.Second: return fmt(date, rv(second));
		case PeriodType.Millisecond: return fmt(date, rv(millisecond));
		case PeriodType.Week:
		case PeriodType.WeekSun: return rng(0, rv(week));
		case PeriodType.WeekMon: return rng(1, rv(week));
		case PeriodType.WeekTue: return rng(2, rv(week));
		case PeriodType.WeekWed: return rng(3, rv(week));
		case PeriodType.WeekThu: return rng(4, rv(week));
		case PeriodType.WeekFri: return rng(5, rv(week));
		case PeriodType.WeekSat: return rng(6, rv(week));
		case PeriodType.Month: return fmt(date, rv(month));
		case PeriodType.MonthYear: return fmt(date, rv(monthsYear));
		case PeriodType.Quarter: return [fmt(startOfInterval(options.utc ? "utcQuarter" : "quarter", date), rv(month)), fmt(endOfInterval(options.utc ? "utcQuarter" : "quarter", date), rv(monthsYear))].join(" - ");
		case PeriodType.CalendarYear: return fmt(date, rv(year));
		case PeriodType.FiscalYearOctober:
			const fiscalYear = getFiscalYear(date, utcOptions);
			return fmt(options.utc ? new Date(Date.UTC(fiscalYear, 0, 1)) : new Date(fiscalYear, 0, 1), rv(year));
		case PeriodType.BiWeek1:
		case PeriodType.BiWeek1Sun: return rng(0, rv(week), 1);
		case PeriodType.BiWeek1Mon: return rng(1, rv(week), 1);
		case PeriodType.BiWeek1Tue: return rng(2, rv(week), 1);
		case PeriodType.BiWeek1Wed: return rng(3, rv(week), 1);
		case PeriodType.BiWeek1Thu: return rng(4, rv(week), 1);
		case PeriodType.BiWeek1Fri: return rng(5, rv(week), 1);
		case PeriodType.BiWeek1Sat: return rng(6, rv(week), 1);
		case PeriodType.BiWeek2:
		case PeriodType.BiWeek2Sun: return rng(0, rv(week), 2);
		case PeriodType.BiWeek2Mon: return rng(1, rv(week), 2);
		case PeriodType.BiWeek2Tue: return rng(2, rv(week), 2);
		case PeriodType.BiWeek2Wed: return rng(3, rv(week), 2);
		case PeriodType.BiWeek2Thu: return rng(4, rv(week), 2);
		case PeriodType.BiWeek2Fri: return rng(5, rv(week), 2);
		case PeriodType.BiWeek2Sat: return rng(6, rv(week), 2);
		default: return date.toISOString();
	}
}
/**
* Return new Date using UTC date/time as local date/time
*/
function utcToLocalDate(date) {
	date = date instanceof Date ? date : typeof date === "string" ? new Date(date) : /* @__PURE__ */ new Date();
	const d = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds());
	d.setFullYear(date.getUTCFullYear());
	return d;
}
var DATE_FORMAT = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+|)?(Z|(-|\+)\d{2}:\d{2}?)?)?)?$/;
/**
* Determine if string is valid date string
* - Date-only (yyyy-mm-dd)
* - Date with time (yyyy-mm-ddThh:mm:ss)
* - Date with time and timezone (yyyy-mm-ddThh:mm:ssZ)
* - Date with time and offset (yyyy-mm-ddThh:mm:ss-ZZ:ZZ)
* - Date with time and 3 digit milliseconds (yyyy-mm-ddThh:mm:ss.sss) with or without timezone / offset
* - Date with time and 7 digit milliseconds (yyyy-mm-ddThh:mm:ss.sssssss) with or without timezone / offset
*/
function isStringDate(value) {
	return DATE_FORMAT.test(value);
}
/**
* Determine if string is a date string with time (yyyy-mm-ddThh:mm:ss)
*/
function isStringDateWithTime(value) {
	return isStringDate(value) && value.includes("T");
}
/** Parse a date string as a local Date if no timezone is specified
* @param dateStr - The date string to parse
* @param format - The format of the date string. If not provided, expects ISO 8601 format.
*   - If provided, will use the format to parse the date string.
*   - Supports Unicode or strftime date format strings, but will be converted to applicable strftime format before parsing.
* @returns A Date object
*/
function parseDate(dateStr, format) {
	if (format) {
		let strftimeFormat = format;
		if (!format.includes("%")) strftimeFormat = convertUnicodeToStrftime(format);
		return timeParse(strftimeFormat)(dateStr) ?? /* @__PURE__ */ new Date("Invalid Date");
	}
	if (!isStringDate(dateStr)) return /* @__PURE__ */ new Date("Invalid Date");
	if (isStringDateWithTime(dateStr)) return new Date(dateStr);
	const [date, time] = dateStr.split("T");
	const [year, month, day] = date.split("-").map(Number);
	if (time) {
		const [hour, minute, second] = time.split(":").map(Number);
		return new Date(year, month - 1, day, hour, minute, second);
	} else return new Date(year, month - 1, day);
}
/** Custom time interval for quarters */
var timeQuarter = timeInterval$1((date) => {
	date.setMonth(date.getMonth() - date.getMonth() % 3, 1);
	date.setHours(0, 0, 0, 0);
}, (date, step) => date.setMonth(date.getMonth() + step * 3, 1), (start, end) => (end.getTime() - start.getTime()) / 7776e6, (date) => date.getMonth());
/**
* Custom time interval for quarters, in UTC.
*
* The UTC counterpart of {@link timeQuarter} — d3-time has no quarter interval of either
* kind, so this mirrors the local implementation using the UTC accessors.
*/
var utcQuarter = timeInterval$1((date) => {
	date.setUTCMonth(date.getUTCMonth() - date.getUTCMonth() % 3, 1);
	date.setUTCHours(0, 0, 0, 0);
}, (date, step) => date.setUTCMonth(date.getUTCMonth() + step * 3, 1), (start, end) => (end.getTime() - start.getTime()) / 7776e6, (date) => date.getUTCMonth());
/**
* Get a time interval function by name.
*
* Every interval has a `utc`-prefixed counterpart (`'utcDay'`, `'utcMonth'`, ...) that floors
* and offsets on UTC boundaries instead of local ones, so it is unaffected by the ambient
* timezone or by DST. Because these are plain names, they work anywhere an interval name is
* accepted — `startOfInterval('utcDay', date)`, `intervalOffset('utcMonth', date, -1)`, etc.
*/
function timeInterval(name) {
	switch (name) {
		case "millisecond": return millisecond;
		case "second": return second;
		case "minute": return timeMinute;
		case "hour": return timeHour;
		case "day": return timeDay;
		case "week": return timeSunday;
		case "month": return timeMonth;
		case "quarter": return timeQuarter;
		case "year": return timeYear;
		case "utcMillisecond": return millisecond;
		case "utcSecond": return second;
		case "utcMinute": return utcMinute;
		case "utcHour": return utcHour;
		case "utcDay": return utcDay;
		case "utcWeek": return utcSunday;
		case "utcMonth": return utcMonth;
		case "utcQuarter": return utcQuarter;
		case "utcYear": return utcYear;
	}
}
function startOfInterval(interval, date) {
	interval = typeof interval === "string" ? timeInterval(interval) : interval;
	if (date === void 0) return (date) => new Date(interval.floor(date));
	return new Date(interval.floor(date));
}
function endOfInterval(interval, date) {
	interval = typeof interval === "string" ? timeInterval(interval) : interval;
	if (date === void 0) return (date) => /* @__PURE__ */ new Date(interval.offset(interval.floor(date), 1).getTime() - 1);
	return /* @__PURE__ */ new Date(interval.offset(interval.floor(date), 1).getTime() - 1);
}
/** Add or subtract an interval from a date */
function intervalOffset(interval, date, offset) {
	interval = typeof interval === "string" ? timeInterval(interval) : interval;
	return interval.offset(date, offset);
}
function intervalDifference(interval, date1, date2) {
	interval = typeof interval === "string" ? timeInterval(interval) : interval;
	if (date1 === void 0 || date2 === void 0) return (date1, date2) => interval.count(date1, date2);
	return interval.count(date1, date2);
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/dom.js
/**
* Get pointer coordinates relative to node/container
* Matches event.layerX/Y, but is deprecated (https://developer.mozilla.org/en-US/docs/Web/API/MouseEvent/layerX).
* Also similar but not identical to event.offsetX/Y
*/
function localPoint(event, node) {
	if (!node) node = event.currentTarget ?? event.target;
	if (!node || !event) return {
		x: 0,
		y: 0
	};
	const coords = getPointFromEvent(event);
	const svg = isSVGElement(node) ? node.ownerSVGElement : node;
	const screenCTM = isSVGGraphicsElement(svg) ? svg.getScreenCTM() : null;
	if (isSVGSVGElement(svg) && screenCTM) {
		let point = svg.createSVGPoint();
		point.x = coords.x;
		point.y = coords.y;
		point = point.matrixTransform(screenCTM.inverse());
		return {
			x: point.x,
			y: point.y
		};
	}
	const rect = node.getBoundingClientRect();
	return {
		x: coords.x - rect.left - node.clientLeft,
		y: coords.y - rect.top - node.clientTop
	};
}
function getPointFromEvent(event) {
	if (!event) return {
		x: 0,
		y: 0
	};
	if (isTouchEvent(event)) return event.changedTouches.length > 0 ? {
		x: event.changedTouches[0].clientX,
		y: event.changedTouches[0].clientY
	} : {
		x: 0,
		y: 0
	};
	return {
		x: event.clientX,
		y: event.clientY
	};
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/number.js
function getFormatNumber(settings, style) {
	const { numbers } = settings.formats;
	const styleSettings = style && style != "none" ? numbers[style] : {};
	return {
		...numbers.defaults,
		...styleSettings
	};
}
function formatNumberWithLocale(settings, number, style, options = {}) {
	if (number == null) return "";
	if (style === "none") return `${number}`;
	if (style == null) style = Number.isInteger(number) ? "integer" : "decimal";
	const defaults = getFormatNumber(settings, style);
	const value = Intl.NumberFormat(settings.locale, {
		...defaults,
		...style !== "default" && { style },
		minimumFractionDigits: options.fractionDigits ?? defaults.fractionDigits,
		maximumFractionDigits: options.fractionDigits ?? defaults.fractionDigits,
		...omitNil(options),
		...style === "currencyRound" && {
			style: "currency",
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		},
		...style === "percentRound" && {
			style: "percent",
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		},
		...style === "metric" && {
			style: "decimal",
			notation: "compact",
			minimumFractionDigits: 0
		},
		...style === "integer" && {
			style: "decimal",
			minimumFractionDigits: 0,
			maximumFractionDigits: 0
		}
	}).format(number);
	let suffix = options.suffix ?? "";
	if (suffix && Math.abs(number) >= 2 && options.suffixExtraIfMany !== "") suffix += options.suffixExtraIfMany ?? "s";
	return `${value}${suffix}`;
}
/**
* Round to the number of decimals (ex. round(123.45, 1) => 123.5)
*/
function round(value, decimals) {
	return Number(value.toFixed(decimals));
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/duration.js
var DurationUnits;
(function(DurationUnits) {
	DurationUnits[DurationUnits["Year"] = 0] = "Year";
	DurationUnits[DurationUnits["Day"] = 1] = "Day";
	DurationUnits[DurationUnits["Hour"] = 2] = "Hour";
	DurationUnits[DurationUnits["Minute"] = 3] = "Minute";
	DurationUnits[DurationUnits["Second"] = 4] = "Second";
	DurationUnits[DurationUnits["Millisecond"] = 5] = "Millisecond";
})(DurationUnits || (DurationUnits = {}));
var Duration = class {
	#milliseconds = 0;
	#seconds = 0;
	#minutes = 0;
	#hours = 0;
	#days = 0;
	#years = 0;
	constructor(options = {}) {
		const startDate = typeof options.start === "string" ? parseDate(options.start) : options.start;
		const endDate = typeof options.end === "string" ? parseDate(options.end) : options.end;
		const differenceInMs = startDate ? Math.abs(Number(endDate || /* @__PURE__ */ new Date()) - Number(startDate)) : void 0;
		if (!Number.isFinite(differenceInMs) && options.duration == null) return;
		this.#milliseconds = options.duration?.milliseconds ?? differenceInMs ?? 0;
		this.#seconds = options.duration?.seconds ?? 0;
		this.#minutes = options.duration?.minutes ?? 0;
		this.#hours = options.duration?.hours ?? 0;
		this.#days = options.duration?.days ?? 0;
		this.#years = options.duration?.years ?? 0;
		if (this.#milliseconds >= 1e3) {
			const carrySeconds = (this.#milliseconds - this.#milliseconds % 1e3) / 1e3;
			this.#seconds += carrySeconds;
			this.#milliseconds = this.#milliseconds - carrySeconds * 1e3;
		}
		if (this.#seconds >= 60) {
			const carryMinutes = (this.#seconds - this.#seconds % 60) / 60;
			this.#minutes += carryMinutes;
			this.#seconds = this.#seconds - carryMinutes * 60;
		}
		if (this.#minutes >= 60) {
			const carryHours = (this.#minutes - this.#minutes % 60) / 60;
			this.#hours += carryHours;
			this.#minutes = this.#minutes - carryHours * 60;
		}
		if (this.#hours >= 24) {
			const carryDays = (this.#hours - this.#hours % 24) / 24;
			this.#days += carryDays;
			this.#hours = this.#hours - carryDays * 24;
		}
		if (this.#days >= 365) {
			const carryYears = (this.#days - this.#days % 365) / 365;
			this.#years += carryYears;
			this.#days = this.#days - carryYears * 365;
		}
	}
	get years() {
		return this.#years;
	}
	get days() {
		return this.#days;
	}
	get hours() {
		return this.#hours;
	}
	get minutes() {
		return this.#minutes;
	}
	get seconds() {
		return this.#seconds;
	}
	get milliseconds() {
		return this.#milliseconds;
	}
	valueOf() {
		return this.#milliseconds + this.#seconds * 1e3 + this.#minutes * 60 * 1e3 + this.#hours * 60 * 60 * 1e3 + this.#days * 24 * 60 * 60 * 1e3 + this.#years * 365 * 24 * 60 * 60 * 1e3;
	}
	toJSON() {
		return {
			years: this.#years,
			days: this.#days,
			hours: this.#hours,
			minutes: this.#minutes,
			seconds: this.#seconds,
			milliseconds: this.#milliseconds
		};
	}
	format(options = {}) {
		const { minUnits = 99, totalUnits = 99, fractional = false, variant = "short" } = options;
		let sentenceArr = [];
		const unitNames = variant === "short" ? [
			"y",
			"d",
			"h",
			"m",
			"s",
			"ms"
		] : [
			"years",
			"days",
			"hours",
			"minutes",
			"seconds",
			"milliseconds"
		];
		const filteredUnitValues = [
			this.years,
			this.days,
			this.hours,
			this.minutes,
			this.seconds,
			this.milliseconds
		].filter((x, i) => i <= minUnits);
		for (let [i, unitValue] of filteredUnitValues.entries()) {
			if (sentenceArr.length >= totalUnits) break;
			let unitName = unitNames[i];
			const isLastUnit = i === filteredUnitValues.length - 1 || unitValue !== 0 && sentenceArr.length + 1 >= totalUnits;
			if (fractional && isLastUnit) switch (i) {
				case DurationUnits.Millisecond: break;
				case DurationUnits.Second:
					unitValue += round(this.milliseconds / 1e3, 2);
					break;
				case DurationUnits.Minute:
					unitValue += round(this.seconds / 60, 2);
					break;
				case DurationUnits.Hour:
					unitValue += round(this.minutes / 60, 2);
					break;
				case DurationUnits.Day:
					unitValue += round(this.hours / 24, 2);
					break;
				case DurationUnits.Year: unitValue += round(this.days / 365, 2);
			}
			if (unitValue !== 0 || sentenceArr.length === 0 && isLastUnit) switch (variant) {
				case "short":
					sentenceArr.push(unitValue + unitName);
					break;
				case "long":
					if (unitValue === 1) unitName = unitName.slice(0, -1);
					sentenceArr.push(unitValue + " " + unitName);
			}
		}
		return sentenceArr.join(variant === "long" ? " and " : " ");
	}
	toString() {
		return this.format();
	}
	/**
	* Returns the ISO 8601 duration string representation of the duration.
	* @returns ISO 8601 duration string (e.g. "P3Y6M4DT12H30M5S")
	* @see https://en.wikipedia.org/wiki/ISO_8601#Durations
	*/
	toISOString() {
		let str = "P";
		if (this.#years) str += this.#years + "Y";
		if (this.#days) str += this.#days + "D";
		if (this.#hours || this.#minutes || this.#seconds || this.#milliseconds) str += "T";
		if (this.#hours) str += this.#hours + "H";
		if (this.#minutes) str += this.#minutes + "M";
		if (this.#seconds || this.#milliseconds) {
			str += this.#seconds;
			if (this.#milliseconds) str += "." + this.#milliseconds;
			str += "S";
		}
		if (str === "P") str = "PT0S";
		return str;
	}
};
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/format.js
function format(value, formatOrConfig, options) {
	if (typeof formatOrConfig === "object") return formatWithLocale(formatOrConfig.locale ? createLocaleSettings({ locale: formatOrConfig.locale }) : defaultLocale, value, formatOrConfig.type, formatOrConfig.options);
	return formatWithLocale(defaultLocale, value, formatOrConfig, options);
}
function formatWithLocale(settings, value, formatOrConfig, options) {
	const format = formatOrConfig && typeof formatOrConfig === "object" && "type" in formatOrConfig ? formatOrConfig.type : formatOrConfig;
	const formatOptions = formatOrConfig && typeof formatOrConfig === "object" && "type" in formatOrConfig && "options" in formatOrConfig ? formatOrConfig.options : options;
	if (typeof format === "function") return format(value);
	else if (value instanceof Date || isStringDate(value) || format && (format in PeriodType || Object.values(periodTypeMappings).includes(format))) return formatDateWithLocale(settings, value, format, formatOptions);
	else if (typeof value === "number") return formatNumberWithLocale(settings, value, format, formatOptions);
	else if (typeof value === "string") return value;
	else if (value == null) return "";
	else return `${value}`;
}
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/env.js
var browser = typeof window !== "undefined";
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/logger.js
var logLevels = [
	"TRACE",
	"DEBUG",
	"INFO",
	"WARN",
	"ERROR"
];
/**
* Enable:
*   localStorage.logger = 'SelectField'
*   localStorage.logger = 'SelectField:INFO'
*   localStorage.logger = 'SelectField,Dialog'
*   localStorage.logger = 'SelectField:INFO,Dialog'
*/
var Logger = class {
	name;
	constructor(name) {
		this.name = name;
	}
	trace(...message) {
		this.log("TRACE", ...message);
	}
	debug(...message) {
		this.log("DEBUG", ...message);
	}
	info(...message) {
		this.log("INFO", ...message);
	}
	warn(...message) {
		this.log("WARN", ...message);
	}
	error(...message) {
		this.log("ERROR", ...message);
	}
	log(level, ...message) {
		const enabledLogger = (browser ? localStorage.getItem("logger")?.split(",").map((x) => x.split(":")) ?? [] : []).find((x) => x[0] === this.name);
		if (enabledLogger != null && logLevels.indexOf(level) >= logLevels.indexOf(enabledLogger[1] ?? "DEBUG")) switch (level) {
			case "TRACE":
				console.trace(`%c${this.name} %c${level}`, "color: hsl(200deg, 10%, 50%)", "color: hsl(200deg, 40%, 50%)", ...message);
				break;
			case "DEBUG":
				console.log(`%c${this.name} %c${level}`, "color: hsl(200deg, 10%, 50%)", "color: hsl(200deg, 40%, 50%)", ...message);
				break;
			case "INFO":
				console.log(`%c${this.name} %c${level}`, "color: hsl(200deg, 10%, 50%)", "color: hsl(60deg, 100%, 50%)", ...message);
				break;
			case "WARN":
				console.warn(`%c${this.name} %c${level}`, "color: hsl(200deg, 10%, 50%)", "color: hsl(30deg, 100%, 50%)", ...message);
				break;
			case "ERROR": console.warn(`%c${this.name} %c${level}`, "color: hsl(200deg, 10%, 50%)", "color: hsl(0deg, 100%, 50%)", ...message);
		}
	}
};
// node_modules/.pnpm/@layerstack+utils@2.0.0-next.20/node_modules/@layerstack/utils/dist/sort.js
function sortFunc(value, direction = "asc") {
	const sortDirection = direction === "asc" ? 1 : -1;
	return (a, b) => {
		const valueFn = propAccessor(value);
		const aValue = valueFn(a);
		const bValue = valueFn(b);
		if (aValue == null || bValue == null) {
			if (aValue == null && bValue != null) return -sortDirection;
			else if (aValue != null && bValue == null) return sortDirection;
			else return 0;
		}
		return aValue < bValue ? -sortDirection : aValue > bValue ? sortDirection : 0;
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/dataProp.js
/**
* Returns true if the value is a data-space prop (string or function),
* meaning it needs scale resolution rather than being a direct pixel value.
*/
function isDataProp(value) {
	return typeof value === "string" || typeof value === "function";
}
/**
* Returns true if ANY of the provided values is a data-space prop.
* Used to detect whether a component should enter "data mode".
*/
function hasAnyDataProp(...values) {
	return values.some((v) => v !== void 0 && isDataProp(v));
}
/**
* Resolves a DataProp value for a specific data item through a scale.
*
* - `number`: returned directly (pixel value, no scale)
* - `string`: used as property path on data item, result passed through scale
* - `function`: called with data item, result passed through scale
* - `undefined`/`null`: returns defaultValue
*
* If no scale is provided and the raw value is numeric, it passes through directly.
*/
function resolveDataProp(value, d, scale, defaultValue = 0) {
	if (value === void 0 || value === null) return defaultValue;
	if (typeof value === "number") return value;
	let rawValue;
	if (typeof value === "string") rawValue = get(d, value);
	else if (typeof value === "function") rawValue = value(d);
	else return defaultValue;
	if (scale) {
		const result = scale(rawValue);
		return typeof result === "number" && isFinite(result) ? result : defaultValue;
	}
	return typeof rawValue === "number" ? rawValue : defaultValue;
}
/**
* Extract the raw value from a DataProp without applying any scale.
* Numbers pass through, strings do property lookup, functions are called.
*/
function extractRawDataValue(value, d) {
	if (value === void 0 || value === null) return void 0;
	if (typeof value === "number") return value;
	if (typeof value === "string") return get(d, value);
	if (typeof value === "function") return value(d);
}
/**
* Resolve a pair of x/y DataProps through a geo projection.
* x = longitude, y = latitude → projection([lon, lat]) → [px, py]
*/
function resolveGeoDataPair(xProp, yProp, d, projection, defaults = [0, 0]) {
	const rawX = extractRawDataValue(xProp, d);
	const rawY = extractRawDataValue(yProp, d);
	if (rawX == null || rawY == null) return defaults;
	return projection([rawX, rawY]) ?? defaults;
}
/**
* Resolves a ColorProp for a specific data item, optionally through a color scale.
*
* - `string`: checks if `get(d, value)` is defined → data property, passed through cScale.
*   Otherwise returns the string as a literal CSS color.
* - `function`: called with data item, result passed through cScale.
* - `undefined`/`null`: returns undefined.
*/
/**
* Returns true if the string looks like a CSS color value rather than a data property name.
* Matches: `#hex`, and functional notation like `rgb(...)`, `hsl(...)`, `var(...)`,
* `url(...)`, `color-mix(...)`, etc.
*/
function isCSSColor(value) {
	return value.startsWith("#") || value.includes("(");
}
/**
* The data property a color prop names, or `undefined` when it's a CSS color literal (or names
* nothing in the data).
*/
function colorPropDataKey(value, d) {
	if (typeof value !== "string" || isCSSColor(value)) return void 0;
	return d != null && get(d, value) !== void 0 ? value : void 0;
}
/**
* The data property a color prop names when it holds categories, so marks that draw one shape per
* series can infer their grouping from `stroke` / `fill` without also needing `g="fruit"`.
*
* As with the chart's own `c`, categories are labels rather than measurements: a number (or date)
* is a ramp to color along, so `stroke="z"` colors a line by its height rather than cutting it at
* every one.
*/
function colorPropGroupKey(value, d) {
	const key = colorPropDataKey(value, d);
	if (key == null) return void 0;
	const first = get(d, key);
	return typeof first === "string" || typeof first === "boolean" ? key : void 0;
}
function resolveColorProp(value, d, cScale, ...args) {
	if (value === void 0 || value === null) return void 0;
	if (typeof value === "function") {
		const rawValue = value(d, ...args);
		if (rawValue === void 0 || rawValue === null) return void 0;
		if (typeof rawValue === "string" && isCSSColor(rawValue)) return rawValue;
		return scaled(rawValue, cScale);
	}
	if (typeof value === "string") {
		if (isCSSColor(value)) return value;
		const dataValue = get(d, value);
		if (dataValue !== void 0) return scaled(dataValue, cScale);
		return value;
	}
	if (typeof value === "object") return value;
}
/**
* Put a value through the color scale, keeping the value itself when the scale has nothing for it.
* A scale derived from `series` colors only covers the series keys, so anything else — a value the
* chart happens to colour by, say — behaves as it would with no scale at all.
*/
function scaled(value, cScale) {
	const result = cScale ? cScale(value) : void 0;
	return result != null ? String(result) : String(value);
}
/**
* Resolves a StyleProp for a specific data item.
* If the value is a function, calls it with the data item.
* Otherwise returns the static value.
*/
function resolveStyleProp(value, d, ...args) {
	if (value === void 0) return void 0;
	if (typeof value === "function") return value(d, ...args);
	return value;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/common.js
function accessor(prop) {
	if (Array.isArray(prop)) return (d) => prop.map((p) => accessor(p)(d));
	else if (typeof prop === "function") return prop;
	else if (typeof prop === "string" || typeof prop === "number") {
		if (typeof prop === "number" || !prop.includes(".") && !prop.includes("[")) return (d) => d == null ? void 0 : d[prop];
		return (d) => get(d, prop);
	} else return (d) => d;
}
/** Guarantee chart data is an array */
function chartDataArray(data) {
	if (data == null) return [];
	else if (Array.isArray(data)) return data;
	else if ("nodes" in data) return data.nodes;
	else if ("descendants" in data) return data.descendants();
	return [];
}
function defaultChartPadding(options = {}) {
	const { axis = true, legend = false, top, left, bottom, right } = options;
	if (axis === false) return;
	return {
		top: top ?? (axis === true || axis === "y" ? 4 : 0),
		left: left ?? (axis === true || axis === "y" ? 20 : 0),
		bottom: (bottom ?? (axis === true || axis === "x" ? 20 : 0)) + (legend ? 32 : 0),
		right: right ?? (axis === true || axis === "x" ? 4 : 0)
	};
}
/**
* Compare two scale/domain values, treating boxed values such as `Date` as equal when they
* represent the same instant.  `null` and `undefined` are equal to each other.
*
* Uses `valueOf()` rather than d3's `+a === +b` idiom: numeric coercion turns the string values
* of a band/point scale into `NaN`, so identical categories would never compare equal.
*/
function isEqualValue(a, b) {
	return a?.valueOf() === b?.valueOf();
}
/**
* Find the first instance within `data` with the same value as `original` using prop accessor.
* Handles complex objects such as `Date` by invoking `.valueOf()`
*
* `within` narrows the candidates — a facet panel's `has`, where the same value recurs per panel.
*/
function findRelatedData(data, original, accessor, within) {
	if (data.includes(original)) return original;
	const value = accessor(original);
	return data.find((d) => isEqualValue(accessor(d), value) && (!within || within(d)));
}
/**
* Return the object if the value is an object, otherwise return null.
* Functions (including Snippet types) are treated as non-objects and return null.
*/
function getObjectOrNull(value) {
	if (typeof value === "object") return value;
	if (value === void 0) return void 0;
	return null;
}
/**
* Call with args if function, otherwise return the value.
*/
function resolveMaybeFn(value, ...args) {
	return typeof value === "function" ? value(...args) : value;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/facet.js
/**
* The panel a component is rendering into, or `undefined` outside a faceted chart.
*
* Read during init, as with any context.  Returns a getter so reads stay current as the panels
* are rebuilt.  Marks usually want `getMarkData()` rather than this.
*/
var [_getFacetPanel, _setFacetPanel, _hasFacetPanel] = createContext();
function getFacetPanel() {
	return _hasFacetPanel() ? _getFacetPanel() : void 0;
}
/**
* Set the panel for a subtree, or clear it with `undefined` — which is what the grid's own
* furniture wants, since it belongs to the whole grid rather than to any one panel.
*/
function setFacetPanel(getPanel) {
	return _setFacetPanel(getPanel);
}
/**
* Resolves the rows a mark should draw: its own `data` when given, else its series' `data`
* narrowed to the panel it's rendering into, else that panel's rows, else the chart's.
*
* A mark's own `data` is drawn whole in every panel — that's how a mark opts out of faceting.  A
* series' `data` is the chart's rows in another shape, so it's faceted the same way they are.
*
* Call during init (a component's setup, or a state class field initializer) — it reads context —
* then call the returned resolver from wherever the data is needed, including inside a `$derived`.
*
* Marks resolve this rather than the chart context being swapped underneath them, so what a mark
* draws stays visible at its own call site.
*/
function getMarkData() {
	const ctx = getChartContext();
	const panel = getFacetPanel();
	return (own, series) => {
		if (own != null) return chartDataArray(own);
		const p = panel?.();
		if (series != null) return p ? series.filter((d) => p.has(d)) : series;
		return chartDataArray(p?.data ?? ctx.data);
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/geo.js
/**
* Access or set the current GeoContext.
*/
var [_getGeo, _setGeo, _hasGeo] = createContext();
function getGeoContext() {
	return _hasGeo() ? _getGeo() : { projection: void 0 };
}
function setGeoContext(geo) {
	return _setGeo(geo);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/isometric.js
/**
* A getter for the `isometric` matrix the enclosing layer draws through, `null` when the chart is
* flat or the layer has `ignoreTransform`.
*/
var [_getLayerIsometric, _setLayerIsometric, _hasLayerIsometric] = createContext();
function getLayerIsometric() {
	return _hasLayerIsometric() ? _getLayerIsometric() : () => null;
}
function setLayerIsometric(getMatrix) {
	return _setLayerIsometric(getMatrix);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/path.js
/**
* SVG path `d` attribute for a rectangle with per-corner rounding.
* Corners are ordered `[top-left, top-right, bottom-right, bottom-left]`
* (matching CSS `border-radius` shorthand). Path is drawn clockwise from
* the top-left corner.
*/
function roundedRectPath(x, y, width, height, [tl, tr, br, bl]) {
	const topEdge = width - tl - tr;
	const rightEdge = height - tr - br;
	const bottomEdge = width - br - bl;
	const leftEdge = height - bl - tl;
	return [
		`M${x + tl},${y}`,
		`h${topEdge}`,
		tr > 0 ? `a${tr},${tr} 0 0 1 ${tr},${tr}` : "",
		`v${rightEdge}`,
		br > 0 ? `a${br},${br} 0 0 1 ${-br},${br}` : "",
		`h${-bottomEdge}`,
		bl > 0 ? `a${bl},${bl} 0 0 1 ${-bl},${-bl}` : "",
		`v${-leftEdge}`,
		tl > 0 ? `a${tl},${tl} 0 0 1 ${tl},${-tl}` : "",
		"z"
	].filter(Boolean).join(" ");
}
/**
* Normalize a dash-array value (CSS `stroke-dasharray`) to a numeric array.
* Accepts `"4 2"`, `"4,2"`, `[4, 2]`, or a single number (e.g. `4` → `[4, 4]`).
* Returns `null` when the input is empty or all zeros (i.e. solid stroke).
*/
function parseDashArray(value) {
	if (value == null || value === "" || value === "none") return null;
	let arr;
	if (typeof value === "number") arr = [value, value];
	else if (Array.isArray(value)) arr = value.filter((n) => Number.isFinite(n));
	else arr = value.split(/[\s,]+/).filter((s) => s.length > 0).map((s) => Number(s.replace("px", ""))).filter((n) => Number.isFinite(n));
	if (arr.length === 0 || arr.every((n) => n === 0)) return null;
	if (arr.length % 2 === 1) arr = [...arr, ...arr];
	return arr;
}
/**
* Build a CSS `repeating-linear-gradient` string approximating a `stroke-dasharray`
* pattern along a horizontal line (use with `background` on a rotated `<div>`).
* Alternates stops between `color` (dash) and `transparent` (gap) to match SVG.
*/
function dashArrayToGradient(dashArray, color, direction = "to right") {
	const stops = [];
	let offset = 0;
	for (let i = 0; i < dashArray.length; i++) {
		const length = dashArray[i];
		const c = i % 2 === 0 ? color : "transparent";
		stops.push(`${c} ${offset}px ${offset + length}px`);
		offset += length;
	}
	return `repeating-linear-gradient(${direction}, ${stops.join(", ")})`;
}
/** Flatten all `y` coordinates to `0` */
function flattenPathData(pathData, yOverride = 0) {
	let result = pathData;
	result = result.replace(/([MLTQCSAZ])(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (match, command, x, y) => {
		return `${command}${x},${yOverride}`;
	});
	result = result.replace(/([v])(-?\d*\.?\d+)/g, (match, command, l) => {
		return `${command}0`;
	});
	result = result.replace(/a(-?\d*\.?\d+),(-?\d*\.?\d+) (\d+) (\d+) (\d+) (-?\d*\.?\d+),(-?\d*\.?\d+)/g, (match, rx, ry, rot, large, sweep, dx, dy) => {
		return `a${rx},0 ${rot} ${large} ${sweep} ${dx},0`;
	});
	return result;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/isometric.js
/** The tilt at which both axes meet the horizontal at 30° */
var ISOMETRIC_TILT = Math.acos(Math.tan(Math.PI / 6)) * 180 / Math.PI;
function applyMatrix(m, point) {
	return {
		x: m.a * point.x + m.c * point.y + m.e,
		y: m.b * point.x + m.d * point.y + m.f
	};
}
/** The matrix undoing `m`, or `null` when it collapses the plane (ex. `tilt: 90`) */
function invertMatrix(m) {
	const det = m.a * m.d - m.b * m.c;
	if (det === 0) return null;
	return {
		a: m.d / det,
		b: -m.b / det,
		c: -m.c / det,
		d: m.a / det,
		e: (m.c * m.f - m.d * m.e) / det,
		f: (m.b * m.e - m.a * m.f) / det
	};
}
/** `m` after `n` — the matrix applying `n` first, then `m` */
function multiplyMatrix(m, n) {
	return {
		a: m.a * n.a + m.c * n.b,
		b: m.b * n.a + m.d * n.b,
		c: m.a * n.c + m.c * n.d,
		d: m.b * n.c + m.d * n.d,
		e: m.a * n.e + m.c * n.f + m.e,
		f: m.b * n.e + m.d * n.f + m.f
	};
}
/** `m` as an SVG / CSS `matrix()` transform function */
function matrixToString(m) {
	return `matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;
}
/**
* `m`'s linear part inverted: applied about a point, it draws what's there facing the viewer.
* `null` when there's nothing to cancel or `m` collapses the plane.
*/
function viewportMatrix(m) {
	return m ? invertMatrix({
		...m,
		e: 0,
		f: 0
	}) : null;
}
/**
* A check reporting whether `getLift` has changed since it last ran: a path built through it
* then moved only because the view turned, and should follow at once rather than ease.
*/
function liftChanged(getLift) {
	let last;
	return () => {
		const lift = run(getLift);
		const changed = last !== void 0 && (lift?.x !== last?.x || lift?.y !== last?.y);
		last = lift;
		return changed;
	};
}
/**
* How far one pixel of a mark's `z` raises it on the plot — the chart's `isometricLift` — or `null`
* when it stands on the floor.  Raised by a numeric `z` in pixel mode, and in data mode by any `z`,
* or the chart's when `inherit`.  Reads the view only once there's a `z`, so a mark without one
* doesn't follow it.
*/
function markLift(ctx, layerMatrix, z, dataMode, inherit = true) {
	if (!(dataMode ? z != null || inherit && ctx.props.z != null : typeof z === "number") || !layerMatrix()) return null;
	const lift = ctx.isometricLift;
	return lift && (lift.x !== 0 || lift.y !== 0) ? lift : null;
}
/**
* Data-mode items moved up their `height` along `lift`, and put back to front by where each stood
* on the floor, so nearer ones draw over farther ones
*/
function raiseItems(items, [kx, ky], m, lift, height) {
	const depth = new Map(items.map((item) => [item, m.b * item[kx] + m.d * item[ky]]));
	for (const item of items) {
		const z = height(item);
		item[kx] += lift.x * z;
		item[ky] += lift.y * z;
	}
	return items.sort((a, b) => depth.get(a) - depth.get(b));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Group/Group.shared.svelte.js
var defaultKey$4 = (_, i) => i;
var GroupState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	chartCtx = getChartContext();
	markData = getMarkData();
	geo = getGeoContext();
	#layerIsometric = getLayerIsometric();
	#dataMode = derived(() => hasAnyDataProp(this.#props().x, this.#props().y));
	get dataMode() {
		return this.#dataMode();
	}
	set dataMode($$value) {
		return this.#dataMode($$value);
	}
	#resolvedData = derived(() => this.dataMode ? this.markData(this.#props().data) : []);
	#lift = derived(() => markLift(this.chartCtx, this.#layerIsometric, this.#props().z, this.dataMode, false));
	#resolvedItems = derived(() => {
		if (!this.dataMode) return [];
		const props = this.#props();
		const keyFn = props.key ?? defaultKey$4;
		const items = this.#resolvedData().map((d, i) => {
			const key = keyFn(d, i);
			const resolved = this.#resolveGroup(d);
			const animated = this.#dataMotionMap?.get(key);
			return {
				d,
				key,
				x: animated?.x ?? resolved.x,
				y: animated?.y ?? resolved.y
			};
		});
		const m = this.#layerIsometric();
		const lift = this.#lift();
		if (!m || !lift) return items;
		return raiseItems(items, ["x", "y"], m, lift, (item) => this.chartCtx.heightOf(item.d, props.z)[1]);
	});
	get resolvedItems() {
		return this.#resolvedItems();
	}
	set resolvedItems($$value) {
		return this.#resolvedItems($$value);
	}
	#resolveGroup(d) {
		const props = this.#props();
		if (this.geo.projection) {
			const [projX, projY] = resolveGeoDataPair(props.x, props.y, d, this.geo.projection);
			return {
				x: projX,
				y: projY
			};
		}
		return {
			x: resolveDataProp(props.x, d, this.chartCtx.xScale, 0),
			y: resolveDataProp(props.y, d, this.chartCtx.yScale, 0)
		};
	}
	#trueX = derived(() => {
		const props = this.#props();
		if (typeof props.x === "number") return props.x;
		if (props.x == null && (props.center === "x" || props.center === true)) return this.chartCtx.width / 2;
		return 0;
	});
	get trueX() {
		return this.#trueX();
	}
	set trueX($$value) {
		return this.#trueX($$value);
	}
	#trueY = derived(() => {
		const props = this.#props();
		if (typeof props.y === "number") return props.y;
		if (props.y == null && (props.center === "y" || props.center === true)) return this.chartCtx.height / 2;
		return 0;
	});
	get trueY() {
		return this.#trueY();
	}
	set trueY($$value) {
		return this.#trueY($$value);
	}
	#series = derived(() => {
		const seriesKey = this.#props().seriesKey;
		if (seriesKey == null) return void 0;
		return this.chartCtx.series.series.find((s) => s.key === seriesKey);
	});
	get series() {
		return this.#series();
	}
	set series($$value) {
		return this.#series($$value);
	}
	#hidden = derived(() => this.series != null && !this.chartCtx.series.isVisible(this.series.key));
	get hidden() {
		return this.#hidden();
	}
	set hidden($$value) {
		return this.#hidden($$value);
	}
	#seriesOpacity = derived(() => {
		if (this.series?.key == null || this.chartCtx.series.visibleSeries.length <= 1 || this.chartCtx.series.isHighlighted(this.series.key, true)) return 1;
		return .1;
	});
	get seriesOpacity() {
		return this.#seriesOpacity();
	}
	set seriesOpacity($$value) {
		return this.#seriesOpacity($$value);
	}
	#opacity = derived(() => {
		const opacity = this.#props().opacity;
		if (this.seriesOpacity === 1) return opacity;
		return (opacity ?? 1) * this.seriesOpacity;
	});
	get opacity() {
		return this.#opacity();
	}
	set opacity($$value) {
		return this.#opacity($$value);
	}
	#dataMotionMap = null;
	#motionX;
	#motionY;
	#raise(position, axis) {
		const z = this.#props().z;
		if (!this.#lift() || typeof z !== "number") return position;
		return (position ?? 0) + this.#lift()[axis] * z;
	}
	get motionX() {
		return this.#raise(this.#motionX.current, "x");
	}
	get motionY() {
		return this.#raise(this.#motionY.current, "y");
	}
	#transform = derived(() => {
		const props = this.#props();
		if (props.center || props.x != null || props.y != null || this.#lift()) return `translate(${this.motionX}px, ${this.motionY}px)`;
	});
	get transform() {
		return this.#transform();
	}
	set transform($$value) {
		return this.#transform($$value);
	}
	#defaultTransitionIn = derived(() => extractTweenConfig(this.#props().motion)?.options ? fade : () => ({}));
	get defaultTransitionIn() {
		return this.#defaultTransitionIn();
	}
	set defaultTransitionIn($$value) {
		return this.#defaultTransitionIn($$value);
	}
	defaultTransitionInParams = { easing: cubicIn };
	constructor(getProps) {
		this.#getProps = getProps;
		const initial = getProps();
		const initialX = initial.initialX ?? (typeof initial.x === "number" ? initial.x : void 0);
		const initialY = initial.initialY ?? (typeof initial.y === "number" ? initial.y : void 0);
		this.#motionX = createMotion(initialX, () => this.trueX, initial.motion);
		this.#motionY = createMotion(initialY, () => this.trueY, initial.motion);
		this.#dataMotionMap = createDataMotionMap(initial.motion);
		if (this.#dataMotionMap) this.#dataMotionMap;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Group/Group.svg.svelte
function Group_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { preventTouchMove = false, transitionIn: transitionInProp, transitionInParams: transitionInParamsProp, class: className, children, ref: refProp = void 0, x, y, initialX, initialY, z, data, key, center, motion, seriesKey, opacity, $$slots, $$events, ...rest } = $$props;
		const c = new GroupState(() => ({
			preventTouchMove,
			transitionIn: transitionInProp,
			transitionInParams: transitionInParamsProp,
			class: className,
			children,
			x,
			y,
			initialX,
			initialY,
			z,
			data,
			key,
			center,
			motion,
			seriesKey,
			opacity,
			...rest
		}));
		derived(() => transitionInProp ?? c.defaultTransitionIn);
		derived(() => transitionInParamsProp ?? c.defaultTransitionInParams);
		if (c.hidden) $$renderer.push("<!--[0-->");
		else if (c.dataMode) {
			$$renderer.push(`<!--[1--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				$$renderer.push(`<g${attributes({
					class: clsx$1(["lc-group-g", className]),
					...rest,
					opacity: c.opacity
				}, void 0, void 0, { transform: `translate(${stringify(item.x)}px, ${stringify(item.y)}px)` }, 3)}>`);
				children?.($$renderer);
				$$renderer.push(`<!----></g>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><g${attributes({
				class: clsx$1(["lc-group-g", className]),
				...rest,
				opacity: c.opacity
			}, void 0, void 0, { transform: c.transform }, 3)}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></g>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Group/Group.canvas.svelte
function Group_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children, $$slots, $$events, ...rest } = $$props;
		const c = new GroupState(() => ({
			children,
			...rest
		}));
		c.chartCtx.registerComponent({
			name: "Group",
			kind: "group",
			canvasRender: {
				render: (ctx) => {
					ctx.translate(c.motionX ?? 0, c.motionY ?? 0);
					if (c.opacity != null) ctx.globalAlpha *= c.opacity;
				},
				events: {
					click: rest.onclick,
					dblclick: rest.ondblclick,
					pointerenter: rest.onpointerenter,
					pointermove: rest.onpointermove,
					pointerleave: rest.onpointerleave,
					pointerdown: rest.onpointerdown
				},
				deps: () => [
					c.motionX,
					c.motionY,
					c.opacity
				]
			}
		});
		if (!c.hidden) {
			$$renderer.push("<!--[0-->");
			children?.($$renderer);
			$$renderer.push(`<!---->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Group/Group.html.svelte
function Group_html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { preventTouchMove = false, transitionIn: transitionInProp, transitionInParams: transitionInParamsProp, class: className, children, ref: refProp = void 0, x, y, initialX, initialY, z, data, key, center, motion, seriesKey, opacity, $$slots, $$events, ...rest } = $$props;
		const c = new GroupState(() => ({
			preventTouchMove,
			transitionIn: transitionInProp,
			transitionInParams: transitionInParamsProp,
			class: className,
			children,
			x,
			y,
			initialX,
			initialY,
			z,
			data,
			key,
			center,
			motion,
			seriesKey,
			opacity,
			...rest
		}));
		derived(() => transitionInProp ?? c.defaultTransitionIn);
		derived(() => transitionInParamsProp ?? c.defaultTransitionInParams);
		if (c.hidden) $$renderer.push("<!--[0-->");
		else if (c.dataMode) {
			$$renderer.push(`<!--[1--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				$$renderer.push(`<div${attributes({
					...rest,
					class: clsx$1(["lc-group-div", className])
				}, "svelte-9do1r", void 0, {
					transform: `translate(${stringify(item.x)}px, ${stringify(item.y)}px)`,
					opacity: c.opacity
				})}>`);
				children?.($$renderer);
				$$renderer.push(`<!----></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><div${attributes({
				...rest,
				class: clsx$1(["lc-group-div", className])
			}, "svelte-9do1r", void 0, {
				transform: c.transform,
				opacity: c.opacity
			})}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Group/Group.svelte
function Group($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { ref = void 0, $$slots, $$events, ...rest } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (layerCtx === "svg") {
				$$renderer.push("<!--[0-->");
				Group_svg($$renderer, spread_props([rest, {
					get ref() {
						return ref;
					},
					set ref($$value) {
						ref = $$value;
						$$settled = false;
					}
				}]));
			} else if (layerCtx === "canvas") {
				$$renderer.push("<!--[1-->");
				Group_canvas($$renderer, spread_props([rest]));
			} else if (layerCtx === "html") {
				$$renderer.push("<!--[2-->");
				Group_html($$renderer, spread_props([rest, {
					get ref() {
						return ref;
					},
					set ref($$value) {
						ref = $$value;
						$$settled = false;
					}
				}]));
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, { ref });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Marker.svelte
function Marker($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { type, id = createId("marker-", uid), size = 10, markerWidth = size, markerHeight = size, markerUnits = "userSpaceOnUse", orient = "auto-start-reverse", refX = ["arrow", "triangle"].includes(type ?? "") ? 9 : 5, refY = 5, viewBox = "0 0 10 10", class: className, children, $$slots, $$events, ...restProps } = $$props;
		$$renderer.push(`<defs><marker${attributes({
			id,
			markerWidth,
			markerHeight,
			markerUnits,
			orient,
			refX,
			refY,
			viewBox,
			"data-type": type,
			...restProps,
			class: clsx$1(clsx("lc-marker", className))
		}, "svelte-144o67f", void 0, void 0, 3)}>`);
		if (children) {
			$$renderer.push("<!--[0-->");
			children($$renderer);
			$$renderer.push(`<!---->`);
		} else if (type === "triangle") $$renderer.push(`<!--[1--><path d="M 0 0 L 10 5 L 0 10 z" class="lc-marker-triangle"></path>`);
		else if (type === "arrow") $$renderer.push(`<!--[2--><polyline points="0 0, 10 5, 0 10" class="lc-marker-arrow"></polyline>`);
		else if (type === "circle" || type === "circle-stroke" || type === "dot") $$renderer.push(`<!--[3--><circle${attr("cx", 5)}${attr("cy", 5)}${attr("r", 5)} class="lc-marker-circle"></circle>`);
		else if (type === "line") $$renderer.push(`<!--[4--><polyline points="5 0, 5 10" class="lc-marker-line"></polyline>`);
		else if (type === "square" || type === "square-stroke") $$renderer.push(`<!--[5--><rect${attr("x", 0)}${attr("y", 0)}${attr("width", 10)}${attr("height", 10)} class="lc-marker-square"></rect>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></marker></defs>`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/MarkerWrapper.svelte
function MarkerWrapper($$renderer, $$props) {
	let { id, marker } = $$props;
	if (typeof marker === "function") {
		$$renderer.push("<!--[0-->");
		marker($$renderer, { id });
		$$renderer.push(`<!---->`);
	} else if (marker) {
		$$renderer.push("<!--[1-->");
		Marker($$renderer, spread_props([{
			id,
			type: typeof marker === "string" ? marker : void 0
		}, typeof marker === "object" ? marker : null]));
	} else $$renderer.push("<!--[-1-->");
	$$renderer.push(`<!--]-->`);
}
// node_modules/.pnpm/d3-interpolate-path@2.3.0/node_modules/d3-interpolate-path/build/d3-interpolate-path.mjs
function ownKeys(object, enumerableOnly) {
	var keys = Object.keys(object);
	if (Object.getOwnPropertySymbols) {
		var symbols = Object.getOwnPropertySymbols(object);
		if (enumerableOnly) symbols = symbols.filter(function(sym) {
			return Object.getOwnPropertyDescriptor(object, sym).enumerable;
		});
		keys.push.apply(keys, symbols);
	}
	return keys;
}
function _objectSpread2(target) {
	for (var i = 1; i < arguments.length; i++) {
		var source = arguments[i] != null ? arguments[i] : {};
		if (i % 2) ownKeys(Object(source), true).forEach(function(key) {
			_defineProperty(target, key, source[key]);
		});
		else if (Object.getOwnPropertyDescriptors) Object.defineProperties(target, Object.getOwnPropertyDescriptors(source));
		else ownKeys(Object(source)).forEach(function(key) {
			Object.defineProperty(target, key, Object.getOwnPropertyDescriptor(source, key));
		});
	}
	return target;
}
function _typeof(obj) {
	"@babel/helpers - typeof";
	if (typeof Symbol === "function" && typeof Symbol.iterator === "symbol") _typeof = function(obj) {
		return typeof obj;
	};
	else _typeof = function(obj) {
		return obj && typeof Symbol === "function" && obj.constructor === Symbol && obj !== Symbol.prototype ? "symbol" : typeof obj;
	};
	return _typeof(obj);
}
function _defineProperty(obj, key, value) {
	if (key in obj) Object.defineProperty(obj, key, {
		value,
		enumerable: true,
		configurable: true,
		writable: true
	});
	else obj[key] = value;
	return obj;
}
function _extends() {
	_extends = Object.assign || function(target) {
		for (var i = 1; i < arguments.length; i++) {
			var source = arguments[i];
			for (var key in source) if (Object.prototype.hasOwnProperty.call(source, key)) target[key] = source[key];
		}
		return target;
	};
	return _extends.apply(this, arguments);
}
function _unsupportedIterableToArray(o, minLen) {
	if (!o) return;
	if (typeof o === "string") return _arrayLikeToArray(o, minLen);
	var n = Object.prototype.toString.call(o).slice(8, -1);
	if (n === "Object" && o.constructor) n = o.constructor.name;
	if (n === "Map" || n === "Set") return Array.from(o);
	if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return _arrayLikeToArray(o, minLen);
}
function _arrayLikeToArray(arr, len) {
	if (len == null || len > arr.length) len = arr.length;
	for (var i = 0, arr2 = new Array(len); i < len; i++) arr2[i] = arr[i];
	return arr2;
}
function _createForOfIteratorHelper(o, allowArrayLike) {
	var it = typeof Symbol !== "undefined" && o[Symbol.iterator] || o["@@iterator"];
	if (!it) {
		if (Array.isArray(o) || (it = _unsupportedIterableToArray(o)) || allowArrayLike && o && typeof o.length === "number") {
			if (it) o = it;
			var i = 0;
			var F = function() {};
			return {
				s: F,
				n: function() {
					if (i >= o.length) return { done: true };
					return {
						done: false,
						value: o[i++]
					};
				},
				e: function(e) {
					throw e;
				},
				f: F
			};
		}
		throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
	}
	var normalCompletion = true, didErr = false, err;
	return {
		s: function() {
			it = it.call(o);
		},
		n: function() {
			var step = it.next();
			normalCompletion = step.done;
			return step;
		},
		e: function(e) {
			didErr = true;
			err = e;
		},
		f: function() {
			try {
				if (!normalCompletion && it.return != null) it.return();
			} finally {
				if (didErr) throw err;
			}
		}
	};
}
/**
* de Casteljau's algorithm for drawing and splitting bezier curves.
* Inspired by https://pomax.github.io/bezierinfo/
*
* @param {Number[][]} points Array of [x,y] points: [start, control1, control2, ..., end]
*   The original segment to split.
* @param {Number} t Where to split the curve (value between [0, 1])
* @return {Object} An object { left, right } where left is the segment from 0..t and
*   right is the segment from t..1.
*/
function decasteljau(points, t) {
	var left = [];
	var right = [];
	function decasteljauRecurse(points, t) {
		if (points.length === 1) {
			left.push(points[0]);
			right.push(points[0]);
		} else {
			var newPoints = Array(points.length - 1);
			for (var i = 0; i < newPoints.length; i++) {
				if (i === 0) left.push(points[0]);
				if (i === newPoints.length - 1) right.push(points[i + 1]);
				newPoints[i] = [(1 - t) * points[i][0] + t * points[i + 1][0], (1 - t) * points[i][1] + t * points[i + 1][1]];
			}
			decasteljauRecurse(newPoints, t);
		}
	}
	if (points.length) decasteljauRecurse(points, t);
	return {
		left,
		right: right.reverse()
	};
}
/**
* Convert segments represented as points back into a command object
*
* @param {Number[][]} points Array of [x,y] points: [start, control1, control2, ..., end]
*   Represents a segment
* @return {Object} A command object representing the segment.
*/
function pointsToCommand(points) {
	var command = {};
	if (points.length === 4) {
		command.x2 = points[2][0];
		command.y2 = points[2][1];
	}
	if (points.length >= 3) {
		command.x1 = points[1][0];
		command.y1 = points[1][1];
	}
	command.x = points[points.length - 1][0];
	command.y = points[points.length - 1][1];
	if (points.length === 4) command.type = "C";
	else if (points.length === 3) command.type = "Q";
	else command.type = "L";
	return command;
}
/**
* Runs de Casteljau's algorithm enough times to produce the desired number of segments.
*
* @param {Number[][]} points Array of [x,y] points for de Casteljau (the initial segment to split)
* @param {Number} segmentCount Number of segments to split the original into
* @return {Number[][][]} Array of segments
*/
function splitCurveAsPoints(points, segmentCount) {
	segmentCount = segmentCount || 2;
	var segments = [];
	var remainingCurve = points;
	var tIncrement = 1 / segmentCount;
	for (var i = 0; i < segmentCount - 1; i++) {
		var tRelative = tIncrement / (1 - tIncrement * i);
		var split = decasteljau(remainingCurve, tRelative);
		segments.push(split.left);
		remainingCurve = split.right;
	}
	segments.push(remainingCurve);
	return segments;
}
/**
* Convert command objects to arrays of points, run de Casteljau's algorithm on it
* to split into to the desired number of segments.
*
* @param {Object} commandStart The start command object
* @param {Object} commandEnd The end command object
* @param {Number} segmentCount The number of segments to create
* @return {Object[]} An array of commands representing the segments in sequence
*/
function splitCurve(commandStart, commandEnd, segmentCount) {
	var points = [[commandStart.x, commandStart.y]];
	if (commandEnd.x1 != null) points.push([commandEnd.x1, commandEnd.y1]);
	if (commandEnd.x2 != null) points.push([commandEnd.x2, commandEnd.y2]);
	points.push([commandEnd.x, commandEnd.y]);
	return splitCurveAsPoints(points, segmentCount).map(pointsToCommand);
}
var commandTokenRegex = /[MLCSTQAHVZmlcstqahv]|-?[\d.e+-]+/g;
/**
* List of params for each command type in a path `d` attribute
*/
var typeMap = {
	M: ["x", "y"],
	L: ["x", "y"],
	H: ["x"],
	V: ["y"],
	C: [
		"x1",
		"y1",
		"x2",
		"y2",
		"x",
		"y"
	],
	S: [
		"x2",
		"y2",
		"x",
		"y"
	],
	Q: [
		"x1",
		"y1",
		"x",
		"y"
	],
	T: ["x", "y"],
	A: [
		"rx",
		"ry",
		"xAxisRotation",
		"largeArcFlag",
		"sweepFlag",
		"x",
		"y"
	],
	Z: []
};
Object.keys(typeMap).forEach(function(key) {
	typeMap[key.toLowerCase()] = typeMap[key];
});
function arrayOfLength(length, value) {
	var array = Array(length);
	for (var i = 0; i < length; i++) array[i] = value;
	return array;
}
/**
* Converts a command object to a string to be used in a `d` attribute
* @param {Object} command A command object
* @return {String} The string for the `d` attribute
*/
function commandToString(command) {
	return "".concat(command.type).concat(typeMap[command.type].map(function(p) {
		return command[p];
	}).join(","));
}
/**
* Converts command A to have the same type as command B.
*
* e.g., L0,5 -> C0,5,0,5,0,5
*
* Uses these rules:
* x1 <- x
* x2 <- x
* y1 <- y
* y2 <- y
* rx <- 0
* ry <- 0
* xAxisRotation <- read from B
* largeArcFlag <- read from B
* sweepflag <- read from B
*
* @param {Object} aCommand Command object from path `d` attribute
* @param {Object} bCommand Command object from path `d` attribute to match against
* @return {Object} aCommand converted to type of bCommand
*/
function convertToSameType(aCommand, bCommand) {
	var conversionMap = {
		x1: "x",
		y1: "y",
		x2: "x",
		y2: "y"
	};
	var readFromBKeys = [
		"xAxisRotation",
		"largeArcFlag",
		"sweepFlag"
	];
	if (aCommand.type !== bCommand.type && bCommand.type.toUpperCase() !== "M") {
		var aConverted = {};
		Object.keys(bCommand).forEach(function(bKey) {
			var bValue = bCommand[bKey];
			var aValue = aCommand[bKey];
			if (aValue === void 0) {
				if (readFromBKeys.includes(bKey)) aValue = bValue;
				else {
					if (aValue === void 0 && conversionMap[bKey]) aValue = aCommand[conversionMap[bKey]];
					if (aValue === void 0) aValue = 0;
				}
			}
			aConverted[bKey] = aValue;
		});
		aConverted.type = bCommand.type;
		aCommand = aConverted;
	}
	return aCommand;
}
/**
* Interpolate between command objects commandStart and commandEnd segmentCount times.
* If the types are L, Q, or C then the curves are split as per de Casteljau's algorithm.
* Otherwise we just copy commandStart segmentCount - 1 times, finally ending with commandEnd.
*
* @param {Object} commandStart Command object at the beginning of the segment
* @param {Object} commandEnd Command object at the end of the segment
* @param {Number} segmentCount The number of segments to split this into. If only 1
*   Then [commandEnd] is returned.
* @return {Object[]} Array of ~segmentCount command objects between commandStart and
*   commandEnd. (Can be segmentCount+1 objects if commandStart is type M).
*/
function splitSegment(commandStart, commandEnd, segmentCount) {
	var segments = [];
	if (commandEnd.type === "L" || commandEnd.type === "Q" || commandEnd.type === "C") segments = segments.concat(splitCurve(commandStart, commandEnd, segmentCount));
	else {
		var copyCommand = _extends({}, commandStart);
		if (copyCommand.type === "M") copyCommand.type = "L";
		segments = segments.concat(arrayOfLength(segmentCount - 1).map(function() {
			return copyCommand;
		}));
		segments.push(commandEnd);
	}
	return segments;
}
/**
* Extends an array of commandsToExtend to the length of the referenceCommands by
* splitting segments until the number of commands match. Ensures all the actual
* points of commandsToExtend are in the extended array.
*
* @param {Object[]} commandsToExtend The command object array to extend
* @param {Object[]} referenceCommands The command object array to match in length
* @param {Function} excludeSegment a function that takes a start command object and
*   end command object and returns true if the segment should be excluded from splitting.
* @return {Object[]} The extended commandsToExtend array
*/
function extend(commandsToExtend, referenceCommands, excludeSegment) {
	var numSegmentsToExtend = commandsToExtend.length - 1;
	var numReferenceSegments = referenceCommands.length - 1;
	var segmentRatio = numSegmentsToExtend / numReferenceSegments;
	var extended = arrayOfLength(numReferenceSegments).reduce(function(accum, d, i) {
		var insertIndex = Math.floor(segmentRatio * i);
		if (excludeSegment && insertIndex < commandsToExtend.length - 1 && excludeSegment(commandsToExtend[insertIndex], commandsToExtend[insertIndex + 1])) {
			var addToPriorSegment = segmentRatio * i % 1 < .5;
			if (accum[insertIndex]) {
				if (addToPriorSegment) {
					if (insertIndex > 0) insertIndex -= 1;
					else if (insertIndex < commandsToExtend.length - 1) insertIndex += 1;
				} else if (insertIndex < commandsToExtend.length - 1) insertIndex += 1;
				else if (insertIndex > 0) insertIndex -= 1;
			}
		}
		accum[insertIndex] = (accum[insertIndex] || 0) + 1;
		return accum;
	}, []).reduce(function(extended, segmentCount, i) {
		if (i === commandsToExtend.length - 1) {
			var lastCommandCopies = arrayOfLength(segmentCount, _extends({}, commandsToExtend[commandsToExtend.length - 1]));
			if (lastCommandCopies[0].type === "M") lastCommandCopies.forEach(function(d) {
				d.type = "L";
			});
			return extended.concat(lastCommandCopies);
		}
		return extended.concat(splitSegment(commandsToExtend[i], commandsToExtend[i + 1], segmentCount));
	}, []);
	extended.unshift(commandsToExtend[0]);
	return extended;
}
/**
* Takes a path `d` string and converts it into an array of command
* objects. Drops the `Z` character.
*
* @param {String|null} d A path `d` string
*/
function pathCommandsFromString(d) {
	var tokens = (d || "").match(commandTokenRegex) || [];
	var commands = [];
	var commandArgs;
	var command;
	for (var i = 0; i < tokens.length; ++i) {
		commandArgs = typeMap[tokens[i]];
		if (commandArgs) {
			command = { type: tokens[i] };
			for (var a = 0; a < commandArgs.length; ++a) command[commandArgs[a]] = +tokens[i + a + 1];
			i += commandArgs.length;
			commands.push(command);
		}
	}
	return commands;
}
/**
* Interpolate from A to B by extending A and B during interpolation to have
* the same number of points. This allows for a smooth transition when they
* have a different number of points.
*
* Ignores the `Z` command in paths unless both A and B end with it.
*
* This function works directly with arrays of command objects instead of with
* path `d` strings (see interpolatePath for working with `d` strings).
*
* @param {Object[]} aCommandsInput Array of path commands
* @param {Object[]} bCommandsInput Array of path commands
* @param {(Function|Object)} interpolateOptions
* @param {Function} interpolateOptions.excludeSegment a function that takes a start command object and
*   end command object and returns true if the segment should be excluded from splitting.
* @param {Boolean} interpolateOptions.snapEndsToInput a boolean indicating whether end of input should
*   be sourced from input argument or computed.
* @returns {Function} Interpolation function that maps t ([0, 1]) to an array of path commands.
*/
function interpolatePathCommands(aCommandsInput, bCommandsInput, interpolateOptions) {
	var aCommands = aCommandsInput == null ? [] : aCommandsInput.slice();
	var bCommands = bCommandsInput == null ? [] : bCommandsInput.slice();
	var _ref = _typeof(interpolateOptions) === "object" ? interpolateOptions : {
		excludeSegment: interpolateOptions,
		snapEndsToInput: true
	}, excludeSegment = _ref.excludeSegment, snapEndsToInput = _ref.snapEndsToInput;
	if (!aCommands.length && !bCommands.length) return function nullInterpolator() {
		return [];
	};
	var addZ = (aCommands.length === 0 || aCommands[aCommands.length - 1].type === "Z") && (bCommands.length === 0 || bCommands[bCommands.length - 1].type === "Z");
	if (aCommands.length > 0 && aCommands[aCommands.length - 1].type === "Z") aCommands.pop();
	if (bCommands.length > 0 && bCommands[bCommands.length - 1].type === "Z") bCommands.pop();
	if (!aCommands.length) aCommands.push(bCommands[0]);
	else if (!bCommands.length) bCommands.push(aCommands[0]);
	if (Math.abs(bCommands.length - aCommands.length) !== 0) {
		if (bCommands.length > aCommands.length) aCommands = extend(aCommands, bCommands, excludeSegment);
		else if (bCommands.length < aCommands.length) bCommands = extend(bCommands, aCommands, excludeSegment);
	}
	aCommands = aCommands.map(function(aCommand, i) {
		return convertToSameType(aCommand, bCommands[i]);
	});
	var interpolatedCommands = aCommands.map(function(aCommand) {
		return _objectSpread2({}, aCommand);
	});
	if (addZ) {
		interpolatedCommands.push({ type: "Z" });
		aCommands.push({ type: "Z" });
	}
	return function pathCommandInterpolator(t) {
		if (t === 1 && snapEndsToInput) return bCommandsInput == null ? [] : bCommandsInput;
		if (t === 0) return aCommands;
		for (var i = 0; i < interpolatedCommands.length; ++i) {
			var aCommand = aCommands[i];
			var bCommand = bCommands[i];
			var interpolatedCommand = interpolatedCommands[i];
			var _iterator = _createForOfIteratorHelper(typeMap[interpolatedCommand.type]), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var arg = _step.value;
					interpolatedCommand[arg] = (1 - t) * aCommand[arg] + t * bCommand[arg];
					if (arg === "largeArcFlag" || arg === "sweepFlag") interpolatedCommand[arg] = Math.round(interpolatedCommand[arg]);
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
		}
		return interpolatedCommands;
	};
}
/** @typedef InterpolateOptions  */
/**
* Interpolate from A to B by extending A and B during interpolation to have
* the same number of points. This allows for a smooth transition when they
* have a different number of points.
*
* Ignores the `Z` character in paths unless both A and B end with it.
*
* @param {String} a The `d` attribute for a path
* @param {String} b The `d` attribute for a path
* @param {((command1, command2) => boolean|{
*   excludeSegment?: (command1, command2) => boolean;
*   snapEndsToInput?: boolean
* })} interpolateOptions The excludeSegment function or an options object
*    - interpolateOptions.excludeSegment a function that takes a start command object and
*      end command object and returns true if the segment should be excluded from splitting.
*    - interpolateOptions.snapEndsToInput a boolean indicating whether end of input should
*      be sourced from input argument or computed.
* @returns {Function} Interpolation function that maps t ([0, 1]) to a path `d` string.
*/
function interpolatePath(a, b, interpolateOptions) {
	var aCommands = pathCommandsFromString(a);
	var bCommands = pathCommandsFromString(b);
	var _ref2 = _typeof(interpolateOptions) === "object" ? interpolateOptions : {
		excludeSegment: interpolateOptions,
		snapEndsToInput: true
	}, excludeSegment = _ref2.excludeSegment, snapEndsToInput = _ref2.snapEndsToInput;
	if (!aCommands.length && !bCommands.length) return function nullInterpolator() {
		return "";
	};
	var commandInterpolator = interpolatePathCommands(aCommands, bCommands, {
		excludeSegment,
		snapEndsToInput
	});
	return function pathStringInterpolator(t) {
		if (t === 1 && snapEndsToInput) return b == null ? "" : b;
		var interpolatedCommands = commandInterpolator(t);
		var interpolatedString = "";
		var _iterator2 = _createForOfIteratorHelper(interpolatedCommands), _step2;
		try {
			for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
				var interpolatedCommand = _step2.value;
				interpolatedString += commandToString(interpolatedCommand);
			}
		} catch (err) {
			_iterator2.e(err);
		} finally {
			_iterator2.f();
		}
		return interpolatedString;
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Path/Path.shared.svelte.js
function resolvePathData(v) {
	return typeof v === "function" ? v() : v;
}
/**
* Reactive state shared by every per-layer Path variant.
*/
var PathState = class {
	#getPathData;
	chartCtx = getChartContext();
	#tweenedState;
	get tweenedPathData() {
		return this.#tweenedState.current;
	}
	drawKey = Symbol();
	/**
	* @param getPathData  Hot-path getter — reads only `pathData`. Kept separate from
	*                     `getProps` so the `<path d=...>` updater (and the canvas
	*                     `tweenedPathData` consumer) does not subscribe to every
	*                     Path prop on every tick.
	* @param getProps     Full-props getter — used for one-time / cold-path config
	*                     (motion, draw).
	*/
	constructor(getPathData, getProps = () => ({})) {
		this.#getPathData = () => resolvePathData(getPathData());
		const extractedTween = extractTweenConfig(getProps().motion);
		const tweenedOptions = extractedTween ? {
			type: extractedTween.type,
			options: {
				interpolate: interpolatePath,
				...extractedTween.options
			}
		} : void 0;
		const defaultPathData = (() => {
			if (!tweenedOptions) return "";
			const resolved = resolvePathData(getPathData());
			if (resolved && this.chartCtx.geoState?.projection) return resolved;
			if (resolved) return flattenPathData(resolved, Math.min(this.chartCtx.yScale(0) ?? this.chartCtx.yRange[0], this.chartCtx.yRange[0]));
			return "";
		})();
		this.#tweenedState = createMotion(defaultPathData, this.#getPathData, tweenedOptions);
	}
};
/**
* A path stood up off an `isometric` floor by its `z`: the sides facing the viewer, and the shift
* raising its top.  Kept apart from `PathState` so a flat path pays nothing for it.
*/
var PathExtrusion = class {
	#chartCtx = getChartContext();
	#layerIsometric = getLayerIsometric();
	#getProps;
	#getPathData;
	#motionZ;
	#raised = derived(
		/** The shape's top offset and sides (see `extrudePath`), or `null` when it lies flat */
		() => {
			const { z, fill } = this.#getProps();
			if (z == null) return null;
			const m = this.#layerIsometric();
			const lift = this.#chartCtx.isometricLift;
			if (!m || !lift || lift.x === 0 && lift.y === 0) return null;
			return this.#chartCtx.isometric.extrudePath(this.#getPathData(), this.#motionZ.current, lift, m, fill !== "none");
		}
	);
	get raised() {
		return this.#raised();
	}
	set raised($$value) {
		return this.#raised($$value);
	}
	constructor(getPathData, getProps, motion) {
		this.#getPathData = getPathData;
		this.#getProps = getProps;
		const heights = () => {
			const z = this.#getProps().z;
			return Array.isArray(z) ? z : [0, z ?? 0];
		};
		this.#motionZ = createMotion(heights(), heights, motion === void 0 ? void 0 : parseMotionProp(motion));
	}
	/** `transform` raised by the shift, for the top */
	transform(transform) {
		const shift = this.raised?.shift;
		if (!shift) return transform;
		return `translate(${shift.x},${shift.y})${transform ? ` ${transform}` : ""}`;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Path/Path.svg.svelte
function Path_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { pathRef = void 0, marker, markerStart: markerStartProp, markerMid: markerMidProp, markerEnd: markerEndProp, startContent, endContent, draw: draw$1, motion, z: _z, pathData: _pathData, class: classProp, fill: fillProp, fillOpacity: fillOpacityProp, stroke: strokeProp, strokeOpacity: strokeOpacityProp, strokeWidth: strokeWidthProp, opacity: opacityProp, $$slots, $$events, ...rest } = $$props;
		const c = new PathState(() => _pathData, () => ({
			draw: draw$1,
			motion
		}));
		const markerStart = derived(() => markerStartProp ?? marker);
		const markerMid = derived(() => markerMidProp ?? marker);
		const markerEnd = derived(() => markerEndProp ?? marker);
		const markerStartId = derived(() => markerStart() ? createId("marker-start", uid) : "");
		const markerMidId = derived(() => markerMid() ? createId("marker-mid", uid) : "");
		const markerEndId = derived(() => markerEnd() ? createId("marker-end", uid) : "");
		derived(() => draw$1 ? draw : () => ({}));
		let staticEndPoint = void 0;
		const pathClass = derived(() => clsx("lc-path", classProp));
		const endPointDuration = derived(() => {
			if (typeof draw$1 === "object" && draw$1.duration !== void 0 && typeof draw$1.duration !== "function") return draw$1.duration;
			return 800;
		});
		const endPoint = draw$1 && endContent ? createControlledMotion(void 0, {
			type: "tween",
			duration: () => endPointDuration(),
			easing: typeof draw$1 === "object" && draw$1.easing ? draw$1.easing : cubicInOut,
			interpolate() {
				return (t) => {
					const totalLength = pathRef?.getTotalLength() ?? 0;
					return pathRef?.getPointAtLength(totalLength * t);
				};
			}
		}) : null;
		const currentEndPoint = derived(() => endPoint ? endPoint.current : staticEndPoint);
		$$renderer.push(`<!---->`);
		$$renderer.push(`<path${attributes({
			...rest,
			d: c.tweenedPathData,
			fill: fillProp,
			"fill-opacity": fillOpacityProp,
			stroke: strokeProp,
			"stroke-opacity": strokeOpacityProp,
			"stroke-width": strokeWidthProp,
			opacity: opacityProp,
			class: clsx$1(pathClass()),
			"marker-start": markerStartId() ? `url(#${markerStartId()})` : void 0,
			"marker-mid": markerMidId() ? `url(#${markerMidId()})` : void 0,
			"marker-end": markerEndId() ? `url(#${markerEndId()})` : void 0
		}, void 0, void 0, void 0, 3)}></path>`);
		if (markerStart()) {
			$$renderer.push("<!--[0-->");
			MarkerWrapper($$renderer, {
				id: markerStartId(),
				marker: markerStart()
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if (markerMid()) {
			$$renderer.push("<!--[0-->");
			MarkerWrapper($$renderer, {
				id: markerMidId(),
				marker: markerMid()
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if (markerEnd()) {
			$$renderer.push("<!--[0-->");
			MarkerWrapper($$renderer, {
				id: markerEndId(),
				marker: markerEnd()
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if (endContent && currentEndPoint()) {
			$$renderer.push("<!--[0-->");
			Group($$renderer, {
				x: currentEndPoint().x,
				y: currentEndPoint().y,
				class: "lc-path-g-end",
				children: ($$renderer) => {
					endContent($$renderer, {
						point: currentEndPoint(),
						value: {
							x: c.chartCtx.xScale?.invert?.(currentEndPoint().x),
							y: c.chartCtx.yScale?.invert?.(currentEndPoint().y)
						}
					});
					$$renderer.push(`<!---->`);
				},
				$$slots: { default: true }
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		$$renderer.push(`<!---->`);
		bind_props($$props, { pathRef });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Arc/Arc.svg.svelte
function Arc_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...props } = $$props;
		const ctx = getChartContext();
		Arc_base($$renderer, spread_props([{ Path: props.z != null && ctx.isometric?.PathExtruded || Path_svg }, props]));
	});
}
// node_modules/.pnpm/mimic-function@5.0.1/node_modules/mimic-function/index.js
var copyProperty = (to, from, property, ignoreNonConfigurable) => {
	if (property === "length" || property === "prototype") return;
	if (property === "arguments" || property === "caller") return;
	const toDescriptor = Object.getOwnPropertyDescriptor(to, property);
	const fromDescriptor = Object.getOwnPropertyDescriptor(from, property);
	if (!canCopyProperty(toDescriptor, fromDescriptor) && ignoreNonConfigurable) return;
	Object.defineProperty(to, property, fromDescriptor);
};
var canCopyProperty = function(toDescriptor, fromDescriptor) {
	return toDescriptor === void 0 || toDescriptor.configurable || toDescriptor.writable === fromDescriptor.writable && toDescriptor.enumerable === fromDescriptor.enumerable && toDescriptor.configurable === fromDescriptor.configurable && (toDescriptor.writable || toDescriptor.value === fromDescriptor.value);
};
var changePrototype = (to, from) => {
	const fromPrototype = Object.getPrototypeOf(from);
	if (fromPrototype === Object.getPrototypeOf(to)) return;
	Object.setPrototypeOf(to, fromPrototype);
};
var wrappedToString = (withName, fromBody) => `/* Wrapped ${withName}*/\n${fromBody}`;
var toStringDescriptor = Object.getOwnPropertyDescriptor(Function.prototype, "toString");
var toStringName = Object.getOwnPropertyDescriptor(Function.prototype.toString, "name");
var changeToString = (to, from, name) => {
	const withName = name === "" ? "" : `with ${name.trim()}() `;
	const newToString = wrappedToString.bind(null, withName, from.toString());
	Object.defineProperty(newToString, "name", toStringName);
	const { writable, enumerable, configurable } = toStringDescriptor;
	Object.defineProperty(to, "toString", {
		value: newToString,
		writable,
		enumerable,
		configurable
	});
};
function mimicFunction(to, from, { ignoreNonConfigurable = false } = {}) {
	const { name } = to;
	for (const property of Reflect.ownKeys(from)) copyProperty(to, from, property, ignoreNonConfigurable);
	changePrototype(to, from);
	changeToString(to, from, name);
	return to;
}
// node_modules/.pnpm/memoize@10.2.0/node_modules/memoize/distribution/index.js
var maxTimeoutValue = 0x7fffffff;
var cacheStore = /* @__PURE__ */ new WeakMap();
var cacheTimerStore = /* @__PURE__ */ new WeakMap();
var cacheKeyStore = /* @__PURE__ */ new WeakMap();
function getValidCacheItem(cache, key) {
	const item = cache.get(key);
	if (!item) return;
	if (item.maxAge <= Date.now()) {
		cache.delete(key);
		return;
	}
	return item;
}
/**
[Memoize](https://en.wikipedia.org/wiki/Memoization) functions - An optimization used to speed up consecutive function calls by caching the result of calls with identical input.

@param function_ - The function to be memoized.

@example
```
import memoize from 'memoize';

let index = 0;
const counter = () => ++index;
const memoized = memoize(counter);

memoized('foo');
//=> 1

// Cached as it's the same argument
memoized('foo');
//=> 1

// Not cached anymore as the arguments changed
memoized('bar');
//=> 2

memoized('bar');
//=> 2
```
*/
function memoize(function_, { cacheKey, cache = /* @__PURE__ */ new Map(), maxAge } = {}) {
	if (maxAge === 0) return function_;
	if (typeof maxAge === "number" && Number.isFinite(maxAge)) {
		if (maxAge > maxTimeoutValue) throw new TypeError(`The \`maxAge\` option cannot exceed ${maxTimeoutValue}.`);
		if (maxAge < 0) throw new TypeError("The `maxAge` option should not be a negative number.");
	}
	const memoized = function(...arguments_) {
		const key = cacheKey ? cacheKey(arguments_) : arguments_[0];
		const cacheItem = getValidCacheItem(cache, key);
		if (cacheItem) return cacheItem.data;
		const result = function_.apply(this, arguments_);
		const computedMaxAge = typeof maxAge === "function" ? maxAge(...arguments_) : maxAge;
		if (computedMaxAge !== void 0 && computedMaxAge !== Number.POSITIVE_INFINITY) {
			if (!Number.isFinite(computedMaxAge)) throw new TypeError("The `maxAge` function must return a finite number, `0`, or `Infinity`.");
			if (computedMaxAge <= 0) return result;
			if (computedMaxAge > maxTimeoutValue) throw new TypeError(`The \`maxAge\` function result cannot exceed ${maxTimeoutValue}.`);
		}
		cache.set(key, {
			data: result,
			maxAge: computedMaxAge === void 0 || computedMaxAge === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : Date.now() + computedMaxAge
		});
		if (computedMaxAge !== void 0 && computedMaxAge !== Number.POSITIVE_INFINITY) {
			const timer = setTimeout(() => {
				cache.delete(key);
				cacheTimerStore.get(memoized)?.delete(timer);
			}, computedMaxAge);
			timer.unref?.();
			const timers = cacheTimerStore.get(memoized) ?? /* @__PURE__ */ new Set();
			timers.add(timer);
			cacheTimerStore.set(memoized, timers);
		}
		return result;
	};
	mimicFunction(memoized, function_, { ignoreNonConfigurable: true });
	cacheStore.set(memoized, cache);
	cacheKeyStore.set(memoized, cacheKey ?? ((arguments_) => arguments_[0]));
	return memoized;
}
/**
Clear all cached data of a memoized function.

@param function_ - The memoized function.
*/
function memoizeClear(function_) {
	const cache = cacheStore.get(function_);
	if (!cache) throw new TypeError("Can't clear a function that was not memoized!");
	if (typeof cache.clear !== "function") throw new TypeError("The cache Map can't be cleared!");
	cache.clear();
	for (const timer of cacheTimerStore.get(function_) ?? []) clearTimeout(timer);
	cacheTimerStore.delete(function_);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/canvas.js
/**
* Returns true if the fill color is effectively invisible (none, transparent, or alpha=0).
* Used to skip canvas fill rendering for invisible fills.
*/
function isTransparentFill(fill) {
	if (!fill || fill === "none" || fill === "transparent") return true;
	return /rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*0\s*\)/.test(fill);
}
/**
* Returns true if a style value cannot be assigned directly to a canvas
* context and must first be resolved through the hidden `<svg>` helper —
* specifically `var(...)` references and the `currentColor` keyword.
*/
function needsCSSResolution(value) {
	if (typeof value !== "string") return false;
	return value.includes("var(") || value.toLowerCase() === "currentcolor";
}
var CANVAS_STYLES_ELEMENT_ID = "__layerchart_canvas_styles_id";
/**
* Parse an inline CSS style string into a StyleOptions object.
* Converts kebab-case properties to camelCase (e.g., 'stroke-dasharray' -> 'strokeDasharray')
*/
function parseStyleString(styleString) {
	if (!styleString) return {};
	const styles = {};
	const declarations = styleString.split(";").filter((s) => s.trim());
	for (const declaration of declarations) {
		const colonIndex = declaration.indexOf(":");
		if (colonIndex === -1) continue;
		const property = declaration.slice(0, colonIndex).trim();
		const value = declaration.slice(colonIndex + 1).trim();
		if (!property || !value) continue;
		const camelProperty = property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
		styles[camelProperty] = value;
	}
	return styles;
}
var supportedStyles = [
	"fill",
	"fillOpacity",
	"stroke",
	"strokeOpacity",
	"strokeWidth",
	"strokeDasharray",
	"opacity",
	"fontWeight",
	"fontSize",
	"fontFamily",
	"textAnchor",
	"textAlign",
	"paintOrder"
];
/**
* Appends or reuses `<svg>` element below `<canvas>` to resolve CSS variables and classes (ex. `stroke: var(--color-primary)` => `stroke: rgb(...)` )
*/
function _getComputedStyles(canvas, { styles, classes } = {}) {
	if (typeof document === "undefined") {
		const merged = { ...styles };
		if (!merged.fontSize) merged.fontSize = "10px";
		if (!merged.fontFamily) merged.fontFamily = "sans-serif";
		return merged;
	}
	try {
		let svg = document.getElementById(CANVAS_STYLES_ELEMENT_ID);
		if (!svg) {
			svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			svg.setAttribute("id", CANVAS_STYLES_ELEMENT_ID);
			svg.style.display = "none";
			canvas.after(svg);
		}
		svg = svg;
		svg.removeAttribute("style");
		svg.removeAttribute("class");
		if (styles) Object.assign(svg.style, styles);
		svg.style.display = "none";
		if (classes) svg.setAttribute("class", clsx(classes).split(" ").filter((s) => !s.startsWith("transition-")).join(" "));
		return supportedStyles.reduce((acc, style) => {
			acc[style] = window.getComputedStyle(svg)[style];
			return acc;
		}, {});
	} catch (e) {
		console.error("Unable to get computed styles", e);
		return {};
	}
}
function getComputedStylesKey(canvas, { styles, classes } = {}) {
	return JSON.stringify({
		canvasId: canvas.id,
		styles,
		classes
	});
}
var getComputedStyles = memoize(_getComputedStyles, { cacheKey: ([canvas, styleOptions]) => {
	return getComputedStylesKey(canvas, styleOptions);
} });
/** Render onto canvas context.  Supports CSS variables and classes by tranferring to hidden `<svg>` element before retrieval) */
function render(ctx, render, styleOptions = {}, { applyText } = {}) {
	const parsedInlineStyles = parseStyleString(styleOptions.style);
	const mergedStyles = {
		...styleOptions.styles,
		...parsedInlineStyles
	};
	let resolvedStyles;
	if (typeof document === "undefined" || styleOptions.classes == null && !Object.values(mergedStyles).some(needsCSSResolution)) {
		resolvedStyles = mergedStyles;
		if (typeof document === "undefined") {
			if (!resolvedStyles.stroke && !resolvedStyles.fill) resolvedStyles = {
				...resolvedStyles,
				stroke: "black"
			};
		}
	} else {
		const { constantStyles, variableStyles } = Object.entries(mergedStyles).reduce((acc, [key, value]) => {
			if (needsCSSResolution(value)) acc.variableStyles[key] = value;
			else if (typeof value === "number" || typeof value === "string") acc.constantStyles[key] = value;
			return acc;
		}, {
			constantStyles: {},
			variableStyles: {}
		});
		resolvedStyles = {
			...getComputedStyles(ctx.canvas, {
				styles: variableStyles,
				classes: styleOptions.classes
			}),
			...constantStyles
		};
	}
	const paintOrder = resolvedStyles?.paintOrder === "stroke" ? ["stroke", "fill"] : ["fill", "stroke"];
	if (resolvedStyles?.opacity) ctx.globalAlpha *= Number(resolvedStyles?.opacity);
	if (applyText) {
		const fontSize = resolvedStyles.fontSize || "10px";
		const fontFamily = resolvedStyles.fontFamily || "sans-serif";
		ctx.font = `${resolvedStyles.fontWeight || ""} ${fontSize} ${fontFamily}`.trim();
		if (resolvedStyles.textAnchor === "middle") ctx.textAlign = "center";
		else if (resolvedStyles.textAnchor === "end") ctx.textAlign = "right";
		else if (resolvedStyles.textAnchor === "start") ctx.textAlign = "left";
		else if (resolvedStyles.textAlign) ctx.textAlign = resolvedStyles.textAlign;
	}
	if (resolvedStyles.strokeDasharray && resolvedStyles.strokeDasharray !== "none") {
		const dashArray = resolvedStyles.strokeDasharray.split(/[\s,]+/).filter((s) => s.length > 0).map((s) => Number(s.replace("px", "")));
		if (dashArray.length > 0 && dashArray.every((n) => !isNaN(n))) ctx.setLineDash(dashArray);
	}
	for (const attr of paintOrder) if (attr === "fill") {
		const fill = styleOptions.styles?.fill && (typeof CanvasGradient !== "undefined" && styleOptions.styles?.fill instanceof CanvasGradient || typeof CanvasPattern !== "undefined" && styleOptions.styles?.fill instanceof CanvasPattern || !needsCSSResolution(styleOptions.styles?.fill)) ? styleOptions.styles.fill : resolvedStyles?.fill;
		if (fill && !isTransparentFill(fill)) {
			const currentGlobalAlpha = ctx.globalAlpha;
			const fillOpacity = Number(resolvedStyles?.fillOpacity);
			ctx.globalAlpha *= isNaN(fillOpacity) ? 1 : fillOpacity;
			const paint = boxPaints.get(fill);
			const box = paint ? render.box?.() ?? canvasBox(ctx) : null;
			if (paint && box && render.fillBox) {
				ctx.fillStyle = fill;
				render.fillBox(ctx, box);
			} else {
				ctx.fillStyle = paint && box ? boxGradient(ctx, paint, box) : fill;
				render.fill(ctx);
			}
			ctx.globalAlpha = currentGlobalAlpha;
		}
	} else if (attr === "stroke") {
		const stroke = styleOptions.styles?.stroke && (typeof CanvasGradient !== "undefined" && styleOptions.styles?.stroke instanceof CanvasGradient || !needsCSSResolution(styleOptions.styles?.stroke)) ? styleOptions.styles?.stroke : resolvedStyles?.stroke;
		if (stroke && !["none"].includes(stroke)) {
			const currentGlobalAlpha = ctx.globalAlpha;
			const strokeOpacity = Number(resolvedStyles?.strokeOpacity);
			Number(resolvedStyles?.opacity);
			if (!isNaN(strokeOpacity) && strokeOpacity !== 1) ctx.globalAlpha *= strokeOpacity;
			ctx.lineWidth = typeof resolvedStyles?.strokeWidth === "string" ? Number(resolvedStyles?.strokeWidth?.replace("px", "")) : resolvedStyles?.strokeWidth ?? 1;
			const paint = boxPaints.get(stroke);
			const box = paint ? render.box?.() ?? canvasBox(ctx) : null;
			ctx.strokeStyle = paint && box ? boxGradient(ctx, paint, box) : stroke;
			render.stroke(ctx);
			ctx.globalAlpha = currentGlobalAlpha;
		}
	}
}
/** Render SVG path data onto canvas context.  Supports CSS variables and classes by tranferring to hidden `<svg>` element before retrieval) */
function renderPathData(ctx, pathData, styleOptions = {}) {
	const path = new Path2D(pathData ?? "");
	render(ctx, {
		fill: (ctx) => ctx.fill(path),
		stroke: (ctx) => ctx.stroke(path),
		box: () => pathBox(pathData),
		fillBox: (ctx, box) => {
			const inBox = new Path2D();
			inBox.addPath(path, box.inverse());
			ctx.save();
			ctx.transform(box.a, box.b, box.c, box.d, box.e, box.f);
			ctx.fill(inBox);
			ctx.restore();
		}
	}, styleOptions);
}
function renderText(ctx, text, coords, styleOptions = {}) {
	if (text) render(ctx, {
		fill: (ctx) => ctx.fillText(text.toString(), coords.x, coords.y),
		stroke: (ctx) => ctx.strokeText(text.toString(), coords.x, coords.y),
		box: () => {
			const m = ctx.measureText(text.toString());
			return boxMatrix(coords.x - m.actualBoundingBoxLeft, coords.y - m.actualBoundingBoxAscent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
		}
	}, styleOptions, { applyText: true });
}
function renderRect(ctx, coords, styleOptions = {}) {
	const { x, y, width, height, corners } = coords;
	const rx = coords.rx ?? 0;
	const ry = coords.ry ?? rx;
	if (!(corners && !corners.every((c) => c === corners[0])) && rx === 0 && ry === 0 && !corners) {
		render(ctx, {
			fill: (ctx) => ctx.fillRect(x, y, width, height),
			stroke: (ctx) => ctx.strokeRect(x, y, width, height),
			box: () => boxMatrix(x, y, width, height),
			fillBox: (ctx, box) => {
				ctx.beginPath();
				ctx.rect(x, y, width, height);
				fillIn(ctx, box);
			}
		}, styleOptions);
		return;
	}
	if (typeof ctx.roundRect === "function") {
		ctx.beginPath();
		ctx.roundRect(x, y, width, height, corners ?? [rx, ry]);
		render(ctx, {
			fill: (ctx) => ctx.fill(),
			stroke: (ctx) => ctx.stroke(),
			box: () => boxMatrix(x, y, width, height),
			fillBox: fillIn
		}, styleOptions);
		ctx.closePath();
		return;
	}
	if (corners) {
		renderPathData(ctx, roundedRectPath(x, y, width, height, corners), styleOptions);
		return;
	}
	const clampedRx = Math.min(rx, width / 2);
	const clampedRy = Math.min(ry, height / 2);
	renderPathData(ctx, [
		`M${x + clampedRx},${y}`,
		`h${width - 2 * clampedRx}`,
		`a${clampedRx},${clampedRy} 0 0 1 ${clampedRx},${clampedRy}`,
		`v${height - 2 * clampedRy}`,
		`a${clampedRx},${clampedRy} 0 0 1 ${-clampedRx},${clampedRy}`,
		`h${2 * clampedRx - width}`,
		`a${clampedRx},${clampedRy} 0 0 1 ${-clampedRx},${-clampedRy}`,
		`v${2 * clampedRy - height}`,
		`a${clampedRx},${clampedRy} 0 0 1 ${clampedRx},${-clampedRy}`,
		"z"
	].join(" "), styleOptions);
}
function renderCircle(ctx, coords, styleOptions = {}) {
	ctx.beginPath();
	ctx.arc(coords.cx, coords.cy, coords.r, 0, 2 * Math.PI);
	render(ctx, {
		fill: (ctx) => {
			ctx.fill();
		},
		stroke: (ctx) => {
			ctx.stroke();
		},
		box: () => boxMatrix(coords.cx - coords.r, coords.cy - coords.r, 2 * coords.r, 2 * coords.r),
		fillBox: fillIn
	}, styleOptions);
	ctx.closePath();
}
function _createLinearGradient(ctx, x0, y0, x1, y1, stops) {
	const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
	for (const { offset, color } of stops) gradient.addColorStop(offset, color);
	return gradient;
}
/** Create linear gradient and memoize result to fix reactivity */
var createLinearGradient = memoize(_createLinearGradient, { cacheKey: (args) => JSON.stringify(args.slice(1)) });
function _createPattern(ctx, width, height, shapes, background) {
	const patternCanvas = document.createElement("canvas");
	const patternCtx = patternCanvas.getContext("2d");
	ctx.canvas.after(patternCanvas);
	const dpr = (typeof window !== "undefined" ? window.devicePixelRatio : 1) || 1;
	patternCanvas.width = Math.max(1, Math.round(width * dpr));
	patternCanvas.height = Math.max(1, Math.round(height * dpr));
	patternCtx.scale(dpr, dpr);
	if (background) {
		patternCtx.fillStyle = background;
		if (boxPaints.has(background)) {
			patternCtx.beginPath();
			patternCtx.rect(0, 0, width, height);
			fillIn(patternCtx, boxMatrix(0, 0, width, height));
		} else patternCtx.fillRect(0, 0, width, height);
	}
	for (const shape of shapes) {
		patternCtx.save();
		if (shape.type === "circle") renderCircle(patternCtx, {
			cx: shape.cx,
			cy: shape.cy,
			r: shape.r
		}, { styles: {
			fill: shape.fill,
			opacity: shape.opacity
		} });
		else if (shape.type === "line") renderPathData(patternCtx, shape.path, { styles: {
			stroke: shape.stroke,
			strokeWidth: shape.strokeWidth,
			opacity: shape.opacity
		} });
		else if (shape.type === "rect") {
			const rx = typeof shape.rx === "string" ? toRectCornerPx(shape.rx, shape.width) : shape.rx;
			const ry = typeof shape.ry === "string" ? toRectCornerPx(shape.ry, shape.height) : shape.ry ?? rx;
			renderRect(patternCtx, {
				x: shape.x,
				y: shape.y,
				width: shape.width,
				height: shape.height,
				rx,
				ry
			}, { styles: {
				fill: shape.fill,
				opacity: shape.opacity
			} });
		}
		patternCtx.restore();
	}
	const pattern = ctx.createPattern(patternCanvas, "repeat");
	if (pattern) {
		const sx = width / patternCanvas.width;
		const sy = height / patternCanvas.height;
		pattern.setTransform(new DOMMatrix([
			sx,
			0,
			0,
			sy,
			0,
			0
		]));
	}
	ctx.canvas.parentElement?.removeChild(patternCanvas);
	return pattern;
}
/** Create pattern and memoize result to fix reactivity */
var createPattern = memoize(_createPattern, { cacheKey: (args) => JSON.stringify(args.slice(1), (_key, value) => value && typeof value === "object" && !Array.isArray(value) && !isPlainObject(value) ? `paint:${paintId(value)}` : value) });
function toRectCornerPx(value, max) {
	if (value.endsWith("%")) {
		const pct = parseFloat(value);
		if (!Number.isFinite(pct)) return 0;
		return max / 2 * (pct / 100);
	}
	const n = parseFloat(value);
	return Number.isFinite(n) ? n : 0;
}
/** Darken an extruded shape's side faces (see `extrudeRings`), drawn over the sides */
function renderExtrudedShades(ctx, shades, opacity = 1) {
	ctx.save();
	ctx.globalAlpha *= opacity;
	for (const side of shades) {
		ctx.fillStyle = `rgba(0,0,0,${side.opacity})`;
		ctx.fill(new Path2D(side.d));
	}
	ctx.restore();
}
var boxPaints = /* @__PURE__ */ new WeakMap();
/**
* Mark `gradient` (made in the unit square, from `paint`'s ends) as laid out in the bounding box
* of each shape it paints, as SVG's `objectBoundingBox` gradients are: shapes fill with the context
* transformed to their box, so its stripes stretch with it as SVG's do
*/
function setBoxPaint(gradient, paint) {
	boxPaints.set(gradient, paint);
}
/** The matrix taking the unit square to a box (drawn either way round, an empty side a pixel wide) */
function boxMatrix(x, y, width, height) {
	if (width < 0) [x, width] = [x + width, -width];
	if (height < 0) [y, height] = [y + height, -height];
	return new DOMMatrix([
		width || 1,
		0,
		0,
		height || 1,
		x,
		y
	]);
}
/** The canvas' own box, for a box paint on a shape whose box isn't known */
function canvasBox(ctx) {
	return boxMatrix(0, 0, ctx.canvas.clientWidth, ctx.canvas.clientHeight);
}
/** Fill the current path with the context transformed by `box` (the path stays where it is) */
function fillIn(ctx, box) {
	ctx.save();
	ctx.transform(box.a, box.b, box.c, box.d, box.e, box.f);
	ctx.fill();
	ctx.restore();
}
/** A box paint with its ends placed in `box` (for strokes and text, which can't be transformed) */
function boxGradient(ctx, paint, box) {
	const start = box.transformPoint({
		x: paint.x1,
		y: paint.y1
	});
	const end = box.transformPoint({
		x: paint.x2,
		y: paint.y2
	});
	return createLinearGradient(ctx, start.x, start.y, end.x, end.y, paint.stops);
}
var measurePath = null;
var pathBoxes = /* @__PURE__ */ new Map();
/** Path data's bounding box (measured by an SVG `<path>`, once per path) */
function pathBox(pathData) {
	if (!pathData || typeof document === "undefined") return null;
	let box = pathBoxes.get(pathData);
	if (box === void 0) {
		if (!measurePath?.isConnected) {
			const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			svg.setAttribute("aria-hidden", "true");
			svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";
			measurePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
			svg.append(measurePath);
			document.body.append(svg);
		}
		measurePath.setAttribute("d", pathData);
		const { x, y, width, height } = measurePath.getBBox();
		box = boxMatrix(x, y, width, height);
		if (pathBoxes.size > 500) pathBoxes.clear();
		pathBoxes.set(pathData, box);
	}
	return box;
}
var paintIds = /* @__PURE__ */ new WeakMap();
var nextPaintId = 0;
/** An id for a paint object (ex. a `CanvasGradient`), to tell them apart in a cache key */
function paintId(paint) {
	let id = paintIds.get(paint);
	if (id === void 0) paintIds.set(paint, id = nextPaintId++);
	return id;
}
function isPlainObject(value) {
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/key.svelte.js
function createKey(getValue) {
	const value = derived(getValue);
	const key = derived(() => value() && typeof value() === "object" ? objectId(value()) : value());
	return { get current() {
		return key();
	} };
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Path/Path.canvas.svelte
function Path_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { pathData, $$slots, $$events, ...rest } = $$props;
		const c = new PathState(() => pathData, () => rest);
		const extrusion = new PathExtrusion(() => c.tweenedPathData ?? "", () => rest, rest.motion);
		function render(ctx, styleOverrides) {
			const raised = extrusion.raised;
			if (raised) {
				if (raised.sides) renderPathData(ctx, raised.sides, styleOverrides ?? {
					styles: {
						fill: rest.fill,
						fillOpacity: rest.fillOpacity,
						opacity: rest.opacity,
						stroke: "none"
					},
					classes: clsx("lc-path-side", rest.class)
				});
				if (!styleOverrides) renderExtrudedShades(ctx, raised.shades, typeof rest.opacity === "number" ? rest.opacity : 1);
				ctx.save();
				ctx.translate(raised.shift.x, raised.shift.y);
			}
			renderPathData(ctx, c.tweenedPathData ?? "", styleOverrides ? merge({ styles: { strokeWidth: rest.strokeWidth } }, styleOverrides) : {
				styles: {
					fill: rest.fill,
					fillOpacity: rest.fillOpacity,
					stroke: rest.stroke,
					strokeOpacity: rest.strokeOpacity,
					strokeWidth: rest.strokeWidth,
					opacity: rest.opacity
				},
				classes: clsx("lc-path", rest.class),
				style: rest.style
			});
			if (raised) ctx.restore();
		}
		const fillKey = createKey(() => rest.fill);
		const strokeKey = createKey(() => rest.stroke);
		c.chartCtx.registerComponent({
			name: "Path",
			kind: "mark",
			canvasRender: {
				render,
				events: {
					get click() {
						return rest.onclick;
					},
					get pointerenter() {
						return rest.onpointerenter;
					},
					get pointermove() {
						return rest.onpointermove;
					},
					get pointerleave() {
						return rest.onpointerleave;
					},
					get pointerdown() {
						return rest.onpointerdown;
					},
					get pointerover() {
						return rest.onpointerover;
					},
					get pointerout() {
						return rest.onpointerout;
					},
					get touchmove() {
						return rest.ontouchmove;
					}
				},
				deps: () => [
					fillKey.current,
					rest.fillOpacity,
					strokeKey.current,
					rest.strokeOpacity,
					rest.strokeWidth,
					rest.opacity,
					rest.class,
					c.tweenedPathData,
					extrusion.raised,
					rest.style
				]
			}
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Arc/Arc.canvas.svelte
function Arc_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Arc_base($$renderer, spread_props([{ Path: Path_canvas }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/scales.svelte.js
function isAnyScale(scale) {
	return typeof scale === "function" && typeof scale.range === "function";
}
function isScaleBand(scale) {
	return typeof scale.bandwidth === "function";
}
function isScaleTime(scale) {
	const domain = scale.domain();
	return domain[0] instanceof Date || domain[1] instanceof Date;
}
/**
* Whether a time scale floors on UTC boundaries (`scaleUtc()`) rather than local ones
* (`scaleTime()`).
*
* d3 exposes no marker distinguishing the two, so probe the scale's own tick generator: ask a
* copy for daily ticks over a fixed multi-day window and check whether they land on UTC
* midnight. A local scale returns local midnights, which are only UTC midnight when the
* ambient offset is 0 — and there the distinction doesn't matter anyway.
*/
function isScaleUtc(scale) {
	if (!isScaleTime(scale)) return false;
	if (typeof scale.ticks !== "function" || typeof scale.copy !== "function") return false;
	const ticks = scale.copy().domain([new Date(Date.UTC(2024, 0, 1)), new Date(Date.UTC(2024, 0, 4))]).ticks(3);
	return ticks.length > 0 && ticks.every((tick) => tick.getUTCHours() === 0 && tick.getUTCMinutes() === 0 && tick.getUTCSeconds() === 0);
}
function isScaleNumeric(scale) {
	const domain = scale.domain();
	return typeof domain[0] === "number" || typeof domain[1] === "number";
}
function getRange(scale) {
	if (isAnyScale(scale)) return scale.range();
	console.error("[LayerChart] Your scale doesn't have a `.range` method?");
	return [];
}
/**
* Implementation for missing `scaleBand().invert()`
*
*  See: https://stackoverflow.com/questions/38633082/d3-getting-invert-value-of-band-scales
*      https://github.com/d3/d3-scale/pull/64
*      https://github.com/vega/vega-scale/blob/master/src/scaleBand.js#L118
*      https://observablehq.com/@d3/ordinal-brushing
* 			https://github.com/d3/d3-scale/blob/11777dac7d4b0b3e229d658aee3257ea67bd5ffa/src/band.js#L32
* 			https://gist.github.com/LuisSevillano/d53a1dc529eef518780c6df99613e2fd
*/
function scaleBandInvert(scale) {
	const domain = scale.domain();
	const eachBand = scale.step();
	const rangeStart = scale.range()[0];
	const paddingOuter = scale.paddingOuter?.() ?? scale.padding();
	return function(value) {
		const index = Math.floor((value - rangeStart) / eachBand - paddingOuter);
		return domain[Math.max(0, Math.min(index, domain.length - 1))];
	};
}
/**
*  Generic way to invert a scale value, handling scaleBand and continuous scales (linear, time, etc).
*  Useful to map mouse event location (x,y) to domain value
*/
function scaleInvert(scale, value) {
	if (isScaleBand(scale)) return scaleBandInvert(scale)(value);
	else return scale.invert?.(value);
}
/** Create new copy of scale with domain and range */
function createScale(scale, domain, range, context) {
	const scaleCopy = scale.copy();
	if (domain) scaleCopy.domain(domain);
	if (range != null) {
		if (typeof range === "function") scaleCopy.range(range(context));
		else scaleCopy.range(range);
	}
	return scaleCopy;
}
/**
* Auto-detect scale type based on domain values or data values
*/
function autoScale(domain, data, propAccessor) {
	let values = null;
	if (domain && domain.length > 0 && domain.some((d) => d != null)) values = domain.filter((d) => d != null);
	else if (data && data.length > 0 && propAccessor) {
		const value = accessor(propAccessor)(data[0]);
		if (Array.isArray(value)) values = value;
		else values = [value];
	}
	if (values) {
		if (values.some((v) => v instanceof Date)) return time();
		else if (values.some((v) => typeof v === "number")) return linear$1();
		else if (values.some((v) => typeof v === "string")) return band();
	}
	return linear$1();
}
function canBeZero(val) {
	if (val === 0) return true;
	return val;
}
function makeAccessor(acc) {
	if (!canBeZero(acc)) return null;
	if (Array.isArray(acc)) return (d) => acc.map((k) => {
		return typeof k !== "function" ? d[k] : k(d);
	});
	else if (typeof acc !== "function") return (d) => d[acc];
	return acc;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/rect.svelte.js
function resolveInsets(insets) {
	const all = insets?.all ?? 0;
	const x = insets?.x ?? all;
	const y = insets?.y ?? all;
	const left = insets?.left ?? x;
	const right = insets?.right ?? x;
	const top = insets?.top ?? y;
	return {
		left,
		right,
		bottom: insets?.bottom ?? y,
		top
	};
}
function createDimensionGetter(ctx, getOptions) {
	const options = derived(() => getOptions?.());
	return (item) => {
		const insets = resolveInsets(options()?.insets);
		const xDomainMinMax = ctx.xScale.domain();
		const yDomainMinMax = ctx.yScale.domain();
		const _x = accessor(options()?.x ?? ctx.x);
		const _y = accessor(options()?.y ?? ctx.y);
		const _x1 = accessor(options()?.x1 ?? ctx.x1);
		const _y1 = accessor(options()?.y1 ?? ctx.y1);
		const hasX1 = (options()?.x1 ?? ctx.config.x1) != null;
		const hasY1 = (options()?.y1 ?? ctx.config.y1) != null;
		if (isScaleBand(ctx.yScale)) {
			const y = firstValue(ctx.yScale(_y(item)) ?? 0) + (hasY1 && ctx.y1Scale ? ctx.y1Scale(_y1(item)) : 0) + insets.top;
			const height = Math.max(0, ctx.yScale.bandwidth ? (hasY1 && ctx.y1Scale ? ctx.y1Scale.bandwidth?.() ?? 0 : ctx.yScale.bandwidth()) - insets.bottom - insets.top : 0);
			const xValue = _x(item);
			let left = 0;
			let right = 0;
			if (Array.isArray(xValue)) {
				left = min(xValue);
				right = max(xValue);
			} else if (xValue == null) {
				left = 0;
				right = 0;
			} else if (xValue > 0) {
				left = max([0, xDomainMinMax[0]]);
				right = xValue;
			} else {
				left = xValue;
				right = min([0, xDomainMinMax[1]]);
			}
			return {
				x: ctx.xScale(left) + insets.left,
				y,
				width: Math.max(0, ctx.xScale(right) - ctx.xScale(left) - insets.left - insets.right),
				height
			};
		} else if (isScaleBand(ctx.xScale)) {
			const x = firstValue(ctx.xScale(_x(item))) + (hasX1 && ctx.x1Scale ? ctx.x1Scale(_x1(item)) : 0) + insets.left;
			const width = Math.max(0, ctx.xScale.bandwidth ? (hasX1 && ctx.x1Scale ? ctx.x1Scale.bandwidth?.() ?? 0 : ctx.xScale.bandwidth()) - insets.left - insets.right : 0);
			const yValue = _y(item);
			let top = 0;
			let bottom = 0;
			if (Array.isArray(yValue)) {
				top = max(yValue);
				bottom = min(yValue);
			} else if (yValue == null) {
				top = 0;
				bottom = 0;
			} else if (yValue > 0) {
				top = yValue;
				bottom = max([0, yDomainMinMax[0]]);
			} else {
				top = min([0, yDomainMinMax[1]]);
				bottom = yValue;
			}
			if (ctx.yRange[0] < ctx.yRange[1]) [top, bottom] = [bottom, top];
			return {
				x,
				y: ctx.yScale(top) + insets.top,
				width,
				height: ctx.yScale(bottom) - ctx.yScale(top) - insets.bottom - insets.top
			};
		} else if (ctx.xInterval) {
			const xValue = _x(item);
			const start = ctx.xInterval.floor(xValue);
			const end = ctx.xInterval.offset(start);
			const xStart = ctx.xScale(start);
			const xEnd = ctx.xScale(end);
			const x = Math.min(xStart, xEnd) + insets.left;
			const width = Math.abs(xEnd - xStart) - insets.left - insets.right;
			const yValue = _y(item);
			let top = 0;
			let bottom = 0;
			if (Array.isArray(yValue)) {
				top = max(yValue);
				bottom = min(yValue);
			} else if (yValue == null) {
				top = 0;
				bottom = 0;
			} else if (yValue > 0) {
				top = yValue;
				bottom = max([0, yDomainMinMax[0]]);
			} else {
				top = min([0, yDomainMinMax[1]]);
				bottom = yValue;
			}
			return {
				x,
				y: ctx.yScale(top) + insets.top,
				width,
				height: ctx.yScale(bottom) - ctx.yScale(top) - insets.bottom - insets.top
			};
		} else if (ctx.yInterval) {
			const yValue = _y(item);
			const start = ctx.yInterval.floor(yValue);
			const end = ctx.yInterval.offset(start);
			const yStart = ctx.yScale(start);
			const yEnd = ctx.yScale(end);
			const y = Math.min(yStart, yEnd) + insets.top;
			const height = Math.abs(yEnd - yStart) - insets.top - insets.bottom;
			const xValue = _x(item);
			let left = 0;
			let right = 0;
			if (Array.isArray(xValue)) {
				left = min(xValue);
				right = max(xValue);
			} else if (xValue == null) {
				left = 0;
				right = 0;
			} else if (xValue > 0) {
				left = max([0, xDomainMinMax[0]]);
				right = xValue;
			} else {
				left = xValue;
				right = min([0, xDomainMinMax[1]]);
			}
			const x = ctx.xScale(left) + insets.left;
			return {
				x,
				y,
				width: ctx.xScale(right) - x - insets.right,
				height
			};
		}
	};
}
/**
* If value is an array, returns first item, else returns original value
* Useful when x/y getters for band scale are an array (such as for histograms)
*/
function firstValue(value) {
	return Array.isArray(value) ? value[0] : value;
}
/**
* Normalize a `Corners` value to `[tl, tr, br, bl]`, clamping each corner to
* half the shorter side so opposite corners cannot overlap.
*/
function resolveCorners(corners, width, height) {
	let tl = 0;
	let tr = 0;
	let br = 0;
	let bl = 0;
	if (typeof corners === "number") tl = tr = br = bl = corners;
	else if (Array.isArray(corners)) [tl, tr, br, bl] = corners;
	else if (corners) {
		tl = corners.topLeft ?? 0;
		tr = corners.topRight ?? 0;
		br = corners.bottomRight ?? 0;
		bl = corners.bottomLeft ?? 0;
	}
	const max = Math.min(width, height) / 2;
	return [
		Math.min(Math.max(0, tl), max),
		Math.min(Math.max(0, tr), max),
		Math.min(Math.max(0, br), max),
		Math.min(Math.max(0, bl), max)
	];
}
/** True when all four corner radii are equal (lets callers use simpler `rx`/`ry` rendering). */
function cornersUniform([tl, tr, br, bl]) {
	return tl === tr && tr === br && br === bl;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/views/view.js
/** The view a `view` prop names, calling a view function for its defaults */
function resolveView(view) {
	if (view == null) return null;
	return typeof view === "function" ? view() : view;
}
var warned = false;
/**
* A mark with height in a `layer` its `isometric` has no renderer for — ex. `isometric` from
* `layerchart/svg` with a canvas `Layer` — draws flat, with a warning the first time
*/
function missingRenderer(layer) {
	if (warned) return;
	warned = true;
	console.warn(`LayerChart: this chart's \`isometric\` can't draw height in a ${layer} layer, so it lies flat. Import \`isometric\` from 'layerchart' or 'layerchart/${layer}'.`);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rect/Rect.shared.svelte.js
var defaultKey$3 = (_, i) => i;
function rectMarkInfo(props, dataMode) {
	if (!dataMode) return {};
	return {
		data: props.data,
		x: typeof props.x === "string" ? props.x : void 0,
		y: typeof props.y === "string" ? props.y : void 0,
		color: typeof props.fill === "string" ? props.fill : typeof props.stroke === "string" ? props.stroke : void 0
	};
}
/**
* Reactive state shared by every per-layer Rect variant.
*/
var RectState = class {
	#getProps = () => ({});
	/**
	* Memoized props. `#getProps()` allocates a fresh object (it spreads `rest`),
	* so calling it once per derived meant ~30 allocations per instance per update.
	*/
	#props = derived(() => this.#getProps());
	chartCtx = getChartContext();
	markData = getMarkData();
	geo = getGeoContext();
	#layerIsometric = getLayerIsometric();
	#extruded = derived(
		/** Whether the rects stand up as boxes: data mode, with a height, in a layer drawing the floor */
		() => {
			if (!this.dataMode || !this.#layerIsometric()) return false;
			const lift = this.chartCtx.isometricLift;
			if (!lift || lift.x === 0 && lift.y === 0) return false;
			return (this.#props().z != null || this.chartCtx.props.z != null) && this.#drawsBoxes();
		}
	);
	get extruded() {
		return this.#extruded();
	}
	set extruded($$value) {
		return this.#extruded($$value);
	}
	#layer = "svg";
	#drawsBoxes = derived(() => {
		const iso = this.chartCtx.isometric;
		if (!iso) return false;
		const renderer = {
			svg: iso.RectBoxSvg,
			html: iso.RectBoxHtml,
			canvas: iso.renderBoxFaces
		}[this.#layer];
		if (!renderer) missingRenderer(this.#layer);
		return !!renderer;
	});
	/** `faces` with their shading dropped when `shade` is off */
	#shaded(faces) {
		return this.#props().shade === false ? faces.map((face) => ({
			...face,
			shade: 0
		})) : faces;
	}
	#pixelFaces = derived(
		/** In pixel mode, the faces of the box `z` stands the rect up into, or `null` when flat */
		() => {
			const z = this.#props().z;
			if (this.dataMode || typeof z !== "number" && !Array.isArray(z)) return null;
			const m = this.#layerIsometric();
			const lift = this.chartCtx.isometricLift;
			if (!m || !lift || lift.x === 0 && lift.y === 0 || !this.#drawsBoxes()) return null;
			const box = {
				x: this.motionX,
				y: this.motionY,
				width: this.motionWidth,
				height: this.motionHeight,
				z0: this.#motionZ.current[0],
				z1: this.#motionZ.current[1]
			};
			if (box.z1 <= box.z0 && box.z0 === 0) return null;
			return this.#shaded(this.chartCtx.isometric.boxFaces(box, lift, m));
		}
	);
	get pixelFaces() {
		return this.#pixelFaces();
	}
	set pixelFaces($$value) {
		return this.#pixelFaces($$value);
	}
	#paintDepth = derived(() => {
		const m = this.#layerIsometric();
		if (!this.pixelFaces || !m) return void 0;
		return m.b * (this.motionX + this.motionWidth / 2) + m.d * (this.motionY + this.motionHeight / 2);
	});
	get paintDepth() {
		return this.#paintDepth();
	}
	set paintDepth($$value) {
		return this.#paintDepth($$value);
	}
	#resolveZ(d) {
		const [z0, z1] = this.chartCtx.heightOf(d, this.#props().z);
		return {
			z0,
			z1
		};
	}
	#hasEdgeProps = derived(() => hasAnyDataProp(this.#props().x0, this.#props().y0, this.#props().x1, this.#props().y1));
	get hasEdgeProps() {
		return this.#hasEdgeProps();
	}
	set hasEdgeProps($$value) {
		return this.#hasEdgeProps($$value);
	}
	#dataMode = derived(() => hasAnyDataProp(this.#props().x, this.#props().y, this.#props().width, this.#props().height) || this.hasEdgeProps);
	get dataMode() {
		return this.#dataMode();
	}
	set dataMode($$value) {
		return this.#dataMode($$value);
	}
	#resolvedData = derived(() => this.dataMode ? this.markData(this.#props().data) : []);
	#resolvedItems = derived(() => {
		if (!this.dataMode) return [];
		const keyFn = this.#props().key ?? defaultKey$3;
		const items = this.#resolvedData().map((d, i) => {
			const key = keyFn(d, i);
			const resolved = this.#resolveRect(d);
			const animated = this.#dataMotionMap?.get(key);
			return {
				d,
				key,
				x: animated?.x ?? resolved.x,
				y: animated?.y ?? resolved.y,
				width: animated?.width ?? resolved.width,
				height: animated?.height ?? resolved.height,
				z0: animated?.z0 ?? resolved.z0 ?? 0,
				z1: animated?.z1 ?? resolved.z1 ?? 0,
				faces: null
			};
		});
		const m = this.#layerIsometric();
		const lift = this.chartCtx.isometricLift;
		if (!this.extruded || !m || !lift) return items;
		for (const item of items) item.faces = this.#shaded(this.chartCtx.isometric.boxFaces(item, lift, m));
		const depth = (item) => m.b * (item.x + item.width / 2) + m.d * (item.y + item.height / 2);
		return items.sort((a, b) => depth(a) - depth(b) || a.z0 - b.z0);
	});
	get resolvedItems() {
		return this.#resolvedItems();
	}
	set resolvedItems($$value) {
		return this.#resolvedItems($$value);
	}
	#resolveRect(d) {
		return this.extruded ? {
			...this.#resolveFootprint(d),
			...this.#resolveZ(d)
		} : this.#resolveFootprint(d);
	}
	#resolveFootprint(d) {
		const props = this.#props();
		const resolvedInsets = resolveInsets(props.insets);
		if (this.hasEdgeProps) {
			let rx0, rx1p, ry0, ry1p;
			if (this.geo.projection) {
				[rx0, ry0] = resolveGeoDataPair(props.x0, props.y0, d, this.geo.projection);
				[rx1p, ry1p] = resolveGeoDataPair(props.x1, props.y1, d, this.geo.projection);
			} else {
				rx0 = resolveDataProp(props.x0, d, this.chartCtx.xScale, 0);
				rx1p = resolveDataProp(props.x1, d, this.chartCtx.xScale, 0);
				ry0 = resolveDataProp(props.y0, d, this.chartCtx.yScale, 0);
				ry1p = resolveDataProp(props.y1, d, this.chartCtx.yScale, 0);
			}
			const left = Math.min(rx0, rx1p) + resolvedInsets.left;
			const right = Math.max(rx0, rx1p) - resolvedInsets.right;
			const top = Math.min(ry0, ry1p) + resolvedInsets.top;
			const bottom = Math.max(ry0, ry1p) - resolvedInsets.bottom;
			return {
				x: left,
				y: top,
				width: Math.max(0, right - left),
				height: Math.max(0, bottom - top)
			};
		} else {
			let resolvedX, resolvedY;
			if (this.geo.projection) [resolvedX, resolvedY] = resolveGeoDataPair(props.x, props.y, d, this.geo.projection);
			else {
				resolvedX = resolveDataProp(props.x, d, this.chartCtx.xScale, 0);
				resolvedY = resolveDataProp(props.y, d, this.chartCtx.yScale, 0);
			}
			return {
				x: resolvedX + resolvedInsets.left,
				y: resolvedY + resolvedInsets.top,
				width: Math.max(0, resolveDataProp(props.width, d, void 0, 0) - resolvedInsets.left - resolvedInsets.right),
				height: Math.max(0, resolveDataProp(props.height, d, void 0, 0) - resolvedInsets.top - resolvedInsets.bottom)
			};
		}
	}
	#dashArrayResolved = derived(() => parseDashArray(this.#props().dashArray));
	get dashArrayResolved() {
		return this.#dashArrayResolved();
	}
	set dashArrayResolved($$value) {
		return this.#dashArrayResolved($$value);
	}
	#dashArrayAttr = derived(() => this.dashArrayResolved ? this.dashArrayResolved.join(" ") : void 0);
	get dashArrayAttr() {
		return this.#dashArrayAttr();
	}
	set dashArrayAttr($$value) {
		return this.#dashArrayAttr($$value);
	}
	#cornersUniformValue = derived(() => {
		const corners = this.#props().corners;
		if (corners === void 0) return void 0;
		if (typeof corners === "number") return corners;
		const resolved = resolveCorners(corners, 1e400, 1e400);
		return cornersUniform(resolved) ? resolved[0] : void 0;
	});
	get cornersUniformValue() {
		return this.#cornersUniformValue();
	}
	set cornersUniformValue($$value) {
		return this.#cornersUniformValue($$value);
	}
	#cornersNonUniform = derived(() => this.#props().corners !== void 0 && this.cornersUniformValue === void 0);
	get cornersNonUniform() {
		return this.#cornersNonUniform();
	}
	set cornersNonUniform($$value) {
		return this.#cornersNonUniform($$value);
	}
	#rx = derived(() => Number(this.#props().rx ?? this.#props().ry ?? this.cornersUniformValue) || 0);
	get rx() {
		return this.#rx();
	}
	set rx($$value) {
		return this.#rx($$value);
	}
	#ry = derived(() => Number(this.#props().ry ?? this.#props().rx ?? this.cornersUniformValue) || 0);
	get ry() {
		return this.#ry();
	}
	set ry($$value) {
		return this.#ry($$value);
	}
	#dataMotionMap = null;
	#motionX;
	#motionY;
	#motionWidth;
	#motionHeight;
	#motionZ;
	get motionX() {
		return this.#motionX.current;
	}
	get motionY() {
		return this.#motionY.current;
	}
	get motionWidth() {
		return this.#motionWidth.current;
	}
	get motionHeight() {
		return this.#motionHeight.current;
	}
	resolveCorners(width, height) {
		const corners = this.#props().corners;
		if (corners === void 0) return void 0;
		return resolveCorners(corners, width, height);
	}
	roundedRectPath(x, y, width, height) {
		const corners = this.resolveCorners(width, height);
		if (!corners || !this.cornersNonUniform) return void 0;
		return roundedRectPath(x, y, width, height, corners);
	}
	borderRadius(width, height) {
		const corners = this.resolveCorners(width, height);
		return corners ? corners.map((c) => `${c}px`).join(" ") : void 0;
	}
	#resolvedCorners = derived(() => {
		return this.resolveCorners(this.motionWidth, this.motionHeight);
	});
	get resolvedCorners() {
		return this.#resolvedCorners();
	}
	set resolvedCorners($$value) {
		return this.#resolvedCorners($$value);
	}
	#borderRadiusStyle = derived(() => this.resolvedCorners ? this.resolvedCorners.map((c) => `${c}px`).join(" ") : void 0);
	get borderRadiusStyle() {
		return this.#borderRadiusStyle();
	}
	set borderRadiusStyle($$value) {
		return this.#borderRadiusStyle($$value);
	}
	#pixelPathData = derived(() => {
		if (this.resolvedCorners && this.cornersNonUniform) return roundedRectPath(this.motionX, this.motionY, this.motionWidth, this.motionHeight, this.resolvedCorners);
	});
	get pixelPathData() {
		return this.#pixelPathData();
	}
	set pixelPathData($$value) {
		return this.#pixelPathData($$value);
	}
	#staticFill = derived(() => typeof this.#props().fill === "string" ? this.#props().fill : void 0);
	get staticFill() {
		return this.#staticFill();
	}
	set staticFill($$value) {
		return this.#staticFill($$value);
	}
	#staticFillOpacity = derived(() => typeof this.#props().fillOpacity === "number" ? this.#props().fillOpacity : void 0);
	get staticFillOpacity() {
		return this.#staticFillOpacity();
	}
	set staticFillOpacity($$value) {
		return this.#staticFillOpacity($$value);
	}
	#staticStroke = derived(() => typeof this.#props().stroke === "string" ? this.#props().stroke : void 0);
	get staticStroke() {
		return this.#staticStroke();
	}
	set staticStroke($$value) {
		return this.#staticStroke($$value);
	}
	#staticStrokeOpacity = derived(() => typeof this.#props().strokeOpacity === "number" ? this.#props().strokeOpacity : void 0);
	get staticStrokeOpacity() {
		return this.#staticStrokeOpacity();
	}
	set staticStrokeOpacity($$value) {
		return this.#staticStrokeOpacity($$value);
	}
	#staticStrokeWidth = derived(() => typeof this.#props().strokeWidth === "number" ? this.#props().strokeWidth : void 0);
	get staticStrokeWidth() {
		return this.#staticStrokeWidth();
	}
	set staticStrokeWidth($$value) {
		return this.#staticStrokeWidth($$value);
	}
	#staticOpacity = derived(() => typeof this.#props().opacity === "number" ? this.#props().opacity : void 0);
	get staticOpacity() {
		return this.#staticOpacity();
	}
	set staticOpacity($$value) {
		return this.#staticOpacity($$value);
	}
	#staticClassName = derived(() => typeof this.#props().class === "string" ? this.#props().class : void 0);
	get staticClassName() {
		return this.#staticClassName();
	}
	set staticClassName($$value) {
		return this.#staticClassName($$value);
	}
	#staticBorderWidth = derived(() => {
		const props = this.#props();
		if (typeof props.strokeWidth === "number") return `${props.strokeWidth}px`;
		if (typeof props.stroke === "string") return "1px";
	});
	get staticBorderWidth() {
		return this.#staticBorderWidth();
	}
	set staticBorderWidth($$value) {
		return this.#staticBorderWidth($$value);
	}
	constructor(getProps, layer) {
		this.#getProps = getProps;
		this.#layer = layer;
		const initial = getProps();
		const initialX = initial.initialX ?? (typeof initial.x === "number" ? initial.x : 0);
		const initialY = initial.initialY ?? (typeof initial.y === "number" ? initial.y : 0);
		const initialWidth = initial.initialWidth ?? (typeof initial.width === "number" ? initial.width : 0);
		const initialHeight = initial.initialHeight ?? (typeof initial.height === "number" ? initial.height : 0);
		const motion = initial.motion;
		this.#motionX = createMotion(initialX, () => typeof this.#props().x === "number" ? this.#props().x : 0, motion === void 0 ? void 0 : parseMotionProp(motion, "x"));
		this.#motionY = createMotion(initialY, () => typeof this.#props().y === "number" ? this.#props().y : 0, motion === void 0 ? void 0 : parseMotionProp(motion, "y"));
		this.#motionWidth = createMotion(initialWidth, () => typeof this.#props().width === "number" ? this.#props().width : 0, motion === void 0 ? void 0 : parseMotionProp(motion, "width"));
		this.#motionHeight = createMotion(initialHeight, () => typeof this.#props().height === "number" ? this.#props().height : 0, motion === void 0 ? void 0 : parseMotionProp(motion, "height"));
		const pixelZ = () => {
			const z = this.#props().z;
			return Array.isArray(z) ? z : [0, typeof z === "number" ? z : 0];
		};
		this.#motionZ = createMotion(pixelZ(), pixelZ, motion === void 0 ? void 0 : parseMotionProp(motion, "z"));
		this.#dataMotionMap = createDataMotionMap(motion);
		if (this.#dataMotionMap) this.#dataMotionMap;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rect/Rect.svg.svelte
function Rect_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref: refProp = void 0, x, y, width, height, rx: rxProp, ry: ryProp, z, shade, children, $$slots, $$events, ...rest } = $$props;
		const c = new RectState(() => ({
			x,
			y,
			width,
			height,
			rx: rxProp,
			ry: ryProp,
			z,
			shade,
			...rest
		}), "svg");
		c.chartCtx.registerComponent({
			name: "Rect",
			kind: "mark",
			markInfo: () => rectMarkInfo({
				x,
				y,
				width,
				height,
				rx: rxProp,
				ry: ryProp,
				...rest
			}, c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const resolvedFill = resolveColorProp(rest.fill, item.d, c.chartCtx.cScale);
				const resolvedStroke = resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale);
				const resolvedFillOpacity = resolveStyleProp(rest.fillOpacity, item.d);
				const resolvedStrokeOpacity = resolveStyleProp(rest.strokeOpacity, item.d);
				const resolvedStrokeWidth = resolveStyleProp(rest.strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest.opacity, item.d);
				const resolvedClass = resolveStyleProp(rest.class, item.d);
				const pathData = c.roundedRectPath(item.x, item.y, item.width, item.height);
				if (item.faces) {
					$$renderer.push("<!--[0-->");
					const RectBox = c.chartCtx.isometric.RectBoxSvg;
					if (RectBox) {
						$$renderer.push("<!--[-->");
						RectBox($$renderer, {
							faces: item.faces,
							attrs: rest,
							dashArray: c.dashArrayAttr,
							style: {
								fill: resolvedFill,
								fillOpacity: resolvedFillOpacity,
								stroke: resolvedStroke,
								strokeOpacity: resolvedStrokeOpacity,
								strokeWidth: resolvedStrokeWidth,
								opacity: resolvedOpacity,
								class: resolvedClass
							}
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				} else if (pathData) $$renderer.push(`<!--[1--><path${attributes({
					...rest,
					d: pathData,
					fill: resolvedFill,
					"fill-opacity": resolvedFillOpacity,
					stroke: resolvedStroke,
					"stroke-opacity": resolvedStrokeOpacity,
					"stroke-width": resolvedStrokeWidth,
					opacity: resolvedOpacity,
					"stroke-dasharray": c.dashArrayAttr,
					class: clsx$1(clsx("lc-rect", resolvedClass))
				}, void 0, void 0, void 0, 3)}></path>`);
				else $$renderer.push(`<!--[-1--><rect${attributes({
					...rest,
					x: item.x,
					y: item.y,
					width: item.width,
					height: item.height,
					fill: resolvedFill,
					"fill-opacity": resolvedFillOpacity,
					stroke: resolvedStroke,
					"stroke-opacity": resolvedStrokeOpacity,
					"stroke-width": resolvedStrokeWidth,
					opacity: resolvedOpacity,
					rx: c.rx,
					ry: c.ry,
					"stroke-dasharray": c.dashArrayAttr,
					class: clsx$1(clsx("lc-rect", resolvedClass))
				}, void 0, void 0, void 0, 3)}></rect>`);
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]-->`);
		} else if (c.pixelFaces) {
			$$renderer.push("<!--[1-->");
			const RectBox = c.chartCtx.isometric.RectBoxSvg;
			if (RectBox) {
				$$renderer.push("<!--[-->");
				RectBox($$renderer, {
					faces: c.pixelFaces,
					attrs: rest,
					dashArray: c.dashArrayAttr,
					style: {
						fill: c.staticFill,
						fillOpacity: c.staticFillOpacity,
						stroke: c.staticStroke,
						strokeOpacity: c.staticStrokeOpacity,
						strokeWidth: c.staticStrokeWidth,
						opacity: c.staticOpacity,
						class: c.staticClassName
					}
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		} else if (c.pixelPathData) $$renderer.push(`<!--[2--><path${attributes({
			...rest,
			d: c.pixelPathData,
			fill: c.staticFill,
			"fill-opacity": c.staticFillOpacity,
			stroke: c.staticStroke,
			"stroke-opacity": c.staticStrokeOpacity,
			"stroke-width": c.staticStrokeWidth,
			opacity: c.staticOpacity,
			"stroke-dasharray": c.dashArrayAttr,
			class: clsx$1(clsx("lc-rect", c.staticClassName))
		}, void 0, void 0, void 0, 3)}></path>`);
		else $$renderer.push(`<!--[-1--><rect${attributes({
			...rest,
			x: c.motionX,
			y: c.motionY,
			width: c.motionWidth,
			height: c.motionHeight,
			fill: c.staticFill,
			"fill-opacity": c.staticFillOpacity,
			stroke: c.staticStroke,
			"stroke-opacity": c.staticStrokeOpacity,
			"stroke-width": c.staticStrokeWidth,
			opacity: c.staticOpacity,
			rx: c.rx,
			ry: c.ry,
			"stroke-dasharray": c.dashArrayAttr,
			class: clsx$1(clsx("lc-rect", c.staticClassName))
		}, void 0, void 0, void 0, 3)}></rect>`);
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rect/Rect.canvas.svelte
function Rect_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref: _ref = void 0, $$slots, $$events, ...rest } = $$props;
		const c = new RectState(() => rest, "canvas");
		function getStyleOptions(styleOverrides, itemFill, itemStroke, itemFillOpacity, itemStrokeOpacity, itemStrokeWidth, itemOpacity, itemClass) {
			return styleOverrides ? merge({ styles: { strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth } }, styleOverrides) : {
				styles: {
					fill: itemFill ?? rest.fill,
					fillOpacity: itemFillOpacity ?? c.staticFillOpacity,
					stroke: itemStroke ?? rest.stroke,
					strokeOpacity: itemStrokeOpacity ?? c.staticStrokeOpacity,
					strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth,
					opacity: itemOpacity ?? c.staticOpacity
				},
				classes: clsx("lc-rect", itemClass ?? c.staticClassName),
				style: [rest.style, c.dashArrayAttr ? `stroke-dasharray: ${c.dashArrayAttr}` : void 0].filter(Boolean).join("; ") || void 0
			};
		}
		function render(ctx, styleOverrides) {
			if (c.dataMode) for (const item of c.resolvedItems) {
				const styleOpts = getStyleOptions(styleOverrides, resolveColorProp(rest.fill, item.d, c.chartCtx.cScale), resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale), resolveStyleProp(rest.fillOpacity, item.d), resolveStyleProp(rest.strokeOpacity, item.d), resolveStyleProp(rest.strokeWidth, item.d), resolveStyleProp(rest.opacity, item.d), resolveStyleProp(rest.class, item.d));
				if (item.faces) {
					c.chartCtx.isometric.renderBoxFaces(ctx, item.faces, styleOpts, styleOverrides);
					continue;
				}
				renderRect(ctx, {
					x: item.x,
					y: item.y,
					width: item.width,
					height: item.height,
					rx: c.rx,
					ry: c.ry,
					corners: c.resolveCorners(item.width, item.height)
				}, styleOpts);
			}
			else if (c.pixelFaces) c.chartCtx.isometric.renderBoxFaces(ctx, c.pixelFaces, getStyleOptions(styleOverrides), styleOverrides);
			else {
				const styleOpts = getStyleOptions(styleOverrides);
				renderRect(ctx, {
					x: c.motionX,
					y: c.motionY,
					width: c.motionWidth,
					height: c.motionHeight,
					rx: c.rx,
					ry: c.ry,
					corners: c.resolvedCorners
				}, styleOpts);
			}
		}
		const fillKey = createKey(() => rest.fill);
		const strokeKey = createKey(() => rest.stroke);
		c.chartCtx.registerComponent({
			name: "Rect",
			kind: "mark",
			markInfo: () => rectMarkInfo(rest, c.dataMode),
			canvasRender: {
				render,
				depth: () => c.paintDepth,
				events: {
					click: rest.onclick,
					dblclick: rest.ondblclick,
					pointerdown: rest.onpointerdown,
					pointerenter: rest.onpointerenter,
					pointermove: rest.onpointermove,
					pointerleave: rest.onpointerleave,
					pointerover: rest.onpointerover,
					pointerout: rest.onpointerout
				},
				deps: () => [
					c.dataMode,
					c.dataMode ? c.resolvedItems : null,
					c.pixelFaces,
					c.motionX,
					c.motionY,
					c.motionWidth,
					c.motionHeight,
					fillKey.current,
					strokeKey.current,
					rest.fillOpacity,
					rest.strokeOpacity,
					rest.strokeWidth,
					rest.opacity,
					rest.class,
					rest.style,
					c.rx,
					c.ry,
					c.resolvedCorners,
					c.dashArrayAttr
				]
			}
		});
		bind_props($$props, { ref: _ref });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rect/Rect.html.svelte
function Rect_html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children, ref: refProp = void 0, $$slots, $$events, ...rest } = $$props;
		const c = new RectState(() => rest, "html");
		const htmlRest = derived(() => {
			const { z: _z, shade: _shade, ...attrs } = rest;
			return attrs;
		});
		c.chartCtx.registerComponent({
			name: "Rect",
			kind: "mark",
			markInfo: () => rectMarkInfo(rest, c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const resolvedFill = resolveColorProp(rest.fill, item.d, c.chartCtx.cScale);
				const resolvedStroke = resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale);
				const resolvedStrokeWidth = resolveStyleProp(rest.strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest.opacity, item.d);
				const resolvedClass = resolveStyleProp(rest.class, item.d);
				const resolvedBorderWidth = resolvedStrokeWidth != null ? `${resolvedStrokeWidth}px` : resolvedStroke != null ? "1px" : void 0;
				if (item.faces) {
					$$renderer.push("<!--[0-->");
					const RectBox = c.chartCtx.isometric.RectBoxHtml;
					if (RectBox) {
						$$renderer.push("<!--[-->");
						RectBox($$renderer, {
							faces: item.faces,
							fill: resolvedFill,
							opacity: resolvedOpacity,
							class: resolvedClass,
							attrs: htmlRest()
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				} else $$renderer.push(`<!--[-1--><div${attributes({
					...htmlRest(),
					class: clsx$1(clsx("lc-rect", resolvedClass))
				}, void 0, void 0, {
					position: "absolute",
					left: `${stringify(item.x)}px`,
					top: `${stringify(item.y)}px`,
					width: `${stringify(item.width)}px`,
					height: `${stringify(item.height)}px`,
					background: resolvedFill,
					"background-origin": "border-box",
					opacity: resolvedOpacity,
					"border-width": resolvedBorderWidth,
					"border-style": c.dashArrayResolved ? "dashed" : "solid",
					"border-color": resolvedStroke,
					"border-radius": c.borderRadius(item.width, item.height) ?? `${c.rx}px`
				})}></div>`);
				$$renderer.push(`<!--]-->`);
			}
			$$renderer.push(`<!--]-->`);
		} else if (c.pixelFaces) {
			$$renderer.push("<!--[1-->");
			const RectBox = c.chartCtx.isometric.RectBoxHtml;
			if (RectBox) {
				$$renderer.push("<!--[-->");
				RectBox($$renderer, {
					faces: c.pixelFaces,
					fill: c.staticFill,
					opacity: c.staticOpacity,
					class: c.staticClassName,
					attrs: htmlRest()
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		} else {
			$$renderer.push(`<!--[-1--><div${attributes({
				...htmlRest(),
				class: clsx$1(clsx("lc-rect", c.staticClassName))
			}, void 0, void 0, {
				position: "absolute",
				left: `${stringify(c.motionX)}px`,
				top: `${stringify(c.motionY)}px`,
				width: `${stringify(c.motionWidth)}px`,
				height: `${stringify(c.motionHeight)}px`,
				background: c.staticFill,
				"background-origin": "border-box",
				opacity: c.staticOpacity,
				"border-width": c.staticBorderWidth,
				"border-style": c.dashArrayResolved ? "dashed" : "solid",
				"border-color": c.staticStroke,
				"border-radius": c.borderRadiusStyle ?? `${c.rx}px`
			})}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/d3-geo@3.1.2/node_modules/d3-geo/dist/d3-geo.mjs
var epsilon = 1e-6;
var epsilon2 = 1e-12;
var pi = Math.PI;
var halfPi = pi / 2;
var quarterPi = pi / 4;
var tau = pi * 2;
var degrees = 180 / pi;
var radians = pi / 180;
var abs = Math.abs;
var atan = Math.atan;
var atan2 = Math.atan2;
var cos = Math.cos;
var exp$1 = Math.exp;
var hypot = Math.hypot;
var log$1 = Math.log;
var sin = Math.sin;
var sign = Math.sign || function(x) {
	return x > 0 ? 1 : x < 0 ? -1 : 0;
};
var sqrt = Math.sqrt;
var tan = Math.tan;
function acos(x) {
	return x > 1 ? 0 : x < -1 ? pi : Math.acos(x);
}
function asin(x) {
	return x > 1 ? halfPi : x < -1 ? -halfPi : Math.asin(x);
}
function noop() {}
function streamGeometry(geometry, stream) {
	if (geometry && streamGeometryType.hasOwnProperty(geometry.type)) streamGeometryType[geometry.type](geometry, stream);
}
var streamObjectType = {
	Feature: function(object, stream) {
		streamGeometry(object.geometry, stream);
	},
	FeatureCollection: function(object, stream) {
		var features = object.features, i = -1, n = features.length;
		while (++i < n) streamGeometry(features[i].geometry, stream);
	}
};
var streamGeometryType = {
	Sphere: function(object, stream) {
		stream.sphere();
	},
	Point: function(object, stream) {
		object = object.coordinates;
		stream.point(object[0], object[1], object[2]);
	},
	MultiPoint: function(object, stream) {
		var coordinates = object.coordinates, i = -1, n = coordinates.length;
		while (++i < n) object = coordinates[i], stream.point(object[0], object[1], object[2]);
	},
	LineString: function(object, stream) {
		streamLine(object.coordinates, stream, 0);
	},
	MultiLineString: function(object, stream) {
		var coordinates = object.coordinates, i = -1, n = coordinates.length;
		while (++i < n) streamLine(coordinates[i], stream, 0);
	},
	Polygon: function(object, stream) {
		streamPolygon(object.coordinates, stream);
	},
	MultiPolygon: function(object, stream) {
		var coordinates = object.coordinates, i = -1, n = coordinates.length;
		while (++i < n) streamPolygon(coordinates[i], stream);
	},
	GeometryCollection: function(object, stream) {
		var geometries = object.geometries, i = -1, n = geometries.length;
		while (++i < n) streamGeometry(geometries[i], stream);
	}
};
function streamLine(coordinates, stream, closed) {
	var i = -1, n = coordinates.length - closed, coordinate;
	stream.lineStart();
	while (++i < n) coordinate = coordinates[i], stream.point(coordinate[0], coordinate[1], coordinate[2]);
	stream.lineEnd();
}
function streamPolygon(coordinates, stream) {
	var i = -1, n = coordinates.length;
	stream.polygonStart();
	while (++i < n) streamLine(coordinates[i], stream, 1);
	stream.polygonEnd();
}
function geoStream(object, stream) {
	if (object && streamObjectType.hasOwnProperty(object.type)) streamObjectType[object.type](object, stream);
	else streamGeometry(object, stream);
}
var areaRingSum$1 = new Adder();
var areaSum$1 = new Adder();
var lambda00$2;
var phi00$2;
var lambda0$2;
var cosPhi0$1;
var sinPhi0$1;
var areaStream$1 = {
	point: noop,
	lineStart: noop,
	lineEnd: noop,
	polygonStart: function() {
		areaRingSum$1 = new Adder();
		areaStream$1.lineStart = areaRingStart$1;
		areaStream$1.lineEnd = areaRingEnd$1;
	},
	polygonEnd: function() {
		var areaRing = +areaRingSum$1;
		areaSum$1.add(areaRing < 0 ? tau + areaRing : areaRing);
		this.lineStart = this.lineEnd = this.point = noop;
	},
	sphere: function() {
		areaSum$1.add(tau);
	}
};
function areaRingStart$1() {
	areaStream$1.point = areaPointFirst$1;
}
function areaRingEnd$1() {
	areaPoint$1(lambda00$2, phi00$2);
}
function areaPointFirst$1(lambda, phi) {
	areaStream$1.point = areaPoint$1;
	lambda00$2 = lambda, phi00$2 = phi;
	lambda *= radians, phi *= radians;
	lambda0$2 = lambda, cosPhi0$1 = cos(phi = phi / 2 + quarterPi), sinPhi0$1 = sin(phi);
}
function areaPoint$1(lambda, phi) {
	lambda *= radians, phi *= radians;
	phi = phi / 2 + quarterPi;
	var dLambda = lambda - lambda0$2, sdLambda = dLambda >= 0 ? 1 : -1, adLambda = sdLambda * dLambda, cosPhi = cos(phi), sinPhi = sin(phi), k = sinPhi0$1 * sinPhi, u = cosPhi0$1 * cosPhi + k * cos(adLambda), v = k * sdLambda * sin(adLambda);
	areaRingSum$1.add(atan2(v, u));
	lambda0$2 = lambda, cosPhi0$1 = cosPhi, sinPhi0$1 = sinPhi;
}
function area(object) {
	areaSum$1 = new Adder();
	geoStream(object, areaStream$1);
	return areaSum$1 * 2;
}
function spherical(cartesian) {
	return [atan2(cartesian[1], cartesian[0]), asin(cartesian[2])];
}
function cartesian(spherical) {
	var lambda = spherical[0], phi = spherical[1], cosPhi = cos(phi);
	return [
		cosPhi * cos(lambda),
		cosPhi * sin(lambda),
		sin(phi)
	];
}
function cartesianDot(a, b) {
	return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cartesianCross(a, b) {
	return [
		a[1] * b[2] - a[2] * b[1],
		a[2] * b[0] - a[0] * b[2],
		a[0] * b[1] - a[1] * b[0]
	];
}
function cartesianAddInPlace(a, b) {
	a[0] += b[0], a[1] += b[1], a[2] += b[2];
}
function cartesianScale(vector, k) {
	return [
		vector[0] * k,
		vector[1] * k,
		vector[2] * k
	];
}
function cartesianNormalizeInPlace(d) {
	var l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
	d[0] /= l, d[1] /= l, d[2] /= l;
}
var W0;
var W1;
var X0$1;
var Y0$1;
var Z0$1;
var X1$1;
var Y1$1;
var Z1$1;
var X2$1;
var Y2$1;
var Z2$1;
var lambda00;
var phi00;
var x0$4;
var y0$4;
var z0;
var centroidStream$1 = {
	sphere: noop,
	point: centroidPoint$1,
	lineStart: centroidLineStart$1,
	lineEnd: centroidLineEnd$1,
	polygonStart: function() {
		centroidStream$1.lineStart = centroidRingStart$1;
		centroidStream$1.lineEnd = centroidRingEnd$1;
	},
	polygonEnd: function() {
		centroidStream$1.lineStart = centroidLineStart$1;
		centroidStream$1.lineEnd = centroidLineEnd$1;
	}
};
function centroidPoint$1(lambda, phi) {
	lambda *= radians, phi *= radians;
	var cosPhi = cos(phi);
	centroidPointCartesian(cosPhi * cos(lambda), cosPhi * sin(lambda), sin(phi));
}
function centroidPointCartesian(x, y, z) {
	++W0;
	X0$1 += (x - X0$1) / W0;
	Y0$1 += (y - Y0$1) / W0;
	Z0$1 += (z - Z0$1) / W0;
}
function centroidLineStart$1() {
	centroidStream$1.point = centroidLinePointFirst;
}
function centroidLinePointFirst(lambda, phi) {
	lambda *= radians, phi *= radians;
	var cosPhi = cos(phi);
	x0$4 = cosPhi * cos(lambda);
	y0$4 = cosPhi * sin(lambda);
	z0 = sin(phi);
	centroidStream$1.point = centroidLinePoint;
	centroidPointCartesian(x0$4, y0$4, z0);
}
function centroidLinePoint(lambda, phi) {
	lambda *= radians, phi *= radians;
	var cosPhi = cos(phi), x = cosPhi * cos(lambda), y = cosPhi * sin(lambda), z = sin(phi), w = atan2(sqrt((w = y0$4 * z - z0 * y) * w + (w = z0 * x - x0$4 * z) * w + (w = x0$4 * y - y0$4 * x) * w), x0$4 * x + y0$4 * y + z0 * z);
	W1 += w;
	X1$1 += w * (x0$4 + (x0$4 = x));
	Y1$1 += w * (y0$4 + (y0$4 = y));
	Z1$1 += w * (z0 + (z0 = z));
	centroidPointCartesian(x0$4, y0$4, z0);
}
function centroidLineEnd$1() {
	centroidStream$1.point = centroidPoint$1;
}
function centroidRingStart$1() {
	centroidStream$1.point = centroidRingPointFirst;
}
function centroidRingEnd$1() {
	centroidRingPoint(lambda00, phi00);
	centroidStream$1.point = centroidPoint$1;
}
function centroidRingPointFirst(lambda, phi) {
	lambda00 = lambda, phi00 = phi;
	lambda *= radians, phi *= radians;
	centroidStream$1.point = centroidRingPoint;
	var cosPhi = cos(phi);
	x0$4 = cosPhi * cos(lambda);
	y0$4 = cosPhi * sin(lambda);
	z0 = sin(phi);
	centroidPointCartesian(x0$4, y0$4, z0);
}
function centroidRingPoint(lambda, phi) {
	lambda *= radians, phi *= radians;
	var cosPhi = cos(phi), x = cosPhi * cos(lambda), y = cosPhi * sin(lambda), z = sin(phi), cx = y0$4 * z - z0 * y, cy = z0 * x - x0$4 * z, cz = x0$4 * y - y0$4 * x, m = hypot(cx, cy, cz), w = asin(m), v = m && -w / m;
	X2$1.add(v * cx);
	Y2$1.add(v * cy);
	Z2$1.add(v * cz);
	W1 += w;
	X1$1 += w * (x0$4 + (x0$4 = x));
	Y1$1 += w * (y0$4 + (y0$4 = y));
	Z1$1 += w * (z0 + (z0 = z));
	centroidPointCartesian(x0$4, y0$4, z0);
}
function centroid(object) {
	W0 = W1 = X0$1 = Y0$1 = Z0$1 = X1$1 = Y1$1 = Z1$1 = 0;
	X2$1 = new Adder();
	Y2$1 = new Adder();
	Z2$1 = new Adder();
	geoStream(object, centroidStream$1);
	var x = +X2$1, y = +Y2$1, z = +Z2$1, m = hypot(x, y, z);
	if (m < epsilon2) {
		x = X1$1, y = Y1$1, z = Z1$1;
		if (W1 < epsilon) x = X0$1, y = Y0$1, z = Z0$1;
		m = hypot(x, y, z);
		if (m < epsilon2) return [NaN, NaN];
	}
	return [atan2(y, x) * degrees, asin(z / m) * degrees];
}
function compose(a, b) {
	function compose(x, y) {
		return x = a(x, y), b(x[0], x[1]);
	}
	if (a.invert && b.invert) compose.invert = function(x, y) {
		return x = b.invert(x, y), x && a.invert(x[0], x[1]);
	};
	return compose;
}
function rotationIdentity(lambda, phi) {
	if (abs(lambda) > pi) lambda -= Math.round(lambda / tau) * tau;
	return [lambda, phi];
}
rotationIdentity.invert = rotationIdentity;
function rotateRadians(deltaLambda, deltaPhi, deltaGamma) {
	return (deltaLambda %= tau) ? deltaPhi || deltaGamma ? compose(rotationLambda(deltaLambda), rotationPhiGamma(deltaPhi, deltaGamma)) : rotationLambda(deltaLambda) : deltaPhi || deltaGamma ? rotationPhiGamma(deltaPhi, deltaGamma) : rotationIdentity;
}
function forwardRotationLambda(deltaLambda) {
	return function(lambda, phi) {
		lambda += deltaLambda;
		if (abs(lambda) > pi) lambda -= Math.round(lambda / tau) * tau;
		return [lambda, phi];
	};
}
function rotationLambda(deltaLambda) {
	var rotation = forwardRotationLambda(deltaLambda);
	rotation.invert = forwardRotationLambda(-deltaLambda);
	return rotation;
}
function rotationPhiGamma(deltaPhi, deltaGamma) {
	var cosDeltaPhi = cos(deltaPhi), sinDeltaPhi = sin(deltaPhi), cosDeltaGamma = cos(deltaGamma), sinDeltaGamma = sin(deltaGamma);
	function rotation(lambda, phi) {
		var cosPhi = cos(phi), x = cos(lambda) * cosPhi, y = sin(lambda) * cosPhi, z = sin(phi), k = z * cosDeltaPhi + x * sinDeltaPhi;
		return [atan2(y * cosDeltaGamma - k * sinDeltaGamma, x * cosDeltaPhi - z * sinDeltaPhi), asin(k * cosDeltaGamma + y * sinDeltaGamma)];
	}
	rotation.invert = function(lambda, phi) {
		var cosPhi = cos(phi), x = cos(lambda) * cosPhi, y = sin(lambda) * cosPhi, z = sin(phi), k = z * cosDeltaGamma - y * sinDeltaGamma;
		return [atan2(y * cosDeltaGamma + z * sinDeltaGamma, x * cosDeltaPhi + k * sinDeltaPhi), asin(k * cosDeltaPhi - x * sinDeltaPhi)];
	};
	return rotation;
}
function rotation(rotate) {
	rotate = rotateRadians(rotate[0] * radians, rotate[1] * radians, rotate.length > 2 ? rotate[2] * radians : 0);
	function forward(coordinates) {
		coordinates = rotate(coordinates[0] * radians, coordinates[1] * radians);
		return coordinates[0] *= degrees, coordinates[1] *= degrees, coordinates;
	}
	forward.invert = function(coordinates) {
		coordinates = rotate.invert(coordinates[0] * radians, coordinates[1] * radians);
		return coordinates[0] *= degrees, coordinates[1] *= degrees, coordinates;
	};
	return forward;
}
function circleStream(stream, radius, delta, direction, t0, t1) {
	if (!delta) return;
	var cosRadius = cos(radius), sinRadius = sin(radius), step = direction * delta;
	if (t0 == null) {
		t0 = radius + direction * tau;
		t1 = radius - step / 2;
	} else {
		t0 = circleRadius(cosRadius, t0);
		t1 = circleRadius(cosRadius, t1);
		if (direction > 0 ? t0 < t1 : t0 > t1) t0 += direction * tau;
	}
	for (var point, t = t0; direction > 0 ? t > t1 : t < t1; t -= step) {
		point = spherical([
			cosRadius,
			-sinRadius * cos(t),
			-sinRadius * sin(t)
		]);
		stream.point(point[0], point[1]);
	}
}
function circleRadius(cosRadius, point) {
	point = cartesian(point), point[0] -= cosRadius;
	cartesianNormalizeInPlace(point);
	var radius = acos(-point[1]);
	return ((-point[2] < 0 ? -radius : radius) + tau - epsilon) % tau;
}
function clipBuffer() {
	var lines = [], line;
	return {
		point: function(x, y, m) {
			line.push([
				x,
				y,
				m
			]);
		},
		lineStart: function() {
			lines.push(line = []);
		},
		lineEnd: noop,
		rejoin: function() {
			if (lines.length > 1) lines.push(lines.pop().concat(lines.shift()));
		},
		result: function() {
			var result = lines;
			lines = [];
			line = null;
			return result;
		}
	};
}
function pointEqual(a, b) {
	return abs(a[0] - b[0]) < epsilon && abs(a[1] - b[1]) < epsilon;
}
function Intersection(point, points, other, entry) {
	this.x = point;
	this.z = points;
	this.o = other;
	this.e = entry;
	this.v = false;
	this.n = this.p = null;
}
function clipRejoin(segments, compareIntersection, startInside, interpolate, stream) {
	var subject = [], clip = [], i, n;
	segments.forEach(function(segment) {
		if ((n = segment.length - 1) <= 0) return;
		var n, p0 = segment[0], p1 = segment[n], x;
		if (pointEqual(p0, p1)) {
			if (!p0[2] && !p1[2]) {
				stream.lineStart();
				for (i = 0; i < n; ++i) stream.point((p0 = segment[i])[0], p0[1]);
				stream.lineEnd();
				return;
			}
			p1[0] += 2 * epsilon;
		}
		subject.push(x = new Intersection(p0, segment, null, true));
		clip.push(x.o = new Intersection(p0, null, x, false));
		subject.push(x = new Intersection(p1, segment, null, false));
		clip.push(x.o = new Intersection(p1, null, x, true));
	});
	if (!subject.length) return;
	clip.sort(compareIntersection);
	link(subject);
	link(clip);
	for (i = 0, n = clip.length; i < n; ++i) clip[i].e = startInside = !startInside;
	var start = subject[0], points, point;
	while (1) {
		var current = start, isSubject = true;
		while (current.v) if ((current = current.n) === start) return;
		points = current.z;
		stream.lineStart();
		do {
			current.v = current.o.v = true;
			if (current.e) {
				if (isSubject) for (i = 0, n = points.length; i < n; ++i) stream.point((point = points[i])[0], point[1]);
				else interpolate(current.x, current.n.x, 1, stream);
				current = current.n;
			} else {
				if (isSubject) {
					points = current.p.z;
					for (i = points.length - 1; i >= 0; --i) stream.point((point = points[i])[0], point[1]);
				} else interpolate(current.x, current.p.x, -1, stream);
				current = current.p;
			}
			current = current.o;
			points = current.z;
			isSubject = !isSubject;
		} while (!current.v);
		stream.lineEnd();
	}
}
function link(array) {
	if (!(n = array.length)) return;
	var n, i = 0, a = array[0], b;
	while (++i < n) {
		a.n = b = array[i];
		b.p = a;
		a = b;
	}
	a.n = b = array[0];
	b.p = a;
}
function longitude(point) {
	return abs(point[0]) <= pi ? point[0] : sign(point[0]) * ((abs(point[0]) + pi) % tau - pi);
}
function polygonContains(polygon, point) {
	var lambda = longitude(point), phi = point[1], sinPhi = sin(phi), normal = [
		sin(lambda),
		-cos(lambda),
		0
	], angle = 0, winding = 0;
	var sum = new Adder();
	if (sinPhi === 1) phi = halfPi + epsilon;
	else if (sinPhi === -1) phi = -halfPi - epsilon;
	for (var i = 0, n = polygon.length; i < n; ++i) {
		if (!(m = (ring = polygon[i]).length)) continue;
		var ring, m, point0 = ring[m - 1], lambda0 = longitude(point0), phi0 = point0[1] / 2 + quarterPi, sinPhi0 = sin(phi0), cosPhi0 = cos(phi0);
		for (var j = 0; j < m; ++j, lambda0 = lambda1, sinPhi0 = sinPhi1, cosPhi0 = cosPhi1, point0 = point1) {
			var point1 = ring[j], lambda1 = longitude(point1), phi1 = point1[1] / 2 + quarterPi, sinPhi1 = sin(phi1), cosPhi1 = cos(phi1), delta = lambda1 - lambda0, sign = delta >= 0 ? 1 : -1, absDelta = sign * delta, antimeridian = absDelta > pi, k = sinPhi0 * sinPhi1;
			sum.add(atan2(k * sign * sin(absDelta), cosPhi0 * cosPhi1 + k * cos(absDelta)));
			angle += antimeridian ? delta + sign * tau : delta;
			if (antimeridian ^ lambda0 >= lambda ^ lambda1 >= lambda) {
				var arc = cartesianCross(cartesian(point0), cartesian(point1));
				cartesianNormalizeInPlace(arc);
				var intersection = cartesianCross(normal, arc);
				cartesianNormalizeInPlace(intersection);
				var phiArc = (antimeridian ^ delta >= 0 ? -1 : 1) * asin(intersection[2]);
				if (phi > phiArc || phi === phiArc && (arc[0] || arc[1])) winding += antimeridian ^ delta >= 0 ? 1 : -1;
			}
		}
	}
	return (angle < -epsilon || angle < epsilon && sum < -epsilon2) ^ winding & 1;
}
function clip(pointVisible, clipLine, interpolate, start) {
	return function(sink) {
		var line = clipLine(sink), ringBuffer = clipBuffer(), ringSink = clipLine(ringBuffer), polygonStarted = false, polygon, segments, ring;
		var clip = {
			point,
			lineStart,
			lineEnd,
			polygonStart: function() {
				clip.point = pointRing;
				clip.lineStart = ringStart;
				clip.lineEnd = ringEnd;
				segments = [];
				polygon = [];
			},
			polygonEnd: function() {
				clip.point = point;
				clip.lineStart = lineStart;
				clip.lineEnd = lineEnd;
				segments = merge$1(segments);
				var startInside = polygonContains(polygon, start);
				if (segments.length) {
					if (!polygonStarted) sink.polygonStart(), polygonStarted = true;
					clipRejoin(segments, compareIntersection, startInside, interpolate, sink);
				} else if (startInside) {
					if (!polygonStarted) sink.polygonStart(), polygonStarted = true;
					sink.lineStart();
					interpolate(null, null, 1, sink);
					sink.lineEnd();
				}
				if (polygonStarted) sink.polygonEnd(), polygonStarted = false;
				segments = polygon = null;
			},
			sphere: function() {
				sink.polygonStart();
				sink.lineStart();
				interpolate(null, null, 1, sink);
				sink.lineEnd();
				sink.polygonEnd();
			}
		};
		function point(lambda, phi) {
			if (pointVisible(lambda, phi)) sink.point(lambda, phi);
		}
		function pointLine(lambda, phi) {
			line.point(lambda, phi);
		}
		function lineStart() {
			clip.point = pointLine;
			line.lineStart();
		}
		function lineEnd() {
			clip.point = point;
			line.lineEnd();
		}
		function pointRing(lambda, phi) {
			ring.push([lambda, phi]);
			ringSink.point(lambda, phi);
		}
		function ringStart() {
			ringSink.lineStart();
			ring = [];
		}
		function ringEnd() {
			pointRing(ring[0][0], ring[0][1]);
			ringSink.lineEnd();
			var clean = ringSink.clean(), ringSegments = ringBuffer.result(), i, n = ringSegments.length, m, segment, point;
			ring.pop();
			polygon.push(ring);
			ring = null;
			if (!n) return;
			if (clean & 1) {
				segment = ringSegments[0];
				if ((m = segment.length - 1) > 0) {
					if (!polygonStarted) sink.polygonStart(), polygonStarted = true;
					sink.lineStart();
					for (i = 0; i < m; ++i) sink.point((point = segment[i])[0], point[1]);
					sink.lineEnd();
				}
				return;
			}
			if (n > 1 && clean & 2) ringSegments.push(ringSegments.pop().concat(ringSegments.shift()));
			segments.push(ringSegments.filter(validSegment));
		}
		return clip;
	};
}
function validSegment(segment) {
	return segment.length > 1;
}
function compareIntersection(a, b) {
	return ((a = a.x)[0] < 0 ? a[1] - halfPi - epsilon : halfPi - a[1]) - ((b = b.x)[0] < 0 ? b[1] - halfPi - epsilon : halfPi - b[1]);
}
var clipAntimeridian = clip(function() {
	return true;
}, clipAntimeridianLine, clipAntimeridianInterpolate, [-pi, -halfPi]);
function clipAntimeridianLine(stream) {
	var lambda0 = NaN, phi0 = NaN, sign0 = NaN, clean;
	return {
		lineStart: function() {
			stream.lineStart();
			clean = 1;
		},
		point: function(lambda1, phi1) {
			var sign1 = lambda1 > 0 ? pi : -pi, delta = abs(lambda1 - lambda0);
			if (abs(delta - pi) < epsilon) {
				stream.point(lambda0, phi0 = (phi0 + phi1) / 2 > 0 ? halfPi : -halfPi);
				stream.point(sign0, phi0);
				stream.lineEnd();
				stream.lineStart();
				stream.point(sign1, phi0);
				stream.point(lambda1, phi0);
				clean = 0;
			} else if (sign0 !== sign1 && delta >= pi) {
				if (abs(lambda0 - sign0) < epsilon) lambda0 -= sign0 * epsilon;
				if (abs(lambda1 - sign1) < epsilon) lambda1 -= sign1 * epsilon;
				phi0 = clipAntimeridianIntersect(lambda0, phi0, lambda1, phi1);
				stream.point(sign0, phi0);
				stream.lineEnd();
				stream.lineStart();
				stream.point(sign1, phi0);
				clean = 0;
			}
			stream.point(lambda0 = lambda1, phi0 = phi1);
			sign0 = sign1;
		},
		lineEnd: function() {
			stream.lineEnd();
			lambda0 = phi0 = NaN;
		},
		clean: function() {
			return 2 - clean;
		}
	};
}
function clipAntimeridianIntersect(lambda0, phi0, lambda1, phi1) {
	var cosPhi0, cosPhi1, sinLambda0Lambda1 = sin(lambda0 - lambda1);
	return abs(sinLambda0Lambda1) > epsilon ? atan((sin(phi0) * (cosPhi1 = cos(phi1)) * sin(lambda1) - sin(phi1) * (cosPhi0 = cos(phi0)) * sin(lambda0)) / (cosPhi0 * cosPhi1 * sinLambda0Lambda1)) : (phi0 + phi1) / 2;
}
function clipAntimeridianInterpolate(from, to, direction, stream) {
	var phi;
	if (from == null) {
		phi = direction * halfPi;
		stream.point(-pi, phi);
		stream.point(0, phi);
		stream.point(pi, phi);
		stream.point(pi, 0);
		stream.point(pi, -phi);
		stream.point(0, -phi);
		stream.point(-pi, -phi);
		stream.point(-pi, 0);
		stream.point(-pi, phi);
	} else if (abs(from[0] - to[0]) > epsilon) {
		var lambda = from[0] < to[0] ? pi : -pi;
		phi = direction * lambda / 2;
		stream.point(-lambda, phi);
		stream.point(0, phi);
		stream.point(lambda, phi);
	} else stream.point(to[0], to[1]);
}
function clipCircle(radius) {
	var cr = cos(radius), delta = 2 * radians, smallRadius = cr > 0, notHemisphere = abs(cr) > epsilon;
	function interpolate(from, to, direction, stream) {
		circleStream(stream, radius, delta, direction, from, to);
	}
	function visible(lambda, phi) {
		return cos(lambda) * cos(phi) > cr;
	}
	function clipLine(stream) {
		var point0, c0, v0, v00, clean;
		return {
			lineStart: function() {
				v00 = v0 = false;
				clean = 1;
			},
			point: function(lambda, phi) {
				var point1 = [lambda, phi], point2, v = visible(lambda, phi), c = smallRadius ? v ? 0 : code(lambda, phi) : v ? code(lambda + (lambda < 0 ? pi : -pi), phi) : 0;
				if (!point0 && (v00 = v0 = v)) stream.lineStart();
				if (v !== v0) {
					point2 = intersect(point0, point1);
					if (!point2 || pointEqual(point0, point2) || pointEqual(point1, point2)) point1[2] = 1;
				}
				if (v !== v0) {
					clean = 0;
					if (v) {
						stream.lineStart();
						point2 = intersect(point1, point0);
						stream.point(point2[0], point2[1]);
					} else {
						point2 = intersect(point0, point1);
						stream.point(point2[0], point2[1], 2);
						stream.lineEnd();
					}
					point0 = point2;
				} else if (notHemisphere && point0 && smallRadius ^ v) {
					var t;
					if (!(c & c0) && (t = intersect(point1, point0, true))) {
						clean = 0;
						if (smallRadius) {
							stream.lineStart();
							stream.point(t[0][0], t[0][1]);
							stream.point(t[1][0], t[1][1]);
							stream.lineEnd();
						} else {
							stream.point(t[1][0], t[1][1]);
							stream.lineEnd();
							stream.lineStart();
							stream.point(t[0][0], t[0][1], 3);
						}
					}
				}
				if (v && (!point0 || !pointEqual(point0, point1))) stream.point(point1[0], point1[1]);
				point0 = point1, v0 = v, c0 = c;
			},
			lineEnd: function() {
				if (v0) stream.lineEnd();
				point0 = null;
			},
			clean: function() {
				return clean | (v00 && v0) << 1;
			}
		};
	}
	function intersect(a, b, two) {
		var pa = cartesian(a), pb = cartesian(b);
		var n1 = [
			1,
			0,
			0
		], n2 = cartesianCross(pa, pb), n2n2 = cartesianDot(n2, n2), n1n2 = n2[0], determinant = n2n2 - n1n2 * n1n2;
		if (!determinant) return !two && a;
		var c1 = cr * n2n2 / determinant, c2 = -cr * n1n2 / determinant, n1xn2 = cartesianCross(n1, n2), A = cartesianScale(n1, c1);
		cartesianAddInPlace(A, cartesianScale(n2, c2));
		var u = n1xn2, w = cartesianDot(A, u), uu = cartesianDot(u, u), t2 = w * w - uu * (cartesianDot(A, A) - 1);
		if (t2 < 0) return;
		var t = sqrt(t2), q = cartesianScale(u, (-w - t) / uu);
		cartesianAddInPlace(q, A);
		q = spherical(q);
		if (!two) return q;
		var lambda0 = a[0], lambda1 = b[0], phi0 = a[1], phi1 = b[1], z;
		if (lambda1 < lambda0) z = lambda0, lambda0 = lambda1, lambda1 = z;
		var delta = lambda1 - lambda0, polar = abs(delta - pi) < epsilon, meridian = polar || delta < epsilon;
		if (!polar && phi1 < phi0) z = phi0, phi0 = phi1, phi1 = z;
		if (meridian ? polar ? phi0 + phi1 > 0 ^ q[1] < (abs(q[0] - lambda0) < epsilon ? phi0 : phi1) : phi0 <= q[1] && q[1] <= phi1 : delta > pi ^ (lambda0 <= q[0] && q[0] <= lambda1)) {
			var q1 = cartesianScale(u, (-w + t) / uu);
			cartesianAddInPlace(q1, A);
			return [q, spherical(q1)];
		}
	}
	function code(lambda, phi) {
		var r = smallRadius ? radius : pi - radius, code = 0;
		if (lambda < -r) code |= 1;
		else if (lambda > r) code |= 2;
		if (phi < -r) code |= 4;
		else if (phi > r) code |= 8;
		return code;
	}
	return clip(visible, clipLine, interpolate, smallRadius ? [0, -radius] : [-pi, radius - pi]);
}
function clipLine(a, b, x0, y0, x1, y1) {
	var ax = a[0], ay = a[1], bx = b[0], by = b[1], t0 = 0, t1 = 1, dx = bx - ax, dy = by - ay, r = x0 - ax;
	if (!dx && r > 0) return;
	r /= dx;
	if (dx < 0) {
		if (r < t0) return;
		if (r < t1) t1 = r;
	} else if (dx > 0) {
		if (r > t1) return;
		if (r > t0) t0 = r;
	}
	r = x1 - ax;
	if (!dx && r < 0) return;
	r /= dx;
	if (dx < 0) {
		if (r > t1) return;
		if (r > t0) t0 = r;
	} else if (dx > 0) {
		if (r < t0) return;
		if (r < t1) t1 = r;
	}
	r = y0 - ay;
	if (!dy && r > 0) return;
	r /= dy;
	if (dy < 0) {
		if (r < t0) return;
		if (r < t1) t1 = r;
	} else if (dy > 0) {
		if (r > t1) return;
		if (r > t0) t0 = r;
	}
	r = y1 - ay;
	if (!dy && r < 0) return;
	r /= dy;
	if (dy < 0) {
		if (r > t1) return;
		if (r > t0) t0 = r;
	} else if (dy > 0) {
		if (r < t0) return;
		if (r < t1) t1 = r;
	}
	if (t0 > 0) a[0] = ax + t0 * dx, a[1] = ay + t0 * dy;
	if (t1 < 1) b[0] = ax + t1 * dx, b[1] = ay + t1 * dy;
	return true;
}
var clipMax = 1e9;
var clipMin = -clipMax;
function clipRectangle(x0, y0, x1, y1) {
	function visible(x, y) {
		return x0 <= x && x <= x1 && y0 <= y && y <= y1;
	}
	function interpolate(from, to, direction, stream) {
		var a = 0, a1 = 0;
		if (from == null || (a = corner(from, direction)) !== (a1 = corner(to, direction)) || comparePoint(from, to) < 0 ^ direction > 0) do
			stream.point(a === 0 || a === 3 ? x0 : x1, a > 1 ? y1 : y0);
		while ((a = (a + direction + 4) % 4) !== a1);
		else stream.point(to[0], to[1]);
	}
	function corner(p, direction) {
		return abs(p[0] - x0) < epsilon ? direction > 0 ? 0 : 3 : abs(p[0] - x1) < epsilon ? direction > 0 ? 2 : 1 : abs(p[1] - y0) < epsilon ? direction > 0 ? 1 : 0 : direction > 0 ? 3 : 2;
	}
	function compareIntersection(a, b) {
		return comparePoint(a.x, b.x);
	}
	function comparePoint(a, b) {
		var ca = corner(a, 1), cb = corner(b, 1);
		return ca !== cb ? ca - cb : ca === 0 ? b[1] - a[1] : ca === 1 ? a[0] - b[0] : ca === 2 ? a[1] - b[1] : b[0] - a[0];
	}
	return function(stream) {
		var activeStream = stream, bufferStream = clipBuffer(), segments, polygon, ring, x__, y__, v__, x_, y_, v_, first, clean;
		var clipStream = {
			point,
			lineStart,
			lineEnd,
			polygonStart,
			polygonEnd
		};
		function point(x, y) {
			if (visible(x, y)) activeStream.point(x, y);
		}
		function polygonInside() {
			var winding = 0;
			for (var i = 0, n = polygon.length; i < n; ++i) for (var ring = polygon[i], j = 1, m = ring.length, point = ring[0], a0, a1, b0 = point[0], b1 = point[1]; j < m; ++j) {
				a0 = b0, a1 = b1, point = ring[j], b0 = point[0], b1 = point[1];
				if (a1 <= y1) {
					if (b1 > y1 && (b0 - a0) * (y1 - a1) > (b1 - a1) * (x0 - a0)) ++winding;
				} else if (b1 <= y1 && (b0 - a0) * (y1 - a1) < (b1 - a1) * (x0 - a0)) --winding;
			}
			return winding;
		}
		function polygonStart() {
			activeStream = bufferStream, segments = [], polygon = [], clean = true;
		}
		function polygonEnd() {
			var startInside = polygonInside(), cleanInside = clean && startInside, visible = (segments = merge$1(segments)).length;
			if (cleanInside || visible) {
				stream.polygonStart();
				if (cleanInside) {
					stream.lineStart();
					interpolate(null, null, 1, stream);
					stream.lineEnd();
				}
				if (visible) clipRejoin(segments, compareIntersection, startInside, interpolate, stream);
				stream.polygonEnd();
			}
			activeStream = stream, segments = polygon = ring = null;
		}
		function lineStart() {
			clipStream.point = linePoint;
			if (polygon) polygon.push(ring = []);
			first = true;
			v_ = false;
			x_ = y_ = NaN;
		}
		function lineEnd() {
			if (segments) {
				linePoint(x__, y__);
				if (v__ && v_) bufferStream.rejoin();
				segments.push(bufferStream.result());
			}
			clipStream.point = point;
			if (v_) activeStream.lineEnd();
		}
		function linePoint(x, y) {
			var v = visible(x, y);
			if (polygon) ring.push([x, y]);
			if (first) {
				x__ = x, y__ = y, v__ = v;
				first = false;
				if (v) {
					activeStream.lineStart();
					activeStream.point(x, y);
				}
			} else if (v && v_) activeStream.point(x, y);
			else {
				var a = [x_ = Math.max(clipMin, Math.min(clipMax, x_)), y_ = Math.max(clipMin, Math.min(clipMax, y_))], b = [x = Math.max(clipMin, Math.min(clipMax, x)), y = Math.max(clipMin, Math.min(clipMax, y))];
				if (clipLine(a, b, x0, y0, x1, y1)) {
					if (!v_) {
						activeStream.lineStart();
						activeStream.point(a[0], a[1]);
					}
					activeStream.point(b[0], b[1]);
					if (!v) activeStream.lineEnd();
					clean = false;
				} else if (v) {
					activeStream.lineStart();
					activeStream.point(x, y);
					clean = false;
				}
			}
			x_ = x, y_ = y, v_ = v;
		}
		return clipStream;
	};
}
var lengthSum$1;
var lambda0;
var sinPhi0;
var cosPhi0;
var lengthStream$1 = {
	sphere: noop,
	point: noop,
	lineStart: lengthLineStart,
	lineEnd: noop,
	polygonStart: noop,
	polygonEnd: noop
};
function lengthLineStart() {
	lengthStream$1.point = lengthPointFirst$1;
	lengthStream$1.lineEnd = lengthLineEnd;
}
function lengthLineEnd() {
	lengthStream$1.point = lengthStream$1.lineEnd = noop;
}
function lengthPointFirst$1(lambda, phi) {
	lambda *= radians, phi *= radians;
	lambda0 = lambda, sinPhi0 = sin(phi), cosPhi0 = cos(phi);
	lengthStream$1.point = lengthPoint$1;
}
function lengthPoint$1(lambda, phi) {
	lambda *= radians, phi *= radians;
	var sinPhi = sin(phi), cosPhi = cos(phi), delta = abs(lambda - lambda0), cosDelta = cos(delta), x = cosPhi * sin(delta), y = cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDelta, z = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDelta;
	lengthSum$1.add(atan2(sqrt(x * x + y * y), z));
	lambda0 = lambda, sinPhi0 = sinPhi, cosPhi0 = cosPhi;
}
function length(object) {
	lengthSum$1 = new Adder();
	geoStream(object, lengthStream$1);
	return +lengthSum$1;
}
var coordinates = [null, null];
var object = {
	type: "LineString",
	coordinates
};
function distance(a, b) {
	coordinates[0] = a;
	coordinates[1] = b;
	return length(object);
}
var identity$1 = (x) => x;
var areaSum = new Adder();
var areaRingSum = new Adder();
var x00$2;
var y00$2;
var x0$3;
var y0$3;
var areaStream = {
	point: noop,
	lineStart: noop,
	lineEnd: noop,
	polygonStart: function() {
		areaStream.lineStart = areaRingStart;
		areaStream.lineEnd = areaRingEnd;
	},
	polygonEnd: function() {
		areaStream.lineStart = areaStream.lineEnd = areaStream.point = noop;
		areaSum.add(abs(areaRingSum));
		areaRingSum = new Adder();
	},
	result: function() {
		var area = areaSum / 2;
		areaSum = new Adder();
		return area;
	}
};
function areaRingStart() {
	areaStream.point = areaPointFirst;
}
function areaPointFirst(x, y) {
	areaStream.point = areaPoint;
	x00$2 = x0$3 = x, y00$2 = y0$3 = y;
}
function areaPoint(x, y) {
	areaRingSum.add(y0$3 * x - x0$3 * y);
	x0$3 = x, y0$3 = y;
}
function areaRingEnd() {
	areaPoint(x00$2, y00$2);
}
var x0$2 = 1e400;
var y0$2 = x0$2;
var x1 = -x0$2;
var y1 = x1;
var boundsStream = {
	point: boundsPoint,
	lineStart: noop,
	lineEnd: noop,
	polygonStart: noop,
	polygonEnd: noop,
	result: function() {
		var bounds = [[x0$2, y0$2], [x1, y1]];
		x1 = y1 = -(y0$2 = x0$2 = 1e400);
		return bounds;
	}
};
function boundsPoint(x, y) {
	if (x < x0$2) x0$2 = x;
	if (x > x1) x1 = x;
	if (y < y0$2) y0$2 = y;
	if (y > y1) y1 = y;
}
var X0 = 0;
var Y0 = 0;
var Z0 = 0;
var X1 = 0;
var Y1 = 0;
var Z1 = 0;
var X2 = 0;
var Y2 = 0;
var Z2 = 0;
var x00$1;
var y00$1;
var x0$1;
var y0$1;
var centroidStream = {
	point: centroidPoint,
	lineStart: centroidLineStart,
	lineEnd: centroidLineEnd,
	polygonStart: function() {
		centroidStream.lineStart = centroidRingStart;
		centroidStream.lineEnd = centroidRingEnd;
	},
	polygonEnd: function() {
		centroidStream.point = centroidPoint;
		centroidStream.lineStart = centroidLineStart;
		centroidStream.lineEnd = centroidLineEnd;
	},
	result: function() {
		var centroid = Z2 ? [X2 / Z2, Y2 / Z2] : Z1 ? [X1 / Z1, Y1 / Z1] : Z0 ? [X0 / Z0, Y0 / Z0] : [NaN, NaN];
		X0 = Y0 = Z0 = X1 = Y1 = Z1 = X2 = Y2 = Z2 = 0;
		return centroid;
	}
};
function centroidPoint(x, y) {
	X0 += x;
	Y0 += y;
	++Z0;
}
function centroidLineStart() {
	centroidStream.point = centroidPointFirstLine;
}
function centroidPointFirstLine(x, y) {
	centroidStream.point = centroidPointLine;
	centroidPoint(x0$1 = x, y0$1 = y);
}
function centroidPointLine(x, y) {
	var dx = x - x0$1, dy = y - y0$1, z = sqrt(dx * dx + dy * dy);
	X1 += z * (x0$1 + x) / 2;
	Y1 += z * (y0$1 + y) / 2;
	Z1 += z;
	centroidPoint(x0$1 = x, y0$1 = y);
}
function centroidLineEnd() {
	centroidStream.point = centroidPoint;
}
function centroidRingStart() {
	centroidStream.point = centroidPointFirstRing;
}
function centroidRingEnd() {
	centroidPointRing(x00$1, y00$1);
}
function centroidPointFirstRing(x, y) {
	centroidStream.point = centroidPointRing;
	centroidPoint(x00$1 = x0$1 = x, y00$1 = y0$1 = y);
}
function centroidPointRing(x, y) {
	var dx = x - x0$1, dy = y - y0$1, z = sqrt(dx * dx + dy * dy);
	X1 += z * (x0$1 + x) / 2;
	Y1 += z * (y0$1 + y) / 2;
	Z1 += z;
	z = y0$1 * x - x0$1 * y;
	X2 += z * (x0$1 + x);
	Y2 += z * (y0$1 + y);
	Z2 += z * 3;
	centroidPoint(x0$1 = x, y0$1 = y);
}
function PathContext(context) {
	this._context = context;
}
PathContext.prototype = {
	_radius: 4.5,
	pointRadius: function(_) {
		return this._radius = _, this;
	},
	polygonStart: function() {
		this._line = 0;
	},
	polygonEnd: function() {
		this._line = NaN;
	},
	lineStart: function() {
		this._point = 0;
	},
	lineEnd: function() {
		if (this._line === 0) this._context.closePath();
		this._point = NaN;
	},
	point: function(x, y) {
		switch (this._point) {
			case 0:
				this._context.moveTo(x, y);
				this._point = 1;
				break;
			case 1:
				this._context.lineTo(x, y);
				break;
			default:
				this._context.moveTo(x + this._radius, y);
				this._context.arc(x, y, this._radius, 0, tau);
		}
	},
	result: noop
};
var lengthSum = new Adder();
var lengthRing;
var x00;
var y00;
var x0;
var y0;
var lengthStream = {
	point: noop,
	lineStart: function() {
		lengthStream.point = lengthPointFirst;
	},
	lineEnd: function() {
		if (lengthRing) lengthPoint(x00, y00);
		lengthStream.point = noop;
	},
	polygonStart: function() {
		lengthRing = true;
	},
	polygonEnd: function() {
		lengthRing = null;
	},
	result: function() {
		var length = +lengthSum;
		lengthSum = new Adder();
		return length;
	}
};
function lengthPointFirst(x, y) {
	lengthStream.point = lengthPoint;
	x00 = x0 = x, y00 = y0 = y;
}
function lengthPoint(x, y) {
	x0 -= x, y0 -= y;
	lengthSum.add(sqrt(x0 * x0 + y0 * y0));
	x0 = x, y0 = y;
}
var cacheDigits;
var cacheAppend;
var cacheRadius;
var cacheCircle;
var PathString = class {
	constructor(digits) {
		this._append = digits == null ? append : appendRound(digits);
		this._radius = 4.5;
		this._ = "";
	}
	pointRadius(_) {
		this._radius = +_;
		return this;
	}
	polygonStart() {
		this._line = 0;
	}
	polygonEnd() {
		this._line = NaN;
	}
	lineStart() {
		this._point = 0;
	}
	lineEnd() {
		if (this._line === 0) this._ += "Z";
		this._point = NaN;
	}
	point(x, y) {
		switch (this._point) {
			case 0:
				this._append`M${x},${y}`;
				this._point = 1;
				break;
			case 1:
				this._append`L${x},${y}`;
				break;
			default:
				this._append`M${x},${y}`;
				if (this._radius !== cacheRadius || this._append !== cacheAppend) {
					const r = this._radius;
					const s = this._;
					this._ = "";
					this._append`m0,${r}a${r},${r} 0 1,1 0,${-2 * r}a${r},${r} 0 1,1 0,${2 * r}z`;
					cacheRadius = r;
					cacheAppend = this._append;
					cacheCircle = this._;
					this._ = s;
				}
				this._ += cacheCircle;
		}
	}
	result() {
		const result = this._;
		this._ = "";
		return result.length ? result : null;
	}
};
function append(strings) {
	let i = 1;
	this._ += strings[0];
	for (const j = strings.length; i < j; ++i) this._ += arguments[i] + strings[i];
}
function appendRound(digits) {
	const d = Math.floor(digits);
	if (!(d >= 0)) throw new RangeError(`invalid digits: ${digits}`);
	if (d > 15) return append;
	if (d !== cacheDigits) {
		const k = 10 ** d;
		cacheDigits = d;
		cacheAppend = function append(strings) {
			let i = 1;
			this._ += strings[0];
			for (const j = strings.length; i < j; ++i) this._ += Math.round(arguments[i] * k) / k + strings[i];
		};
	}
	return cacheAppend;
}
function index(projection, context) {
	let digits = 3, pointRadius = 4.5, projectionStream, contextStream;
	function path(object) {
		if (object) {
			if (typeof pointRadius === "function") contextStream.pointRadius(+pointRadius.apply(this, arguments));
			geoStream(object, projectionStream(contextStream));
		}
		return contextStream.result();
	}
	path.area = function(object) {
		geoStream(object, projectionStream(areaStream));
		return areaStream.result();
	};
	path.measure = function(object) {
		geoStream(object, projectionStream(lengthStream));
		return lengthStream.result();
	};
	path.bounds = function(object) {
		geoStream(object, projectionStream(boundsStream));
		return boundsStream.result();
	};
	path.centroid = function(object) {
		geoStream(object, projectionStream(centroidStream));
		return centroidStream.result();
	};
	path.projection = function(_) {
		if (!arguments.length) return projection;
		projectionStream = _ == null ? (projection = null, identity$1) : (projection = _).stream;
		return path;
	};
	path.context = function(_) {
		if (!arguments.length) return context;
		contextStream = _ == null ? (context = null, new PathString(digits)) : new PathContext(context = _);
		if (typeof pointRadius !== "function") contextStream.pointRadius(pointRadius);
		return path;
	};
	path.pointRadius = function(_) {
		if (!arguments.length) return pointRadius;
		pointRadius = typeof _ === "function" ? _ : (contextStream.pointRadius(+_), +_);
		return path;
	};
	path.digits = function(_) {
		if (!arguments.length) return digits;
		if (_ == null) digits = null;
		else {
			const d = Math.floor(_);
			if (!(d >= 0)) throw new RangeError(`invalid digits: ${_}`);
			digits = d;
		}
		if (context === null) contextStream = new PathString(digits);
		return path;
	};
	return path.projection(projection).digits(digits).context(context);
}
function transform(methods) {
	return { stream: transformer(methods) };
}
function transformer(methods) {
	return function(stream) {
		var s = new TransformStream();
		for (var key in methods) s[key] = methods[key];
		s.stream = stream;
		return s;
	};
}
function TransformStream() {}
TransformStream.prototype = {
	constructor: TransformStream,
	point: function(x, y) {
		this.stream.point(x, y);
	},
	sphere: function() {
		this.stream.sphere();
	},
	lineStart: function() {
		this.stream.lineStart();
	},
	lineEnd: function() {
		this.stream.lineEnd();
	},
	polygonStart: function() {
		this.stream.polygonStart();
	},
	polygonEnd: function() {
		this.stream.polygonEnd();
	}
};
function fit(projection, fitBounds, object) {
	var clip = projection.clipExtent && projection.clipExtent();
	projection.scale(150).translate([0, 0]);
	if (clip != null) projection.clipExtent(null);
	geoStream(object, projection.stream(boundsStream));
	fitBounds(boundsStream.result());
	if (clip != null) projection.clipExtent(clip);
	return projection;
}
function fitExtent(projection, extent, object) {
	return fit(projection, function(b) {
		var w = extent[1][0] - extent[0][0], h = extent[1][1] - extent[0][1], k = Math.min(w / (b[1][0] - b[0][0]), h / (b[1][1] - b[0][1])), x = +extent[0][0] + (w - k * (b[1][0] + b[0][0])) / 2, y = +extent[0][1] + (h - k * (b[1][1] + b[0][1])) / 2;
		projection.scale(150 * k).translate([x, y]);
	}, object);
}
function fitSize(projection, size, object) {
	return fitExtent(projection, [[0, 0], size], object);
}
function fitWidth(projection, width, object) {
	return fit(projection, function(b) {
		var w = +width, k = w / (b[1][0] - b[0][0]), x = (w - k * (b[1][0] + b[0][0])) / 2, y = -k * b[0][1];
		projection.scale(150 * k).translate([x, y]);
	}, object);
}
function fitHeight(projection, height, object) {
	return fit(projection, function(b) {
		var h = +height, k = h / (b[1][1] - b[0][1]), x = -k * b[0][0], y = (h - k * (b[1][1] + b[0][1])) / 2;
		projection.scale(150 * k).translate([x, y]);
	}, object);
}
var maxDepth = 16;
var cosMinDistance = cos(30 * radians);
function resample(project, delta2) {
	return +delta2 ? resample$1(project, delta2) : resampleNone(project);
}
function resampleNone(project) {
	return transformer({ point: function(x, y) {
		x = project(x, y);
		this.stream.point(x[0], x[1]);
	} });
}
function resample$1(project, delta2) {
	function resampleLineTo(x0, y0, lambda0, a0, b0, c0, x1, y1, lambda1, a1, b1, c1, depth, stream) {
		var dx = x1 - x0, dy = y1 - y0, d2 = dx * dx + dy * dy;
		if (d2 > 4 * delta2 && depth--) {
			var a = a0 + a1, b = b0 + b1, c = c0 + c1, m = sqrt(a * a + b * b + c * c), phi2 = asin(c /= m), lambda2 = abs(abs(c) - 1) < epsilon || abs(lambda0 - lambda1) < epsilon ? (lambda0 + lambda1) / 2 : atan2(b, a), p = project(lambda2, phi2), x2 = p[0], y2 = p[1], dx2 = x2 - x0, dy2 = y2 - y0, dz = dy * dx2 - dx * dy2;
			if (dz * dz / d2 > delta2 || abs((dx * dx2 + dy * dy2) / d2 - .5) > .3 || a0 * a1 + b0 * b1 + c0 * c1 < cosMinDistance) {
				resampleLineTo(x0, y0, lambda0, a0, b0, c0, x2, y2, lambda2, a /= m, b /= m, c, depth, stream);
				stream.point(x2, y2);
				resampleLineTo(x2, y2, lambda2, a, b, c, x1, y1, lambda1, a1, b1, c1, depth, stream);
			}
		}
	}
	return function(stream) {
		var lambda00, x00, y00, a00, b00, c00, lambda0, x0, y0, a0, b0, c0;
		var resampleStream = {
			point,
			lineStart,
			lineEnd,
			polygonStart: function() {
				stream.polygonStart();
				resampleStream.lineStart = ringStart;
			},
			polygonEnd: function() {
				stream.polygonEnd();
				resampleStream.lineStart = lineStart;
			}
		};
		function point(x, y) {
			x = project(x, y);
			stream.point(x[0], x[1]);
		}
		function lineStart() {
			x0 = NaN;
			resampleStream.point = linePoint;
			stream.lineStart();
		}
		function linePoint(lambda, phi) {
			var c = cartesian([lambda, phi]), p = project(lambda, phi);
			resampleLineTo(x0, y0, lambda0, a0, b0, c0, x0 = p[0], y0 = p[1], lambda0 = lambda, a0 = c[0], b0 = c[1], c0 = c[2], maxDepth, stream);
			stream.point(x0, y0);
		}
		function lineEnd() {
			resampleStream.point = point;
			stream.lineEnd();
		}
		function ringStart() {
			lineStart();
			resampleStream.point = ringPoint;
			resampleStream.lineEnd = ringEnd;
		}
		function ringPoint(lambda, phi) {
			linePoint(lambda00 = lambda, phi), x00 = x0, y00 = y0, a00 = a0, b00 = b0, c00 = c0;
			resampleStream.point = linePoint;
		}
		function ringEnd() {
			resampleLineTo(x0, y0, lambda0, a0, b0, c0, x00, y00, lambda00, a00, b00, c00, maxDepth, stream);
			resampleStream.lineEnd = lineEnd;
			lineEnd();
		}
		return resampleStream;
	};
}
var transformRadians = transformer({ point: function(x, y) {
	this.stream.point(x * radians, y * radians);
} });
function transformRotate(rotate) {
	return transformer({ point: function(x, y) {
		var r = rotate(x, y);
		return this.stream.point(r[0], r[1]);
	} });
}
function scaleTranslate(k, dx, dy, sx, sy) {
	function transform(x, y) {
		x *= sx;
		y *= sy;
		return [dx + k * x, dy - k * y];
	}
	transform.invert = function(x, y) {
		return [(x - dx) / k * sx, (dy - y) / k * sy];
	};
	return transform;
}
function scaleTranslateRotate(k, dx, dy, sx, sy, alpha) {
	if (!alpha) return scaleTranslate(k, dx, dy, sx, sy);
	var cosAlpha = cos(alpha), sinAlpha = sin(alpha), a = cosAlpha * k, b = sinAlpha * k, ai = cosAlpha / k, bi = sinAlpha / k, ci = (sinAlpha * dy - cosAlpha * dx) / k, fi = (sinAlpha * dx + cosAlpha * dy) / k;
	function transform(x, y) {
		x *= sx;
		y *= sy;
		return [a * x - b * y + dx, dy - b * x - a * y];
	}
	transform.invert = function(x, y) {
		return [sx * (ai * x - bi * y + ci), sy * (fi - bi * x - ai * y)];
	};
	return transform;
}
function projection(project) {
	return projectionMutator(function() {
		return project;
	})();
}
function projectionMutator(projectAt) {
	var project, k = 150, x = 480, y = 250, lambda = 0, phi = 0, deltaLambda = 0, deltaPhi = 0, deltaGamma = 0, rotate, alpha = 0, sx = 1, sy = 1, theta = null, preclip = clipAntimeridian, x0 = null, y0, x1, y1, postclip = identity$1, delta2 = .5, projectResample, projectTransform, projectRotateTransform, cache, cacheStream;
	function projection(point) {
		return projectRotateTransform(point[0] * radians, point[1] * radians);
	}
	function invert(point) {
		point = projectRotateTransform.invert(point[0], point[1]);
		return point && [point[0] * degrees, point[1] * degrees];
	}
	projection.stream = function(stream) {
		return cache && cacheStream === stream ? cache : cache = transformRadians(transformRotate(rotate)(preclip(projectResample(postclip(cacheStream = stream)))));
	};
	projection.preclip = function(_) {
		return arguments.length ? (preclip = _, theta = void 0, reset()) : preclip;
	};
	projection.postclip = function(_) {
		return arguments.length ? (postclip = _, x0 = y0 = x1 = y1 = null, reset()) : postclip;
	};
	projection.clipAngle = function(_) {
		return arguments.length ? (preclip = +_ ? clipCircle(theta = _ * radians) : (theta = null, clipAntimeridian), reset()) : theta * degrees;
	};
	projection.clipExtent = function(_) {
		return arguments.length ? (postclip = _ == null ? (x0 = y0 = x1 = y1 = null, identity$1) : clipRectangle(x0 = +_[0][0], y0 = +_[0][1], x1 = +_[1][0], y1 = +_[1][1]), reset()) : x0 == null ? null : [[x0, y0], [x1, y1]];
	};
	projection.scale = function(_) {
		return arguments.length ? (k = +_, recenter()) : k;
	};
	projection.translate = function(_) {
		return arguments.length ? (x = +_[0], y = +_[1], recenter()) : [x, y];
	};
	projection.center = function(_) {
		return arguments.length ? (lambda = _[0] % 360 * radians, phi = _[1] % 360 * radians, recenter()) : [lambda * degrees, phi * degrees];
	};
	projection.rotate = function(_) {
		return arguments.length ? (deltaLambda = _[0] % 360 * radians, deltaPhi = _[1] % 360 * radians, deltaGamma = _.length > 2 ? _[2] % 360 * radians : 0, recenter()) : [
			deltaLambda * degrees,
			deltaPhi * degrees,
			deltaGamma * degrees
		];
	};
	projection.angle = function(_) {
		return arguments.length ? (alpha = _ % 360 * radians, recenter()) : alpha * degrees;
	};
	projection.reflectX = function(_) {
		return arguments.length ? (sx = _ ? -1 : 1, recenter()) : sx < 0;
	};
	projection.reflectY = function(_) {
		return arguments.length ? (sy = _ ? -1 : 1, recenter()) : sy < 0;
	};
	projection.precision = function(_) {
		return arguments.length ? (projectResample = resample(projectTransform, delta2 = _ * _), reset()) : sqrt(delta2);
	};
	projection.fitExtent = function(extent, object) {
		return fitExtent(projection, extent, object);
	};
	projection.fitSize = function(size, object) {
		return fitSize(projection, size, object);
	};
	projection.fitWidth = function(width, object) {
		return fitWidth(projection, width, object);
	};
	projection.fitHeight = function(height, object) {
		return fitHeight(projection, height, object);
	};
	function recenter() {
		var center = scaleTranslateRotate(k, 0, 0, sx, sy, alpha).apply(null, project(lambda, phi)), transform = scaleTranslateRotate(k, x - center[0], y - center[1], sx, sy, alpha);
		rotate = rotateRadians(deltaLambda, deltaPhi, deltaGamma);
		projectTransform = compose(project, transform);
		projectRotateTransform = compose(rotate, projectTransform);
		projectResample = resample(projectTransform, delta2);
		return reset();
	}
	function reset() {
		cache = cacheStream = null;
		return projection;
	}
	return function() {
		project = projectAt.apply(this, arguments);
		projection.invert = project.invert && invert;
		return recenter();
	};
}
function azimuthalRaw(scale) {
	return function(x, y) {
		var cx = cos(x), cy = cos(y), k = scale(cx * cy);
		if (k === 1e400) return [2, 0];
		return [k * cy * sin(x), k * sin(y)];
	};
}
function azimuthalInvert(angle) {
	return function(x, y) {
		var z = sqrt(x * x + y * y), c = angle(z), sc = sin(c), cc = cos(c);
		return [atan2(x * sc, z * cc), asin(z && y * sc / z)];
	};
}
var azimuthalEqualAreaRaw = azimuthalRaw(function(cxcy) {
	return sqrt(2 / (1 + cxcy));
});
azimuthalEqualAreaRaw.invert = azimuthalInvert(function(z) {
	return 2 * asin(z / 2);
});
var azimuthalEquidistantRaw = azimuthalRaw(function(c) {
	return (c = acos(c)) && c / sin(c);
});
azimuthalEquidistantRaw.invert = azimuthalInvert(function(z) {
	return z;
});
function mercatorRaw(lambda, phi) {
	return [lambda, log$1(tan((halfPi + phi) / 2))];
}
mercatorRaw.invert = function(x, y) {
	return [x, 2 * atan(exp$1(y)) - halfPi];
};
function equirectangularRaw(lambda, phi) {
	return [lambda, phi];
}
equirectangularRaw.invert = equirectangularRaw;
var A1 = 1.340264;
var A2 = -.081106;
var A3 = 893e-6;
var A4 = .003796;
var M = sqrt(3) / 2;
var iterations = 12;
function equalEarthRaw(lambda, phi) {
	var l = asin(M * sin(phi)), l2 = l * l, l6 = l2 * l2 * l2;
	return [lambda * cos(l) / (M * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2))), l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2))];
}
equalEarthRaw.invert = function(x, y) {
	var l = y, l2 = l * l, l6 = l2 * l2 * l2;
	for (var i = 0, delta, fy, fpy; i < iterations; ++i) {
		fy = l * (A1 + A2 * l2 + l6 * (A3 + A4 * l2)) - y;
		fpy = A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2);
		l -= delta = fy / fpy, l2 = l * l, l6 = l2 * l2 * l2;
		if (abs(delta) < epsilon2) break;
	}
	return [M * x * (A1 + 3 * A2 * l2 + l6 * (7 * A3 + 9 * A4 * l2)) / cos(l), asin(sin(l) / M)];
};
function gnomonicRaw(x, y) {
	var cy = cos(y), k = cos(x) * cy;
	return [cy * sin(x) / k, sin(y) / k];
}
gnomonicRaw.invert = azimuthalInvert(atan);
function naturalEarth1Raw(lambda, phi) {
	var phi2 = phi * phi, phi4 = phi2 * phi2;
	return [lambda * (.8707 - .131979 * phi2 + phi4 * (-.013791 + phi4 * (.003971 * phi2 - .001529 * phi4))), phi * (1.007226 + phi2 * (.015085 + phi4 * (-.044475 + .028874 * phi2 - .005916 * phi4)))];
}
naturalEarth1Raw.invert = function(x, y) {
	var phi = y, i = 25, delta;
	do {
		var phi2 = phi * phi, phi4 = phi2 * phi2;
		phi -= delta = (phi * (1.007226 + phi2 * (.015085 + phi4 * (-.044475 + .028874 * phi2 - .005916 * phi4))) - y) / (1.007226 + phi2 * (.045255 + phi4 * (-.311325 + .259866 * phi2 - .005916 * 11 * phi4)));
	} while (abs(delta) > epsilon && --i > 0);
	return [x / (.8707 + (phi2 = phi * phi) * (-.131979 + phi2 * (-.013791 + phi2 * phi2 * phi2 * (.003971 - .001529 * phi2)))), phi];
};
function orthographicRaw(x, y) {
	return [cos(y) * sin(x), sin(y)];
}
orthographicRaw.invert = azimuthalInvert(asin);
function stereographicRaw(x, y) {
	var cy = cos(y), k = 1 + cos(x) * cy;
	return [cy * sin(x) / k, sin(y) / k];
}
stereographicRaw.invert = azimuthalInvert(function(z) {
	return 2 * atan(z);
});
function stereographic() {
	return projection(stereographicRaw).scale(250).clipAngle(142);
}
function transverseMercatorRaw(lambda, phi) {
	return [log$1(tan((halfPi + phi) / 2)), -lambda];
}
transverseMercatorRaw.invert = function(x, y) {
	return [-y, 2 * atan(exp$1(x)) - halfPi];
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/string.js
var MEASUREMENT_ELEMENT_ID = "__text_measurement_id";
function _getStringWidth(str, style) {
	try {
		let textEl = document.getElementById(MEASUREMENT_ELEMENT_ID);
		if (!textEl) {
			const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
			svg.style.width = "0";
			svg.style.height = "0";
			svg.style.position = "absolute";
			svg.style.top = "-100%";
			svg.style.left = "-100%";
			textEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
			textEl.setAttribute("id", MEASUREMENT_ELEMENT_ID);
			svg.appendChild(textEl);
			document.body.appendChild(svg);
		}
		Object.assign(textEl.style, style);
		textEl.textContent = str;
		return textEl.getComputedTextLength();
	} catch (e) {
		return null;
	}
}
var getStringWidth = memoize(_getStringWidth, { cacheKey: ([str, style]) => `${str}_${JSON.stringify(style)}` });
/** Forget measured widths, ex. once a web font has loaded and the same text measures wider */
function clearStringWidths() {
	memoizeClear(getStringWidth);
}
/** What decides how wide a line of text measures */
var FONT_STYLES = [
	"fontFamily",
	"fontSize",
	"fontStyle",
	"fontWeight",
	"fontStretch",
	"fontVariant",
	"letterSpacing",
	"wordSpacing",
	"textTransform"
];
var textStyleProbes = /* @__PURE__ */ new WeakMap();
/**
* The font a `<text class={className} font-size={fontSize}>` renders in inside `container`, for `getTextRect()` to
* measure with: classes, the font it inherits and CSS scoped to the chart all apply.  `fontSize`
* is set as an attribute, as `<Text>` does, so a class still overrides it.  `style` is inline CSS
* the text would inherit from where it renders (ex. a custom property a class reads, like
* `Labels`' `--labels-font-size`).
*
* `undefined` without a DOM to ask (ex. SSR, or before the chart mounts).
*/
function getTextStyle(container, className, fontSize, style) {
	if (!container || typeof window === "undefined") return void 0;
	let text = textStyleProbes.get(container);
	if (!text?.isConnected) {
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("aria-hidden", "true");
		svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";
		text = document.createElementNS("http://www.w3.org/2000/svg", "text");
		svg.appendChild(text);
		container.appendChild(svg);
		textStyleProbes.set(container, text);
	}
	text.setAttribute("class", typeof className === "string" ? className : "");
	if (typeof fontSize === "number" || typeof fontSize === "string") text.setAttribute("font-size", String(fontSize));
	else text.removeAttribute("font-size");
	text.style.cssText = style ?? "";
	const computed = getComputedStyle(text);
	const font = {};
	for (const key of FONT_STYLES) font[key] = computed[key];
	text.removeAttribute("class");
	text.removeAttribute("font-size");
	text.removeAttribute("style");
	return font;
}
/**
* Axis-aligned box enclosing `rect` after rotating it `degrees` about (`originX`, `originY`) —
* the same rotation SVG's `rotate(deg, x, y)` applies.
*
* A rotated label still has to be compared as an axis-aligned box (that is all `occlude()` tests),
* so it is widened to the box that contains it.  At 45° a long label takes far less horizontal
* room than it does flat, and measuring it unrotated would drop neighbours that actually fit.
*/
function rotateRect(rect, degrees, originX, originY) {
	if (!degrees) return rect;
	const radians = degrees * Math.PI / 180;
	const cos = Math.cos(radians);
	const sin = Math.sin(radians);
	const corners = [
		[rect.x, rect.y],
		[rect.x + rect.width, rect.y],
		[rect.x, rect.y + rect.height],
		[rect.x + rect.width, rect.y + rect.height]
	].map(([cx, cy]) => {
		const dx = cx - originX;
		const dy = cy - originY;
		return [originX + dx * cos - dy * sin, originY + dx * sin + dy * cos];
	});
	const xs = corners.map(([cx]) => cx);
	const ys = corners.map(([, cy]) => cy);
	const minX = Math.min(...xs);
	const minY = Math.min(...ys);
	return {
		x: minX,
		y: minY,
		width: Math.max(...xs) - minX,
		height: Math.max(...ys) - minY
	};
}
/**
* Bounding box (`{ x, y, width, height }`) of `text` anchored at (`x`, `y`) — matching
* how `<Text>` positions it for the given `textAnchor`/`verticalAnchor`/`rotate`. Width is
* measured with the same memoized metrics as `<Text>` (falling back to a character-count estimate
* when the DOM is unavailable, e.g. during SSR), making it a convenient `bounds` for
* `occlude()`.
*
* Pass an array to measure a multiline `<Text>` value: the box is as wide as the widest line and
* as tall as the stack.
*/
function getTextRect(text, x, y, options = {}) {
	const { style, textAnchor = "start", verticalAnchor = "middle", dx = 0, dy = 0, rotate = 0 } = options;
	const fontSize = Number.parseFloat(style?.fontSize ?? "") || options.fontSize || 16;
	const lineHeight = options.lineHeight ?? fontSize;
	const font = style ?? { fontSize: `${fontSize}px` };
	const lines = Array.isArray(text) ? text : [text];
	const width = lines.reduce((widest, line) => {
		const lineWidth = getStringWidth(line, font) ?? line.length * fontSize * .6;
		return Math.max(widest, lineWidth);
	}, 0);
	const height = lines.length > 1 ? lineHeight * lines.length : fontSize;
	const ax = x + dx;
	const ay = y + dy;
	return rotateRect({
		x: textAnchor === "end" ? ax - width : textAnchor === "middle" ? ax - width / 2 : ax,
		y: verticalAnchor === "end" ? ay - height : verticalAnchor === "middle" ? ay - height / 2 : ay,
		width,
		height
	}, rotate, x, y);
}
function toTitleCase(str) {
	return str.replace(/^\w/, (d) => d.toUpperCase());
}
var DEFAULT_ELLIPSIS = "…";
/**
* Truncates a string to fit within a specified pixel width or character count.
* If the string's width exceeds the maxWidth, it will be truncated. If the character
* count exceeds maxChars, it will also be truncated.
*
* The ellipsis can be placed at the start, middle, or end of the string.
*/
function truncateText(text, { position = "end", ellipsis = DEFAULT_ELLIPSIS, maxWidth, style, maxChars }) {
	if (!text) return "";
	if (maxWidth === void 0 && maxChars === void 0) return text;
	let workingText = text;
	if (maxChars !== void 0 && text.length > maxChars) {
		if (position === "start") workingText = ellipsis + text.slice(-maxChars);
		else if (position === "middle") {
			const half = Math.floor(maxChars / 2);
			workingText = text.slice(0, half) + ellipsis + text.slice(-half);
		} else workingText = text.slice(0, maxChars) + ellipsis;
	}
	if (maxWidth !== void 0) {
		const fullWidth = getStringWidth(workingText, style);
		if (fullWidth === null || fullWidth <= maxWidth) return workingText;
		let availableWidth = maxWidth - (getStringWidth(ellipsis, style) ?? 0);
		if (position === "start") {
			let truncated = workingText.slice(ellipsis.length);
			let truncatedWidth = getStringWidth(truncated, style);
			while (truncatedWidth !== null && truncatedWidth > availableWidth && truncated.length > 0) {
				truncated = truncated.slice(1);
				truncatedWidth = getStringWidth(truncated, style);
			}
			return ellipsis + truncated;
		} else if (position === "middle") {
			const halfWidth = availableWidth / 2;
			let left = "";
			let right = "";
			let bestLeft = "";
			let bestRight = "";
			for (let i = 0, j = workingText.length - 1; i < workingText.length && j >= 0; i++, j--) {
				const leftTest = workingText.slice(0, i + 1);
				const rightTest = workingText.slice(j);
				const leftWidth = getStringWidth(leftTest, style);
				const rightWidth = getStringWidth(rightTest, style);
				if (leftWidth !== null && leftWidth <= halfWidth) left = leftTest;
				if (rightWidth !== null && rightWidth <= halfWidth) right = rightTest;
				const combinedWidth = getStringWidth(left + ellipsis + right, style);
				if (combinedWidth !== null && combinedWidth <= maxWidth) {
					bestLeft = left;
					bestRight = right;
				} else break;
			}
			return bestLeft + ellipsis + bestRight;
		} else {
			let truncated = workingText.slice(0, -ellipsis.length);
			let truncatedWidth = getStringWidth(truncated + ellipsis, style);
			while (truncatedWidth !== null && truncatedWidth > maxWidth && truncated.length > 0) {
				truncated = truncated.slice(0, -1);
				truncatedWidth = getStringWidth(truncated + ellipsis, style);
			}
			return truncated + ellipsis;
		}
	}
	return workingText;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/fonts.svelte.js
var loads = 0;
var subscribe = createSubscriber((update) => {
	const fonts = document.fonts;
	const loaded = () => {
		clearStringWidths();
		loads++;
		update();
	};
	fonts.addEventListener("loadingdone", loaded);
	return () => fonts.removeEventListener("loadingdone", loaded);
});
/**
* How many times web fonts have finished loading.  Read it where text is measured, so it measures
* again once one has — a font arriving after the first measurement can measure wider.
*
* Listens only while something reactive reads it, so charts that never measure text pay nothing.
*/
function fontsLoaded() {
	if (typeof document !== "undefined" && document.fonts) subscribe();
	return loads;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/occlusion.js
/**
* Greedy label occlusion (à la https://observablehq.com/@d3/occlusion): sort by
* priority, then keep each item only if its box doesn't overlap an already-kept
* one — dropping the rest. Returns the kept items (in priority order).
*
* Brute-force `O(n·k)` overlap testing, where `k` is the (bounded) number kept —
* effectively linear for realistic label counts, so no spatial index is needed.
*/
function occlude(items, bounds, options = {}) {
	const { priority, padding = 0 } = options;
	const ordered = priority ? [...items].sort(sortFunc(priority, "desc")) : items;
	const kept = [];
	const keptRects = [];
	for (const item of ordered) {
		const r = bounds(item);
		let occluded = false;
		for (const k of keptRects) if (r.x - padding < k.x + k.width && r.x + r.width + padding > k.x && r.y - padding < k.y + k.height && r.y + r.height + padding > k.y) {
			occluded = true;
			break;
		}
		if (!occluded) {
			kept.push(item);
			keptRects.push(r);
		}
	}
	return kept;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Text/Text.shared.svelte.js
function isCSSValue(value) {
	return /^-?[\d.]+(%|em|rem|px|pt|cm|mm|in)?$/.test(value);
}
/**
* Check if a Text prop value is a data-space prop.
* Functions are always data props.
* Strings are data props unless they look like CSS values (e.g. "50%", "1em").
*/
function isTextDataProp(value) {
	if (typeof value === "function") return true;
	if (typeof value === "string" && !isCSSValue(value)) return true;
	return false;
}
var defaultKey$2 = (_, i) => i;
function getPathLength(pathRef) {
	if (pathRef && typeof pathRef.getTotalLength === "function") try {
		return pathRef.getTotalLength();
	} catch (e) {
		console.error("Error getting path length:", e);
		return 0;
	}
	return 0;
}
/**
* Convert css value to pixel value (ex. 0.71em => 11.36)
*/
function getPixelValue(cssValue) {
	if (typeof cssValue === "number") return cssValue;
	const result = cssValue.match(/([\d.]+)(\D+)/);
	const number = Number(result?.[1]);
	switch (result?.[2]) {
		case "px": return number;
		case "em":
		case "rem": return number * 16;
		default: return 0;
	}
}
/**
* Resolve the cap-height used by vertical-anchor math.
*
* Priority:
*   1. Explicit `capHeight` prop
*   2. `fontSize * 0.71` when `fontSize` is set (keeps centering correct as
*      labels scale per-item)
*   3. `'0.71em'` (legacy default — only correct for ~16px text since
*      `getPixelValue` resolves `em` against 16, not the actual font-size)
*/
function resolveCapHeight(capHeight, fontSize) {
	if (capHeight != null) return capHeight;
	if (fontSize != null) return getPixelValue(fontSize) * .71;
	return "0.71em";
}
/** Build the standard `markInfo` payload used by every Text variant. */
function textMarkInfo(props, dataMode) {
	if (!dataMode) return {};
	return {
		data: props.data,
		x: typeof props.x === "string" ? props.x : void 0,
		y: typeof props.y === "string" ? props.y : void 0,
		color: typeof props.fill === "string" ? props.fill : void 0
	};
}
/**
* Reactive state shared by every per-layer Text variant. Instantiate from
* each `Text.svg.svelte` / `Text.canvas.svelte` / `Text.html.svelte`
* component setup, passing a getter for the props.
*
* Per-layer specific bits (SVG `bind:this` refs, canvas's `render` function,
* canvas-specific style measurement) stay in their respective `.svelte` files.
*/
var TextState = class {
	#getProps = () => ({});
	/**
	* Memoized props — `#getProps()` allocates a fresh object (it spreads `rest`),
	* so calling it per derived meant ~30 allocations per instance per update.
	*/
	#props = derived(() => this.#getProps());
	chartCtx = getChartContext();
	markData = getMarkData();
	geo = getGeoContext();
	#layerIsometric = getLayerIsometric();
	#layerStretch = getLayerStretch();
	#viewportMatrix = derived(
		/**
		* What to cancel about the text's anchor, or `null` for nothing: the `isometric` view for
		* `viewport`, and a layer's stretch along one axis (`ignoreTransform="y"`), so it keeps its size
		*/
		() => {
			const stretch = this.#layerStretch();
			if (stretch) return {
				a: 1 / stretch.x,
				b: 0,
				c: 0,
				d: 1 / stretch.y,
				e: 0,
				f: 0
			};
			return this.#props().viewport ? viewportMatrix(this.#layerIsometric()) : null;
		}
	);
	get viewportMatrix() {
		return this.#viewportMatrix();
	}
	set viewportMatrix($$value) {
		return this.#viewportMatrix($$value);
	}
	#width = derived(() => {
		const width = this.#props().width;
		const stretch = this.#layerStretch();
		return width != null && stretch ? width * stretch.x : width;
	});
	/** `viewportMatrix` applied about `(x, y)` as an SVG `transform`, or `''` */
	viewportTransform(x, y) {
		const m = this.viewportMatrix;
		if (!m || typeof x !== "number" || typeof y !== "number") return "";
		return `translate(${x},${y}) ${matrixToString(m)} translate(${-x},${-y})`;
	}
	/** The chart's `isometricLift` when the text has a height, else `null` */
	#lift = derived(() => markLift(this.chartCtx, this.#layerIsometric, this.#props().z, this.dataMode));
	/** The text's height off the floor, in pixels */
	#resolveZ(d) {
		return this.chartCtx.heightOf(d, this.#props().z)[1];
	}
	pathRef;
	#dataMode = derived(() => this.#props().data != null || isTextDataProp(this.#props().x) || isTextDataProp(this.#props().y));
	get dataMode() {
		return this.#dataMode();
	}
	set dataMode($$value) {
		return this.#dataMode($$value);
	}
	#resolvedData = derived(() => this.dataMode ? this.markData(this.#props().data) : []);
	#resolvedItems = derived(() => {
		if (!this.dataMode) return [];
		const keyFn = this.#props().key ?? defaultKey$2;
		return this.#resolvedData().map((d, i) => {
			const key = keyFn(d, i);
			const resolved = this.resolveTextPosition(d);
			const animated = this.#dataMotionMap?.get(key);
			const z = this.#lift() ? this.#resolveZ(d) : 0;
			return {
				d,
				key,
				x: (animated?.x ?? resolved.x) + (this.#lift()?.x ?? 0) * z,
				y: (animated?.y ?? resolved.y) + (this.#lift()?.y ?? 0) * z
			};
		});
	});
	get resolvedItems() {
		return this.#resolvedItems();
	}
	set resolvedItems($$value) {
		return this.#resolvedItems($$value);
	}
	resolveTextPosition(d) {
		const props = this.#props();
		if (this.geo.projection) {
			const [projX, projY] = resolveGeoDataPair(props.x, props.y, d, this.geo.projection);
			return {
				x: projX,
				y: projY
			};
		}
		const xDefault = typeof props.x === "number" ? props.x : props.x == null && this.chartCtx.config.x != null ? Number(this.chartCtx.xGet(d)) || 0 : 0;
		const yDefault = typeof props.y === "number" ? props.y : props.y == null && this.chartCtx.config.y != null ? Number(this.chartCtx.yGet(d)) || 0 : 0;
		return {
			x: resolveDataProp(props.x, d, this.chartCtx.xScale, xDefault),
			y: resolveDataProp(props.y, d, this.chartCtx.yScale, yDefault)
		};
	}
	resolveTextValue(d) {
		const value = this.#props().value;
		if (typeof value === "function") {
			const v = value(d);
			return v != null ? String(v) : "";
		}
		if (typeof value === "string") {
			const v = get(d, value);
			return v != null ? String(v) : "";
		}
		return value != null ? String(value) : "";
	}
	#dataMotionMap = null;
	#motionX;
	#motionY;
	#motionValue;
	/** Pixel mode: `(x, y)` raised by `z`; CSS values (ex. `"50%"`) are left as they are */
	#raise(x, y) {
		const lift = this.#lift();
		const z = this.#props().z;
		if (!lift || typeof z !== "number" || typeof x !== "number" || typeof y !== "number") return {
			x,
			y
		};
		return {
			x: x + lift.x * z,
			y: y + lift.y * z
		};
	}
	get motionX() {
		return this.#raise(this.#motionX.current, this.#motionY.current).x;
	}
	get motionY() {
		return this.#raise(this.#motionX.current, this.#motionY.current).y;
	}
	#resolvedWidth = derived(() => this.#props().path ? getPathLength(this.pathRef) : this.#width());
	get resolvedWidth() {
		return this.#resolvedWidth();
	}
	set resolvedWidth($$value) {
		return this.#resolvedWidth($$value);
	}
	#defaultTruncateOptions = derived(() => ({
		maxChars: void 0,
		position: "end",
		maxWidth: this.resolvedWidth
	}));
	#truncateConfig = derived(() => {
		const truncate = this.#props().truncate;
		if (typeof truncate === "boolean") {
			if (truncate) return this.#defaultTruncateOptions();
			return false;
		}
		return {
			...this.#defaultTruncateOptions(),
			...truncate ?? {}
		};
	});
	get truncateConfig() {
		return this.#truncateConfig();
	}
	set truncateConfig($$value) {
		return this.#truncateConfig($$value);
	}
	#rawText = derived(() => {
		const value = this.#props().value;
		const motion = this.#props().motion;
		const format$2 = this.#props().format;
		if (typeof value === "function" || value == null) return "";
		if (typeof value === "number" && motion) {
			const v = this.#motionValue.current;
			return format$2 ? format(v, format$2) : String(v);
		}
		return (format$2 ? format(value, format$2) : value.toString()).replace(/\\n/g, "\n");
	});
	get rawText() {
		return this.#rawText();
	}
	set rawText($$value) {
		return this.#rawText($$value);
	}
	#textValue = derived(() => {
		const cfg = this.truncateConfig;
		if (!cfg || cfg === true) return this.rawText;
		return truncateText(this.rawText, cfg);
	});
	get textValue() {
		return this.#textValue();
	}
	set textValue($$value) {
		return this.#textValue($$value);
	}
	#spaceWidth = derived(() => getStringWidth("\xA0", void 0) || 0);
	#wordsByLines = derived(() => {
		const props = this.#props();
		const width = this.#width();
		const scaleToFit = props.scaleToFit ?? false;
		return this.textValue.split("\n").flatMap((line) => {
			const words = line.split(/(?:(?! +)\s+)/);
			if (width == null) return [{ words }];
			return words.reduce((result, item) => {
				const currentLine = result[result.length - 1];
				const itemWidth = getStringWidth(item, void 0) || 0;
				if (currentLine && (width == null || scaleToFit || (currentLine.width || 0) + itemWidth + this.#spaceWidth() < width)) {
					currentLine.words.push(item);
					currentLine.width = currentLine.width || 0;
					currentLine.width += itemWidth + this.#spaceWidth();
				} else {
					const newLine = {
						words: [item],
						width: itemWidth
					};
					result.push(newLine);
				}
				return result;
			}, []);
		});
	});
	get wordsByLines() {
		return this.#wordsByLines();
	}
	set wordsByLines($$value) {
		return this.#wordsByLines($$value);
	}
	#lineCount = derived(() => this.wordsByLines.length);
	get lineCount() {
		return this.#lineCount();
	}
	set lineCount($$value) {
		return this.#lineCount($$value);
	}
	#startDy = derived(() => {
		const props = this.#props();
		const verticalAnchor = props.verticalAnchor ?? "end";
		const lineHeight = props.lineHeight ?? "1em";
		const capHeight = resolveCapHeight(props.capHeight, props.fontSize);
		if (verticalAnchor === "start") return getPixelValue(capHeight);
		else if (verticalAnchor === "middle") return (this.lineCount - 1) / 2 * -getPixelValue(lineHeight) + getPixelValue(capHeight) / 2;
		return (this.lineCount - 1) * -getPixelValue(lineHeight);
	});
	get startDy() {
		return this.#startDy();
	}
	set startDy($$value) {
		return this.#startDy($$value);
	}
	#dataModeStartDy = derived(() => {
		const props = this.#props();
		const verticalAnchor = props.verticalAnchor ?? "end";
		const capHeight = resolveCapHeight(props.capHeight, props.fontSize);
		if (verticalAnchor === "start") return getPixelValue(capHeight);
		if (verticalAnchor === "middle") return getPixelValue(capHeight) / 2;
		return 0;
	});
	get dataModeStartDy() {
		return this.#dataModeStartDy();
	}
	set dataModeStartDy($$value) {
		return this.#dataModeStartDy($$value);
	}
	#scaleTransform = derived(() => {
		const props = this.#props();
		const { x, y } = this.#raise(props.x, props.y);
		const width = this.#width();
		if ((props.scaleToFit ?? false) && this.lineCount > 0 && typeof x === "number" && typeof y === "number" && typeof width === "number") {
			const sx = width / (this.wordsByLines[0].width || 1);
			const sy = sx;
			return `matrix(${sx}, 0, 0, ${sy}, ${x - sx * x}, ${y - sy * y})`;
		}
		return "";
	});
	get scaleTransform() {
		return this.#scaleTransform();
	}
	set scaleTransform($$value) {
		return this.#scaleTransform($$value);
	}
	#rotateTransform = derived(() => {
		const props = this.#props();
		const { x, y } = this.#raise(props.x, props.y);
		return props.rotate ? `rotate(${props.rotate}, ${x}, ${y})` : "";
	});
	get rotateTransform() {
		return this.#rotateTransform();
	}
	set rotateTransform($$value) {
		return this.#rotateTransform($$value);
	}
	#transform = derived(() => this.#props().transform ?? `${this.scaleTransform} ${this.rotateTransform}`);
	get transform() {
		return this.#transform();
	}
	set transform($$value) {
		return this.#transform($$value);
	}
	#staticFill = derived(() => typeof this.#props().fill === "string" ? this.#props().fill : void 0);
	get staticFill() {
		return this.#staticFill();
	}
	set staticFill($$value) {
		return this.#staticFill($$value);
	}
	#staticFillOpacity = derived(() => typeof this.#props().fillOpacity === "number" ? this.#props().fillOpacity : void 0);
	get staticFillOpacity() {
		return this.#staticFillOpacity();
	}
	set staticFillOpacity($$value) {
		return this.#staticFillOpacity($$value);
	}
	#staticStroke = derived(() => typeof this.#props().stroke === "string" ? this.#props().stroke : void 0);
	get staticStroke() {
		return this.#staticStroke();
	}
	set staticStroke($$value) {
		return this.#staticStroke($$value);
	}
	#staticStrokeWidth = derived(() => typeof this.#props().strokeWidth === "number" ? this.#props().strokeWidth : void 0);
	get staticStrokeWidth() {
		return this.#staticStrokeWidth();
	}
	set staticStrokeWidth($$value) {
		return this.#staticStrokeWidth($$value);
	}
	#staticOpacity = derived(() => typeof this.#props().opacity === "number" ? this.#props().opacity : void 0);
	get staticOpacity() {
		return this.#staticOpacity();
	}
	set staticOpacity($$value) {
		return this.#staticOpacity($$value);
	}
	#staticClassName = derived(() => typeof this.#props().class === "string" ? this.#props().class : void 0);
	get staticClassName() {
		return this.#staticClassName();
	}
	set staticClassName($$value) {
		return this.#staticClassName($$value);
	}
	constructor(getProps) {
		this.#getProps = getProps;
		const initial = getProps();
		const _initialX = initial.initialX ?? (typeof initial.x === "function" ? 0 : initial.x ?? 0);
		const _initialY = initial.initialY ?? (typeof initial.y === "function" ? 0 : initial.y ?? 0);
		this.#motionX = createMotion(_initialX, () => {
			const x = this.#props().x;
			return typeof x === "number" || typeof x === "string" ? x : 0;
		}, initial.motion);
		this.#motionY = createMotion(_initialY, () => {
			const y = this.#props().y;
			return typeof y === "number" || typeof y === "string" ? y : 0;
		}, initial.motion);
		this.#motionValue = createMotion(typeof initial.value === "number" ? initial.value : 0, () => typeof this.#props().value === "number" ? this.#props().value : 0, typeof initial.value === "number" && initial.motion ? typeof initial.motion === "object" && "type" in initial.motion ? initial.motion : void 0 : void 0);
		this.#dataMotionMap = createDataMotionMap(initial.motion);
		if (this.#dataMotionMap) this.#dataMotionMap;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Text/Text.svg.svelte
function Text_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { svgRef: svgRefProp = void 0, ref: refProp = void 0, pathId = createId("text-path", uid), rotate, dx, dy, fontSize, viewport, z, $$slots, $$events, ...rest } = $$props;
		const c = new TextState(() => ({
			rotate,
			dx,
			dy,
			fontSize,
			viewport,
			z,
			...rest
		}));
		c.chartCtx.registerComponent({
			name: "Text",
			kind: "mark",
			markInfo: () => textMarkInfo(rest, c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const text = c.resolveTextValue(item.d);
				const resolvedFill = resolveColorProp(rest.fill, item.d, c.chartCtx.cScale);
				const resolvedStroke = resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale);
				const resolvedFillOpacity = resolveStyleProp(rest.fillOpacity, item.d);
				const resolvedStrokeWidth = resolveStyleProp(rest.strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest.opacity, item.d);
				const resolvedClass = resolveStyleProp(rest.class, item.d);
				const dataRotateTransform = rotate ? `rotate(${rotate}, ${item.x}, ${item.y})` : "";
				$$renderer.push(`<svg${attributes({
					x: dx ?? 0,
					y: dy ?? 0,
					...rest.svgProps,
					class: clsx$1(["lc-text-svg", rest.svgProps?.class])
				}, void 0, void 0, void 0, 3)}><text${attributes({
					...rest,
					x: item.x,
					y: item.y,
					transform: [c.viewportTransform(item.x, item.y), rest.transform ?? dataRotateTransform].filter(Boolean).join(" ") || void 0,
					"text-anchor": rest.textAnchor ?? "start",
					"dominant-baseline": rest.dominantBaseline ?? "auto",
					"font-size": fontSize,
					fill: resolvedFill,
					"fill-opacity": resolvedFillOpacity,
					stroke: resolvedStroke,
					"stroke-width": resolvedStrokeWidth,
					opacity: resolvedOpacity,
					class: clsx$1(["lc-text", resolvedClass])
				}, void 0, void 0, void 0, 3)}><tspan${attr("x", item.x)}${attr("dy", c.dataModeStartDy)} class="lc-text-tspan">${escape_html(text)}</tspan></text></svg>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><svg${attributes({
				x: dx ?? 0,
				y: dy ?? 0,
				...rest.svgProps,
				class: clsx$1(["lc-text-svg", rest.svgProps?.class])
			}, void 0, void 0, void 0, 3)}>`);
			if (rest.path) {
				$$renderer.push(`<!--[0--><defs><!---->`);
				$$renderer.push(`<path${attr("id", pathId)}${attr("d", rest.path)}></path>`);
				$$renderer.push(`<!----></defs><text${attributes({
					...rest,
					dy: dy ?? 0,
					"font-size": fontSize,
					fill: c.staticFill,
					"fill-opacity": c.staticFillOpacity,
					stroke: c.staticStroke,
					"stroke-width": c.staticStrokeWidth,
					opacity: c.staticOpacity,
					transform: rest.transform,
					class: clsx$1(["lc-text", c.staticClassName])
				}, void 0, void 0, void 0, 3)}><textPath${attr_style(`text-anchor: ${stringify(rest.textAnchor ?? "start")};`)}${attr("dominant-baseline", rest.dominantBaseline ?? "auto")}${attr("href", `#${stringify(pathId)}`)}${attr("startOffset", rest.startOffset ?? "0%")} class="lc-text-path">${escape_html(c.wordsByLines.map((line) => line.words.join(" ")).join())}</textPath></text>`);
			} else {
				$$renderer.push(`<!--[-1--><text${attributes({
					...rest,
					x: c.motionX,
					y: c.motionY,
					transform: [c.viewportTransform(c.motionX, c.motionY), c.transform].filter(Boolean).join(" "),
					"text-anchor": rest.textAnchor ?? "start",
					"dominant-baseline": rest.dominantBaseline ?? "auto",
					"font-size": fontSize,
					fill: c.staticFill,
					"fill-opacity": c.staticFillOpacity,
					stroke: c.staticStroke,
					"stroke-width": c.staticStrokeWidth,
					opacity: c.staticOpacity,
					class: clsx$1(["lc-text", c.staticClassName])
				}, void 0, void 0, void 0, 3)}>`);
				if (rest.segments) {
					$$renderer.push(`<!--[0--><!--[-->`);
					const each_array_1 = ensure_array_like(rest.segments);
					for (let index = 0, $$length = each_array_1.length; index < $$length; index++) {
						let segment = each_array_1[index];
						$$renderer.push(`<tspan${attr("dy", index === 0 ? c.startDy : 0)}${attr_class(clsx$1(["lc-text-tspan", segment.class]))}>${escape_html(segment.value)}</tspan>`);
					}
					$$renderer.push(`<!--]-->`);
				} else {
					$$renderer.push(`<!--[-1--><!--[-->`);
					const each_array_2 = ensure_array_like(c.wordsByLines);
					for (let index = 0, $$length = each_array_2.length; index < $$length; index++) {
						let line = each_array_2[index];
						$$renderer.push(`<tspan${attr("x", c.motionX)}${attr("dy", index === 0 ? c.startDy : getPixelValue(rest.lineHeight ?? "1em"))} class="lc-text-tspan">${escape_html(line.words.join(" "))}</tspan>`);
					}
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]--></text>`);
			}
			$$renderer.push(`<!--]--></svg>`);
		}
		$$renderer.push(`<!--]-->`);
		bind_props($$props, {
			svgRef: svgRefProp,
			ref: refProp
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Points/Points.shared.svelte.js
var PointsState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	ctx = getChartContext();
	markData = getMarkData();
	geo = getGeoContext();
	#layerIsometric = getLayerIsometric();
	/** The chart's `isometricLift` when the points float off the floor — by `z`, or the chart's */
	#lift = derived(() => markLift(this.ctx, this.#layerIsometric, this.#props().z, true));
	constructor(getProps) {
		this.#getProps = getProps;
		this.ctx.registerComponent({
			name: "Points",
			kind: "mark",
			markInfo: () => {
				const p = this.#props();
				return {
					data: p.data,
					x: p.x,
					y: p.y,
					seriesKey: p.seriesKey,
					color: p.fill ?? p.stroke
				};
			}
		});
	}
	#series = derived(() => this.ctx.series.series.find((s) => s.key === this.#props().seriesKey));
	get series() {
		return this.#series();
	}
	set series($$value) {
		return this.#series($$value);
	}
	#seriesAccessor = derived(() => this.ctx.series.valueAccessor(this.#props().seriesKey));
	get seriesAccessor() {
		return this.#seriesAccessor();
	}
	set seriesAccessor($$value) {
		return this.#seriesAccessor($$value);
	}
	#stackAccessors = derived(() => this.ctx.stackAccessorsFor({
		seriesKey: this.#props().seriesKey,
		ownData: this.#props().data != null
	}));
	get stackAccessors() {
		return this.#stackAccessors();
	}
	set stackAccessors($$value) {
		return this.#stackAccessors($$value);
	}
	#xAccessor = derived(() => accessor(this.#props().x ?? (this.ctx.valueAxis === "x" ? this.seriesAccessor : void 0) ?? this.ctx.x));
	get xAccessor() {
		return this.#xAccessor();
	}
	set xAccessor($$value) {
		return this.#xAccessor($$value);
	}
	#yAccessor = derived(() => {
		const props = this.#props();
		if (props.y) return accessor(props.y);
		if (this.stackAccessors) return this.stackAccessors.y1;
		if (Array.isArray(this.seriesAccessor) && this.ctx.valueAxis === "y") return accessor(this.seriesAccessor[1]);
		return accessor((this.ctx.valueAxis === "y" ? this.seriesAccessor : void 0) ?? this.ctx.y);
	});
	get yAccessor() {
		return this.#yAccessor();
	}
	set yAccessor($$value) {
		return this.#yAccessor($$value);
	}
	#pointsData = derived(() => this.markData(this.#props().data, this.series?.data));
	get pointsData() {
		return this.#pointsData();
	}
	set pointsData($$value) {
		return this.#pointsData($$value);
	}
	#getOffset(value, offset, scale, subScale) {
		const seriesKey = this.#props().seriesKey;
		if (typeof offset === "function") return offset(value, this.ctx);
		else if (offset != null) return offset;
		else if (subScale && seriesKey) return subScale(seriesKey) + (subScale.bandwidth?.() ?? 0) / 2;
		else if (isScaleBand(scale) && !this.ctx.radial) return scale.bandwidth() / 2;
		return 0;
	}
	#getPointObject(xVal, yVal, d, edgeIndex) {
		const props = this.#props();
		if (this.geo.projection) {
			const [projX, projY] = this.geo.projection([xVal, yVal]) ?? [0, 0];
			return {
				x: projX,
				y: projY,
				r: this.ctx.config.r ? this.ctx.rGet(d) : props.r ?? 5,
				xValue: xVal,
				yValue: yVal,
				data: d,
				edgeIndex
			};
		}
		const scaledX = this.ctx.xScale(xVal);
		const scaledY = this.ctx.yScale(yVal);
		const x = scaledX + this.#getOffset(scaledX, props.offsetX, this.ctx.xScale, this.ctx.x1Scale ?? void 0);
		const y = scaledY + this.#getOffset(scaledY, props.offsetY, this.ctx.yScale, this.ctx.y1Scale ?? void 0);
		const radialPoint = pointRadial(x, y);
		return {
			x: this.ctx.radial ? radialPoint[0] : x,
			y: this.ctx.radial ? radialPoint[1] : y,
			r: this.ctx.config.r ? this.ctx.rGet(d) : props.r ?? 5,
			xValue: xVal,
			yValue: yVal,
			data: d,
			edgeIndex
		};
	}
	#points = derived(() => {
		const points = this.pointsData.flatMap((d) => {
			const xValue = this.xAccessor(d);
			const yValue = this.yAccessor(d);
			if (Array.isArray(xValue)) return xValue.filter(Boolean).map((xVal, i) => this.#getPointObject(xVal, yValue, d, i));
			else if (Array.isArray(yValue)) return yValue.filter(Boolean).map((yVal, i) => this.#getPointObject(xValue, yVal, d, i));
			else if (xValue != null && yValue != null) return this.#getPointObject(xValue, yValue, d);
			return [];
		});
		const m = this.#layerIsometric();
		if (!m || !this.#lift()) return points;
		for (const point of points) point.z = this.ctx.heightOf(point.data, this.#props().z)[1];
		return points.sort((a, b) => m.b * a.x + m.d * a.y - (m.b * b.x + m.d * b.y));
	});
	get points() {
		return this.#points();
	}
	set points($$value) {
		return this.#points($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Points/Points.base.svelte
function Points_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Circle, data, x, y, seriesKey, r = 5, offsetX, offsetY, fill, fillOpacity, stroke, strokeWidth, opacity, z, children, $$slots, $$events, ...restProps } = $$props;
		const c = new PointsState(() => ({
			data,
			x,
			y,
			seriesKey,
			r,
			offsetX,
			offsetY,
			fill,
			fillOpacity,
			stroke,
			strokeWidth,
			opacity,
			z
		}));
		/**
		* Faded when something else is highlighted — the row's `c` category when the legend names
		* those, and the point's series otherwise.  A single series names nothing to tell apart, so it
		* never fades on its own account.
		*/
		function highlightOpacity(d) {
			const category = c.ctx.cKey(d);
			if (category != null) return c.ctx.series.isHighlighted(category, true) ? 1 : .1;
			return c.series?.key == null || c.ctx.series.visibleSeries.length <= 1 || c.ctx.series.isHighlighted(c.series.key, true) ? 1 : .1;
		}
		if (children) {
			$$renderer.push("<!--[0-->");
			children($$renderer, { points: c.points });
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push(`<!--[-1--><!--[-->`);
			const each_array = ensure_array_like(c.points);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let point = each_array[$$index];
				if (Circle) {
					$$renderer.push("<!--[-->");
					Circle($$renderer, spread_props([
						{
							cx: point.x,
							cy: point.y,
							r: point.r,
							z: point.z,
							fill: fill ?? c.series?.color ?? (c.ctx.config.c ? c.ctx.cGet(point.data) : null),
							fillOpacity,
							stroke,
							strokeWidth,
							opacity: opacity ?? highlightOpacity(point.data)
						},
						c.series?.props,
						extractLayerProps(restProps, "lc-point")
					]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			}
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Circle/Circle.shared.svelte.js
var defaultKey$1 = (_, i) => i;
function resolveCircle(d, props, chartCtx, geo) {
	const cxDefault = typeof props.cx === "number" ? props.cx : props.cx == null && chartCtx.config.x != null ? Number(chartCtx.xGet(d)) || 0 : 0;
	const cyDefault = typeof props.cy === "number" ? props.cy : props.cy == null && chartCtx.config.y != null ? Number(chartCtx.yGet(d)) || 0 : 0;
	const rDefault = typeof props.r === "number" ? props.r : props.r == null && chartCtx.config.r != null ? Number(chartCtx.rGet(d)) || 1 : 1;
	if (geo.projection) {
		const [projX, projY] = resolveGeoDataPair(props.cx, props.cy, d, geo.projection);
		return {
			cx: projX,
			cy: projY,
			r: resolveDataProp(props.r, d, chartCtx.rScale, rDefault)
		};
	}
	return {
		cx: resolveDataProp(props.cx, d, chartCtx.xScale, cxDefault),
		cy: resolveDataProp(props.cy, d, chartCtx.yScale, cyDefault),
		r: resolveDataProp(props.r, d, chartCtx.rScale, rDefault)
	};
}
/**
* Reactive state shared by every per-layer Circle variant. Instantiate from
* each `Circle.svg.svelte` / `Circle.canvas.svelte` / `Circle.html.svelte`
* component setup, passing a getter for the props. Exposes the derived
* computations + motion sources every layer needs.
*
* Per-layer specific bits (e.g. SVG's `bind:this` ref, HTML's
* `staticBorderWidth`, canvas's `render` function and canvas registration)
* stay in their respective `.svelte` files.
*/
var CircleState = class {
	#getProps = () => ({});
	chartCtx = getChartContext();
	markData = getMarkData();
	geo = getGeoContext();
	#layerIsometric = getLayerIsometric();
	/** The chart's `isometricLift` when the circles float off the floor, else `null` */
	#lift = derived(() => markLift(this.chartCtx, this.#layerIsometric, this.#getProps().z, this.dataMode));
	#viewportMatrix = derived(() => this.#getProps().viewport ? viewportMatrix(this.#layerIsometric()) : null);
	get viewportMatrix() {
		return this.#viewportMatrix();
	}
	set viewportMatrix($$value) {
		return this.#viewportMatrix($$value);
	}
	viewportTransform(cx, cy) {
		const m = this.viewportMatrix;
		if (!m) return "";
		return `translate(${cx},${cy}) ${matrixToString(m)} translate(${-cx},${-cy})`;
	}
	#dashArrayResolved = derived(() => parseDashArray(this.#getProps().dashArray));
	get dashArrayResolved() {
		return this.#dashArrayResolved();
	}
	set dashArrayResolved($$value) {
		return this.#dashArrayResolved($$value);
	}
	#dashArrayAttr = derived(() => this.dashArrayResolved ? this.dashArrayResolved.join(" ") : void 0);
	get dashArrayAttr() {
		return this.#dashArrayAttr();
	}
	set dashArrayAttr($$value) {
		return this.#dashArrayAttr($$value);
	}
	#dataMode = derived(() => this.#getProps().data != null || hasAnyDataProp(this.#getProps().cx, this.#getProps().cy, this.#getProps().r));
	get dataMode() {
		return this.#dataMode();
	}
	set dataMode($$value) {
		return this.#dataMode($$value);
	}
	#resolvedData = derived(() => this.dataMode ? this.markData(this.#getProps().data) : []);
	#dataMotionMap = null;
	#resolvedItems = derived(() => {
		if (!this.dataMode) return [];
		const props = this.#getProps();
		const keyFn = props.key ?? defaultKey$1;
		const items = this.#resolvedData().map((d, i) => {
			const key = keyFn(d, i);
			const resolved = resolveCircle(d, props, this.chartCtx, this.geo);
			const animated = this.#dataMotionMap?.get(key);
			return {
				d,
				key,
				cx: animated?.cx ?? resolved.cx,
				cy: animated?.cy ?? resolved.cy,
				r: animated?.r ?? resolved.r
			};
		});
		const m = this.#layerIsometric();
		const lift = this.#lift();
		if (!m || !lift) return items;
		return raiseItems(items, ["cx", "cy"], m, lift, (item) => this.chartCtx.heightOf(item.d, props.z)[1]);
	});
	get resolvedItems() {
		return this.#resolvedItems();
	}
	set resolvedItems($$value) {
		return this.#resolvedItems($$value);
	}
	#motionCx;
	#motionCy;
	#motionR;
	#staticFill = derived(() => typeof this.#getProps().fill === "string" ? this.#getProps().fill : void 0);
	get staticFill() {
		return this.#staticFill();
	}
	set staticFill($$value) {
		return this.#staticFill($$value);
	}
	#staticFillOpacity = derived(() => typeof this.#getProps().fillOpacity === "number" ? this.#getProps().fillOpacity : void 0);
	get staticFillOpacity() {
		return this.#staticFillOpacity();
	}
	set staticFillOpacity($$value) {
		return this.#staticFillOpacity($$value);
	}
	#staticStroke = derived(() => typeof this.#getProps().stroke === "string" ? this.#getProps().stroke : void 0);
	get staticStroke() {
		return this.#staticStroke();
	}
	set staticStroke($$value) {
		return this.#staticStroke($$value);
	}
	#staticStrokeWidth = derived(() => typeof this.#getProps().strokeWidth === "number" ? this.#getProps().strokeWidth : void 0);
	get staticStrokeWidth() {
		return this.#staticStrokeWidth();
	}
	set staticStrokeWidth($$value) {
		return this.#staticStrokeWidth($$value);
	}
	#staticOpacity = derived(() => typeof this.#getProps().opacity === "number" ? this.#getProps().opacity : void 0);
	get staticOpacity() {
		return this.#staticOpacity();
	}
	set staticOpacity($$value) {
		return this.#staticOpacity($$value);
	}
	#staticClassName = derived(() => typeof this.#getProps().class === "string" ? this.#getProps().class : void 0);
	get staticClassName() {
		return this.#staticClassName();
	}
	set staticClassName($$value) {
		return this.#staticClassName($$value);
	}
	constructor(getProps) {
		this.#getProps = getProps;
		const initial = getProps();
		const initialCx = initial.initialCx ?? (typeof initial.cx === "number" ? initial.cx : 0);
		const initialCy = initial.initialCy ?? (typeof initial.cy === "number" ? initial.cy : 0);
		const initialR = initial.initialR ?? (typeof initial.r === "number" ? initial.r : 1);
		this.#motionCx = createMotion(initialCx, () => typeof getProps().cx === "number" ? getProps().cx : 0, initial.motion);
		this.#motionCy = createMotion(initialCy, () => typeof getProps().cy === "number" ? getProps().cy : 0, initial.motion);
		this.#motionR = createMotion(initialR, () => typeof getProps().r === "number" ? getProps().r : 1, initial.motion);
		this.#dataMotionMap = createDataMotionMap(initial.motion);
		if (this.#dataMotionMap) this.#dataMotionMap;
	}
	/** Pixel mode: raised by `z` on an `isometric` floor */
	#raise(axis) {
		const z = this.#getProps().z;
		return this.#lift() && typeof z === "number" ? this.#lift()[axis] * z : 0;
	}
	get motionCx() {
		return this.#motionCx.current + this.#raise("x");
	}
	get motionCy() {
		return this.#motionCy.current + this.#raise("y");
	}
	get motionR() {
		return this.#motionR.current;
	}
};
/** Build the standard `markInfo` payload used by every Circle variant. */
function circleMarkInfo(props, dataMode) {
	if (!dataMode) return {};
	return {
		data: props.data,
		x: typeof props.cx === "string" ? props.cx : void 0,
		y: typeof props.cy === "string" ? props.cy : void 0,
		color: typeof props.fill === "string" ? props.fill : void 0
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Circle/Circle.svg.svelte
function Circle_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref: refProp = void 0, $$slots, $$events, ...props } = $$props;
		const c = new CircleState(() => props);
		derived(() => props.z);
		derived(() => props.viewport);
		const rest = derived(() => exclude_from_object(props, ["z", "viewport"]));
		c.chartCtx.registerComponent({
			name: "Circle",
			kind: "mark",
			markInfo: () => circleMarkInfo(rest(), c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const resolvedFill = resolveColorProp(rest().fill, item.d, c.chartCtx.cScale);
				const resolvedStroke = resolveColorProp(rest().stroke, item.d, c.chartCtx.cScale);
				const resolvedFillOpacity = resolveStyleProp(rest().fillOpacity, item.d);
				const resolvedStrokeWidth = resolveStyleProp(rest().strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest().opacity, item.d);
				const resolvedClass = resolveStyleProp(rest().class, item.d);
				$$renderer.push(`<circle${attributes({
					...rest(),
					cx: item.cx,
					cy: item.cy,
					r: item.r,
					transform: c.viewportTransform(item.cx, item.cy) || void 0,
					fill: resolvedFill,
					"fill-opacity": resolvedFillOpacity,
					stroke: resolvedStroke,
					"stroke-width": resolvedStrokeWidth,
					opacity: resolvedOpacity,
					"stroke-dasharray": c.dashArrayAttr,
					class: clsx$1(clsx("lc-circle", resolvedClass))
				}, void 0, void 0, void 0, 3)}></circle>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push(`<!--[-1--><circle${attributes({
			...rest(),
			cx: c.motionCx,
			cy: c.motionCy,
			r: c.motionR,
			transform: c.viewportTransform(c.motionCx, c.motionCy) || void 0,
			fill: c.staticFill,
			"fill-opacity": c.staticFillOpacity,
			stroke: c.staticStroke,
			"stroke-width": c.staticStrokeWidth,
			opacity: c.staticOpacity,
			"stroke-dasharray": c.dashArrayAttr,
			class: clsx$1(clsx("lc-circle", c.staticClassName))
		}, void 0, void 0, void 0, 3)}></circle>`);
		$$renderer.push(`<!--]-->`);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Points/Points.svg.svelte
function Points_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Points_base($$renderer, spread_props([{ Circle: Circle_svg }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Text/Text.canvas.svelte
function Text_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...rest } = $$props;
		const c = new TextState(() => rest);
		function getTextStyles(styleOverrides, itemFill, itemStroke, itemFillOpacity, itemStrokeWidth, itemOpacity, itemClass) {
			return styleOverrides ? merge({ styles: { strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth } }, styleOverrides) : {
				styles: {
					fill: itemFill ?? rest.fill,
					fillOpacity: itemFillOpacity ?? c.staticFillOpacity,
					stroke: itemStroke ?? rest.stroke,
					strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth,
					opacity: itemOpacity ?? c.staticOpacity,
					paintOrder: "stroke",
					...rest.fontSize != null ? { fontSize: typeof rest.fontSize === "number" ? `${rest.fontSize}px` : rest.fontSize } : {},
					...(rest.textAnchor ?? "start") !== "start" ? { textAnchor: rest.textAnchor } : {}
				},
				classes: clsx("lc-text", itemClass ?? c.staticClassName),
				style: rest.style
			};
		}
		/** For `viewport`, cancel the chart's `isometric` view about the text's anchor */
		function faceViewer(ctx, x, y) {
			const m = c.viewportMatrix;
			if (!m) return;
			ctx.translate(x, y);
			ctx.transform(m.a, m.b, m.c, m.d, 0, 0);
			ctx.translate(-x, -y);
		}
		function render(ctx, styleOverrides) {
			const textAnchor = rest.textAnchor ?? "start";
			rest.verticalAnchor;
			const lineHeight = rest.lineHeight ?? "1em";
			const dx = rest.dx ?? 0;
			const dy = rest.dy ?? 0;
			const rotate = rest.rotate;
			if (c.dataMode) {
				const baseStyles = getTextStyles(styleOverrides);
				const computedStyles = getComputedStyles(ctx.canvas, baseStyles);
				ctx.font = `${computedStyles.fontSize} ${computedStyles.fontFamily}`;
				ctx.textAlign = textAnchor === "middle" ? "center" : textAnchor === "end" ? "end" : "start";
				for (const item of c.resolvedItems) {
					const text = c.resolveTextValue(item.d);
					const itemStyles = getTextStyles(styleOverrides, resolveColorProp(rest.fill, item.d, c.chartCtx.cScale), resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale), resolveStyleProp(rest.fillOpacity, item.d), resolveStyleProp(rest.strokeWidth, item.d), resolveStyleProp(rest.opacity, item.d), resolveStyleProp(rest.class, item.d));
					ctx.save();
					faceViewer(ctx, item.x + getPixelValue(dx), item.y + getPixelValue(dy));
					if (rotate !== void 0) {
						const radians = degreesToRadians(rotate);
						ctx.translate(item.x, item.y);
						ctx.rotate(radians);
						ctx.translate(-item.x, -item.y);
					}
					renderText(ctx, text, {
						x: item.x + getPixelValue(dx),
						y: item.y + getPixelValue(dy) + c.dataModeStartDy
					}, itemStyles);
					ctx.restore();
				}
			} else {
				const styles = getTextStyles(styleOverrides);
				const effectiveLineHeight = getPixelValue(lineHeight);
				const baseY = getPixelValue(c.motionY) + getPixelValue(dy) + getPixelValue(c.startDy);
				const baseX = getPixelValue(c.motionX) + getPixelValue(dx);
				ctx.save();
				faceViewer(ctx, baseX, getPixelValue(c.motionY) + getPixelValue(dy));
				if (rotate !== void 0) {
					const centerX = getPixelValue(c.motionX);
					const centerY = getPixelValue(c.motionY);
					const radians = degreesToRadians(rotate);
					ctx.translate(centerX, centerY);
					ctx.rotate(radians);
					ctx.translate(-centerX, -centerY);
				}
				const computedStyles = getComputedStyles(ctx.canvas, styles);
				ctx.font = `${computedStyles.fontSize} ${computedStyles.fontFamily}`;
				ctx.textAlign = textAnchor === "middle" ? "center" : textAnchor === "end" ? "end" : "start";
				if (rest.segments) {
					let xOffset = baseX;
					for (const segment of rest.segments) {
						const segStyles = getTextStyles(styleOverrides, void 0, void 0, void 0, void 0, void 0, segment.class);
						const text = String(segment.value);
						const segComputedStyles = getComputedStyles(ctx.canvas, segStyles);
						ctx.font = `${segComputedStyles.fontWeight || ""} ${segComputedStyles.fontSize || "10px"} ${segComputedStyles.fontFamily || "sans-serif"}`.trim();
						renderText(ctx, text, {
							x: xOffset,
							y: baseY
						}, segStyles);
						xOffset += ctx.measureText(text).width;
					}
				} else for (let index = 0; index < c.wordsByLines.length; index++) renderText(ctx, c.wordsByLines[index].words.join(" "), {
					x: baseX,
					y: baseY + index * effectiveLineHeight
				}, styles);
				ctx.restore();
			}
		}
		const fillKey = createKey(() => rest.fill);
		const strokeKey = createKey(() => rest.stroke);
		c.chartCtx.registerComponent({
			name: "Text",
			kind: "mark",
			markInfo: () => textMarkInfo(rest, c.dataMode),
			canvasRender: {
				render,
				deps: () => [
					c.dataMode,
					c.dataMode ? c.resolvedItems : null,
					rest.value,
					rest.segments,
					c.motionX,
					c.motionY,
					fillKey.current,
					strokeKey.current,
					rest.strokeWidth,
					rest.opacity,
					rest.class,
					c.truncateConfig,
					rest.rotate,
					c.viewportMatrix,
					rest.fontSize,
					rest.lineHeight,
					rest.textAnchor,
					rest.verticalAnchor
				]
			}
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Circle/Circle.canvas.svelte
function Circle_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...rest } = $$props;
		const c = new CircleState(() => rest);
		function getStyleOptions(styleOverrides, itemFill, itemStroke, itemFillOpacity, itemStrokeWidth, itemOpacity, itemClass) {
			return styleOverrides ? merge({ styles: { strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth } }, styleOverrides) : {
				styles: {
					fill: itemFill ?? rest.fill,
					fillOpacity: itemFillOpacity ?? c.staticFillOpacity,
					stroke: itemStroke ?? rest.stroke,
					strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth,
					opacity: itemOpacity ?? c.staticOpacity
				},
				classes: clsx("lc-circle", itemClass ?? c.staticClassName),
				style: [rest.style, c.dashArrayAttr ? `stroke-dasharray: ${c.dashArrayAttr}` : void 0].filter(Boolean).join("; ") || void 0
			};
		}
		function render(ctx, styleOverrides) {
			if (c.dataMode) for (const item of c.resolvedItems) {
				const styleOpts = getStyleOptions(styleOverrides, resolveColorProp(rest.fill, item.d, c.chartCtx.cScale), resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale), resolveStyleProp(rest.fillOpacity, item.d), resolveStyleProp(rest.strokeWidth, item.d), resolveStyleProp(rest.opacity, item.d), resolveStyleProp(rest.class, item.d));
				const m = c.viewportMatrix;
				if (m) {
					ctx.save();
					ctx.translate(item.cx, item.cy);
					ctx.transform(m.a, m.b, m.c, m.d, 0, 0);
					ctx.translate(-item.cx, -item.cy);
					renderCircle(ctx, item, styleOpts);
					ctx.restore();
				} else renderCircle(ctx, item, styleOpts);
			}
			else {
				const styleOpts = getStyleOptions(styleOverrides);
				const pixel = {
					cx: c.motionCx,
					cy: c.motionCy,
					r: c.motionR
				};
				const m = c.viewportMatrix;
				if (m) {
					ctx.save();
					ctx.translate(pixel.cx, pixel.cy);
					ctx.transform(m.a, m.b, m.c, m.d, 0, 0);
					ctx.translate(-pixel.cx, -pixel.cy);
					renderCircle(ctx, pixel, styleOpts);
					ctx.restore();
				} else renderCircle(ctx, pixel, styleOpts);
			}
		}
		const fillKey = createKey(() => rest.fill);
		const strokeKey = createKey(() => rest.stroke);
		c.chartCtx.registerComponent({
			name: "Circle",
			kind: "mark",
			markInfo: () => circleMarkInfo(rest, c.dataMode),
			canvasRender: {
				render,
				events: {
					click: rest.onclick,
					pointerdown: rest.onpointerdown,
					pointerenter: rest.onpointerenter,
					pointermove: rest.onpointermove,
					pointerleave: rest.onpointerleave
				},
				deps: () => [
					c.viewportMatrix,
					c.dataMode,
					c.dataMode ? c.resolvedItems : null,
					c.motionCx,
					c.motionCy,
					c.motionR,
					fillKey.current,
					rest.fillOpacity,
					strokeKey.current,
					rest.strokeWidth,
					rest.opacity,
					rest.class,
					rest.style,
					c.dashArrayAttr
				]
			}
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Points/Points.canvas.svelte
function Points_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Points_base($$renderer, spread_props([{ Circle: Circle_canvas }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Text/Text.html.svelte
function Text_html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...rest } = $$props;
		const c = new TextState(() => rest);
		/** For `viewport`, cancels the `isometric` view, between `translate` and `rotate` so it acts about the anchor */
		const cancelView = derived(() => c.viewportMatrix ? matrixToString(c.viewportMatrix) : "");
		c.chartCtx.registerComponent({
			name: "Text",
			kind: "mark",
			markInfo: () => textMarkInfo(rest, c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const text = c.resolveTextValue(item.d);
				const resolvedFill = resolveColorProp(rest.fill, item.d, c.chartCtx.cScale);
				const resolvedFillOpacity = resolveStyleProp(rest.fillOpacity, item.d);
				const resolvedOpacity = resolveStyleProp(rest.opacity, item.d);
				const resolvedClass = resolveStyleProp(rest.class, item.d);
				const textAnchor = rest.textAnchor ?? "start";
				const verticalAnchor = rest.verticalAnchor ?? "end";
				const translateX = textAnchor === "middle" ? "-50%" : textAnchor === "end" ? "-100%" : "0%";
				const translateY = verticalAnchor === "middle" ? "-50%" : verticalAnchor === "end" ? "-100%" : "0%";
				$$renderer.push(`<div${attr_class(clsx$1(["lc-text", resolvedClass]))}${attr_style("", {
					position: "absolute",
					left: `${stringify(getPixelValue(rest.dx ?? 0) + item.x)}px`,
					top: `${stringify(getPixelValue(rest.dy ?? 0) + item.y)}px`,
					transform: `translate(${translateX}, ${translateY}) ${stringify(cancelView())} rotate(${stringify(rest.rotate ?? 0)}deg)`,
					"transform-origin": `${verticalAnchor === "middle" ? "center" : verticalAnchor === "end" ? "bottom" : "top"} ${textAnchor === "middle" ? "center" : textAnchor === "end" ? "right" : "left"}`,
					"white-space": "pre-wrap",
					"line-height": rest.lineHeight ?? "1em",
					"font-size": typeof rest.fontSize === "number" ? `${rest.fontSize}px` : rest.fontSize,
					color: resolvedFill,
					opacity: resolvedOpacity ?? resolvedFillOpacity
				})}>${escape_html(text)}</div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push("<!--[-1-->");
			const textAnchor = rest.textAnchor ?? "start";
			const verticalAnchor = rest.verticalAnchor ?? "end";
			const translateX = textAnchor === "middle" ? "-50%" : textAnchor === "end" ? "-100%" : "0%";
			const translateY = verticalAnchor === "middle" ? "-50%" : verticalAnchor === "end" ? "-100%" : "0%";
			$$renderer.push(`<div${attr_class(clsx$1(["lc-text", c.staticClassName]))}${attr_style("", {
				position: "absolute",
				left: `${stringify((typeof rest.dx === "number" ? rest.dx : 0) + (typeof c.motionX === "number" ? c.motionX : 0))}px`,
				top: `${stringify((typeof rest.dy === "number" ? rest.dy : 0) + (typeof c.motionY === "number" ? c.motionY : 0))}px`,
				transform: `translate(${translateX}, ${translateY}) ${stringify(cancelView())} rotate(${stringify(rest.rotate ?? 0)}deg)`,
				"transform-origin": `${verticalAnchor === "middle" ? "center" : verticalAnchor === "end" ? "bottom" : "top"} ${textAnchor === "middle" ? "center" : textAnchor === "end" ? "right" : "left"}`,
				"white-space": "pre-wrap",
				"line-height": rest.lineHeight ?? "1em",
				"font-size": typeof rest.fontSize === "number" ? `${rest.fontSize}px` : rest.fontSize,
				color: c.staticFill,
				opacity: c.staticOpacity ?? c.staticFillOpacity
			})}>`);
			if (rest.segments) {
				$$renderer.push(`<!--[0--><!--[-->`);
				const each_array_1 = ensure_array_like(rest.segments);
				for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
					let segment = each_array_1[$$index_1];
					$$renderer.push(`<span${attr_class(clsx$1(segment.class))}>${escape_html(segment.value)}</span>`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push(`<!--[-1-->${escape_html(c.textValue)}`);
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Circle/Circle.html.svelte
function Circle_html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children, $$slots, $$events, ...props } = $$props;
		const c = new CircleState(() => props);
		derived(() => props.z);
		derived(() => props.viewport);
		const rest = derived(() => exclude_from_object(props, ["z", "viewport"]));
		/** For `viewport`, cancels the chart's `isometric` view about each circle's centre */
		const cancelView = derived(() => c.viewportMatrix ? matrixToString(c.viewportMatrix) : "");
		const staticBorderWidth = derived(() => typeof rest().strokeWidth === "number" ? `${rest().strokeWidth}px` : typeof rest().stroke === "string" ? "1px" : void 0);
		c.chartCtx.registerComponent({
			name: "Circle",
			kind: "mark",
			markInfo: () => circleMarkInfo(rest(), c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const resolvedFill = resolveColorProp(rest().fill, item.d, c.chartCtx.cScale);
				const resolvedStroke = resolveColorProp(rest().stroke, item.d, c.chartCtx.cScale);
				const resolvedStrokeWidth = resolveStyleProp(rest().strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest().opacity, item.d);
				const resolvedClass = resolveStyleProp(rest().class, item.d);
				const resolvedBorderWidth = resolvedStrokeWidth != null ? `${resolvedStrokeWidth}px` : resolvedStroke != null ? "1px" : void 0;
				$$renderer.push(`<div${attributes({
					...rest(),
					class: clsx$1(clsx("lc-circle", resolvedClass))
				}, void 0, void 0, {
					position: "absolute",
					left: `${stringify(item.cx)}px`,
					top: `${stringify(item.cy)}px`,
					width: `${stringify(item.r * 2)}px`,
					height: `${stringify(item.r * 2)}px`,
					"border-radius": "50%",
					background: resolvedFill,
					"background-origin": "border-box",
					opacity: resolvedOpacity,
					"border-width": resolvedBorderWidth,
					"border-color": resolvedStroke,
					"border-style": c.dashArrayResolved ? "dashed" : "solid",
					transform: `translate(-50%, -50%) ${stringify(cancelView())}`
				})}></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><div${attributes({
				...rest(),
				class: clsx$1(clsx("lc-circle", c.staticClassName))
			}, void 0, void 0, {
				position: "absolute",
				left: `${stringify(c.motionCx)}px`,
				top: `${stringify(c.motionCy)}px`,
				width: `${stringify(c.motionR * 2)}px`,
				height: `${stringify(c.motionR * 2)}px`,
				"border-radius": "50%",
				background: c.staticFill,
				"background-origin": "border-box",
				opacity: c.staticOpacity,
				"border-width": staticBorderWidth(),
				"border-color": c.staticStroke,
				"border-style": c.dashArrayResolved ? "dashed" : "solid",
				transform: `translate(-50%, -50%) ${stringify(cancelView())}`
			})}>`);
			children?.($$renderer);
			$$renderer.push(`<!----></div>`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Points/Points.html.svelte
function Points_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Points_base($$renderer, spread_props([{ Circle: Circle_html }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/types.js
/**
* Useful to workaround Svelte 3/4 markup type issues
* TODO: Remove usage after migrating to Svelte 5
*/
function asAny(x) {
	return x;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Points/Points.svelte
var Points_exports = /* @__PURE__ */ __exportAll({ default: () => Points });
function Points($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Points_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Points_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Points_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Spline/Spline.shared.svelte.js
var SplineState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	ctx = getChartContext();
	#layerIsometric = getLayerIsometric();
	#lift = derived(
		/** The chart's `isometricLift` when the points have heights, else `null` */
		() => {
			if (this.ctx.radial || !this.#layerIsometric()) return null;
			if (this.#props().z == null && this.ctx.props.z == null) return null;
			return this.ctx.isometricLift;
		}
	);
	get lift() {
		return this.#lift();
	}
	set lift($$value) {
		return this.#lift($$value);
	}
	height(d) {
		return this.ctx.heightOf(d, this.#props().z)[1];
	}
	markData = getMarkData();
	geo = getGeoContext();
	#tweenState;
	/** One tween per path this mark draws — see `#segmentTargets` for what identifies each */
	#segmentTweens = null;
	constructor(getProps) {
		this.#getProps = getProps;
		const initial = getProps();
		this.ctx.registerComponent({
			name: "Spline",
			kind: "mark",
			markInfo: () => {
				const p = this.#props();
				return {
					data: p.data,
					x: p.x,
					y: p.y,
					seriesKey: p.seriesKey,
					color: typeof p.stroke === "string" ? p.stroke : void 0
				};
			}
		});
		const tween = extractTweenConfig(this.#props().motion);
		this.#tweenState = createMotion(this.#defaultPathData(), () => this.d, tween ? {
			type: "tween",
			interpolate: interpolatePath,
			...tween.options
		} : void 0, { instant: liftChanged(() => this.lift) });
		this.#segmentTweens = createPathMotionMap(initial.motion, interpolatePath);
		if (this.#segmentTweens) this.#segmentTweens;
	}
	#getScaleValue(data, scale, accessorFn) {
		let value = accessorFn(data);
		if (Array.isArray(value)) value = max(value);
		if (scale.domain().length) return scale(value);
		return value;
	}
	#series = derived(() => this.ctx.series.series.find((s) => s.key === this.#props().seriesKey));
	get series() {
		return this.#series();
	}
	set series($$value) {
		return this.#series($$value);
	}
	#seriesAccessor = derived(() => this.ctx.series.valueAccessor(this.#props().seriesKey));
	get seriesAccessor() {
		return this.#seriesAccessor();
	}
	set seriesAccessor($$value) {
		return this.#seriesAccessor($$value);
	}
	#xAccessor = derived(() => accessor(this.#props().x ?? (this.ctx.valueAxis === "x" ? this.seriesAccessor : void 0) ?? this.ctx.x));
	get xAccessor() {
		return this.#xAccessor();
	}
	set xAccessor($$value) {
		return this.#xAccessor($$value);
	}
	#stackAccessors = derived(() => this.ctx.stackAccessorsFor({
		seriesKey: this.#props().seriesKey,
		ownData: this.#props().data != null
	}));
	get stackAccessors() {
		return this.#stackAccessors();
	}
	set stackAccessors($$value) {
		return this.#stackAccessors($$value);
	}
	#yAccessor = derived(() => {
		const props = this.#props();
		if (props.y) return accessor(props.y);
		if (this.ctx.valueAxis === "y") {
			if (this.stackAccessors) return this.stackAccessors.y1;
			if (this.seriesAccessor) return accessor(this.seriesAccessor);
		}
		return accessor(this.ctx.y);
	});
	get yAccessor() {
		return this.#yAccessor();
	}
	set yAccessor($$value) {
		return this.#yAccessor($$value);
	}
	#resolvedData = derived(() => this.markData(this.#props().data, this.series?.data));
	get resolvedData() {
		return this.#resolvedData();
	}
	set resolvedData($$value) {
		return this.#resolvedData($$value);
	}
	#gAccessor = derived(() => {
		const props = this.#props();
		const g = props.g ?? this.ctx.props.g;
		if (g != null) return accessor(g);
		const first = this.resolvedData?.[0];
		const implied = colorPropGroupKey(props.stroke, first) ?? colorPropGroupKey(props.fill, first);
		if (implied != null) return accessor(implied);
		if (props.data != null || this.series?.data != null) return null;
		return first != null && this.ctx.cKey(first) != null ? this.ctx.cKey : null;
	});
	get gAccessor() {
		return this.#gAccessor();
	}
	set gAccessor($$value) {
		return this.#gAccessor($$value);
	}
	#lines = derived(() => {
		if (!this.gAccessor) return [this.resolvedData];
		return Array.from(group(this.resolvedData, this.gAccessor).values()).filter((lineData) => this.#isShown(lineData[0]));
	});
	get lines() {
		return this.#lines();
	}
	set lines($$value) {
		return this.#lines($$value);
	}
	#xOffset = derived(() => isScaleBand(this.ctx.xScale) ? this.ctx.xScale.bandwidth() / 2 : 0);
	get xOffset() {
		return this.#xOffset();
	}
	set xOffset($$value) {
		return this.#xOffset($$value);
	}
	#yOffset = derived(() => isScaleBand(this.ctx.yScale) ? this.ctx.yScale.bandwidth() / 2 : 0);
	get yOffset() {
		return this.#yOffset();
	}
	set yOffset($$value) {
		return this.#yOffset($$value);
	}
	#buildPath(resolvedData) {
		const props = this.#props();
		const path = this.ctx.radial ? lineRadial_default().angle((d) => this.#getScaleValue(d, this.ctx.xScale, this.xAccessor) + 0).radius((d) => this.#getScaleValue(d, this.ctx.yScale, this.yAccessor) + this.yOffset) : line().x((d) => this.#getScaleValue(d, this.ctx.xScale, this.xAccessor) + this.xOffset).y((d) => this.#getScaleValue(d, this.ctx.yScale, this.yAccessor) + this.yOffset);
		const lift = this.lift;
		if (lift && !this.ctx.radial) path.x((d) => this.#getScaleValue(d, this.ctx.xScale, this.xAccessor) + this.xOffset + lift.x * this.height(d)).y((d) => this.#getScaleValue(d, this.ctx.yScale, this.yAccessor) + this.yOffset + lift.y * this.height(d));
		path.defined(props.defined ?? ((d) => this.xAccessor(d) != null && this.yAccessor(d) != null));
		if (props.curve) path.curve(props.curve);
		return path(resolvedData) ?? "";
	}
	#hasAnyStyleFn = derived(() => {
		const p = this.#props();
		return typeof p.stroke === "function" || typeof p.fill === "function" || typeof p.opacity === "function" || typeof p.class === "function";
	});
	get hasAnyStyleFn() {
		return this.#hasAnyStyleFn();
	}
	set hasAnyStyleFn($$value) {
		return this.#hasAnyStyleFn($$value);
	}
	#d = derived(() => {
		const props = this.#props();
		if ((this.hasAnyStyleFn || this.gAccessor) && !this.geo.projection) return "";
		const resolvedData = this.resolvedData;
		if (this.geo.projection) {
			const lineString = {
				type: "LineString",
				coordinates: resolvedData.filter((d) => {
					if (props.defined) return props.defined(d, 0, resolvedData);
					return this.xAccessor(d) != null && this.yAccessor(d) != null;
				}).map((d) => [this.xAccessor(d), this.yAccessor(d)])
			};
			return index(this.geo.projection)(lineString) ?? "";
		}
		return this.#buildPath(resolvedData);
	});
	get d() {
		return this.#d();
	}
	set d($$value) {
		return this.#d($$value);
	}
	#segmentTargets = derived(() => {
		if (!this.hasAnyStyleFn && !this.gAccessor) return null;
		const props = this.#props();
		if (this.geo.projection) return null;
		const out = [];
		for (const lineData of this.lines) {
			const lineOpacity = this.#lineOpacity(lineData);
			if (this.hasAnyStyleFn) {
				const groups = groupConsecutive(lineData, (d, i, arr) => {
					const s = resolveColorProp(props.stroke, d, this.ctx.cScale, i, arr);
					const f = resolveColorProp(props.fill, d, this.ctx.cScale, i, arr);
					const o = resolveStyleProp(props.opacity, d, i, arr);
					const c = resolveStyleProp(props.class, d, i, arr);
					return {
						key: `${s}\0${f}\0${o}\0${c}`,
						style: {
							stroke: s,
							fill: f,
							opacity: o,
							class: c
						}
					};
				});
				const lineStroke = this.#colorFromC(lineData[0]) ?? this.series?.color;
				const lineKey = this.gAccessor ? this.gAccessor(lineData[0]) : "";
				const seen = /* @__PURE__ */ new Map();
				groups.forEach((group, index) => {
					const ordinal = seen.get(group.key) ?? 0;
					seen.set(group.key, ordinal + 1);
					out.push({
						...group.style,
						stroke: group.style.stroke ?? lineStroke,
						opacity: group.style.opacity ?? lineOpacity,
						d: this.#buildPath(group.data),
						data: group.data,
						key: `${lineKey}\0${group.key}\0${ordinal}`,
						lineKey,
						lineStart: index === 0,
						lineEnd: index === groups.length - 1
					});
				});
			} else out.push({
				stroke: resolveColorProp(props.stroke, lineData[0], this.ctx.cScale) ?? this.#colorFromC(lineData[0]) ?? this.series?.color,
				fill: resolveColorProp(props.fill, lineData[0], this.ctx.cScale),
				opacity: resolveStyleProp(props.opacity, lineData[0]) ?? lineOpacity,
				class: resolveStyleProp(props.class, lineData[0]),
				d: this.#buildPath(lineData),
				data: lineData,
				key: this.gAccessor ? this.gAccessor(lineData[0]) : void 0,
				lineStart: true,
				lineEnd: true
			});
		}
		return out;
	});
	#segments = derived(
		/** `#segmentTargets` with each path swapped for its in-flight tween */
		() => {
			const targets = this.#segmentTargets();
			const tweens = this.#segmentTweens;
			if (!targets || !tweens) return targets;
			return targets.map((seg) => seg.key === void 0 ? seg : {
				...seg,
				d: tweens.get(seg.key) ?? seg.d
			});
		}
	);
	get segments() {
		return this.#segments();
	}
	set segments($$value) {
		return this.#segments($$value);
	}
	#colorFromC(d) {
		return d != null && this.ctx.cKey(d) != null ? this.ctx.cGet(d) : void 0;
	}
	/**
	* Fade for one line when the legend names `c` categories, or `undefined` when it names series.
	*
	* `seriesOpacity` can't tell these apart — a single series draws every line here, so the whole
	* mark would fade as one.  Read from the line's first point, the way its `stroke` is.
	*/
	#lineOpacity(lineData) {
		const key = this.#groupKey(lineData[0]);
		if (key == null) return void 0;
		return this.ctx.series.isHighlighted(key, true) ? 1 : .1;
	}
	/**
	* What the legend calls this line, or `null` when nothing names it.
	*
	* The chart's `c` first, since that is the chart's own channel.  Otherwise the mark's own
	* grouping — `stroke="fruit"` splits the lines, and where a series is declared per fruit the
	* legend is already listing exactly those names, so hovering one should single that line out.
	* A `g` the legend knows nothing about stays anonymous rather than reacting to unrelated keys.
	*/
	#groupKey(d) {
		const category = this.ctx.cKey(d);
		if (category != null) return category;
		if (!this.gAccessor || d == null) return null;
		const key = this.gAccessor(d);
		return this.#namesSeries(key) ? key : null;
	}
	#namesSeries(key) {
		return key != null && this.ctx.series.series.some((s) => s.key === key);
	}
	/** Whether a line's group is currently shown, for groups the legend names */
	#isShown(d) {
		if (d == null || !this.gAccessor) return true;
		const key = this.gAccessor(d);
		if (!this.#namesSeries(key)) return true;
		return this.ctx.series.visibleSeries.some((s) => s.key === key);
	}
	/** The path flattened to the baseline — what a line tweens out of when it first appears */
	#defaultPathData(data) {
		const props = this.#props();
		if (!extractTweenConfig(props.motion)) return "";
		if (this.ctx.config.x) {
			const resolvedData = data ?? this.resolvedData;
			const baseline = Math.min(this.ctx.yScale(0) ?? this.ctx.yRange[0], this.ctx.yRange[0]);
			const path = this.ctx.radial ? lineRadial_default().angle((d) => this.#getScaleValue(d, this.ctx.xScale, this.xAccessor) + 0).radius(() => baseline) : line().x((d) => this.#getScaleValue(d, this.ctx.xScale, this.xAccessor) + this.xOffset).y(() => baseline);
			path.defined(props.defined ?? ((d) => this.xAccessor(d) != null && this.yAccessor(d) != null));
			if (props.curve) path.curve(props.curve);
			return path(resolvedData) ?? "";
		}
		return "";
	}
	/**
	* The segment collapsed onto its own first point — what a run tweens out of when it appears in
	* a line that is already on screen.
	*
	* Consecutive runs share their boundary point, so a run's first point is the last point of the
	* run before it: a dashed bridge that appears mid-line grows out along the line, rather than
	* rising from the baseline the way a line drawn for the first time does.
	*/
	#collapsedPathData(data) {
		const props = this.#props();
		if (!extractTweenConfig(props.motion) || data[0] == null) return "";
		const x = this.#getScaleValue(data[0], this.ctx.xScale, this.xAccessor);
		const y = this.#getScaleValue(data[0], this.ctx.yScale, this.yAccessor);
		if (!Number.isFinite(x) || !Number.isFinite(y)) return "";
		const path = this.ctx.radial ? lineRadial_default().angle(() => x).radius(() => y + this.yOffset) : line().x(() => x + this.xOffset).y(() => y + this.yOffset);
		path.defined(props.defined ?? ((d) => this.xAccessor(d) != null && this.yAccessor(d) != null));
		if (props.curve) path.curve(props.curve);
		return path(data) ?? "";
	}
	#resolvedStroke = derived(() => resolveColorProp(this.#props().stroke, this.lines[0]?.[0], this.ctx.cScale) ?? this.#colorFromC(this.lines[0]?.[0]) ?? this.series?.color);
	get resolvedStroke() {
		return this.#resolvedStroke();
	}
	set resolvedStroke($$value) {
		return this.#resolvedStroke($$value);
	}
	#resolvedFill = derived(() => resolveColorProp(this.#props().fill, this.lines[0]?.[0], this.ctx.cScale));
	get resolvedFill() {
		return this.#resolvedFill();
	}
	set resolvedFill($$value) {
		return this.#resolvedFill($$value);
	}
	#resolvedClass = derived(() => resolveStyleProp(this.#props().class, this.lines[0]?.[0]));
	get resolvedClass() {
		return this.#resolvedClass();
	}
	set resolvedClass($$value) {
		return this.#resolvedClass($$value);
	}
	#isTweened = derived(() => extractTweenConfig(this.#props().motion) != null);
	get isTweened() {
		return this.#isTweened();
	}
	set isTweened($$value) {
		return this.#isTweened($$value);
	}
	get tweenedPath() {
		return this.#tweenState.current;
	}
	#seriesOpacity = derived(() => {
		if (this.series?.key == null || this.ctx.series.visibleSeries.length <= 1 || this.ctx.series.isHighlighted(this.series.key, true)) return 1;
		return .1;
	});
	get seriesOpacity() {
		return this.#seriesOpacity();
	}
	set seriesOpacity($$value) {
		return this.#seriesOpacity($$value);
	}
};
function groupConsecutive(data, keyFn) {
	if (data.length < 2) return [];
	const groups = [];
	let current = keyFn(data[0], 0, data);
	let startIdx = 0;
	for (let i = 1; i < data.length; i++) {
		const next = keyFn(data[i], i, data);
		if (next.key !== current.key) {
			groups.push({
				key: current.key,
				style: current.style,
				data: data.slice(startIdx, i + 1)
			});
			startIdx = i;
			current = next;
		}
	}
	if (data.length - startIdx >= 2) groups.push({
		key: current.key,
		style: current.style,
		data: data.slice(startIdx)
	});
	return groups;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Spline/Spline.base.svelte
function Spline_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Path, data, x, y, z, g, seriesKey, defined, curve, stroke, fill, opacity, class: className, motion, marker, markerStart, markerMid, markerEnd, startContent, endContent, $$slots, $$events, ...restProps } = $$props;
		const c = new SplineState(() => ({
			data,
			x,
			y,
			z,
			g,
			seriesKey,
			defined,
			curve,
			stroke,
			fill,
			opacity,
			class: className,
			motion
		}));
		if (c.segments) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.segments);
			for (let i = 0, $$length = each_array.length; i < $$length; i++) {
				let seg = each_array[i];
				if (Path) {
					$$renderer.push("<!--[-->");
					Path($$renderer, spread_props([
						{
							pathData: seg.d,
							stroke: seg.stroke,
							fill: seg.fill,
							opacity: seg.opacity ?? (c.seriesOpacity === 1 ? void 0 : c.seriesOpacity),
							class: seg.class,
							markerMid: markerMid ?? marker,
							markerStart: seg.lineStart ? markerStart ?? marker : markerMid ?? marker,
							markerEnd: seg.lineEnd ? markerEnd ?? marker : void 0,
							startContent: seg.lineStart ? startContent : void 0,
							endContent: seg.lineEnd ? endContent : void 0
						},
						c.series?.props,
						restProps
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
						pathData: c.isTweened ? c.tweenedPath : c.d,
						stroke: c.resolvedStroke,
						fill: c.resolvedFill,
						opacity: (typeof opacity === "number" ? opacity : void 0) ?? (c.seriesOpacity === 1 ? void 0 : c.seriesOpacity),
						class: c.resolvedClass,
						marker,
						markerStart,
						markerMid,
						markerEnd,
						startContent,
						endContent
					},
					c.series?.props,
					restProps
				]));
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Spline/Spline.svg.svelte
function Spline_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Spline_base($$renderer, spread_props([{ Path: Path_svg }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Spline/Spline.canvas.svelte
function Spline_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Spline_base($$renderer, spread_props([{ Path: Path_canvas }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Spline/Spline.svelte
var Spline_exports = /* @__PURE__ */ __exportAll({ default: () => Spline });
function Spline($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Spline_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Spline_canvas($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ClipPath/ClipPath.shared.svelte.js
var ClipPathState = class {
	#getProps = () => ({});
	chartCtx = getChartContext();
	#outerRect = derived(() => `M0,0 H${this.chartCtx.width} V${this.chartCtx.height} H0 Z`);
	get outerRect() {
		return this.#outerRect();
	}
	set outerRect($$value) {
		return this.#outerRect($$value);
	}
	#effectivePath = derived(() => {
		const props = this.#getProps();
		return props.invert && props.path ? `${this.outerRect} ${props.path}` : props.path;
	});
	get effectivePath() {
		return this.#effectivePath();
	}
	set effectivePath($$value) {
		return this.#effectivePath($$value);
	}
	constructor(getProps) {
		this.#getProps = getProps;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ClipPath/ClipPath.svg.svelte
function ClipPath_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId("clipPath-", uid), useId, disabled = false, children, clip, $$slots, $$events, ...rest } = $$props;
		const c = new ClipPathState(() => ({
			id,
			useId,
			disabled,
			children,
			clip,
			...rest
		}));
		const url = derived(() => `url(#${id})`);
		$$renderer.push(`<defs><clipPath${attributes({
			id,
			...rest
		}, void 0, void 0, void 0, 3)}>`);
		if (clip) {
			$$renderer.push("<!--[0-->");
			clip($$renderer, { id });
			$$renderer.push(`<!---->`);
		} else if (c.effectivePath) $$renderer.push(`<!--[1--><path${attr("d", c.effectivePath)}${attr("clip-rule", rest.invert ? "evenodd" : void 0)}></path>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
		if (useId) $$renderer.push(`<!--[0--><use${attr("href", `#${stringify(useId)}`)}></use>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></clipPath></defs>`);
		if (children) {
			$$renderer.push("<!--[0-->");
			if (disabled) {
				$$renderer.push("<!--[0-->");
				children($$renderer, {
					id,
					url: url(),
					useId
				});
				$$renderer.push(`<!---->`);
			} else {
				$$renderer.push(`<!--[-1--><g class="lc-clip-path-g"${attr_style("", { "clip-path": url() })}>`);
				children($$renderer, {
					id,
					url: url(),
					useId
				});
				$$renderer.push(`<!----></g>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ClipPath/ClipPath.canvas.svelte
function ClipPath_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId("clipPath-", uid), useId, disabled = false, invert = false, children, $$slots, $$events, ...rest } = $$props;
		const c = new ClipPathState(() => ({
			id,
			useId,
			disabled,
			invert,
			children,
			...rest
		}));
		const url = derived(() => `url(#${id})`);
		const canvasPath = derived(() => c.effectivePath ? new Path2D(c.effectivePath) : void 0);
		c.chartCtx.registerComponent({
			name: "ClipPath",
			kind: "group",
			canvasRender: {
				render: (ctx) => {
					if (!disabled && canvasPath()) ctx.clip(canvasPath(), invert ? "evenodd" : "nonzero");
				},
				deps: () => [
					disabled,
					canvasPath(),
					invert
				]
			}
		});
		if (children) {
			$$renderer.push("<!--[0-->");
			children($$renderer, {
				id,
				url: url(),
				useId
			});
			$$renderer.push(`<!---->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Line/Line.shared.svelte.js
var defaultKey = (_, i) => i;
function lineMarkInfo(props, dataMode) {
	if (!dataMode) return {};
	return {
		data: props.data,
		x: typeof props.x1 === "string" ? props.x1 : typeof props.x2 === "string" ? props.x2 : void 0,
		y: typeof props.y1 === "string" ? props.y1 : typeof props.y2 === "string" ? props.y2 : void 0,
		color: typeof props.stroke === "string" ? props.stroke : typeof props.fill === "string" ? props.fill : void 0
	};
}
/**
* Reactive state shared by every per-layer Line variant.
*/
var LineState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	chartCtx = getChartContext();
	markData = getMarkData();
	geo = getGeoContext();
	#dataMode = derived(() => hasAnyDataProp(this.#props().x1, this.#props().y1, this.#props().x2, this.#props().y2));
	get dataMode() {
		return this.#dataMode();
	}
	set dataMode($$value) {
		return this.#dataMode($$value);
	}
	#resolvedData = derived(() => this.dataMode ? this.markData(this.#props().data) : []);
	#resolvedItems = derived(() => {
		if (!this.dataMode) return [];
		const keyFn = this.#props().key ?? defaultKey;
		return this.#resolvedData().map((d, i) => {
			const key = keyFn(d, i);
			const resolved = this.#resolveLine(d);
			const animated = this.#dataMotionMap?.get(key);
			return {
				d,
				key,
				x1: animated?.x1 ?? resolved.x1,
				y1: animated?.y1 ?? resolved.y1,
				x2: animated?.x2 ?? resolved.x2,
				y2: animated?.y2 ?? resolved.y2
			};
		});
	});
	get resolvedItems() {
		return this.#resolvedItems();
	}
	set resolvedItems($$value) {
		return this.#resolvedItems($$value);
	}
	#layerIsometric = getLayerIsometric();
	#lift = derived(() => {
		if (this.#props().z1 == null && this.#props().z2 == null) return null;
		if (!this.#layerIsometric()) return null;
		return this.chartCtx.isometricLift;
	});
	/** An end's height off the floor, in pixels */
	#height(z, d) {
		if (z == null) return 0;
		if (!this.dataMode) return typeof z === "number" ? z : 0;
		return resolveDataProp(z, d, this.chartCtx.zScale, 0);
	}
	#resolveLine(d) {
		const flat = this.#resolveFlatLine(d);
		const lift = this.#lift();
		if (!lift) return flat;
		const h1 = this.#height(this.#props().z1, d);
		const h2 = this.#height(this.#props().z2, d);
		return {
			x1: flat.x1 + lift.x * h1,
			y1: flat.y1 + lift.y * h1,
			x2: flat.x2 + lift.x * h2,
			y2: flat.y2 + lift.y * h2
		};
	}
	#resolveFlatLine(d) {
		const props = this.#props();
		if (this.geo.projection) {
			const [projX1, projY1] = resolveGeoDataPair(props.x1, props.y1, d, this.geo.projection);
			const [projX2, projY2] = resolveGeoDataPair(props.x2, props.y2, d, this.geo.projection);
			return {
				x1: projX1,
				y1: projY1,
				x2: projX2,
				y2: projY2
			};
		}
		return {
			x1: resolveDataProp(props.x1, d, this.chartCtx.xScale, 0),
			y1: resolveDataProp(props.y1, d, this.chartCtx.yScale, 0),
			x2: resolveDataProp(props.x2, d, this.chartCtx.xScale, 0),
			y2: resolveDataProp(props.y2, d, this.chartCtx.yScale, 0)
		};
	}
	#dashArrayResolved = derived(() => parseDashArray(this.#props().dashArray));
	get dashArrayResolved() {
		return this.#dashArrayResolved();
	}
	set dashArrayResolved($$value) {
		return this.#dashArrayResolved($$value);
	}
	#dashArrayAttr = derived(() => this.dashArrayResolved ? this.dashArrayResolved.join(" ") : void 0);
	get dashArrayAttr() {
		return this.#dashArrayAttr();
	}
	set dashArrayAttr($$value) {
		return this.#dashArrayAttr($$value);
	}
	#dataMotionMap = null;
	#motionX1;
	#motionY1;
	#motionX2;
	#motionY2;
	get motionX1() {
		return this.#motionX1.current + (this.#lift()?.x ?? 0) * this.#height(this.#props().z1);
	}
	get motionY1() {
		return this.#motionY1.current + (this.#lift()?.y ?? 0) * this.#height(this.#props().z1);
	}
	get motionX2() {
		return this.#motionX2.current + (this.#lift()?.x ?? 0) * this.#height(this.#props().z2);
	}
	get motionY2() {
		return this.#motionY2.current + (this.#lift()?.y ?? 0) * this.#height(this.#props().z2);
	}
	#staticFill = derived(() => typeof this.#props().fill === "string" ? this.#props().fill : void 0);
	get staticFill() {
		return this.#staticFill();
	}
	set staticFill($$value) {
		return this.#staticFill($$value);
	}
	#staticFillOpacity = derived(() => typeof this.#props().fillOpacity === "number" ? this.#props().fillOpacity : void 0);
	get staticFillOpacity() {
		return this.#staticFillOpacity();
	}
	set staticFillOpacity($$value) {
		return this.#staticFillOpacity($$value);
	}
	#staticStroke = derived(() => typeof this.#props().stroke === "string" ? this.#props().stroke : void 0);
	get staticStroke() {
		return this.#staticStroke();
	}
	set staticStroke($$value) {
		return this.#staticStroke($$value);
	}
	#staticStrokeWidth = derived(() => typeof this.#props().strokeWidth === "number" ? this.#props().strokeWidth : void 0);
	get staticStrokeWidth() {
		return this.#staticStrokeWidth();
	}
	set staticStrokeWidth($$value) {
		return this.#staticStrokeWidth($$value);
	}
	#staticOpacity = derived(() => typeof this.#props().opacity === "number" ? this.#props().opacity : void 0);
	get staticOpacity() {
		return this.#staticOpacity();
	}
	set staticOpacity($$value) {
		return this.#staticOpacity($$value);
	}
	#staticClassName = derived(() => typeof this.#props().class === "string" ? this.#props().class : void 0);
	get staticClassName() {
		return this.#staticClassName();
	}
	set staticClassName($$value) {
		return this.#staticClassName($$value);
	}
	#staticHeight = derived(() => typeof this.#props().strokeWidth === "number" ? `${this.#props().strokeWidth}px` : "1px");
	get staticHeight() {
		return this.#staticHeight();
	}
	set staticHeight($$value) {
		return this.#staticHeight($$value);
	}
	constructor(getProps) {
		this.#getProps = getProps;
		const initial = getProps();
		const initialX1 = initial.initialX1 ?? (typeof initial.x1 === "number" ? initial.x1 : 0);
		const initialY1 = initial.initialY1 ?? (typeof initial.y1 === "number" ? initial.y1 : 0);
		const initialX2 = initial.initialX2 ?? (typeof initial.x2 === "number" ? initial.x2 : 0);
		const initialY2 = initial.initialY2 ?? (typeof initial.y2 === "number" ? initial.y2 : 0);
		this.#motionX1 = createMotion(initialX1, () => typeof this.#props().x1 === "number" ? this.#props().x1 : 0, initial.motion);
		this.#motionY1 = createMotion(initialY1, () => typeof this.#props().y1 === "number" ? this.#props().y1 : 0, initial.motion);
		this.#motionX2 = createMotion(initialX2, () => typeof this.#props().x2 === "number" ? this.#props().x2 : 0, initial.motion);
		this.#motionY2 = createMotion(initialY2, () => typeof this.#props().y2 === "number" ? this.#props().y2 : 0, initial.motion);
		this.#dataMotionMap = createDataMotionMap(initial.motion);
		if (this.#dataMotionMap) this.#dataMotionMap;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Line/Line.svg.svelte
function Line_svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { x1, y1, x2, y2, marker, markerStart, markerMid, markerEnd, z1, z2, $$slots, $$events, ...rest } = $$props;
		const c = new LineState(() => ({
			x1,
			y1,
			x2,
			y2,
			marker,
			markerStart,
			markerMid,
			markerEnd,
			z1,
			z2,
			...rest
		}));
		const markerStartId = derived(() => markerStart || marker ? createId("marker-start", uid) : "");
		const markerMidId = derived(() => markerMid || marker ? createId("marker-mid", uid) : "");
		const markerEndId = derived(() => markerEnd || marker ? createId("marker-end", uid) : "");
		c.chartCtx.registerComponent({
			name: "Line",
			kind: "mark",
			markInfo: () => lineMarkInfo({
				x1,
				y1,
				x2,
				y2,
				...rest
			}, c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push("<!--[0-->");
			MarkerWrapper($$renderer, {
				id: markerStartId(),
				marker: markerStart ?? marker
			});
			$$renderer.push(`<!---->`);
			MarkerWrapper($$renderer, {
				id: markerMidId(),
				marker: markerMid ?? marker
			});
			$$renderer.push(`<!---->`);
			MarkerWrapper($$renderer, {
				id: markerEndId(),
				marker: markerEnd ?? marker
			});
			$$renderer.push(`<!----><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const resolvedFill = resolveColorProp(rest.fill, item.d, c.chartCtx.cScale);
				const resolvedStroke = resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale);
				const resolvedFillOpacity = resolveStyleProp(rest.fillOpacity, item.d);
				const resolvedStrokeWidth = resolveStyleProp(rest.strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest.opacity, item.d);
				const resolvedClass = resolveStyleProp(rest.class, item.d);
				$$renderer.push(`<line${attributes({
					...rest,
					x1: item.x1,
					y1: item.y1,
					x2: item.x2,
					y2: item.y2,
					fill: resolvedFill,
					stroke: resolvedStroke,
					"fill-opacity": resolvedFillOpacity,
					"stroke-width": resolvedStrokeWidth,
					opacity: resolvedOpacity,
					"marker-start": markerStartId() ? `url(#${markerStartId()})` : void 0,
					"marker-mid": markerMidId() ? `url(#${markerMidId()})` : void 0,
					"marker-end": markerEndId() ? `url(#${markerEndId()})` : void 0,
					"stroke-dasharray": c.dashArrayAttr,
					class: clsx$1(clsx("lc-line", resolvedClass))
				}, void 0, void 0, void 0, 3)}></line>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push(`<!--[-1--><line${attributes({
				...rest,
				x1: c.motionX1,
				y1: c.motionY1,
				x2: c.motionX2,
				y2: c.motionY2,
				fill: c.staticFill,
				stroke: c.staticStroke,
				"fill-opacity": c.staticFillOpacity,
				"stroke-width": c.staticStrokeWidth,
				opacity: c.staticOpacity,
				"marker-start": markerStartId() ? `url(#${markerStartId()})` : void 0,
				"marker-mid": markerMidId() ? `url(#${markerMidId()})` : void 0,
				"marker-end": markerEndId() ? `url(#${markerEndId()})` : void 0,
				"stroke-dasharray": c.dashArrayAttr,
				class: clsx$1(clsx("lc-line", c.staticClassName))
			}, void 0, void 0, void 0, 3)}></line>`);
			MarkerWrapper($$renderer, {
				id: markerStartId(),
				marker: markerStart ?? marker
			});
			$$renderer.push(`<!---->`);
			MarkerWrapper($$renderer, {
				id: markerMidId(),
				marker: markerMid ?? marker
			});
			$$renderer.push(`<!---->`);
			MarkerWrapper($$renderer, {
				id: markerEndId(),
				marker: markerEnd ?? marker
			});
			$$renderer.push(`<!---->`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Line/Line.canvas.svelte
function Line_canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...rest } = $$props;
		const c = new LineState(() => rest);
		function getStyleOptions(styleOverrides, itemFill, itemStroke, itemFillOpacity, itemStrokeWidth, itemOpacity, itemClass) {
			return styleOverrides ? merge({ styles: { strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth } }, styleOverrides) : {
				styles: {
					fill: itemFill ?? rest.fill,
					fillOpacity: itemFillOpacity ?? c.staticFillOpacity,
					stroke: itemStroke ?? rest.stroke,
					strokeWidth: itemStrokeWidth ?? c.staticStrokeWidth,
					opacity: itemOpacity ?? c.staticOpacity
				},
				classes: clsx("lc-line", itemClass ?? c.staticClassName),
				style: [rest.style, c.dashArrayAttr ? `stroke-dasharray: ${c.dashArrayAttr}` : void 0].filter(Boolean).join("; ") || void 0
			};
		}
		function render(ctx, styleOverrides) {
			if (c.dataMode) for (const item of c.resolvedItems) {
				const styleOpts = getStyleOptions(styleOverrides, resolveColorProp(rest.fill, item.d, c.chartCtx.cScale), resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale), resolveStyleProp(rest.fillOpacity, item.d), resolveStyleProp(rest.strokeWidth, item.d), resolveStyleProp(rest.opacity, item.d), resolveStyleProp(rest.class, item.d));
				renderPathData(ctx, `M ${item.x1},${item.y1} L ${item.x2},${item.y2}`, styleOpts);
			}
			else {
				const styleOpts = getStyleOptions(styleOverrides);
				renderPathData(ctx, `M ${c.motionX1},${c.motionY1} L ${c.motionX2},${c.motionY2}`, styleOpts);
			}
		}
		const fillKey = createKey(() => rest.fill);
		const strokeKey = createKey(() => rest.stroke);
		c.chartCtx.registerComponent({
			name: "Line",
			kind: "mark",
			markInfo: () => lineMarkInfo(rest, c.dataMode),
			canvasRender: {
				render,
				events: {
					click: rest.onclick,
					pointerenter: rest.onpointerenter,
					pointermove: rest.onpointermove,
					pointerleave: rest.onpointerleave
				},
				deps: () => [
					c.dataMode,
					c.dataMode ? c.resolvedItems : null,
					c.motionX1,
					c.motionY1,
					c.motionX2,
					c.motionY2,
					fillKey.current,
					strokeKey.current,
					rest.strokeWidth,
					rest.opacity,
					rest.class,
					rest.style,
					c.dashArrayAttr
				]
			}
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Line/Line.html.svelte
function Line_html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { $$slots, $$events, ...rest } = $$props;
		const c = new LineState(() => rest);
		c.chartCtx.registerComponent({
			name: "Line",
			kind: "mark",
			markInfo: () => lineMarkInfo(rest, c.dataMode)
		});
		if (c.dataMode) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(c.resolvedItems);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let item = each_array[$$index];
				const resolvedStroke = resolveColorProp(rest.stroke, item.d, c.chartCtx.cScale);
				const resolvedStrokeWidth = resolveStyleProp(rest.strokeWidth, item.d);
				const resolvedOpacity = resolveStyleProp(rest.opacity, item.d);
				const resolvedClass = resolveStyleProp(rest.class, item.d);
				const { angle, length } = pointsToAngleAndLength({
					x: item.x1,
					y: item.y1
				}, {
					x: item.x2,
					y: item.y2
				});
				$$renderer.push(`<div${attr_class(clsx$1(clsx("lc-line", resolvedClass)))}${attr_style(rest.style, {
					position: "absolute",
					left: `${stringify(item.x1)}px`,
					top: `${stringify(item.y1)}px`,
					width: `${stringify(length)}px`,
					height: `${stringify(resolvedStrokeWidth ?? 1)}px`,
					transform: `translateY(-50%) rotate(${stringify(angle)}deg)`,
					"transform-origin": "0 50%",
					opacity: resolvedOpacity,
					background: c.dashArrayResolved ? dashArrayToGradient(c.dashArrayResolved, resolvedStroke ?? "var(--stroke-color)") : void 0,
					"background-color": c.dashArrayResolved ? void 0 : resolvedStroke
				})}></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push("<!--[-1-->");
			const { angle, length } = pointsToAngleAndLength({
				x: c.motionX1,
				y: c.motionY1
			}, {
				x: c.motionX2,
				y: c.motionY2
			});
			$$renderer.push(`<div${attr_class(clsx$1(clsx("lc-line", c.staticClassName)))}${attr_style(rest.style, {
				position: "absolute",
				left: `${stringify(c.motionX1)}px`,
				top: `${stringify(c.motionY1)}px`,
				width: `${stringify(length)}px`,
				height: c.staticHeight,
				transform: `translateY(-50%) rotate(${stringify(angle)}deg)`,
				"transform-origin": "0 50%",
				opacity: c.staticOpacity,
				background: c.dashArrayResolved ? dashArrayToGradient(c.dashArrayResolved, c.staticStroke ?? "var(--stroke-color)") : void 0,
				"background-color": c.dashArrayResolved ? void 0 : c.staticStroke
			})}></div>`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/tooltip.js
/**
* Whether a mode resolves to one specific row, by proximity in both axes, rather than to every
* series at a position on one — which is what decides whether a hover marks a point or a column.
*/
function isSinglePointMode(mode) {
	return mode === "quadtree" || mode === "voronoi";
}
/**
* Value used for bisecting. `x`/`y` accessors can return an array (ex. `x={['start', 'end']}`),
* in which case the first value is used.
*/
function bisectValue(accessor, d) {
	const value = accessor(d);
	return Array.isArray(value) ? value[0] : value;
}
/** Pick between the two data points surrounding `value` */
function pickNearest(previousValue, currentValue, value, accessor, find = "closest") {
	switch (find) {
		case "closest": if (currentValue === void 0) return previousValue;
		else if (previousValue === void 0) return currentValue;
		else return Number(value) - Number(accessor(previousValue)) > Number(accessor(currentValue)) - Number(value) ? currentValue : previousValue;
		case "left": return previousValue;
		default: return currentValue;
	}
}
/**
* Find the data point matching `value` using a binary search.
*
* Requires `data` to be sorted by `accessor`.
*/
function bisectData(data, accessor, value, find = "closest") {
	const index = bisector((d) => bisectValue(accessor, d)).left(data, value, 1);
	return pickNearest(data[index - 1], data[index], value, accessor, find);
}
/**
* Which axis to bisect on for a given tooltip mode.
*
* Modes that resolve by pixel proximity (`quadtree`, `voronoi`, ...) have no value-based
* equivalent, so they fall back to whichever axis the caller supplied a value for. This is what
* makes `tooltip.show({ value: { x } })` work on charts using any mode (ex. `LineChart` defaults
* to `quadtree-x`).
*/
function bisectAxis(mode, value) {
	switch (mode) {
		case "bisect-band": return "band";
		case "bisect-x":
		case "quadtree-x": return "x";
		case "bisect-y":
		case "quadtree-y": return "y";
		default: return value.x != null ? "x" : "y";
	}
}
/**
* Find the data point at the given domain value(s), using the chart's own data and accessors.
*
* Unlike pixel-based lookup (quadtree/voronoi), this resolves purely from domain values, so it
* works across charts with different sizes, padding, and data — the basis for showing a tooltip
* programmatically or synchronizing tooltips between charts.
*
* Requires `ctx.flatData` to be sorted by the bisected accessor.
*/
function findDatumByValue(ctx, value, options = {}) {
	const find = options.findTooltipData ?? "closest";
	switch (bisectAxis(options.mode, value)) {
		case "x": return bisectData(ctx.flatData, ctx.x, value.x, find);
		case "y": return bisectData(ctx.flatData, ctx.y, value.y, find);
		case "band": if (isScaleBand(ctx.xScale)) return bisectData(ctx.flatData.filter((d) => ctx.x(d) === value.x).sort(sortFunc(ctx.y)), ctx.y, value.y, find);
		else if (isScaleBand(ctx.yScale)) return bisectData(ctx.flatData.filter((d) => ctx.y(d) === value.y).sort(sortFunc(ctx.x)), ctx.x, value.x, find);
		else return;
	}
}
/** Offset to the center of a band, or `0` for non-band scales */
function bandCenterOffset(scale) {
	return isScaleBand(scale) ? scale.step() / 2 - scale.padding() * scale.step() / 2 : 0;
}
/** Midpoint of a scaled value, which can be an array for multi-value accessors */
function coordCenter(value) {
	return Array.isArray(value) ? (value[0] + value[value.length - 1]) / 2 : value;
}
/**
* Center of the span a data point occupies along one axis, in that axis' pixel space.
*
* Three ways a value can occupy a span rather than a point, in the order they take precedence:
* a band scale, a multi-value accessor (ex. `x={['start', 'end']}`), and an interval — which gives
* a time scale a band-like width, the same span `Rect` draws a bar across. All three place the
* value at the leading edge, so a tooltip anchored to the raw coordinate sits off to one side.
*/
function axisCenter(scale, interval, scaled, value) {
	if (isScaleBand(scale)) return coordCenter(scaled) + bandCenterOffset(scale);
	if (Array.isArray(scaled)) return coordCenter(scaled);
	if (interval && value != null) {
		const start = interval.floor(value);
		return (scale(start) + scale(interval.offset(start))) / 2;
	}
	return coordCenter(scaled);
}
/**
* Container-relative pixel coordinates of a data point, derived from the chart's own scales.
*
* Band scales resolve to the center of the band, and multi-value accessors
* (ex. `x={['start', 'end']}`) to the midpoint of the scaled values.
*/
function dataCoords(ctx, data) {
	const panel = ctx.facet?.enabled ? ctx.facet.panels.find((p) => p.has(data)) : void 0;
	const plotPoint = {
		x: axisCenter(ctx.xScale, ctx.xInterval, ctx.xGet(data), ctx.x?.(data)) + (panel?.x ?? 0),
		y: axisCenter(ctx.yScale, ctx.yInterval, ctx.yGet(data), ctx.y?.(data)) + (panel?.y ?? 0)
	};
	const lift = ctx.config?.z != null ? ctx.isometricLift : null;
	if (lift && ctx.heightOf) {
		const height = ctx.heightOf(data)[1];
		plotPoint.x += lift.x * height;
		plotPoint.y += lift.y * height;
	}
	const matrix = ctx.layerMatrix?.();
	const { x, y } = matrix ? applyMatrix(matrix, plotPoint) : plotPoint;
	return {
		x: x + ctx.padding.left,
		y: y + ctx.padding.top
	};
}
/**
* The row in `panel` at the same position as `data`, or `undefined` when it has none there.
*
* The facet counterpart of `findDatumByValue`: panels share the position scales, so "the same
* position" is the same domain value on the category axis — which is how a panel shows *its*
* value at the spot another panel was hovered.
*
* Matches exactly rather than to the nearest, so a panel with nothing at that position shows
* nothing rather than a value from somewhere else.
*/
function panelDatum(ctx, panel, data) {
	if (data == null) return void 0;
	const accessor = ctx.valueAxis === "x" ? ctx.y : ctx.x;
	if (!accessor) return void 0;
	const value = accessor(data);
	return panel.data.find((d) => isEqualValue(accessor(d), value));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/FacetPanel.base.svelte
function FacetPanel_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { facet, children, Group } = $$props;
		setFacetPanel(() => facet);
		if (Group) {
			$$renderer.push("<!--[-->");
			Group($$renderer, {
				x: facet.x,
				y: facet.y,
				children: ($$renderer) => {
					children?.($$renderer, { facet });
					$$renderer.push(`<!---->`);
				},
				$$slots: { default: true }
			});
			$$renderer.push("<!--]-->");
		} else {
			$$renderer.push("<!--[!-->");
			$$renderer.push("<!--]-->");
		}
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/FacetPanel.svelte
function FacetPanel($$renderer, $$props) {
	let { facet, children } = $$props;
	FacetPanel_base($$renderer, {
		facet,
		children,
		Group
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Facet.svelte
function Facet($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { children } = $$props;
		const ctx = getChartContext();
		if (ctx.facet.enabled) {
			$$renderer.push(`<!--[0--><!--[-->`);
			const each_array = ensure_array_like(ctx.facet.panels);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) FacetPanel($$renderer, {
				facet: each_array[$$index],
				children
			});
			$$renderer.push(`<!--]-->`);
		} else {
			$$renderer.push("<!--[-1-->");
			children?.($$renderer, { facet: ctx.facet.panels[0] });
			$$renderer.push(`<!---->`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/layers/Svg.svelte
function Svg($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref: refProp = void 0, innerRef: innerRefProp = void 0, zIndex = 0, pointerEvents, viewBox, ignoreTransform = false, center = false, clip, class: className, title, defs, children: childrenProp, $$slots, $$events, ...restProps } = $$props;
		let ref = void 0;
		const ctx = getChartContext();
		const matrix = derived(() => ctx.layerMatrix({
			ignoreTransform,
			center
		}));
		setLayerContext("svg");
		setLayerIsometric(() => ignoreTransform ? null : ctx.isometricMatrix);
		setLayerStretch(() => typeof ignoreTransform === "string" ? stretchOf(ctx.axisTransformMatrix(ignoreTransform)) : null);
		const clipped = derived(() => clip ?? (ctx.props.transform?.mode ?? "none") !== "none");
		$$renderer.push(`<svg${attributes({
			viewBox,
			width: ctx.containerWidth,
			height: ctx.containerHeight,
			class: clsx$1(["lc-layout-svg", className]),
			role: "figure",
			...restProps
		}, "svelte-1btt278", {
			disablePointerEvents: pointerEvents === false,
			clip: clipped(),
			stretched: typeof ignoreTransform === "string"
		}, { "z-index": zIndex }, 3)}>`);
		if (typeof title === "function") {
			$$renderer.push("<!--[0-->");
			title($$renderer);
			$$renderer.push(`<!---->`);
		} else if (title) $$renderer.push(`<!--[1--><title class="lc-layout-svg-title">${escape_html(title)}</title>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--><defs>`);
		defs?.($$renderer);
		$$renderer.push(`<!----></defs><g class="lc-layout-svg-g"${attr("transform", `translate(${stringify(ctx.padding.left)}, ${stringify(ctx.padding.top)})`)}><g${attr("transform", matrix() ? matrixToString(matrix()) : void 0)} class="lc-layout-svg-g-transform">`);
		{
			function children($$renderer, { facet }) {
				childrenProp?.($$renderer, {
					ref,
					facet
				});
				$$renderer.push(`<!---->`);
			}
			Facet($$renderer, {
				children,
				$$slots: { default: true }
			});
		}
		$$renderer.push(`<!----></g></g></svg>`);
		bind_props($$props, {
			ref: refProp,
			innerRef: innerRefProp
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartClipPath/ChartClipPath.base.svelte
function ChartClipPath_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { RectClipPath, full = false, disabled = false, $$slots, $$events, ...restProps } = $$props;
		const ctx = getChartContext();
		if (RectClipPath) {
			$$renderer.push("<!--[-->");
			RectClipPath($$renderer, spread_props([{
				x: full && ctx.padding.left ? -ctx.padding.left : 0,
				y: full && ctx.padding.top ? -ctx.padding.top : 0,
				disabled,
				height: ctx.height + (full ? (ctx.padding?.top ?? 0) + (ctx.padding?.bottom ?? 0) : 0),
				width: ctx.width + (full ? (ctx.padding?.left ?? 0) + (ctx.padding?.right ?? 0) : 0)
			}, extractLayerProps(restProps, "lc-chart-clip-path")]));
			$$renderer.push("<!--]-->");
		} else {
			$$renderer.push("<!--[!-->");
			$$renderer.push("<!--]-->");
		}
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/RectClipPath/RectClipPath.base.svelte
function RectClipPath_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { ClipPath, id = createId("clipPath-", uid), x = 0, y = 0, initialX, initialY, width, height, initialWidth, initialHeight, disabled = false, invert = false, motion, children: childrenProp } = $$props;
		const motionX = createMotion(initialX ?? x, () => x, motion && parseMotionProp(motion, "x"));
		const motionY = createMotion(initialY ?? y, () => y, motion && parseMotionProp(motion, "y"));
		const motionWidth = createMotion(initialWidth ?? width, () => width, motion && parseMotionProp(motion, "width"));
		const motionHeight = createMotion(initialHeight ?? height, () => height, motion && parseMotionProp(motion, "height"));
		const path = derived(() => `M${motionX.current},${motionY.current} h${motionWidth.current} v${motionHeight.current} h${-motionWidth.current} Z`);
		{
			function children($$renderer, { url }) {
				childrenProp?.($$renderer, {
					id,
					url
				});
				$$renderer.push(`<!---->`);
			}
			if (ClipPath) {
				$$renderer.push("<!--[-->");
				ClipPath($$renderer, {
					id,
					disabled,
					invert,
					path: path(),
					children,
					$$slots: { default: true }
				});
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		}
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/RectClipPath/RectClipPath.svg.svelte
function RectClipPath_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	RectClipPath_base($$renderer, spread_props([{ ClipPath: ClipPath_svg }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartClipPath/ChartClipPath.svg.svelte
function ChartClipPath_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	ChartClipPath_base($$renderer, spread_props([{ RectClipPath: RectClipPath_svg }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/RectClipPath/RectClipPath.canvas.svelte
function RectClipPath_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	RectClipPath_base($$renderer, spread_props([{ ClipPath: ClipPath_canvas }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartClipPath/ChartClipPath.canvas.svelte
function ChartClipPath_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	ChartClipPath_base($$renderer, spread_props([{ RectClipPath: RectClipPath_canvas }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ClipPath/ClipPath.html.svelte
function ClipPath_html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const uid = props_id($$renderer);
		let { id = createId("clipPath-", uid), useId, disabled = false, invert = false, children, $$slots, $$events, ...rest } = $$props;
		const c = new ClipPathState(() => ({
			id,
			useId,
			disabled,
			invert,
			children,
			...rest
		}));
		const url = derived(() => `url(#${id})`);
		if (children) {
			$$renderer.push("<!--[0-->");
			if (disabled || !c.effectivePath) {
				$$renderer.push("<!--[0-->");
				children($$renderer, {
					id,
					url: url(),
					useId
				});
				$$renderer.push(`<!---->`);
			} else {
				$$renderer.push(`<!--[-1--><div class="lc-clip-path-div"${attr_style("", {
					position: "absolute",
					inset: "0",
					"clip-path": invert ? `path(evenodd, "${c.effectivePath}")` : `path("${c.effectivePath}")`
				})}>`);
				children($$renderer, {
					id,
					url: url(),
					useId
				});
				$$renderer.push(`<!----></div>`);
			}
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/RectClipPath/RectClipPath.html.svelte
function RectClipPath_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	RectClipPath_base($$renderer, spread_props([{ ClipPath: ClipPath_html }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartClipPath/ChartClipPath.html.svelte
function ChartClipPath_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	ChartClipPath_base($$renderer, spread_props([{ RectClipPath: RectClipPath_html }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartClipPath/ChartClipPath.svelte
function ChartClipPath($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			ChartClipPath_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			ChartClipPath_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			ChartClipPath_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/quadtree.js
/**
* Transverse quadtree and generate rect dimensions
*/
function quadtreeRects(quadtree, showLeaves = true) {
	const rects = [];
	quadtree.visit((node, x0, y0, x1, y1) => {
		if (showLeaves || Array.isArray(node)) rects.push({
			x: x0,
			y: y0,
			width: x1 - x0,
			height: y1 - y0
		});
	});
	return rects;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/array.js
/**
* Determine whether two arrays equal one another, order not important.
* This uses includes instead of converting to a set because this is only
* used internally on a small array size and it's not worth the cost
* of making a set
*/
function arraysEqual(arr1, arr2) {
	if (arr1.length !== arr2.length) return false;
	return arr1.every((k) => {
		return arr2.includes(k);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/chart.js
/**
* Creates a function to calculate a domain based on extents and a domain directive.
* @param s The key (e.g., 'x', 'y') to look up in the extents object
* @returns A function that computes the final domain from extents and a domain input
*/
function calcDomain(s, extents, domain) {
	return extents ? partialDomain(extents[s], domain) : domain;
}
/**
* If we have a domain from settings (the directive), fill in
* any null values with ones from our measured extents;
* otherwise, return the measured extent.
* @param domain A two-value array of numbers representing the measured extent
* @param directive A two-value array of numbers or nulls that will have any nulls filled in from the `domain` array
* @returns A two-value array of numbers representing the filled-in domain
*/
function partialDomain(domain = [], directive) {
	if (Array.isArray(directive) === true) return directive.map((d, i) => {
		if (d === null) return domain[i];
		return d;
	});
	return domain;
}
function createChartScale(axis, { domain, scale, padding, nice, reverse, width, height, range, percentRange }) {
	const defaultRange = getDefaultRange(axis, width, height, reverse, range, percentRange);
	const trueScale = scale.copy();
	trueScale.domain(domain);
	if (!trueScale.interpolator || typeof trueScale.interpolator === "function" && trueScale.interpolator().name.startsWith("identity")) trueScale.range(defaultRange);
	if (padding) trueScale.domain(padScale(trueScale, padding));
	if (nice === true || typeof nice === "number") {
		if (typeof trueScale.nice === "function") trueScale.nice(typeof nice === "number" ? nice : void 0);
		else console.error(`[Layer Chart] You set \`${axis}Nice: true\` but the ${axis}Scale does not have a \`.nice\` method. Ignoring...`);
	}
	if (typeof trueScale.domain === "function" && typeof trueScale.invert === "function") {
		const [dMin, dMax] = trueScale.domain();
		if (typeof dMin === "number" && typeof dMax === "number" && dMin === dMax) trueScale.domain([dMin, dMin + 1]);
	}
	return trueScale;
}
var unpaddable = [
	"scaleThreshold",
	"scaleQuantile",
	"scaleQuantize",
	"scaleSequentialQuantile"
];
function padScale(scale, padding) {
	if (typeof scale.range !== "function") throw new Error("Scale method `range` must be a function");
	if (typeof scale.domain !== "function") throw new Error("Scale method `domain` must be a function");
	if (!Array.isArray(padding) || unpaddable.includes(findScaleName(scale))) return scale.domain();
	if (isOrdinalDomain(scale) === true) return scale.domain();
	const { lift, ground } = getPadFunctions(scale);
	const d0 = scale.domain()[0];
	const isTime = Object.prototype.toString.call(d0) === "[object Date]";
	const [d1, d2] = scale.domain().map((d) => {
		return isTime ? lift(d.getTime()) : lift(d);
	});
	const [r1, r2] = scale.range();
	const paddingLeft = padding[0] || 0;
	const paddingRight = padding[1] || 0;
	const step = (d2 - d1) / (Math.abs(r2 - r1) - paddingLeft - paddingRight);
	return [d1 - paddingLeft * step, paddingRight * step + d2].map((d) => {
		return isTime ? ground(new Date(d).getTime()) : ground(d);
	});
}
function f(name, modifier = "") {
	return `scale${toTitleCase(modifier)}${toTitleCase(name)}`;
}
/**
* Get a D3 scale name
* https://svelte.dev/repl/ec6491055208401ca41120c9c8a67737?version=3.49.0
*/
function findScaleName(scale) {
	/**
	* Ordinal scales
	*/
	if (typeof scale.bandwidth === "function") {
		if (typeof scale.paddingInner === "function") return f("band");
		return f("point");
	}
	if (arraysEqual(Object.keys(scale), [
		"domain",
		"range",
		"unknown",
		"copy"
	])) return f("ordinal");
	/**
	* Sequential versus diverging
	*/
	let modifier = "";
	if (scale.interpolator) {
		if (scale.domain().length === 3) modifier = "diverging";
		else modifier = "sequential";
	}
	/**
	* Continuous scales
	*/
	if (scale.quantiles) return f("quantile", modifier);
	if (scale.thresholds) return f("quantize", modifier);
	if (scale.constant) return f("symlog", modifier);
	if (scale.base) return f("log", modifier);
	if (scale.exponent) {
		if (scale.exponent() === .5) return f("sqrt", modifier);
		return f("pow", modifier);
	}
	if (arraysEqual(Object.keys(scale), [
		"domain",
		"range",
		"invertExtent",
		"unknown",
		"copy"
	])) return f("threshold");
	if (arraysEqual(Object.keys(scale), [
		"invert",
		"range",
		"domain",
		"unknown",
		"copy",
		"ticks",
		"tickFormat",
		"nice"
	])) return f("identity");
	if (arraysEqual(Object.keys(scale), [
		"invert",
		"domain",
		"range",
		"rangeRound",
		"round",
		"clamp",
		"unknown",
		"copy",
		"ticks",
		"tickFormat",
		"nice"
	])) return f("radial");
	if (modifier) return f(modifier);
	/**
	* Test for scaleTime vs scaleUtc
	* https://github.com/d3/d3-scale/pull/274#issuecomment-1462935595
	*/
	if (scale.domain()[0] instanceof Date) {
		const d = /* @__PURE__ */ new Date();
		let s = "";
		d.getDay = () => s = "time";
		d.getUTCDay = () => s = "utc";
		scale.tickFormat(0, "%a")(d);
		return f(s);
	}
	return f("linear");
}
/** Determine whether a scale has an ordinal domain
* https://svelte.dev/repl/ec6491055208401ca41120c9c8a67737?version=3.49.0
* @param  scale A D3 scale
* @returns Whether the scale is an ordinal scale
*/
function isOrdinalDomain(scale) {
	if (typeof scale.bandwidth === "function") return true;
	if (arraysEqual(Object.keys(scale), [
		"domain",
		"range",
		"unknown",
		"copy"
	])) return true;
	return false;
}
/**
* Calculates scale extents for given data and scales
* @template T The type of data objects in the input array
* @param {T[]} flatData Array of data objects
* @param {FieldAccessors<T>} getters Field accessor functions
* @param {ActiveScales} activeScales Object containing scale information
* @returns {Extents} Calculated extents for each scale
*/
function calcScaleExtents(flatData, getters, activeScales) {
	const scaleGroups = Object.entries(activeScales).reduce((groups, [key, scaleInfo]) => {
		const domainType = isOrdinalDomain(scaleInfo.scale) === true ? "ordinal" : "other";
		if (!groups[domainType]) groups[domainType] = {};
		groups[domainType][key] = getters[key];
		return groups;
	}, {
		ordinal: false,
		other: false
	});
	let extents = {};
	if (scaleGroups.ordinal) {
		const sortOptions = Object.fromEntries(Object.entries(activeScales).map(([key, scaleInfo]) => [key, scaleInfo.sort]));
		extents = calcUniques(flatData, scaleGroups.ordinal, sortOptions);
	}
	if (scaleGroups.other) {
		const otherExtents = calcExtents(flatData, scaleGroups.other);
		extents = {
			...extents,
			...otherExtents
		};
	}
	return extents;
}
/**
* Calculate the unique values of desired fields
* For example, data like this: [{ x: 0, y: -10 }, { x: 10, y: 0 }, { x: 5, y: 10 }]
* and a fields object like this: {'x': d => d.x, 'y': d => d.y}
* returns an object like this: { x: [0, 10, 5], y: [-10, 0, 10] }
*
* @template T The type of data objects in the input array
* @param  data A flat array of data objects
* @param  fields An object containing accessor functions for fields
* @param  [sortOptions={}] Sorting options for the results
* @returns  An object with unique values for each specified field
* @throws {TypeError} If data is not an array or fields is not a valid object
*/
function calcUniques(data, fields, sortOptions = {}) {
	if (!Array.isArray(data)) throw new TypeError(`The first argument of calcUniques() must be an array. You passed in a ${typeof data}. If you got this error using the <Chart> component, consider passing a flat array to the \`flatData\` prop`);
	if (Array.isArray(fields) || fields === void 0 || fields === null) throw new TypeError("The second argument of calcUniques() must be an object with field names as keys and accessor functions as values.");
	const uniques = {};
	const keys = Object.keys(fields);
	for (const key of keys) {
		const set = new InternSet();
		const accessor = fields[key];
		if (!accessor) continue;
		for (const item of data) {
			const value = accessor(item);
			if (Array.isArray(value)) for (const val of value) set.add(val);
			else set.add(value);
		}
		const results = Array.from(set);
		if (sortOptions.sort === true || sortOptions[key] === true) results.sort((a, b) => {
			if (typeof a === "number" && typeof b === "number") return a - b;
			return String(a).localeCompare(String(b));
		});
		uniques[key] = results;
	}
	return uniques;
}
function calcBaseRange(s, width, height, reverse, percentRange) {
	let min;
	let max;
	if (percentRange === true) {
		min = 0;
		max = 100;
	} else {
		min = s === "r" ? 1 : 0;
		max = s === "y" ? height : s === "r" ? 25 : s === "z" ? Math.min(width, height) / 2 : width;
	}
	return reverse === true ? [max, min] : [min, max];
}
function getDefaultRange(s, width, height, reverse, range, percentRange = false) {
	return !range ? calcBaseRange(s, width, height, reverse, percentRange) : typeof range === "function" ? range({
		width,
		height
	}) : range;
}
function identity(d) {
	return d;
}
function findScaleType(scale) {
	if (scale.constant) return "symlog";
	if (scale.base) return "log";
	if (typeof scale.exponent === "function") {
		if (scale.exponent() === .5) return "sqrt";
		return "pow";
	}
	return "other";
}
function log(sign) {
	return (x) => Math.log(sign * x);
}
function exp(sign) {
	return (x) => sign * Math.exp(x);
}
function symlog(c) {
	return (x) => Math.sign(x) * Math.log1p(Math.abs(x / c));
}
function symexp(c) {
	return (x) => Math.sign(x) * Math.expm1(Math.abs(x)) * c;
}
function pow(exponent) {
	return function powFn(x) {
		return x < 0 ? -Math.pow(-x, exponent) : Math.pow(x, exponent);
	};
}
function getPadFunctions(scale) {
	const scaleType = findScaleType(scale);
	switch (scaleType) {
		case "log": {
			const domain = scale.domain();
			const sign = Math.sign(domain[0]);
			return {
				lift: log(sign),
				ground: exp(sign),
				scaleType
			};
		}
		case "pow": {
			const exponent = 1;
			return {
				lift: pow(exponent),
				ground: pow(1 / exponent),
				scaleType
			};
		}
		case "sqrt": {
			const exponent = .5;
			return {
				lift: pow(exponent),
				ground: pow(1 / exponent),
				scaleType
			};
		}
		case "symlog": {
			const constant = 1;
			return {
				lift: symlog(constant),
				ground: symexp(constant),
				scaleType
			};
		}
		default: return {
			lift: identity,
			ground: identity,
			scaleType
		};
	}
}
function createGetter(accessor, scale) {
	return (d) => {
		if (!accessor || !scale) return void 0;
		const val = accessor(d);
		if (Array.isArray(val)) return val.map((v) => scale(v));
		return scale(val);
	};
}
/**
* Calculate the extents of desired fields, skipping `false`, `undefined`, `null` and `NaN` values
* For example, data like this:
* [{ x: 0, y: -10 }, { x: 10, y: 0 }, { x: 5, y: 10 }]
* and a fields object like this:
* `{'x': d => d.x, 'y': d => d.y}`
* returns an object like this:
* `{ x: [0, 10], y: [-10, 10] }`
* @param data A flat array of objects.
* @param fields An object containing `x`, `y`, `r` or `z` keys that equal an accessor function.
* @returns An object with the same structure as `fields` but with min/max arrays.
*/
function calcExtents(data, fields) {
	if (!Array.isArray(data)) throw new TypeError(`The first argument of calcExtents() must be an array. You passed in a ${typeof data}. If you got this error using the <Chart> component, consider passing a flat array to the \`flatData\` prop.`);
	if (Array.isArray(fields) || fields === void 0 || fields === null) throw new TypeError("The second argument of calcExtents() must be an object with field names as keys as accessor functions as values.");
	const extents = {};
	const keys = Object.keys(fields);
	const kl = keys.length;
	let i;
	let j;
	let k;
	let s;
	let min;
	let max;
	let acc;
	let val;
	const dl = data.length;
	for (i = 0; i < kl; i += 1) {
		s = keys[i];
		acc = fields[s];
		min = null;
		max = null;
		if (!acc) continue;
		for (j = 0; j < dl; j += 1) {
			val = acc(data[j]);
			if (Array.isArray(val)) {
				const vl = val.length;
				for (k = 0; k < vl; k += 1) if (val[k] !== void 0 && val[k] !== null && (typeof val[k] === "string" || Number.isNaN(val[k]) === false)) {
					if (min === null || val[k] < min) min = val[k];
					if (max === null || val[k] > max) max = val[k];
				}
			} else if (val !== void 0 && val !== null && (typeof val === "string" || Number.isNaN(val) === false)) {
				if (min === null || val < min) min = val;
				if (max === null || val > max) max = val;
			}
		}
		extents[s] = [min, max];
	}
	return extents;
}
/**
* Move an element to the last child of its parent.
* Adapted from d3-selection `.raise`
*/
function raise(node) {
	if (node.nextSibling) node.parentNode?.appendChild(node);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/tooltip.svelte.js
var TooltipState = class {
	x = 0;
	y = 0;
	/**
	* `$state.raw` — the data point is always replaced wholesale, and deep proxying would wrap
	* consumers' data, breaking identity checks against the source array (ex. `flatData.indexOf`).
	*/
	data = null;
	series = [];
	isHoveringTooltipArea = false;
	isHoveringTooltipContent = false;
	/**
	* Identity of whatever drove the current tooltip — this chart's own `id` when it came from
	* its own pointer, otherwise the id of the chart (or group) that drove it.
	*
	* Compare against the chart's `id` to tell the two apart:
	* `context.tooltip.source === context.id`.
	*/
	source = null;
	/**
	* Whether the `Tooltip` content is suppressed while the data is still set.  Used for a shared
	* highlight without tooltips — `Highlight` still renders, `Tooltip` does not.
	*/
	suppressed = false;
	/**
	* The kind of pointer that drove the current tooltip (`'mouse'`, `'pen'`, or `'touch'`), or
	* `null` when it was shown some other way (keyboard, a chart group, `show({ ... })`).
	*
	* `Tooltip` reads this to sit above a finger or pen rather than underneath it.
	*/
	pointerType = null;
	mode;
	/**
	* Show the tooltip, either for a pointer event or for an explicit position, domain value,
	* and/or data point.
	*
	* ```ts
	* tooltip.show(e);                              // pointer event (resolves via `mode`)
	* tooltip.show(e, datum);                       // data point at the pointer (ex. annotations)
	* tooltip.show({ value: { x: someDate } });     // nearest data point to a domain value
	* tooltip.show({ data: datum });                // known data point
	* tooltip.show({ point: { x: 10, y: 20 } });    // container-relative pixel position
	* ```
	*/
	show;
	/** Hide the tooltip (after `hideDelay`) */
	hide;
	/**
	* Called whenever the tooltip is shown or cleared, whatever drove it.  Check `source` to tell
	* this chart's own input (`source === chart.id`) from a group or other caller.
	*
	* This is a notification rather than something to derive from state, because chart groups need
	* to know *when* an interaction happened, not just what the state is: while a pointer moves
	* from one chart to another both briefly hold locally-shown data (the first chart's `hide()` is
	* async), so state alone cannot say which chart the pointer actually moved to.
	*
	* Note this is a single handler, not a subscriber list — assigning to it replaces whatever was
	* there, including a chart group's.
	*/
	onChange;
	constructor(mode, show, hide) {
		this.mode = mode;
		this.show = show;
		this.hide = hide;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/settings.svelte.js
var Settings = class {
	layer;
	debug;
	view;
	lazy;
	constructor(options = {}) {
		this.layer = options.layer ?? "svg";
		this.debug = options.debug ?? false;
		this.view = options.view ?? null;
		this.lazy = options.lazy ?? false;
	}
};
var defaultSettings = new Settings();
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/settings.js
var [_getSettings, _setSettings, _hasSettings] = createContext();
/** Get the current settings context, or default if not set */
function getSettings() {
	return _hasSettings() ? _getSettings() : defaultSettings;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/tooltip/TooltipContext.svelte
function TooltipContext($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const ctx = getChartContext();
		getGeoContext();
		const settings = getSettings();
		let { ref: refProp = void 0, debug: debugProp, findTooltipData = "closest", hideDelay = 0, locked = false, touchEvents = "pan-y", mode = "manual", onclick = () => {}, radius = 1e400, raiseTarget = false, state: stateProp = void 0, x: xProp, y: yProp, children } = $$props;
		const tooltipState = new TooltipState(mode, showTooltip, hideTooltip);
		stateProp = tooltipState;
		/**
		* Both modes resolve through a hit rect over the band.  They differ only in what that rect
		* covers — `facetBand` decides that — so everything else here treats them alike, and `facet`
		* falls back to a rect per bar wherever the panel isn't the band.
		*/
		const isBandMode = mode === "band" || mode === "facet";
		const debug = derived(() => debugProp ?? settings.debug);
		let hideTimeoutId;
		function resolveTooltipSeriesKey(series, seriesTooltipData) {
			if (mode === "manual" && ctx.series.isDefaultSeries && series.key === "default" && series.data == null && series.value != null && seriesTooltipData != null) {
				const dataKey = ctx.c?.(seriesTooltipData);
				if (typeof dataKey === "string" || typeof dataKey === "number") return `${dataKey}`;
			}
			return series.key;
		}
		/**
		* Guards shared by every `show*` entry point.  Returns `false` when the tooltip should not
		* update, and cancels a pending hide from a previous event loop otherwise.
		*/
		function canShow() {
			if (isTransforming()) {
				hideTooltip();
				return false;
			}
			if (hideTimeoutId) clearTimeout(hideTimeoutId);
			return !locked;
		}
		/**
		* Whether a container-relative point falls outside the plot area (ex. within the chart's
		* padding).  Prevents showing the tooltip when interacting with axes, legends, etc.  For
		* voronoi/quadtree modes this is handled by the lookup finding no point, but for bisect modes
		* it has to be checked manually.
		*/
		function isOutsidePlotArea(point) {
			return false;
		}
		/**
		* The rows a panel resolves its tooltip against.
		*
		* Only faceted charts scope to a panel — `flatData` also covers marks carrying their own data,
		* which a facet partition (defined over the chart's `data`) has no rows for.
		*/
		function panelData(panel) {
			return ctx.facet.enabled && panel ? panel.data : ctx.flatData;
		}
		/**
		* A container-relative point resolved into the panel it lands in, with the point restated in
		* that panel's coordinates.
		*
		* Unfaceted charts land in the single full-size panel, so callers need no branch. Returns
		* `undefined` in the gap between panels, or off the floor of an `isometric` chart, where there's
		* nothing to resolve against.
		*/
		function resolvePanel(point) {
			let x = point.x - ctx.padding.left;
			let y = point.y - ctx.padding.top;
			const matrix = ctx.layerMatrix();
			const inverse = matrix ? invertMatrix(matrix) : null;
			if (inverse) {
				const p = applyMatrix(inverse, {
					x,
					y
				});
				x = Math.round(p.x * 1e6) / 1e6;
				y = Math.round(p.y * 1e6) / 1e6;
			}
			const panel = ctx.facet.panelAt(x, y);
			return panel ? {
				panel,
				x: x - panel.x,
				y: y - panel.y
			} : void 0;
		}
		/** The point drawn nearest a container-relative pixel coordinate, across every panel */
		function findNearestDrawn(point) {
			let x = point.x - ctx.padding.left;
			let y = point.y - ctx.padding.top;
			if (ctx.transform.mode === "canvas") {
				x = (x - ctx.transform.translate.x) / ctx.transform.scale;
				y = (y - ctx.transform.translate.y) / ctx.transform.scale;
			}
			const at = inTree({
				x,
				y
			}, radius);
			({x, y} = at);
			let nearest;
			let nearestDistance = 1e400;
			for (const tree of quadtrees.values()) {
				const found = tree.find(x, y, at.r);
				if (found === void 0) continue;
				const distance = Math.hypot(tree.x()(found) - x, tree.y()(found) - y);
				if (distance < nearestDistance) {
					nearest = found;
					nearestDistance = distance;
				}
			}
			return nearest;
		}
		/** Find the data point at a container-relative pixel coordinate, using the configured `mode` */
		function findDataAtPoint(point) {
			if (mode === "quadtree" && ctx.isometricMatrix && ctx.props.z != null) return findNearestDrawn(point);
			const hit = resolvePanel(point);
			if (!hit) return void 0;
			const { panel } = hit;
			const dataCtx = {
				flatData: panelData(panel),
				x: ctx.x,
				y: ctx.y,
				xScale: ctx.xScale,
				yScale: ctx.yScale
			};
			switch (mode) {
				case "bisect-x": {
					let xValueAtPoint;
					if (ctx.radial) {
						const { radians } = cartesianToPolar(hit.x - ctx.width / 2, hit.y - ctx.height / 2);
						xValueAtPoint = scaleInvert(ctx.xScale, radians);
					} else xValueAtPoint = scaleInvert(ctx.xScale, hit.x);
					return findDatumByValue(dataCtx, { x: xValueAtPoint }, {
						mode,
						findTooltipData
					});
				}
				case "bisect-y": return findDatumByValue(dataCtx, { y: scaleInvert(ctx.yScale, hit.y) }, {
					mode,
					findTooltipData
				});
				case "bisect-band": return findDatumByValue(dataCtx, {
					x: scaleInvert(ctx.xScale, hit.x),
					y: scaleInvert(ctx.yScale, hit.y)
				}, {
					mode,
					findTooltipData
				});
				case "quadtree-x":
				case "quadtree-y":
				case "quadtree": {
					const isometric = mode === "quadtree" ? ctx.isometricMatrix : null;
					const q = isometric ? applyMatrix(isometric, {
						x: hit.x + panel.x,
						y: hit.y + panel.y
					}) : hit;
					const at = isometric ? {
						...q,
						r: radius
					} : inTree(q, radius);
					return quadtrees.get(panel.key)?.find(at.x, at.y, at.r);
				}
				default: return;
			}
		}
		/** Resolve the per-series values shown in the tooltip for a data point */
		function resolveSeries(tooltipData) {
			const isSinglePointMode = mode === "quadtree" || mode === "voronoi";
			const panel = ctx.facet.enabled ? ctx.facet.panels.find((p) => p.has(tooltipData)) : void 0;
			return ctx.series.series.map((s) => {
				const seriesTooltipData = s.data ? isSinglePointMode ? tooltipData?.seriesKey != null ? s.key === tooltipData.seriesKey ? tooltipData : void 0 : s.data.includes(tooltipData) ? tooltipData : void 0 : findRelatedData(s.data, tooltipData, ctx.x, panel?.has) : tooltipData;
				const valueAcc = accessor(s.value ?? (s.data ? ctx.props.y ?? ctx.props.x ?? asAny(ctx.y) ?? asAny(ctx.x) : s.key));
				const value = seriesTooltipData ? valueAcc(seriesTooltipData) : void 0;
				const seriesKey = resolveTooltipSeriesKey(s, seriesTooltipData);
				const scaleColor = ctx.cScale?.(ctx.c(tooltipData));
				const color = ctx.props.cScale ? scaleColor ?? s.color : s.color ?? scaleColor;
				return {
					key: seriesKey,
					label: s.label ?? (seriesKey !== "default" ? seriesKey : "value"),
					value,
					color,
					visible: seriesKey === s.key ? ctx.series.isVisible(s.key) : ctx.series.selectedKeys.isEmpty() || ctx.series.selectedKeys.isSelected(seriesKey),
					config: s
				};
			});
		}
		/** Commit a resolved data point to the tooltip state, or hide if there is none */
		function applyTooltip(point, tooltipData, options = {}) {
			if (tooltipData == null) {
				hideTooltip();
				return;
			}
			const series = resolveSeries(tooltipData);
			tooltipState.x = point.x;
			tooltipState.y = point.y;
			tooltipState.data = tooltipData;
			tooltipState.source = options.source ?? ctx.id;
			tooltipState.suppressed = options.suppressed ?? false;
			tooltipState.pointerType = options.pointerType ?? null;
			tooltipState.onChange?.();
			tooltipState.series = ctx.isStacked ? [...series].reverse() : series;
		}
		/** Distinguish the `show(e, data)` overload from `show({ point, value, data })` */
		function isPointerLike(value) {
			return typeof value?.preventDefault === "function";
		}
		function showFromEvent(e, tooltipData) {
			const point = localPoint(e, e.target.closest(".lc-root-container"));
			if (tooltipData == null && isOutsidePlotArea(point)) {
				hideTooltip();
				return;
			}
			tooltipData ??= findDataAtPoint(point);
			if (tooltipData && raiseTarget) raise(e.target);
			applyTooltip(point, tooltipData, { pointerType: getPointerType(e) });
		}
		function getPointerType(e) {
			if ("pointerType" in e && e.pointerType) return e.pointerType;
			return "touches" in e ? "touch" : "mouse";
		}
		function showFromOptions({ point, value, data, source, suppressed }) {
			let tooltipData = data ?? (value ? findDatumByValue(ctx, value, {
				mode,
				findTooltipData
			}) : void 0);
			if (tooltipData == null && point) {
				if (isOutsidePlotArea(point)) {
					hideTooltip();
					return;
				}
				tooltipData = findDataAtPoint(point);
			}
			if (tooltipData == null) {
				hideTooltip();
				return;
			}
			applyTooltip(point ?? dataCoords(ctx, tooltipData), tooltipData, {
				source,
				suppressed
			});
		}
		function showTooltip(optionsOrEvent, eventData) {
			if (!canShow()) return;
			if (isPointerLike(optionsOrEvent)) showFromEvent(optionsOrEvent, eventData);
			else showFromOptions(optionsOrEvent ?? {});
		}
		function hideTooltip() {
			if (locked) return;
			tooltipState.isHoveringTooltipArea = false;
			hideTimeoutId = setTimeout(() => {
				if (locked) return;
				if (!tooltipState.isHoveringTooltipArea && !tooltipState.isHoveringTooltipContent) {
					tooltipState.data = null;
					tooltipState.source = ctx.id;
					tooltipState.suppressed = false;
					tooltipState.onChange?.();
				}
			}, hideDelay);
		}
		derived(() => xProp != null ? accessor(xProp) : void 0);
		derived(() => yProp != null ? accessor(yProp) : void 0);
		let quadtrees = /* @__PURE__ */ new Map();
		/**
		* `point` and `radius` where the trees hold them: through the scales they were built with,
		* when the domain has moved on since
		*/
		function inTree(point, r) {
			return {
				...point,
				r
			};
		}
		/**
		* Hit rectangles for `bounds` / `band` modes, one per row.
		*
		* Takes its rows rather than reading `flatData`, because these render inside the layer — and so
		* once per panel of a faceted chart, each covering only that panel's rows.
		*/
		function rectsFor(rows) {
			if (ctx.facetBand && !ctx.radial) {
				if (rows.length === 0) return [];
				return [{
					x: min(ctx.xRange),
					y: min(ctx.yRange),
					width: max(ctx.xRange) - min(ctx.xRange),
					height: max(ctx.yRange) - min(ctx.yRange),
					data: rows[0]
				}];
			}
			if (mode === "bounds" || isBandMode) return rows.map((d) => {
				const xValue = ctx.xGet(d);
				const yValue = ctx.yGet(d);
				const x = Array.isArray(xValue) ? xValue[0] : xValue;
				const y = Array.isArray(yValue) ? yValue[0] : yValue;
				const xOffset = isScaleBand(ctx.xScale) ? ctx.xScale.padding() * ctx.xScale.step() / 2 : 0;
				const yOffset = isScaleBand(ctx.yScale) ? ctx.yScale.padding() * ctx.yScale.step() / 2 : 0;
				const fullWidth = max(ctx.xRange) - min(ctx.xRange);
				const fullHeight = max(ctx.yRange) - min(ctx.yRange);
				if (isBandMode) {
					if (isScaleBand(ctx.xScale)) return {
						x: x - xOffset,
						y: isScaleBand(ctx.yScale) ? y - yOffset : min(ctx.yRange),
						width: ctx.xScale.step(),
						height: isScaleBand(ctx.yScale) ? ctx.yScale.step() : fullHeight,
						data: d
					};
					else if (isScaleBand(ctx.yScale)) return {
						x: isScaleBand(ctx.xScale) ? x - xOffset : min(ctx.xRange),
						y: y - yOffset,
						width: isScaleBand(ctx.xScale) ? ctx.xScale.step() : fullWidth,
						height: ctx.yScale.step(),
						data: d
					};
					else if (ctx.xInterval) {
						const xVal = ctx.x(d);
						const start = ctx.xInterval.floor(xVal);
						const end = ctx.xInterval.offset(start);
						const xStart = ctx.xScale(start);
						const xEnd = ctx.xScale(end);
						return {
							x: Math.min(xStart, xEnd),
							y: isScaleBand(ctx.yScale) ? y - yOffset : min(ctx.yRange),
							width: Math.abs(xEnd - xStart),
							height: isScaleBand(ctx.yScale) ? ctx.yScale.step() : fullHeight,
							data: d
						};
					} else if (ctx.yInterval) {
						const yVal = ctx.y(d);
						const start = ctx.yInterval.floor(yVal);
						const end = ctx.yInterval.offset(start);
						const yStart = ctx.yScale(start);
						const yEnd = ctx.yScale(end);
						return {
							x: isScaleBand(ctx.xScale) ? x - xOffset : min(ctx.xRange),
							y: Math.min(yStart, yEnd),
							width: isScaleBand(ctx.xScale) ? ctx.xScale.step() : fullWidth,
							height: Math.abs(yEnd - yStart),
							data: d
						};
					} else if (Array.isArray(xValue)) return {
						x: Math.min(xValue[0], xValue[1]) - xOffset,
						y: Array.isArray(yValue) ? Math.min(yValue[0], yValue[1]) - yOffset : min(ctx.yRange),
						width: Math.abs(xValue[1] - xValue[0]),
						height: Array.isArray(yValue) ? Math.abs(yValue[1] - yValue[0]) : fullHeight,
						data: d
					};
					else if (Array.isArray(yValue)) return {
						x: min(ctx.xRange),
						y: Math.min(yValue[0], yValue[1]) - yOffset,
						width: fullWidth,
						height: Math.abs(yValue[1] - yValue[0]),
						data: d
					};
					else if (isScaleTime(ctx.xScale)) {
						const index = rows.findIndex((d2) => Number(ctx.x(d2)) === Number(ctx.x(d)));
						const nextDataPoint = index + 1 === rows.length ? max(ctx.xDomain) : ctx.x(rows[index + 1]);
						return {
							x: x - xOffset,
							y: isScaleBand(ctx.yScale) ? y - yOffset : min(ctx.yRange),
							width: (ctx.xScale(nextDataPoint) ?? 0) - (xValue ?? 0),
							height: isScaleBand(ctx.yScale) ? ctx.yScale.step() : fullHeight,
							data: d
						};
					} else if (isScaleTime(ctx.yScale)) {
						const index = rows.findIndex((d2) => Number(ctx.y(d2)) === Number(ctx.y(d)));
						const nextDataPoint = index + 1 === rows.length ? max(ctx.yDomain) : ctx.y(rows[index + 1]);
						return {
							x: isScaleBand(ctx.xScale) ? x - xOffset : min(ctx.xRange),
							y: y - yOffset,
							width: isScaleBand(ctx.xScale) ? ctx.xScale.step() : fullWidth,
							height: (ctx.yScale(nextDataPoint) ?? 0) - (yValue ?? 0),
							data: d
						};
					} else {
						console.warn("[layerchart] TooltipContext band mode requires at least one scale to be band or time.");
						return;
					}
				} else if (mode === "bounds") return {
					x: isScaleBand(ctx.xScale) || Array.isArray(xValue) ? x - xOffset : min(ctx.xRange),
					y: y - yOffset,
					width: Array.isArray(xValue) ? xValue[1] - xValue[0] : isScaleBand(ctx.xScale) ? ctx.xScale.step() : min(ctx.xRange) + x,
					height: Array.isArray(yValue) ? yValue[1] - yValue[0] : isScaleBand(ctx.yScale) ? ctx.yScale.step() : max(ctx.yRange) - y,
					data: d
				};
			}).filter((x) => x !== void 0).sort(sortFunc("x"));
			return [];
		}
		const triggerPointerEvents = derived(() => [
			"bisect-x",
			"bisect-y",
			"bisect-band",
			"quadtree",
			"quadtree-x",
			"quadtree-y"
		].includes(mode));
		/**
		* Whether a transform pointer gesture (drag or pinch) is in progress.  Pointer capture normally
		* retargets events to `TransformContext` mid-gesture, but events which arrive before capture is
		* established (ex. each new pointer of a pinch) would otherwise show/update the tooltip.
		*/
		const isTransforming = derived(() => ctx.transformState?.dragging === true || ctx.transformState?.pinching === true);
		$$renderer.push(`<div${attr_class("lc-tooltip-context svelte-1b9vnc7", void 0, { "debug": debug() && triggerPointerEvents() })}${attr_style("", {
			top: `${stringify(ctx.padding.top)}px`,
			left: `${stringify(ctx.padding.left)}px`,
			width: `${stringify(ctx.box.width)}px`,
			height: `${stringify(ctx.box.height)}px`,
			"--touch-action": touchEvents
		})}><div class="lc-tooltip-context-container svelte-1b9vnc7"${attr_style("", {
			top: `-${stringify(ctx.padding.top ?? 0)}px`,
			left: `-${stringify(ctx.padding.left ?? 0)}px`,
			width: `${stringify(ctx.containerWidth)}px`,
			height: `${stringify(ctx.containerHeight)}px`
		})}>`);
		children?.($$renderer, { state: tooltipState });
		$$renderer.push(`<!----> `);
		if (mode === "voronoi") {
			$$renderer.push("<!--[0-->");
			await_block($$renderer, import("./Voronoi.js"), () => {}, ({ default: Voronoi }) => {
				Svg($$renderer, {
					children: ($$renderer) => {
						if (Voronoi) {
							$$renderer.push("<!--[-->");
							Voronoi($$renderer, {
								x: xProp,
								y: yProp,
								r: radius,
								onpointerenter: (e, { data }) => {
									showTooltip(e, data);
								},
								onpointermove: (e, { data }) => {
									showTooltip(e, data);
								},
								onpointerleave: () => hideTooltip(),
								onpointerdown: (e) => {
									if (e.target?.hasPointerCapture(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
								},
								onclick: (e, { data }) => {
									onclick(e, { data });
								},
								classes: { path: clsx("lc-tooltip-voronoi-path", debug() && "debug") }
							});
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					},
					$$slots: { default: true }
				});
			});
			$$renderer.push(`<!--]-->`);
		} else if (mode === "bounds" || isBandMode) {
			$$renderer.push("<!--[1-->");
			{
				function children($$renderer, { facet }) {
					$$renderer.push(`<g class="lc-tooltip-rects-g"><!--[-->`);
					const each_array = ensure_array_like(rectsFor(panelData(facet)));
					for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
						let rect = each_array[$$index];
						if (ctx.radial) {
							$$renderer.push("<!--[0-->");
							await_block($$renderer, import("./Arc.js"), () => {}, ({ default: Arc }) => {
								if (Arc) {
									$$renderer.push("<!--[-->");
									Arc($$renderer, {
										innerRadius: rect.y,
										outerRadius: rect.y + rect.height,
										startAngle: rect.x,
										endAngle: rect.x + rect.width,
										class: clsx("lc-tooltip-rect", debug() && "debug"),
										onpointerenter: (e) => showTooltip(e, rect?.data),
										onpointermove: (e) => showTooltip(e, rect?.data),
										onpointerleave: () => hideTooltip(),
										onpointerdown: (e) => {
											const target = e.target;
											if (target?.hasPointerCapture(e.pointerId)) target.releasePointerCapture(e.pointerId);
										},
										onclick: (e) => {
											onclick(e, { data: rect?.data });
										}
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							});
							$$renderer.push(`<!--]-->`);
						} else $$renderer.push(`<!--[-1--><rect${attr("x", rect?.x)}${attr("y", rect?.y)}${attr("width", rect?.width)}${attr("height", rect?.height)}${attr_class(clsx$1(clsx("lc-tooltip-rect", debug() && "debug")), "svelte-1b9vnc7")}></rect>`);
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]--></g>`);
				}
				Svg($$renderer, {
					center: ctx.radial,
					children,
					$$slots: { default: true }
				});
			}
		} else if ([
			"quadtree",
			"quadtree-x",
			"quadtree-y"
		].includes(mode) && debug()) {
			$$renderer.push("<!--[2-->");
			Svg($$renderer, {
				pointerEvents: false,
				ignoreTransform: mode === "quadtree" && !!ctx.isometricMatrix,
				children: ($$renderer) => {
					ChartClipPath($$renderer, {
						children: ($$renderer) => {
							$$renderer.push(`<g class="lc-tooltip-quadtree-g"><!--[-->`);
							const each_array_1 = ensure_array_like(quadtrees.values());
							for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
								let tree = each_array_1[$$index_2];
								$$renderer.push(`<!--[-->`);
								const each_array_2 = ensure_array_like(quadtreeRects(tree, false));
								for (let $$index_1 = 0, $$length = each_array_2.length; $$index_1 < $$length; $$index_1++) {
									let rect = each_array_2[$$index_1];
									$$renderer.push(`<rect${attr("x", rect.x)}${attr("y", rect.y)}${attr("width", rect.width)}${attr("height", rect.height)}${attr_class(clsx$1(clsx("lc-tooltip-quadtree-rect", debug() && "debug")), "svelte-1b9vnc7")}></rect>`);
								}
								$$renderer.push(`<!--]-->`);
							}
							$$renderer.push(`<!--]--></g>`);
						},
						$$slots: { default: true }
					});
				},
				$$slots: { default: true }
			});
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></div></div>`);
		bind_props($$props, {
			ref: refProp,
			state: stateProp
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/color.js
/** Generator to create a new color on each call */
function* rgbColorGenerator(step = 200) {
	let nextColor = 0;
	while (nextColor < 1 << 21) {
		const r = nextColor & 127;
		const g = nextColor >> 7 & 127;
		const b = nextColor >> 14 & 127;
		nextColor += step;
		yield {
			r: r * 2,
			g: g * 2,
			b: b * 2,
			a: 255
		};
	}
	return {
		r: 0,
		g: 0,
		b: 0,
		a: 255
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/group.svelte.js
/**
* Whether `slice` was opted into by name, rather than merely covered by the default.
*
* Sharing a brush *selection* as the group's *domain* has to be asked for: the default is to
* share everything, and under that default every plain brush would zoom the whole group, which
* is not what making a selection means.  Naming `'domain'` in `publish` is that request.
*/
function optedInto(option, slice) {
	return Array.isArray(option) && option.includes(slice);
}
function allows(option, slice) {
	if (option == null || option === true) return true;
	if (option === false) return false;
	return option.includes(slice);
}
/**
* Wire a chart to a group — publishing its pointer when interacted with, and applying the group's
* pointer when another chart publishes one.
*
* Must be called during component initialization (it registers `$effect`s).
*/
function connectToChartGroup(ctx, getGroup, getMemberOptions = () => void 0) {
	/**
	* Publish — a chart the user pans or zooms shares the domain it lands on, the way one zoomed by
	* its brush does.
	*
	* Reads the domain the transform is *settling* toward rather than the animated one: applying a
	* shared domain drives this chart's transform too, and that lands on the same value, so the
	* comparison below ends the exchange rather than trading frames of two animations.
	*/
	/**
	* Drop any domain this chart had applied *from* the group.
	*
	* A publisher is skipped by its own subscribe effect, so nothing else would release what it
	* previously applied — leaving it pinned to a domain it has just replaced or cleared.  After
	* publishing, a chart shows its own zoom (via `brushXDomain`) or nothing at all.
	*/
	function releaseAppliedDomain() {
		ctx.groupXDomain = void 0;
		ctx.groupYDomain = void 0;
	}
	return {
		/**
		* Share a brush gesture with the group — as a selection, and as the group's visible domain
		* when this chart's `publish` names `'domain'` (an overview driving the others' zoom without
		* zooming itself).
		*/
		publishBrush(brush) {
			const group = getGroup();
			if (!group) return;
			const publish = getMemberOptions()?.publish;
			if (group.brushOptions && allows(publish, "brush")) {
				if (brush.active) group.setBrush({
					x: brush.x,
					y: brush.y,
					source: ctx.id
				});
				else group.clearBrush(ctx.id);
			}
			if (group.domainOptions && optedInto(publish, "domain")) {
				if (brush.active) group.setDomain({
					x: brush.x,
					y: brush.y,
					source: ctx.id
				});
				else group.clearDomain(ctx.id);
				releaseAppliedDomain();
			}
		},
		/** Share the domain this chart just zoomed to with the group */
		publishDomain(x, y) {
			const group = getGroup();
			if (!group?.domainOptions) return;
			if (!allows(getMemberOptions()?.publish, "domain")) return;
			if (x == null && y == null) group.clearDomain(ctx.id);
			else group.setDomain({
				x,
				y,
				source: ctx.id
			});
			releaseAppliedDomain();
		}
	};
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/group.js
var [_getChartGroup, _setChartGroup, _hasChartGroup] = createContext();
/**
* Get the chart group provided by an ancestor `<ChartGroup>`, or `undefined` when there is none.
*
* Charts prefer an explicit `group` prop and fall back to this.
*/
function getChartGroup() {
	return _hasChartGroup() ? _getChartGroup() : void 0;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/contexts/canvas.js
var [_getCanvasContext, _setCanvasContext, _hasCanvasContext] = createContext();
var defaultCanvasContext = {
	register: (_) => {
		return () => {};
	},
	invalidate: () => {}
};
function getCanvasContext() {
	return _hasCanvasContext() ? _getCanvasContext() : defaultCanvasContext;
}
function setCanvasContext(context) {
	return _setCanvasContext(context);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/filterObject.js
/**
* Remove undefined fields from an object
* @param obj The object to filter
* @param comparisonObk An object that, for any key, if the key is not present on that object, the
* key will be filtered out. Note, this ignores the value on that object
*/
function filterObject(obj, comparisonObj = {}) {
	return Object.fromEntries(Object.entries(obj).filter(([key, value]) => {
		return value !== void 0 && comparisonObj[key] === void 0;
	}));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/views/camera.js
/** The angles a 3D view starts at without its own */
var CAMERA_ANGLES = {
	rotate: -45,
	tilt: 60
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/geo.svelte.js
var GeoState = class {
	_propsGetter;
	_dimensionsGetter;
	#props = derived(() => this._propsGetter());
	get props() {
		return this.#props();
	}
	set props($$value) {
		return this.#props($$value);
	}
	chartWidth = 100;
	chartHeight = 100;
	transformState = null;
	transformApply = {
		rotation: false,
		scale: true,
		translate: true
	};
	#projection = derived(() => this.#build(true));
	get projection() {
		return this.#projection();
	}
	set projection($$value) {
		return this.#projection($$value);
	}
	#untransformedProjection = derived(() => this.#build(false));
	get untransformedProjection() {
		return this.#untransformedProjection();
	}
	set untransformedProjection($$value) {
		return this.#untransformedProjection($$value);
	}
	#build(transformed) {
		if (!this.props.projection) return void 0;
		const transform = transformed && this.transformState?.mode === "projection";
		const _projection = this.props.projection();
		if (this.props.fitGeojson && "fitSize" in _projection) _projection.fitSize(this.fitSizeRange, this.props.fitGeojson);
		if ("scale" in _projection) {
			if (this.props.scale) _projection.scale(this.props.scale);
			if (transform && this.transformApply.scale) _projection.scale(this.transformState.scale);
		}
		if ("rotate" in _projection) {
			if (this.props.rotate) _projection.rotate([
				this.props.rotate.yaw,
				this.props.rotate.pitch,
				this.props.rotate.roll
			]);
			if (transform && this.transformApply.rotation) _projection.rotate([
				this.transformState.translate.x,
				this.transformState.translate.y,
				this.props.rotate?.roll ?? 0
			]);
		}
		if ("translate" in _projection) {
			if (this.props.translate) _projection.translate(this.props.translate);
			else if (!this.props.fitGeojson) _projection.translate([(this._dimensionsGetter?.().width ?? this.chartWidth) / 2, (this._dimensionsGetter?.().height ?? this.chartHeight) / 2]);
			if (transform && this.transformApply.translate) _projection.translate([this.transformState.translate.x, this.transformState.translate.y]);
		}
		if (this.props.center && "center" in _projection) _projection.center(this.props.center);
		if (this.props.reflectX) _projection.reflectX(this.props.reflectX);
		if (this.props.reflectY) _projection.reflectY(this.props.reflectY);
		if (this.props.clipAngle && "clipAngle" in _projection) _projection.clipAngle(this.props.clipAngle);
		if (this.props.clipExtent && "clipExtent" in _projection) {
			const clipExtent = this.props.clipExtent === true ? [[0, 0], this.fitSizeRange] : this.props.clipExtent;
			_projection.clipExtent(clipExtent);
		}
		return _projection;
	}
	constructor(propsGetter, dimensionsGetter) {
		this._propsGetter = propsGetter;
		this._dimensionsGetter = dimensionsGetter;
	}
	#fitSizeRange = derived(() => this.props.fixedAspectRatio ? [100, 100 / this.props.fixedAspectRatio] : [this._dimensionsGetter?.().width ?? this.chartWidth, this._dimensionsGetter?.().height ?? this.chartHeight]);
	get fitSizeRange() {
		return this.#fitSizeRange();
	}
	set fitSizeRange($$value) {
		return this.#fitSizeRange($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/facet.svelte.js
function facetKey(fx, fy) {
	return JSON.stringify([fx ?? null, fy ?? null]);
}
/**
* Layout for a chart partitioned into panels.
*
* The panels divide the plot area while the position scales stay shared, which is what makes them
* comparable — so `ChartState.width` / `height` are one panel's box and `plot` is the whole plot.
*/
var FacetState = class {
	#getCtx;
	#ctx = derived(() => this.#getCtx());
	constructor(getCtx) {
		this.#getCtx = getCtx;
	}
	#x = derived(() => makeAccessor(this.#ctx().props.fx));
	get x() {
		return this.#x();
	}
	set x($$value) {
		return this.#x($$value);
	}
	#y = derived(() => makeAccessor(this.#ctx().props.fy));
	get y() {
		return this.#y();
	}
	set y($$value) {
		return this.#y($$value);
	}
	#xDomain = derived(() => facetDomain(chartDataArray(this.#ctx().data), this.x, this.#ctx().props.fxDomain));
	get xDomain() {
		return this.#xDomain();
	}
	set xDomain($$value) {
		return this.#xDomain($$value);
	}
	#yDomain = derived(() => facetDomain(chartDataArray(this.#ctx().data), this.y, this.#ctx().props.fyDomain));
	get yDomain() {
		return this.#yDomain();
	}
	set yDomain($$value) {
		return this.#yDomain($$value);
	}
	#enabled = derived(() => this.xDomain.length > 0 || this.yDomain.length > 0);
	get enabled() {
		return this.#enabled();
	}
	set enabled($$value) {
		return this.#enabled($$value);
	}
	tooltipLabel(data) {
		const option = this.#ctx().props.facet?.tooltip ?? true;
		if (option === false) return void 0;
		if (typeof option === "function") return option(data) ?? void 0;
		const parts = [this.x?.(data), this.y?.(data)].filter((v) => v != null);
		if (!parts.length) return void 0;
		return parts.length === 1 ? parts[0] : parts.join(" · ");
	}
	#xScale = derived(() => facetScale(this.xDomain, this.#ctx().plot.width, this.#ctx().props.facet?.paddingX ?? this.#ctx().props.facet?.padding ?? .1));
	get xScale() {
		return this.#xScale();
	}
	set xScale($$value) {
		return this.#xScale($$value);
	}
	#yScale = derived(() => facetScale(this.yDomain, this.#ctx().plot.height, this.#ctx().props.facet?.paddingY ?? this.#ctx().props.facet?.padding ?? .1));
	get yScale() {
		return this.#yScale();
	}
	set yScale($$value) {
		return this.#yScale($$value);
	}
	#width = derived(() => this.xScale ? this.xScale.bandwidth() : this.#ctx().plot.width);
	get width() {
		return this.#width();
	}
	set width($$value) {
		return this.#width($$value);
	}
	#height = derived(() => this.yScale ? this.yScale.bandwidth() : this.#ctx().plot.height);
	get height() {
		return this.#height();
	}
	set height($$value) {
		return this.#height($$value);
	}
	#panels = derived(() => {
		const columns = this.xDomain.length ? this.xDomain : [void 0];
		const rows = this.yDomain.length ? this.yDomain : [void 0];
		const allRows = chartDataArray(this.#ctx().data);
		const byKey = /* @__PURE__ */ new Map();
		if (this.enabled) for (const d of allRows) {
			const key = facetKey(this.x ? this.x(d) : void 0, this.y ? this.y(d) : void 0);
			const bucket = byKey.get(key);
			if (bucket) bucket.push(d);
			else byKey.set(key, [d]);
		}
		const out = [];
		for (let column = 0; column < columns.length; column++) for (let row = 0; row < rows.length; row++) {
			const fx = columns[column];
			const fy = rows[row];
			const key = facetKey(fx, fy);
			const data = this.enabled ? byKey.get(key) ?? [] : allRows;
			out.push({
				key,
				fx,
				fy,
				column,
				row,
				x: this.xScale?.(fx) ?? 0,
				y: this.yScale?.(fy) ?? 0,
				width: this.width,
				height: this.height,
				data,
				empty: data.length === 0,
				left: column === 0,
				right: column === columns.length - 1,
				top: row === 0,
				bottom: row === rows.length - 1,
				has: (r) => !this.enabled || facetKey(this.x?.(r), this.y?.(r)) === key
			});
		}
		return out;
	});
	get panels() {
		return this.#panels();
	}
	set panels($$value) {
		return this.#panels($$value);
	}
	panelAt(x, y) {
		return this.panels.find((panel) => x >= panel.x && x <= panel.x + panel.width && y >= panel.y && y <= panel.y + panel.height);
	}
};
/**
* Band scale positioning the panels along one facet axis, or `null` when not faceting on it.
*
* `paddingOuter(0)` so the grid spans the full plot area — the gap belongs *between* panels, and
* any outer margin is the chart's own padding.
*/
function facetScale(domain, size, padding) {
	if (domain.length === 0) return null;
	return band().domain(domain).range([0, size]).paddingInner(domain.length > 1 ? padding : 0).paddingOuter(0);
}
/** Distinct facet values, in the order given or the order they appear in the data */
function facetDomain(rows, accessor, explicit) {
	if (explicit) return [...explicit];
	if (!accessor) return [];
	return unique(rows.map(accessor));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/transformFit.js
/**
* Fitting a rect into view: what `zoomTo()` and a transform's `initial` place it with.  Apart from
* `TransformState` so a chart can paint its opening view before that has loaded.
*/
/**
* The view with `rect` (top-left `x` / `y`, in the marks' own coordinates) placed in a plot of
* `size`, within `scaleExtent`.  `scale` keeps that zoom rather than fitting (to centre a point).
*/
function fitTransform(rect, size, options = {}) {
	const padding = options.padding ?? 0;
	const { top = 0, right = 0, bottom = 0, left = 0 } = typeof padding === "number" ? {
		top: padding,
		right: padding,
		bottom: padding,
		left: padding
	} : padding;
	const width = Math.max(size.width - left - right, 0);
	const height = Math.max(size.height - top - bottom, 0);
	let scale = options.scale;
	if (scale == null) {
		const scaleX = rect.width > 0 ? width / rect.width : 1e400;
		const scaleY = rect.height > 0 ? height / rect.height : 1e400;
		const fit = options.fit ?? "both";
		scale = fit === "width" ? scaleX : fit === "height" ? scaleY : Math.min(scaleX, scaleY);
		if (!Number.isFinite(scale) || scale <= 0) scale = 1;
		if (options.maxScale != null) scale = Math.min(scale, options.maxScale);
		if (options.scaleExtent) scale = Math.max(options.scaleExtent[0], Math.min(options.scaleExtent[1], scale));
	}
	const align = options.align ?? "center";
	const alignX = typeof align === "string" ? align : align.x ?? "center";
	const alignY = typeof align === "string" ? align : align.y ?? "center";
	/** Where the rect's start lands, along an axis with `room` from `start` */
	const place = (at, start, room, length) => at === "start" ? start : at === "end" ? start + room - length : start + (room - length) / 2;
	return {
		scale,
		translate: {
			x: place(alignX, left, width, rect.width * scale) - (rect.x ?? 0) * scale,
			y: place(alignY, top, height, rect.height * scale) - (rect.y ?? 0) * scale
		}
	};
}
/**
* The view `initial` opens at, in a plot of `size`, or `null` while there's no size to fit to (ex.
* the chart is hidden) or it gives none
*/
function resolveInitialView(initial, size, scaleExtent) {
	if (!(size.width > 0 && size.height > 0)) return null;
	const view = initial({
		width: size.width,
		height: size.height,
		fit: (rect, options) => fitTransform(rect, size, {
			...options,
			scaleExtent
		})
	});
	if (!view) return null;
	return {
		scale: view.scale ?? 1,
		translate: view.translate ?? {
			x: 0,
			y: 0
		}
	};
}
// node_modules/.pnpm/@layerstack+svelte-state@0.1.0-next.26/node_modules/@layerstack/svelte-state/dist/mediaQueryPresets.svelte.js
var MediaQueryPresets = class {
	width(width) {
		return new MediaQuery(`(min-width: ${width}px)`);
	}
	height(height) {
		return new MediaQuery(`(min-height: ${height}px)`);
	}
	smScreen = this.width(640);
	mdScreen = this.width(768);
	lgScreen = this.width(1024);
	xlScreen = this.width(1280);
	xxlScreen = this.width(1536);
	screen = new MediaQuery("screen and (min-width: 0)");
	print = new MediaQuery("print and (min-width: 0)");
	dark = new MediaQuery("(prefers-color-scheme: dark)");
	light = new MediaQuery("(prefers-color-scheme: light)");
	motion = new MediaQuery("(prefers-reduced-motion: no-preference)");
	motionReduce = new MediaQuery("(prefers-reduced-motion: reduce)");
	landscape = new MediaQuery("(orientation: landscape)");
	portrait = new MediaQuery("(orientation: portrait)");
};
// node_modules/.pnpm/@layerstack+svelte-state@0.1.0-next.26/node_modules/@layerstack/svelte-state/dist/uniqueState.svelte.js
var UniqueState = class {
	#initial;
	current;
	constructor(initial) {
		this.#initial = initial ?? [];
		this.current = new SvelteSet(initial ?? []);
	}
	/** Clear all values */
	clear() {
		this.current.clear();
	}
	/** Reset to initial values */
	reset() {
		this.clear();
		this.addEach(this.#initial);
	}
	/** Add a value */
	add(value) {
		this.current.add(value);
	}
	/** Add multiple values */
	addEach(values) {
		for (const value of values) this.current.add(value);
	}
	/** Remove a value */
	delete(value) {
		this.current.delete(value);
	}
	/** Toggle a value */
	toggle(value) {
		if (this.current.has(value)) this.current.delete(value);
		else this.current.add(value);
	}
};
// node_modules/.pnpm/@layerstack+svelte-state@0.1.0-next.26/node_modules/@layerstack/svelte-state/dist/selectionState.svelte.js
var SelectionState = class {
	#initial;
	#selected;
	all;
	single;
	max;
	constructor(options = {}) {
		this.#initial = options.initial ?? [];
		this.#selected = new UniqueState(this.#initial);
		this.all = options.all ?? [];
		this.single = options.single ?? false;
		this.max = options.max;
	}
	get current() {
		return this.single ? Array.from(this.#selected.current)[0] ?? null : Array.from(this.#selected.current);
	}
	set current(values) {
		if (Array.isArray(values)) {
			if (this.max == null || values.length < this.max) {
				this.#selected.clear();
				this.#selected.addEach(values);
			} else throw new Error(`Too many values selected.  Current: ${values.length}, max: ${this.max}`);
		} else if (values != null) {
			this.#selected.clear();
			this.#selected.add(values);
		} else this.#selected.clear();
	}
	/** Check if a value is selected */
	isSelected(value) {
		return this.#selected.current.has(value);
	}
	/** Check if the selection is empty */
	isEmpty() {
		return this.#selected.current.size === 0;
	}
	/** Check if all values in `all` are selected */
	isAllSelected() {
		return this.all.every((v) => this.#selected.current.has(v));
	}
	/** Check if any values in `all` are selected */
	isAnySelected() {
		return this.all.some((v) => this.#selected.current.has(v));
	}
	/** Check if the selection is at the maximum */
	isMaxSelected() {
		return this.max != null ? this.#selected.current.size >= this.max : false;
	}
	/** Check if a value is disabled (max reached) */
	isDisabled(value) {
		return !this.isSelected(value) && this.isMaxSelected();
	}
	/** Clear all selected values */
	clear() {
		this.#selected.clear();
	}
	/** Reset to initial values */
	reset() {
		this.#selected.reset();
	}
	/** Toggle a value */
	toggle(value) {
		if (this.#selected.current.has(value)) {
			const prevSelected = [...this.#selected.current];
			this.#selected.clear();
			this.#selected.addEach(prevSelected.filter((v) => v != value));
		} else if (this.single) {
			this.#selected.clear();
			this.#selected.add(value);
		} else if (this.max == null || this.#selected.current.size < this.max) return this.#selected.add(value);
	}
	/** Toggle all values */
	toggleAll() {
		let values;
		if (this.isAllSelected()) values = [...this.#selected.current].filter((v) => !this.all.includes(v));
		else values = [...this.#selected.current, ...this.all];
		this.#selected.clear();
		this.#selected.addEach(values);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/series.svelte.js
var STACK_UNGROUPED = "";
function stackOffsetExpandExact(series, order) {
	expand(series, order);
	for (const layer of series) for (const point of layer) {
		if (Math.abs(point[0] - 1) < 1e-9) point[0] = 1;
		if (Math.abs(point[1] - 1) < 1e-9) point[1] = 1;
	}
}
var SeriesState = class SeriesState {
	_getSeries;
	_getStackConfig;
	#series = derived(() => this._getSeries());
	#stackConfig = derived(() => this._getStackConfig());
	selectedKeys;
	#highlightKey = null;
	/**
	* The current highlight series key for the chart.
	*/
	get highlightKey() {
		return this.#highlightKey;
	}
	set highlightKey(key) {
		this.setHighlight(key);
	}
	/**
	* Identity of whatever set the current highlight — `null` for this chart's own interaction, and
	* the id of the publishing chart (or group) when a chart group applied it.
	*
	* Compare against `null` to tell the two apart, which is what keeps an applied highlight from
	* echoing straight back out of the group.
	*/
	highlightSource = null;
	/**
	* Set the highlighted series, recording what drove it.  Assigning to `highlightKey` is the same
	* thing with no `source`, meaning this chart's own interaction.
	*/
	setHighlight(key, source = null) {
		this.#highlightKey = this.isDefaultSeries && this.#series().some((s) => s.key === key) ? null : key;
		this.highlightSource = source;
		this.onHighlightChange?.();
	}
	/**
	* Called whenever the highlight is set, whatever drove it — including re-asserting the key
	* already highlighted.  Check `highlightSource` to tell this chart's own interaction
	* (`source === null`) from a group or other caller.
	*
	* This is a notification rather than something to derive from state, for the same reason as
	* `TooltipState.onChange`: moving between two charts' legends clears the one being left and sets
	* the one being entered, so both briefly hold a local highlight and state alone cannot say which
	* one the pointer actually moved to.
	*
	* Note this is a single handler, not a subscriber list — assigning to it replaces whatever was
	* there, including a chart group's.
	*/
	onHighlightChange;
	constructor(getSeries, getStackConfig) {
		this._getSeries = getSeries;
		this._getStackConfig = getStackConfig ?? (() => null);
		const initialKeys = SeriesState.#selectedKeysFromSeries(getSeries());
		this.selectedKeys = new SelectionState({ initial: initialKeys ?? void 0 });
	}
	/**
	* Extract selected keys from series definitions.
	* Returns keys of visible series when any series has `selected: false`, or null if all are visible.
	*/
	static #selectedKeysFromSeries(series) {
		if (!series.some((s) => s.selected === false)) return null;
		return series.filter((s) => s.selected !== false).map((s) => s.key);
	}
	/**
	* Whether the stack's layers are named by the rows (an ordinal `c`) rather than by series.
	*
	* A mark then needn't name a series to draw the stack — the row it's drawing already says
	* which layer it is.
	*/
	get stacksByCategory() {
		return this.#stackConfig()?.seriesBy != null;
	}
	/**
	* How the stack accumulates, or `null` when nothing is stacked — which is the question
	* `stackLayout != null` asks.
	*
	* Narrower than `ChartState.isStacked`, which also asks whether a mark draws the stack.
	*/
	get stackLayout() {
		return this.#stackConfig()?.layout ?? null;
	}
	/**
	* Whether a series draws the top segment of its stack for a row.
	*
	* The series stack in order, so the top is the last one drawing anything — which is *not* the
	* last series in general: an `x1` sub-band or a gap in the data leaves later series out of a
	* row, and then an earlier one is what the eye sees on top.  A diverging stack runs both ways
	* from the baseline, so a row has a top on each side and both are edges.
	*
	* Read off the stack rather than off the accessors, so this agrees with what was actually
	* drawn: the stack already resolves a row to its group (sub-band, facet panel) and aligns
	* series that carry their own `data`, neither of which a bare accessor could do.  A segment
	* spanning nothing counts as absent, since it draws nothing.
	*/
	isStackTop(key, d) {
		const config = this.#stackConfig();
		const keys = config?.seriesBy ? this.#categoryKeys() : this.visibleSeries.map((s) => s.key);
		const rowKey = config?.seriesBy ? config.seriesBy(d) : key;
		const span = this.#stackValueFor(rowKey, d);
		if (span == null || span[0] === span[1]) return false;
		/** The end farther from the baseline — which side of it the segment is stacked on, and how far */
		const outerOf = (s) => Math.abs(s[1]) >= Math.abs(s[0]) ? s[1] : s[0];
		const outer = outerOf(span);
		return !keys.some((k) => {
			if (k === rowKey) return false;
			const other = this.#stackValueFor(k, d);
			if (other == null || other[0] === other[1]) return false;
			const otherOuter = outerOf(other);
			return Math.sign(otherOuter) === Math.sign(outer) && Math.abs(otherOuter) > Math.abs(outer);
		});
	}
	/**
	* Build wide-format data from per-series data arrays for d3 stack().
	* Each row has a category key and one property per series key with that series' value.
	*/
	#alignSeriesData() {
		const config = this.#stackConfig();
		if (!config) return [];
		const keyByAcc = accessor(config.keyBy);
		const visibleSeries = this.visibleSeries;
		const categoryMap = new InternMap();
		for (const s of visibleSeries) {
			if (!s.data) continue;
			const valueAcc = accessor(s.value ?? config.valueAccessor ?? s.key);
			for (const d of s.data) {
				const catKey = keyByAcc(d);
				if (!categoryMap.has(catKey)) categoryMap.set(catKey, { __key: catKey });
				categoryMap.get(catKey)[s.key] = valueAcc(d) ?? 0;
			}
		}
		for (const row of categoryMap.values()) for (const s of visibleSeries) if (!(s.key in row)) row[s.key] = 0;
		return Array.from(categoryMap.values());
	}
	/**
	* The stack's layers when the rows name them, bottom first — hidden categories dropped so the
	* ones left close the gap rather than stacking above an empty band.
	*/
	#categoryKeys = derived(() => {
		const keys = this.#stackConfig()?.seriesKeys;
		if (!keys) return [];
		return this.selectedKeys.isEmpty() ? keys : keys.filter((k) => this.selectedKeys.isSelected(k));
	});
	/**
	* Long rows pivoted into the wide shape `stack()` wants — one row per `keyBy` value, with a
	* column per category.
	*/
	#alignCategoryData(rows) {
		const config = this.#stackConfig();
		const keyByAcc = accessor(config.keyBy);
		const valueAcc = accessor(config.valueAccessor);
		const seriesBy = config.seriesBy;
		const byCategory = new InternMap();
		for (const d of rows) {
			const catKey = keyByAcc(d);
			let row = byCategory.get(catKey);
			if (!row) {
				row = { __key: catKey };
				byCategory.set(catKey, row);
			}
			row[seriesBy(d)] = valueAcc(d) ?? 0;
		}
		return Array.from(byCategory.values());
	}
	/**
	* Computed stack data using InternMap for value-based lookup.
	* Outer map: categoryValue -> InternMap<seriesKey, [y0, y1]>
	*/
	#buildStack(rows) {
		const config = this.#stackConfig();
		if (!config) return null;
		const offset = config.layout === "stackExpand" ? stackOffsetExpandExact : config.layout === "stackDiverging" ? diverging : none$1;
		if (config.seriesBy) {
			const keys = this.#categoryKeys();
			const categoryRows = rows ?? config.data ?? [];
			if (keys.length === 0 || categoryRows.length === 0) return null;
			const wide = this.#alignCategoryData(categoryRows);
			const stacked = stack().keys(keys).value((d, key) => d[key] ?? 0).offset(offset)(wide);
			const byCategory = new InternMap();
			for (let i = 0; i < wide.length; i++) {
				const layers = /* @__PURE__ */ new Map();
				for (let k = 0; k < keys.length; k++) layers.set(keys[k], stacked[k][i]);
				byCategory.set(wide[i].__key, layers);
			}
			return byCategory;
		}
		const visibleKeys = this.visibleSeries.map((s) => s.key);
		const hasSeparateData = this.visibleSeries.some((s) => s.data != null);
		const data = rows ?? (hasSeparateData ? this.#alignSeriesData() : config.data ?? []);
		if (visibleKeys.length === 0 || data.length === 0) return null;
		const keyByAcc = accessor(config.keyBy);
		const stackResult = stack().keys(visibleKeys).value((d, key) => {
			if (hasSeparateData) return d[key] ?? 0;
			const s = this.#series().find((s) => s.key === key);
			return accessor(s.value ?? config.valueAccessor ?? s.key)(d) ?? 0;
		}).offset(offset)(data);
		const map = new InternMap();
		for (let i = 0; i < data.length; i++) {
			const d = data[i];
			const catKey = hasSeparateData ? d.__key : keyByAcc(d);
			const seriesMap = /* @__PURE__ */ new Map();
			for (let seriesIdx = 0; seriesIdx < visibleKeys.length; seriesIdx++) seriesMap.set(visibleKeys[seriesIdx], stackResult[seriesIdx][i]);
			map.set(catKey, seriesMap);
		}
		return map;
	}
	/**
	* Stacked `[y0, y1]` per row, as `groupKey -> categoryValue -> seriesKey`.
	*
	* One stack per group rather than one overall: the rows of a facet panel stack among
	* themselves, and a category repeated across panels keeps a separate total in each.
	*/
	#stackMap = derived(() => {
		const config = this.#stackConfig();
		if (!config) return null;
		const groupBy = config.groupBy;
		if (!groupBy) {
			const single = this.#buildStack();
			return single && /* @__PURE__ */ new Map([[STACK_UNGROUPED, single]]);
		}
		const data = this.visibleSeries.some((s) => s.data != null) ? this.#alignSeriesData() : config.data ?? [];
		const out = /* @__PURE__ */ new Map();
		for (const [groupKey, rows] of group(data, groupBy)) {
			const built = this.#buildStack(rows);
			if (built) out.set(groupKey, built);
		}
		return out.size > 0 ? out : null;
	});
	/**
	* Get stack [y0, y1] values for a data point in a specific series.
	* Returns null if stacking is not enabled or series/data not found.
	*/
	getStackValue(seriesKey, d) {
		const config = this.#stackConfig();
		return this.#stackValueFor(config?.seriesBy ? config.seriesBy(d) : seriesKey, d);
	}
	/**
	* The stacked span for a series at a category value, for callers holding the value rather than
	* the row it came from — an annotation placed at `x: someDate`, say.
	*
	* Only reaches the ungrouped stack: a facet panel or sub-band needs the row to say which one.
	*/
	getStackValueAt(seriesKey, keyValue) {
		return this.#stackMap()?.get(STACK_UNGROUPED)?.get(keyValue)?.get(seriesKey) ?? null;
	}
	/** The span of a named layer for a row, whatever named it */
	#stackValueFor(key, d) {
		if (!this.#stackMap() || !this.#stackConfig()) return null;
		const config = this.#stackConfig();
		const groupKey = config.groupBy ? config.groupBy(d) : STACK_UNGROUPED;
		const catKey = accessor(config.keyBy)(d);
		return this.#stackMap().get(groupKey)?.get(catKey)?.get(key) ?? null;
	}
	/**
	* Collect every stacked [y0, y1] value across `rows` for the visible series.
	*
	* Calling `getStackValue()` once per row per series rebuilds the `keyBy`
	* accessor and re-reads the `#stackMap`/`#stackConfig` deriveds O(rows × series)
	* times. Hoisting both out of the loop measured ~5.5x faster across 30–1000 rows.
	*/
	getStackedValues(rows) {
		const stackMap = this.#stackMap();
		const config = this.#stackConfig();
		if (!stackMap || !config) return [];
		const keyByAcc = accessor(config.keyBy);
		const groupBy = config.groupBy;
		const visibleKeys = config.seriesBy ? this.#categoryKeys() : this.visibleSeries.map((s) => s.key);
		const values = [];
		for (const d of rows) {
			const seriesMap = stackMap.get(groupBy ? groupBy(d) : STACK_UNGROUPED)?.get(keyByAcc(d));
			if (!seriesMap) continue;
			for (const key of visibleKeys) {
				const stackValue = seriesMap.get(key);
				if (stackValue) values.push(stackValue[0], stackValue[1]);
			}
		}
		return values;
	}
	/**
	* Create stack-aware y0/y1 accessor functions for a series.
	* Use these in Area, Bars, etc. when stacking is enabled.
	*/
	/** `seriesKey` is optional — with the layers named by the rows, it's the row that decides */
	getStackAccessors(seriesKey) {
		return {
			y0: (d) => this.getStackValue(seriesKey, d)?.[0] ?? 0,
			y1: (d) => this.getStackValue(seriesKey, d)?.[1] ?? 0,
			/** Returns the [y0, y1] tuple, useful for Bars */
			value: (d) => this.getStackValue(seriesKey, d)
		};
	}
	/**
	* Get all series for the chart.
	*/
	get series() {
		return this.#series();
	}
	/**
	* What a mark reads `seriesKey`'s values with: its `value`, or else its `key`, naming a field of
	* the chart's rows.  `undefined` without such a series, or for one with its own `data` and no
	* `value` (read with the chart's accessors).
	*/
	valueAccessor(seriesKey) {
		const series = seriesKey == null ? void 0 : this.#series().find((s) => s.key === seriesKey);
		return series?.value ?? (series?.data ? void 0 : series?.key);
	}
	/**
	* Get only visible series for the chart.
	*/
	get visibleSeries() {
		return this.#series().filter((s) => this.isVisible(s.key));
	}
	/**
	* Check if series is visible
	*/
	isVisible(seriesKey) {
		if (this.isDefaultSeries) return true;
		return this.selectedKeys.isEmpty() || this.selectedKeys.isSelected(seriesKey);
	}
	/**
	* Check if the series is the default
	*/
	get isDefaultSeries() {
		return this.#series().length === 0 || this.#series().length === 1 && this.#series()[0].key === "default";
	}
	/**
	* Check if series is highlighted
	* Changing default to `true` is useful to determine if series should be faded
	*/
	isHighlighted(seriesKey, defaultValue = false) {
		if (this.#highlightKey === null) return defaultValue;
		else return this.#highlightKey === seriesKey;
	}
	get allSeriesData() {
		return this.#series().flatMap((s) => s.data?.map((d) => ({
			seriesKey: s.key,
			...d
		}))).filter((d) => d);
	}
	/**
	* Get data from only visible series (filtered by selectedKeys).
	* Use this for domain calculations when series can be shown/hidden.
	*/
	get visibleSeriesData() {
		return this.visibleSeries.flatMap((s) => s.data?.map((d) => ({
			seriesKey: s.key,
			...d
		}))).filter((d) => d);
	}
	#cScale = derived(
		/**
		* Ordinal scale mapping series key to its declared color, or `null` when no series declares one
		* (or the series are the implicit default).
		*
		* Backs `ChartState.cScale` when nothing configures one, so `series` is the single source of
		* truth for the marks and the legend alike, without restating the palette as `cDomain`/`cRange`.
		*/
		() => {
			if (this.isDefaultSeries) return null;
			const colored = this.#series().filter((s) => s.color != null);
			if (colored.length === 0) return null;
			return ordinal().domain(colored.map((s) => s.key)).range(colored.map((s) => s.color)).unknown(void 0);
		}
	);
	get cScale() {
		return this.#cScale();
	}
	set cScale($$value) {
		return this.#cScale($$value);
	}
	get allSeriesColors() {
		return this.#series().map((s) => s.color).filter((c) => c != null);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/padding.svelte.js
var SIDES = [
	"top",
	"right",
	"bottom",
	"left"
];
var NO_SIDES = [];
var ZERO = {
	top: 0,
	right: 0,
	bottom: 0,
	left: 0
};
function isAutoSide(value) {
	return value === "auto" || typeof value === "function";
}
/** How long an `'auto'` side waits for the room reserved in it to settle before shrinking, in ms */
var SHRINK_DELAY = 150;
/**
* A chart's padding: the `padding` prop resolved to pixels per side, with its `'auto'` sides (or
* functions of what fits) sized to the room the axes reserve outside the plot.
*/
var PaddingState = class {
	#getProps;
	constructor(getProps) {
		this.#getProps = getProps;
	}
	#autoSides = derived(
		/**
		* The sides sized to fit what the axes draw outside the plot: set to `'auto'`, or a function of
		* what `'auto'` would be.  Empty when none are, so an axis knows not to measure.
		*/
		() => {
			const padding = this.#getProps().padding;
			if (padding === "auto" || typeof padding === "function") return SIDES;
			if (padding == null || typeof padding !== "object") return NO_SIDES;
			const sides = SIDES.filter((side) => isAutoSide(padding[side]));
			return sides.length ? sides : NO_SIDES;
		}
	);
	get autoSides() {
		return this.#autoSides();
	}
	set autoSides($$value) {
		return this.#autoSides($$value);
	}
	#reserved = /* @__PURE__ */ new Map();
	#applied = null;
	#shrink;
	#painted = false;
	reserve(key, room) {
		const previous = this.#reserved.get(key);
		if (previous && SIDES.every((side) => previous[side] === room[side])) return;
		this.#reserved.set(key, { ...room });
		this.#apply();
	}
	/** Release the room `key` reserved (ex. an axis unmounted or hidden) */
	release(key) {
		if (this.#reserved.delete(key)) this.#apply();
	}
	#apply() {
		clearTimeout(this.#shrink);
		const reserved = this.#reservedRoom();
		const applied = run(() => this.#applied);
		if (!reserved || !applied) {
			this.#applied = reserved;
			if (reserved && typeof requestAnimationFrame !== "undefined") {
				this.#painted = false;
				requestAnimationFrame(() => this.#painted = true);
			}
			return;
		}
		if (SIDES.some((side) => reserved[side] > applied[side])) this.#applied = Object.fromEntries(SIDES.map((side) => [side, Math.max(applied[side], reserved[side])]));
		if (SIDES.some((side) => reserved[side] < applied[side])) {
			if (!this.#painted) {
				this.#applied = reserved;
				return;
			}
			this.#shrink = setTimeout(() => {
				this.#applied = this.#reservedRoom();
			}, SHRINK_DELAY);
		}
	}
	/** The most room reserved on each side, or `null` with nothing reserved */
	#reservedRoom() {
		const reserved = [...this.#reserved.values()];
		if (!reserved.length) return null;
		return Object.fromEntries(SIDES.map((side) => [side, Math.max(0, ...reserved.map((room) => room[side]))]));
	}
	#current = derived(
		/** The padding, in pixels per side */
		() => {
			const props = this.#getProps();
			let paddingProp = props.padding;
			const hasChartChildrenLayout = !props.children;
			const effectiveAxis = props.axis ?? (hasChartChildrenLayout ? true : false);
			const defaults = !props.radial && effectiveAxis ? defaultChartPadding({
				axis: effectiveAxis,
				legend: props.legend
			}) : void 0;
			const autoSides = this.autoSides;
			if (autoSides !== NO_SIDES) {
				const applied = this.#applied;
				const sides = typeof paddingProp === "object" ? paddingProp : {};
				const resolved = { ...ZERO };
				for (const side of SIDES) {
					const value = typeof paddingProp === "object" ? sides[side] : paddingProp;
					if (!autoSides.includes(side)) {
						resolved[side] = value ?? 0;
						continue;
					}
					let auto = applied?.[side] ?? defaults?.[side] ?? 0;
					if (side === "bottom" && applied && props.legend) auto += defaultChartPadding({
						axis: "y",
						legend: true
					}).bottom;
					resolved[side] = typeof value === "function" ? value(auto) : auto;
				}
				return resolved;
			} else if (paddingProp == null) paddingProp = defaults;
			paddingProp = paddingProp ?? {};
			if (typeof paddingProp === "number") return {
				...ZERO,
				top: paddingProp,
				right: paddingProp,
				bottom: paddingProp,
				left: paddingProp
			};
			return {
				...ZERO,
				...paddingProp
			};
		}
	);
	get current() {
		return this.#current();
	}
	set current($$value) {
		return this.#current($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/chart.svelte.js
var EMPTY_SERIES = [];
var SiblingOrder = class {
	version = 0;
	/** Whether the first children have mounted, so any after them mounted late */
	settled = false;
	#pass = -1;
	#next = 0;
	#requested = false;
	/** The next child's position in this pass */
	position() {
		if (this.#pass !== this.version) {
			this.#pass = this.version;
			this.#next = 0;
		}
		return this.#next++;
	}
	/** Renumber the children (once, after this tick's mounts), then have `onOrder` sort them */
	request(onOrder) {
		if (this.#requested) return;
		this.#requested = true;
		queueMicrotask(() => {
			this.#requested = false;
			this.version++;
			onOrder();
		});
	}
};
var siblingOrders = /* @__PURE__ */ new WeakMap();
/** Svelte context key for tracking the nearest parent ComponentNode. */
var [_getParentNode, _setParentNode, _hasParentNode] = createContext();
/** Mark info is "empty" when none of the fields the chart uses for series /
* domain inference are populated. Pixel-mode primitives produce empty info
* since they have no string/function accessors and no own data. */
/** The grid's first panel — the one that registers marks on every panel's behalf */
function isFirstPanel(facet) {
	return facet.column === 0 && facet.row === 0;
}
function isEmptyMarkInfo(info) {
	return Object.values(info).every((value) => !value);
}
/** `padding` in pixels scaled by `k`, as is when `k` is `1` */
function scaleFloorPadding(padding, k) {
	return k === 1 || !padding ? padding : padding.map((p) => p * k);
}
/** One axis of {@link transformForBrush}, as a fraction of the base domain */
function zoomForAxis(domain, from, to) {
	if (from == null || to == null) return void 0;
	if (typeof domain[0] === "string") {
		const startIdx = domain.indexOf(from);
		const selected = domain.indexOf(to) + 1 - startIdx;
		if (selected <= 0 || domain.length === 0) return void 0;
		return {
			scale: domain.length / selected,
			offset: startIdx / domain.length
		};
	}
	const baseMin = +domain[0];
	const baseRange = +domain[1] - baseMin;
	const selectedRange = +to - +from;
	if (selectedRange <= 0 || baseRange <= 0) return void 0;
	return {
		scale: baseRange / selectedRange,
		offset: (+from - baseMin) / baseRange
	};
}
/**
* The scale/translate that brings `brush` into view, given the untransformed domains and plot size.
*
* Pure, so the same maths serves `zoomToBrush()` and the initial transform a chart renders with
* before `TransformContext` has loaded.
*/
function transformForBrush(brush, axis, base) {
	if (axis !== "x" && axis !== "both") return void 0;
	const x = zoomForAxis(base.xDomain, brush.x[0], brush.x[1]);
	if (!x) return void 0;
	let translateY = 0;
	if (axis === "both") {
		const y = zoomForAxis(base.yDomain, brush.y[0], brush.y[1]);
		if (y) translateY = -y.offset * base.height * x.scale;
	}
	return {
		scale: x.scale,
		translate: {
			x: -x.offset * base.width * x.scale,
			y: translateY
		}
	};
}
var ChartState = class ChartState {
	/**
	* Stable identity for this chart instance.  Used to attribute state changes to their
	* originating chart (ex. so a chart can ignore the echo of its own update when synchronized
	* with others).
	*
	* Defaults to an opaque symbol.  Pass `id` to `Chart` to supply your own, which makes the
	* identity comparable from outside — ex. `group.pointer.source === 'requests'` to tell which
	* chart in a group is currently driving it.
	*/
	id;
	props;
	/**
	* Domain this chart zoomed to from its own brush (`zoomOnBrush`), which takes precedence over
	* `props.xDomain` / `props.yDomain`.  Set by `Chart` on brush end.
	*/
	brushXDomain;
	brushYDomain;
	/**
	* Domain shared by a chart group, applied only when nothing more specific is set.  This chart's
	* own brush zoom wins (it is direct interaction), and so does an explicitly supplied
	* `props.xDomain` — a sibling chart must not silently override a domain the app controls.
	*
	* Written by `connectToChartGroup`; not intended to be set directly.
	*/
	groupXDomain;
	groupYDomain;
	geoState;
	transformState = null;
	/** A `zoomToBrush()` that arrived before `transformState` existed, standing in until it does */
	#initialZoom;
	/**
	* Pan / zoom set on `transform` before `transformState` existed (ex. by an effect as the chart
	* mounted), painted meanwhile and taken up by `TransformContext` once it loads
	*/
	#pendingTransform = null;
	/** Stands in for `transformState` on a chart with a `transform`, until it loads */
	#placeholderTransform;
	tooltipState = null;
	brushState = null;
	seriesState;
	_containerWidth = 100;
	_containerHeight = 100;
	isMounted = false;
	/**
	* Whether the container has been measured, so the scales describe the real layout rather than
	* the placeholder above.
	*
	* Marks read the scales as they are *constructed* — a motion baseline, an initial position — and
	* those reads happen once. Building them against the placeholder leaves a mark animating out of
	* a 100×100 corner instead of the layout it belongs to, so `Chart` holds its subtree back until
	* this is true.
	*/
	isMeasured = false;
	_markInfosRaw = [];
	_markInfosVersion = 0;
	/** Bumped by marks registered from components; only the effect that coalesces them reads it */
	_markInfosPending = 0;
	_nextMarkId = 0;
	/** Reactive accessor — reads _markInfosVersion to create a reactive dependency,
	* returns the plain array so items are never wrapped in Svelte proxies.
	*
	* When a geo projection is active, strips x/y/data from mark info — those
	* values are geographic coordinates handled by the projection, not xScale/yScale.
	* seriesKey/color/label are preserved so marks can still contribute to legends. */
	get _markInfos() {
		this._markInfosVersion;
		if (this.geoState.props.projection) return this._markInfosRaw.map(({ _id, info }) => ({
			_id,
			info: {
				seriesKey: info.seriesKey,
				color: info.color,
				label: info.label,
				zExtent: info.zExtent
			}
		}));
		return this._markInfosRaw;
	}
	/**
	* Register a mark with the chart. The MarkInfo snapshot is stored directly
	* (not inside $derived) so chart deriveds can read _markInfos without creating
	* circular references. Returns a cleanup function to call on unmount.
	*
	* For use in tests or synchronous contexts. In components, use `registerComponent` with `markInfo`.
	*/
	registerMark(info) {
		return this._addMark(info, () => this._markInfosVersion++);
	}
	_addMark(info, changed) {
		const id = ++this._nextMarkId;
		this._markInfosRaw.push({
			_id: id,
			info
		});
		changed();
		return () => {
			const idx = this._markInfosRaw.findIndex((r) => r._id === id);
			if (idx !== -1) this._markInfosRaw.splice(idx, 1);
			changed();
		};
	}
	/**
	* Register a component tree node. Call at the top level of a component's <script> block.
	* Sets self as context for children, handles canvas deps/cleanup, and mark registration.
	*/
	registerComponent(options) {
		const { name, kind, canvasRender, markInfo, paintByDepth } = options;
		const parent = _hasParentNode() ? _getParentNode() : null;
		let insideCompositeMark = false;
		let ancestor = parent;
		while (ancestor) {
			if (ancestor.kind === "composite-mark") {
				insideCompositeMark = true;
				break;
			}
			ancestor = ancestor.parent;
		}
		const node = {
			id: Symbol(name),
			kind,
			name,
			parent,
			children: [],
			canvasRender,
			insideCompositeMark,
			paintByDepth
		};
		if (parent) parent.children.push(node);
		_setParentNode(node);
		const canvasCtx = canvasRender ? getCanvasContext() : null;
		if (parent) {
			let order = siblingOrders.get(parent);
			if (!order) {
				const created = order = new SiblingOrder();
				siblingOrders.set(parent, created);
				queueMicrotask(() => created.settled = true);
			}
			const siblings = order;
			if (siblings.settled) {
				const canvas = canvasCtx ?? getCanvasContext();
				siblings.request(() => {
					parent.reordered = true;
					canvas.invalidate();
				});
			}
		}
		if (canvasRender) {
			canvasRender.deps;
			canvasCtx.invalidate();
		}
		const facetPanel = getFacetPanel();
		const isRepeatedPanel = facetPanel != null && !isFirstPanel(facetPanel());
		if (markInfo && !insideCompositeMark && !isRepeatedPanel) isEmptyMarkInfo(run(markInfo));
		return node;
	}
	_removeComponentNode(node) {
		if (node.parent) {
			const idx = node.parent.children.indexOf(node);
			if (idx >= 0) node.parent.children.splice(idx, 1);
		}
	}
	containerRef;
	_xDomainMotion = null;
	_yDomainMotion = null;
	_xDomainIsDate = false;
	_yDomainIsDate = false;
	#meta = derived(() => this.props.meta ?? {});
	get meta() {
		return this.#meta();
	}
	set meta($$value) {
		return this.#meta($$value);
	}
	constructor(props, settings) {
		this.props = props;
		if (settings) this.#settings = settings;
		this.id = props.id ?? Symbol("Chart");
		this.geoState = new GeoState(() => this.props.geo ?? {}, () => ({
			width: this.width,
			height: this.height
		}));
		this.facetState = new FacetState(() => this);
		this.seriesState = new SeriesState(() => {
			const explicit = this.props.series;
			if (explicit) return explicit;
			const valueAxis = this.valueAxis;
			const chartValueProp = this.#valueProp;
			const chartValueKeys = Array.isArray(chartValueProp) ? chartValueProp.filter((k) => typeof k === "string") : typeof chartValueProp === "string" ? [chartValueProp] : [];
			const chartHasOwnData = this.props.data != null && (!Array.isArray(this.props.data) || this.props.data.length > 0);
			const implicitSeries = [];
			for (const { info } of this._markInfos) {
				const valueAccessor = valueAxis === "y" ? info.y : valueAxis === "z" ? info.z : info.x;
				const key = info.seriesKey ?? (typeof valueAccessor === "string" ? valueAccessor : void 0);
				if (!key) continue;
				if (chartValueKeys.includes(key) && (chartHasOwnData || !info.data)) continue;
				if (implicitSeries.some((s) => s.key === key)) continue;
				implicitSeries.push({
					key,
					color: info.color,
					label: info.label,
					value: valueAccessor,
					data: info.data
				});
			}
			return implicitSeries.length > 0 ? implicitSeries : EMPTY_SERIES;
		}, () => {
			const layout = this.seriesLayout;
			if (!layout || !layout.startsWith("stack")) return null;
			const series = this.props.series ?? [];
			const keyBy = this.valueAxis === "x" ? this.props.y : this.props.x;
			return {
				layout,
				data: series.some((s) => s.data != null) ? void 0 : chartDataArray(this.props.data),
				keyBy,
				valueAccessor: this.#valueProp,
				groupBy: this.#stackGroupBy(),
				...this.cGroups ? {
					seriesBy: this.cKey,
					seriesKeys: this.cGroups ?? []
				} : null
			};
		});
		const motionProp = props.motion;
		if (motionProp) {
			const resolved = parseMotionProp(motionProp);
			this._xDomainMotion = createControlledMotion([], resolved);
			this._yDomainMotion = createControlledMotion([], resolved);
		}
	}
	#containerWidth = derived(() => this.props.width ?? this._containerWidth);
	get containerWidth() {
		return this.#containerWidth();
	}
	set containerWidth($$value) {
		return this.#containerWidth($$value);
	}
	#containerHeight = derived(() => this.props.height ?? this._containerHeight);
	get containerHeight() {
		return this.#containerHeight();
	}
	set containerHeight($$value) {
		return this.#containerHeight($$value);
	}
	#sourceData = derived(() => {
		const propsData = this.props.data;
		if (propsData != null && (!Array.isArray(propsData) || propsData.length > 0)) return propsData;
		if (this.seriesState?.visibleSeriesData?.length) return this.seriesState.visibleSeriesData;
		return [];
	});
	/**
	* The colour column a mark named in its own `fill` / `stroke` — `<Circle fill="island">` — for a
	* chart that declared no `c` of its own.
	*
	* Only the domain and per-row lookups follow from this.  `cGroups` deliberately does not, so an
	* implied channel can't start naming a legend, filtering rows, or splitting a stack: those are
	* what `ChartState.data` is built from, and `data` is read while marks are still registering.
	* A colour never decides *which* marks render, so deriving one from the registry can't change
	* the set being registered — the same reason `flatData` can read it.
	*/
	#impliedC = derived(() => {
		if (this.props.c != null) return void 0;
		const first = chartDataArray(this.#sourceData())[0];
		if (first == null) return void 0;
		let key;
		for (const { info } of this._markInfos) {
			const named = colorPropDataKey(info.color, first);
			if (named == null) continue;
			if (key != null && key !== named) return void 0;
			key = named;
		}
		return key;
	});
	#cChannel = derived(() => this.props.c ?? this.#impliedC());
	get cChannel() {
		return this.#cChannel();
	}
	set cChannel($$value) {
		return this.#cChannel($$value);
	}
	#cGroups = derived(() => {
		if (this.props.c == null) return null;
		const configured = this.props.series ?? [];
		if (configured.length > 1 || configured.length === 1 && configured[0].key !== "default") return null;
		if (typeof this.props.c !== "string") return null;
		const domain = Array.isArray(this.cDomain) ? this.cDomain : null;
		const first = domain?.[0];
		return typeof first === "string" || typeof first === "boolean" ? domain : null;
	});
	get cGroups() {
		return this.#cGroups();
	}
	set cGroups($$value) {
		return this.#cGroups($$value);
	}
	#seriesLayout = derived(() => {
		const layout = this.props.seriesLayout ?? "auto";
		if (layout !== "auto") return layout;
		const first = chartDataArray(this.#sourceData())[0];
		for (const value of [this.props.y, this.props.x]) {
			if (Array.isArray(value)) return "overlap";
			if (value != null && first != null && Array.isArray(accessor(value)(first))) return "overlap";
		}
		const configured = this.props.series ?? [];
		if (this.#valueProp == null && configured.length === 0) return "overlap";
		return configured.length > 1 || this.cGroups != null ? "stackDiverging" : "overlap";
	});
	get seriesLayout() {
		return this.#seriesLayout();
	}
	set seriesLayout($$value) {
		return this.#seriesLayout($$value);
	}
	#isStacked = derived(() => {
		if (this.seriesState.stackLayout == null) return false;
		const marks = this._markInfos;
		if (marks.length === 0) return !this.seriesLayoutAuto;
		return marks.some(({ info }) => this.#drawsStack(info));
	});
	get isStacked() {
		return this.#isStacked();
	}
	set isStacked($$value) {
		return this.#isStacked($$value);
	}
	#drawsStack(info) {
		return !!info.stacks && (info.seriesKey != null || this.seriesState.stacksByCategory) && !(this.seriesLayoutAuto && info.data != null);
	}
	#seriesLayoutAuto = derived(() => (this.props.seriesLayout ?? "auto") === "auto");
	get seriesLayoutAuto() {
		return this.#seriesLayoutAuto();
	}
	set seriesLayoutAuto($$value) {
		return this.#seriesLayoutAuto($$value);
	}
	stackAccessorsFor(options) {
		const { seriesKey, ownData = false, stacksImplicitly = false } = options;
		if (this.series.stackLayout == null) return null;
		if (this.seriesLayoutAuto && (!stacksImplicitly || ownData)) return null;
		if (!seriesKey && !this.series.stacksByCategory) return null;
		return this.series.getStackAccessors(seriesKey);
	}
	/**
	* An area's bottom (`y0`) and top (`y1`), from the first of:
	* - the stack it's in (areas stack by nature, see `stackAccessorsFor()`)
	* - its series' value: a `[y0, y1]` pair, or its top over the baseline
	* - the chart's `y={[0, 1]}` pair (ex. rows from d3's `stack()`)
	* - the chart's `y` over the baseline (`yBaseline`, or the bottom of the y domain)
	*
	* So everything measuring an area (ex. `Labels`' `layout="shape"`) measures the one `Area` draws.
	*/
	areaAccessorsFor(options) {
		const { seriesKey, ownData } = options;
		const stack = this.stackAccessorsFor({
			seriesKey,
			ownData,
			stacksImplicitly: true
		});
		if (stack) return {
			y0: stack.y0,
			y1: stack.y1
		};
		const value = this.series.valueAccessor(seriesKey);
		if (Array.isArray(value)) return {
			y0: accessor(value[0]),
			y1: accessor(value[1])
		};
		const [bottom, top] = Array.isArray(this.config.y) ? this.config.y : [];
		return {
			y0: bottom === 0 ? (d) => this.y(d)[0] : () => this.props.yBaseline ?? min(this.yScale.domain()),
			y1: value ? accessor(value) : top === 1 ? (d) => this.y(d)[1] : this.y
		};
	}
	/**
	* A value re-read against the stack — the top of `seriesKey`'s segment at `keyValue`.
	*
	* An annotation naming a series carries that series' own value, which is only where it's drawn
	* when nothing stacks.  Returns the value unchanged when no series is named, when the chart
	* isn't stacked, or when the stack holds nothing at that category — a facet panel or sub-band,
	* where the category alone can't say which stack is meant.
	*/
	stackedValue(seriesKey, keyValue, value) {
		if (seriesKey == null || !this.isStacked) return value;
		return this.series.getStackValueAt(seriesKey, keyValue)?.[1] ?? value;
	}
	#cKey = derived(
		/**
		* The row's key on the `c` channel — its legend swatch — or `null` when the chart's `series`
		* name the legend's items instead.  The category beside `cGet`'s color.
		*
		* `c` doubles as the series channel when nothing else divides the data — what colors the marks
		* groups them.  Marks fade and the legend hides against this the way they do against a series
		* key, so a legend backed by an ordinal `c` scale acts on what it names — as `PieChart` already
		* does with its slices.
		*
		* Distinct from `g`, which groups the *paths* a `Spline` / `Area` draws: a chart can set both
		* (`g="id"` with `c="group"`), and it's `c` the legend names.
		*/
		() => this.cGroups ? (d) => this.c(d) : () => null
	);
	get cKey() {
		return this.#cKey();
	}
	set cKey($$value) {
		return this.#cKey($$value);
	}
	#data = derived(() => {
		const data = this.#sourceData();
		const selected = this.seriesState?.selectedKeys;
		if (!this.cGroups || !selected || selected.isEmpty() || !Array.isArray(data)) return data;
		return data.filter((d) => selected.isSelected(this.c(d)));
	});
	get data() {
		return this.#data();
	}
	set data($$value) {
		return this.#data($$value);
	}
	#flatData = derived(() => {
		const base = this.props.flatData ?? this.data;
		const extra = [];
		const seen = /* @__PURE__ */ new Set();
		for (const { info } of this._markInfos) {
			if (!info.data || seen.has(info.data)) continue;
			seen.add(info.data);
			const key = info.seriesKey ?? (typeof info.y === "string" ? info.y : void 0);
			if (key && this.seriesState?.series.some((s) => s.key === key && s.data === info.data)) continue;
			extra.push(...info.data);
		}
		if (extra.length === 0) return base;
		return [...base, ...extra];
	});
	get flatData() {
		return this.#flatData();
	}
	set flatData($$value) {
		return this.#flatData($$value);
	}
	#_xScaleProp = derived(() => {
		if (this.props.xScale) return this.props.xScale;
		if (this.props.xInterval) return time();
		if (this.props.bandPadding != null && this.valueAxis === "y") return band().padding(this.props.bandPadding);
		return autoScale(this.brushXDomain ?? this.props.xDomain ?? this.groupXDomain, this.flatData, this.x);
	});
	get _xScaleProp() {
		return this.#_xScaleProp();
	}
	set _xScaleProp($$value) {
		return this.#_xScaleProp($$value);
	}
	#_yScaleProp = derived(() => {
		if (this.props.yScale) return this.props.yScale;
		if (this.props.yInterval) return time();
		if (this.props.bandPadding != null && this.valueAxis === "x") return band().padding(this.props.bandPadding);
		return autoScale(this.brushYDomain ?? this.props.yDomain ?? this.groupYDomain, this.flatData, this.y);
	});
	get _yScaleProp() {
		return this.#_yScaleProp();
	}
	set _yScaleProp($$value) {
		return this.#_yScaleProp($$value);
	}
	#_zScaleProp = derived(() => {
		return this.props.zScale ?? autoScale(this.props.zDomain, this.flatData, this.props.z);
	});
	get _zScaleProp() {
		return this.#_zScaleProp();
	}
	set _zScaleProp($$value) {
		return this.#_zScaleProp($$value);
	}
	#_rScaleProp = derived(() => this.props.rScale ?? sqrt$1());
	get _rScaleProp() {
		return this.#_rScaleProp();
	}
	set _rScaleProp($$value) {
		return this.#_rScaleProp($$value);
	}
	#xRangeProp = derived(() => this.props.xRange ? this.props.xRange : this.props.radial ? [0, 2 * Math.PI] : void 0);
	get xRangeProp() {
		return this.#xRangeProp();
	}
	set xRangeProp($$value) {
		return this.#xRangeProp($$value);
	}
	#yRangeProp = derived(() => this.props.yRange ?? (this.props.radial ? ({ height }) => [0, height / 2] : void 0));
	get yRangeProp() {
		return this.#yRangeProp();
	}
	set yRangeProp($$value) {
		return this.#yRangeProp($$value);
	}
	#_xScaleRange = derived(() => {
		if (this.#transform()?.mode === "domain" && (this.#transform().axis === "x" || this.#transform().axis === "both") && isScaleBand(this._xScaleProp) && this.width > 0) {
			const { scale, translate } = this.#transform();
			return [translate.x, translate.x + this.width * scale];
		}
		return this.xRangeProp;
	});
	get _xScaleRange() {
		return this.#_xScaleRange();
	}
	set _xScaleRange($$value) {
		return this.#_xScaleRange($$value);
	}
	#_yScaleRange = derived(() => {
		if (this.#transform()?.mode === "domain" && (this.#transform().axis === "y" || this.#transform().axis === "both") && isScaleBand(this._yScaleProp) && this.height > 0) {
			const { scale, translate } = this.#transform();
			return [translate.y, translate.y + this.height * scale];
		}
		return this.yRangeProp;
	});
	get _yScaleRange() {
		return this.#_yScaleRange();
	}
	set _yScaleRange($$value) {
		return this.#_yScaleRange($$value);
	}
	#yReverse = derived(() => !isScaleBand(this._yScaleProp) && !isScaleTime(this._yScaleProp));
	get yReverse() {
		return this.#yReverse();
	}
	set yReverse($$value) {
		return this.#yReverse($$value);
	}
	resolveAccessor(axis) {
		const axisAccessor = axis === "x" ? this.props.x : this.props.y;
		if (axisAccessor) return makeAccessor(axisAccessor);
		else if (this.valueAxis === axis && this.seriesState && !this.seriesState.isDefaultSeries) return accessor(this.seriesState.series.map((s) => s.value ?? s.key));
		const markAxisKeys = [];
		for (const { info } of this._markInfos) {
			const markKey = axis === "x" ? info.x : info.y;
			if (typeof markKey === "string" && !markAxisKeys.includes(markKey)) markAxisKeys.push(markKey);
		}
		if (markAxisKeys.length > 0) return accessor(markAxisKeys.length === 1 ? markAxisKeys[0] : markAxisKeys);
		return makeAccessor(axisAccessor);
	}
	#x = derived(() => this.resolveAccessor("x"));
	get x() {
		return this.#x();
	}
	set x($$value) {
		return this.#x($$value);
	}
	#y = derived(() => this.resolveAccessor("y"));
	get y() {
		return this.#y();
	}
	set y($$value) {
		return this.#y($$value);
	}
	#z = derived(() => makeAccessor(this.props.z));
	get z() {
		return this.#z();
	}
	set z($$value) {
		return this.#z($$value);
	}
	#r = derived(() => makeAccessor(this.props.r));
	get r() {
		return this.#r();
	}
	set r($$value) {
		return this.#r($$value);
	}
	#c = derived(() => accessor(this.cChannel));
	get c() {
		return this.#c();
	}
	set c($$value) {
		return this.#c($$value);
	}
	#x1 = derived(() => makeAccessor(this.props.x1));
	get x1() {
		return this.#x1();
	}
	set x1($$value) {
		return this.#x1($$value);
	}
	#y1 = derived(() => makeAccessor(this.props.y1));
	get y1() {
		return this.#y1();
	}
	set y1($$value) {
		return this.#y1($$value);
	}
	#stackGroupBy = derived(() => {
		const facet = this.facetState.enabled ? this.facetState : null;
		const subBand = this.props.x1 != null ? this.x1 : this.props.y1 != null ? this.y1 : null;
		const row = this.valueAxis === "z" ? this.y : null;
		if (!facet && !subBand && !row) return void 0;
		return (d) => JSON.stringify([
			facet ? facetKey(facet.x?.(d), facet.y?.(d)) : null,
			subBand ? subBand(d) ?? null : null,
			row ? row(d) ?? null : null
		]);
	});
	#filteredExtents = derived(() => filterObject(snapshot(this.props.extents ?? {})));
	get filteredExtents() {
		return this.#filteredExtents();
	}
	set filteredExtents($$value) {
		return this.#filteredExtents($$value);
	}
	#activeGetters = derived(() => ({
		x: this.x,
		y: this.y,
		z: this.z,
		r: this.r
	}));
	get activeGetters() {
		return this.#activeGetters();
	}
	set activeGetters($$value) {
		return this.#activeGetters($$value);
	}
	paddingState = new PaddingState(() => this.props);
	get padding() {
		return this.paddingState.current;
	}
	/** @deprecated Use `paddingState.autoSides` */
	get autoPaddingSides() {
		return this.paddingState.autoSides;
	}
	#box = derived(() => {
		const top = this.padding.top;
		const right = this.containerWidth - this.padding.right;
		const bottom = this.containerHeight - this.padding.bottom;
		const left = this.padding.left;
		const width = right - left;
		const height = bottom - top;
		if (this.props.verbose === true) {
			if (width <= 0 && this.isMounted === true) console.warn(`[LayerChart] Target div has zero or negative width (${width}). Did you forget to set an explicit width in CSS on the container?`);
			if (height <= 0 && this.isMounted === true) console.warn(`[LayerChart] Target div has zero or negative height (${height}). Did you forget to set an explicit width in CSS on the container?`);
		}
		return {
			top,
			left,
			bottom,
			right,
			width,
			height
		};
	});
	get box() {
		return this.#box();
	}
	set box($$value) {
		return this.#box($$value);
	}
	facetState;
	get facet() {
		return this.facetState;
	}
	#facetBand = derived(
		/**
		* Whether the facet panel is the band the tooltip resolves to — `facet` mode, asked for.
		*
		* A band scale inside a panel groups the same way `x1` / `y1` do inside a band, so it can be
		* read either way: `band` resolves to a bar, and `facet` to the panel around it — the highlight
		* marking the whole panel and the tooltip listing its rows, which is what a group of a few bars
		* wants.  Asked for rather than inferred from the presence of `fx`, so that faceting a chart
		* doesn't quietly change what its tooltip points at.
		*
		* Configured series rule it back out: each row then carries the whole set rather than one
		* sub-band's share of it, so a band already *is* a row, and one rect over the panel would
		* resolve every hover in it to the panel's first row.
		*/
		() => this.facetState.enabled && this.tooltip.mode === "facet" && this.seriesState.isDefaultSeries
	);
	get facetBand() {
		return this.#facetBand();
	}
	set facetBand($$value) {
		return this.#facetBand($$value);
	}
	#width = derived(() => this.facetState.width);
	get width() {
		return this.#width();
	}
	set width($$value) {
		return this.#width($$value);
	}
	#height = derived(() => this.facetState.height);
	get height() {
		return this.#height();
	}
	set height($$value) {
		return this.#height($$value);
	}
	#settings = defaultSettings;
	#view = derived(() => resolveView(this.props.view !== void 0 ? this.props.view : this.#settings.view));
	get view() {
		return this.#view();
	}
	set view($$value) {
		return this.#view($$value);
	}
	#isometric = derived(() => this.view?.type === "isometric" ? this.view.isometric : null);
	get isometric() {
		return this.#isometric();
	}
	set isometric($$value) {
		return this.#isometric($$value);
	}
	#viewOptions = derived(() => this.view?.options ?? null);
	#viewTransform = derived(() => !!this.view && !!this.props.transform?.mode && this.props.transform.mode !== "none" && (!this.props.geo?.projection || this.props.transform.mode === "canvas"));
	get viewTransform() {
		return this.#viewTransform();
	}
	set viewTransform($$value) {
		return this.#viewTransform($$value);
	}
	get isometricTransform() {
		return this.viewTransform && !!this.isometric;
	}
	/** The view's `rotate` / `tilt`, with its defaults */
	#propAngles = derived(() => {
		const options = this.#viewOptions() ?? {};
		const defaults = this.view?.type === "isometric" ? {
			rotate: -45,
			tilt: ISOMETRIC_TILT
		} : CAMERA_ANGLES;
		return {
			rotate: options.rotate ?? defaults.rotate,
			tilt: options.tilt ?? defaults.tilt
		};
	});
	/**
	* The angles eased by the view's `motion`, read once from the first view that has one (a chart
	* may start without a view).  `null` until then, following the angles as given.
	*/
	#angles = null;
	/** The view's angles, eased by their `motion`; a transform rotates the view from these */
	get viewAngles() {
		return this.#angles?.current ?? this.#propAngles();
	}
	/** The `isometric` angles (see `viewAngles`) */
	get isometricAngles() {
		return this.viewAngles;
	}
	/**
	* Where the view is turned to: the transform's rotation while it drives the view, else the
	* view's angles.  What a 3D layer points its camera along.
	*/
	get viewRotation() {
		const rotation = this.viewTransform ? this.transformState?.rotation : null;
		return rotation ? {
			rotate: rotation.x,
			tilt: rotation.y
		} : this.viewAngles;
	}
	/**
	* The resolved `isometric` options, with the transform's rotation when it drives the view.
	* `null` when the chart is flat.
	*/
	#isometricOptions = derived(() => {
		const isometric = this.isometric;
		let options = this.view?.type === "isometric" ? this.view.options : null;
		if (!isometric || !options) return null;
		options = {
			...options,
			...this.viewRotation
		};
		if (typeof options.aspect === "number") return options;
		return {
			...options,
			aspect: isometric.autoIsometricAspect({
				scale: this._xScaleProp,
				domain: this._baseXDomain
			}, {
				scale: this._yScaleProp,
				domain: this._baseYDomain
			})
		};
	});
	/**
	* The translate keeping what's at the middle of the plot there as the `isometric` view turns
	* `from` one rotation `to` another (`x` the turn, `y` the tilt) under a pan and zoom, so a drag
	* turns the view about what's been panned to rather than the floor's centre.  The point it turns
	* about is halfway up the box, as the view is centred on the box (the floor and what rises off
	* it): unpanned, the box's middle, so the view turns in place however tall it is.
	*/
	isometricPivot(from, to, translate, scale) {
		const isometric = this.isometric;
		const options = this.#isometricOptions();
		if (!isometric || !options) return translate;
		return isometric.isometricPivot({
			options,
			box: this.box,
			footprint: this.#isometricFootprint(),
			depthAt: (floor) => this.#zDepthFor(floor)
		}, from, to, translate, scale);
	}
	/** A radial chart draws a circle, which turns without growing — fit it as one */
	#isometricFootprint = derived(() => this.props.radial ? "disc" : "rect");
	#isometricFloor = derived(
		/**
		* The floor an `isometric` chart lays out on in place of the plot area, at the view's `aspect` so
		* resizing scales it rather than stretching it.  `null` when the chart is flat.
		*/
		() => {
			const options = this.#isometricOptions();
			if (!options || !this.isometric) return null;
			return this.isometric.fitIsometricFloor(options, this.box.width, this.box.height, {
				footprint: this.#isometricFootprint(),
				depthAt: (floor) => this.#zDepthFor(floor)
			});
		}
	);
	get isometricFloor() {
		return this.#isometricFloor();
	}
	set isometricFloor($$value) {
		return this.#isometricFloor($$value);
	}
	#cameraFloor = derived(() => {
		const view = this.view;
		if (!view || view.type === "isometric") return null;
		return view.camera.floor(view.options, {
			box: this.box,
			radial: !!this.props.radial,
			projected: !!this.props.geo?.projection,
			x: () => ({
				scale: this._xScaleProp,
				domain: this._baseXDomain
			}),
			y: () => ({
				scale: this._yScaleProp,
				domain: this._baseYDomain
			})
		});
	});
	#plot = derived(() => this.isometricFloor ?? this.#cameraFloor() ?? {
		width: this.box.width,
		height: this.box.height
	});
	get plot() {
		return this.#plot();
	}
	set plot($$value) {
		return this.#plot($$value);
	}
	_viewFloorMatrix = null;
	_viewTurnRate = null;
	#isometricMatrix = derived(() => {
		const options = this.#isometricOptions();
		if (!options || !this.isometric) return null;
		return this.isometric.createIsometricMatrix(options, this.plot, this.box, {
			depth: this.zDepth,
			footprint: this.#isometricFootprint()
		});
	});
	get isometricMatrix() {
		return this.#isometricMatrix();
	}
	set isometricMatrix($$value) {
		return this.#isometricMatrix($$value);
	}
	#zDepthFor(floor) {
		if (!this.#hasHeight()) return 0;
		const range = this.props.zRange;
		const numbers = (typeof range === "function" ? range(floor) : range ?? [0, Math.min(floor.width, floor.height) / 2]).filter((v) => typeof v === "number");
		return numbers.length ? Math.max(0, ...numbers) : 0;
	}
	#isometricLift = derived(
		/**
		* Where raising a point by one pixel of `z` moves it on the flat plot (see `isometricLift`), or
		* `null` when the chart is flat.
		*/
		() => {
			const options = this.#isometricOptions();
			return options && this.isometric ? this.isometric.isometricLift(options) : null;
		}
	);
	get isometricLift() {
		return this.#isometricLift();
	}
	set isometricLift($$value) {
		return this.#isometricLift($$value);
	}
	backToFront(items, at) {
		const list = [...items];
		const m = this.isometricMatrix;
		if (!m) return list;
		const depth = new Map(list.map((item) => {
			const [x, y] = at(item);
			return [item, m.b * x + m.d * y];
		}));
		return list.sort((a, b) => depth.get(a) - depth.get(b));
	}
	/** Whether anything rises off the floor: a `z` channel, or a `zRange` for marks' own heights */
	#hasHeight = derived(() => this.props.z != null || this.props.zRange != null);
	#zDepth = derived(
		/** The tallest height in pixels anything rises off the floor: the top of the `z` range */
		() => {
			if (!this.#hasHeight()) return 0;
			const range = this.zScale.range().filter((v) => typeof v === "number");
			return range.length ? Math.max(0, ...range) : 0;
		}
	);
	get zDepth() {
		return this.#zDepth();
	}
	set zDepth($$value) {
		return this.#zDepth($$value);
	}
	#layerMatrix = derived(() => {
		const isometric = this.isometricMatrix;
		const transform = this.transform;
		if (transform.mode !== "canvas") return isometric;
		const { scale: k, translate } = transform;
		const zoom = {
			a: k,
			b: 0,
			c: 0,
			d: k,
			e: translate.x,
			f: translate.y
		};
		return isometric ? multiplyMatrix(zoom, isometric) : zoom;
	});
	/**
	* The `canvas` pan and zoom along one axis only, for a layer pinned on the other (`'x'` pins x,
	* following y), or `null` without a `canvas` transform
	*/
	axisTransformMatrix(pinned) {
		const transform = this.transform;
		if (transform.mode !== "canvas") return null;
		const { scale: k, translate } = transform;
		return pinned === "x" ? {
			a: 1,
			b: 0,
			c: 0,
			d: k,
			e: 0,
			f: translate.y
		} : {
			a: k,
			b: 0,
			c: 0,
			d: 1,
			e: translate.x,
			f: 0
		};
	}
	/**
	* The matrix a layer draws through: the `canvas` pan and zoom, the `isometric` view, then the
	* layer's `center` translate (on the floor, so a radial chart turns with the rest).  `null` when
	* nothing applies.  Inverted, it maps a pointer back to the scales.
	*
	* `ignoreTransform` of `'x'` or `'y'` keeps the layer pinned along that axis: it follows the
	* `canvas` pan and zoom along the other only, without the `isometric` view.
	*/
	layerMatrix({ ignoreTransform = false, center = false } = {}) {
		const base = ignoreTransform === true ? null : ignoreTransform ? this.axisTransformMatrix(ignoreTransform) : this.#layerMatrix();
		const x = center === true || center === "x" ? this.width / 2 : 0;
		const y = center === true || center === "y" ? this.height / 2 : 0;
		if (!x && !y) return base;
		const translate = {
			a: 1,
			b: 0,
			c: 0,
			d: 1,
			e: x,
			f: y
		};
		return base ? multiplyMatrix(base, translate) : translate;
	}
	#extents = derived(() => {
		const scaleLookup = {
			x: {
				scale: this._xScaleProp,
				sort: this.props.xDomainSort
			},
			y: {
				scale: this._yScaleProp,
				sort: this.props.yDomainSort
			},
			z: {
				scale: this._zScaleProp,
				sort: this.props.zDomainSort
			},
			r: {
				scale: this._rScaleProp,
				sort: this.props.rDomainSort
			}
		};
		const getters = filterObject(this.activeGetters, this.filteredExtents);
		const activeScales = Object.fromEntries(Object.keys(getters).map((k) => [k, scaleLookup[k]]));
		if (Object.keys(getters).length > 0) return {
			...calcScaleExtents(this.flatData, getters, activeScales),
			...this.filteredExtents
		};
		else return {};
	});
	get extents() {
		return this.#extents();
	}
	set extents($$value) {
		return this.#extents($$value);
	}
	_computeTransformDomain(baseDomain, translate, scale, dimension) {
		if (baseDomain.length < 2 || dimension <= 0) return baseDomain;
		const d0 = baseDomain[0];
		const d1 = baseDomain[1];
		const isDate = d0 instanceof Date;
		if (!isDate && typeof d0 !== "number") return baseDomain;
		const numMin = isDate ? d0.getTime() : d0;
		const range = (isDate ? d1.getTime() : d1) - numMin;
		if (!isFinite(range) || range === 0) return baseDomain;
		const f0 = -translate / scale / dimension;
		const f1 = (dimension - translate) / scale / dimension;
		const newMin = numMin + f0 * range;
		const newMax = numMin + f1 * range;
		return isDate ? [new Date(newMin), new Date(newMax)] : [newMin, newMax];
	}
	/**
	* Auto-derive baseline for an axis based on valueAxis.
	* The value axis gets baseline=0 (unless time scale), the category axis gets none.
	*/
	_autoBaseline(axis) {
		const valueAxis = this.props.valueAxis;
		if (valueAxis == null || this.props.bandPadding == null) return void 0;
		if (valueAxis === axis) return isScaleTime(axis === "x" ? this._xScaleProp : this._yScaleProp) ? void 0 : 0;
	}
	/**
	* Every non-null value the visible series contribute to `axis`'s domain.
	*
	* Inlines what `data.flatMap(acc).filter((v) => v != null)` would do —
	* an array-valued accessor returns one array per datum, hence the single
	* level of flattening — to avoid the intermediate arrays.
	*/
	#getAxisSeriesValues(axis) {
		const seriesState = this.seriesState;
		if (!seriesState || seriesState.isDefaultSeries) return [];
		const axisAccessor = axis === "x" ? this.props.x : this.props.y;
		const values = [];
		for (const s of seriesState.visibleSeries) {
			const acc = accessor(s.value ?? axisAccessor ?? s.key);
			for (const d of s.data ?? chartDataArray(this.data)) {
				const value = acc(d);
				if (Array.isArray(value)) {
					for (const v of value) if (v != null) values.push(v);
				} else if (value != null) values.push(value);
			}
		}
		return values;
	}
	/**
	* Memoized per axis. `resolveDomain` re-runs whenever the registered marks
	* change — each `_markInfosVersion` bump — so recollecting these inline
	* made that cost O(series × rows) every time. Only the mark loop in
	* `resolveDomain` depends on `_markInfos`; these values don't, so the
	* repeated calls reuse them.
	*/
	#xSeriesValues = derived(() => this.#getAxisSeriesValues("x"));
	#ySeriesValues = derived(() => this.#getAxisSeriesValues("y"));
	resolveDomain(axis) {
		const brushDomain = axis === "x" ? this.brushXDomain : this.brushYDomain;
		const propDomain = axis === "x" ? this.props.xDomain : this.props.yDomain;
		const groupDomain = axis === "x" ? this.groupXDomain : this.groupYDomain;
		const domain = brushDomain ?? (propDomain !== void 0 ? propDomain : groupDomain);
		const interval = axis === "x" ? this.props.xInterval : this.props.yInterval;
		const explicitBaseline = axis === "x" ? this.props.xBaseline : this.props.yBaseline;
		const baseline = explicitBaseline !== void 0 ? explicitBaseline : this._autoBaseline(axis);
		const axisAccessor = axis === "x" ? this.props.x : this.props.y;
		if (domain !== void 0) return domain;
		if (this.valueAxis === axis && this.seriesState) {
			if (this.isStacked) {
				const marks = this._markInfos;
				const stacked = this.seriesState.getStackedValues(chartDataArray(this.data));
				const beside = [];
				for (const { info } of marks) {
					if (this.#drawsStack(info)) continue;
					const markAccessor = axis === "y" ? info.y : info.x;
					if (!markAccessor) continue;
					const rows = info.data ?? chartDataArray(this.data);
					beside.push(...rows.flatMap(accessor(markAccessor)));
				}
				const values = beside.length ? [...stacked, ...beside].filter((v) => v != null) : stacked;
				if (values.length > 0) return extent(values);
			}
			if (!this.seriesState.isDefaultSeries) {
				const seriesValues = axis === "x" ? this.#xSeriesValues() : this.#ySeriesValues();
				const extraMarkValues = [];
				for (const { info } of this._markInfos) {
					if (!info.data) continue;
					const infoKey = info.seriesKey ?? (typeof info.y === "string" ? info.y : void 0);
					if (infoKey && this.seriesState.visibleSeries.some((s) => s.key === infoKey && s.data === info.data)) continue;
					const markAccessor = (axis === "y" ? info.y : info.x) ?? axisAccessor;
					if (markAccessor) extraMarkValues.push(...info.data.flatMap(accessor(markAccessor)));
				}
				const allValues = extraMarkValues.length ? [...seriesValues, ...extraMarkValues].filter((v) => v != null) : seriesValues;
				if (allValues.length > 0) {
					if (baseline != null) return [min([baseline, min(allValues)]), max([baseline, max(allValues)])];
					return extent(allValues);
				}
			}
		}
		if (interval != null && Array.isArray(this.data) && this.data.length > 0) {
			const lastValue = accessor(axisAccessor)(this.data[this.data.length - 1]);
			return [null, interval.offset(lastValue)];
		}
		if (baseline != null && Array.isArray(this.data)) {
			const values = this.data.flatMap(accessor(axisAccessor));
			return [min([baseline, min(values)]), max([baseline, max(values)])];
		}
	}
	#_xDomain = derived(() => this.resolveDomain("x"));
	get _xDomain() {
		return this.#_xDomain();
	}
	set _xDomain($$value) {
		return this.#_xDomain($$value);
	}
	#_yDomain = derived(() => this.resolveDomain("y"));
	get _yDomain() {
		return this.#_yDomain();
	}
	set _yDomain($$value) {
		return this.#_yDomain($$value);
	}
	#_baseXDomain = derived(() => calcDomain("x", this.extents, this._xDomain));
	get _baseXDomain() {
		return this.#_baseXDomain();
	}
	set _baseXDomain($$value) {
		return this.#_baseXDomain($$value);
	}
	#_baseYDomain = derived(() => calcDomain("y", this.extents, this._yDomain));
	get _baseYDomain() {
		return this.#_baseYDomain();
	}
	set _baseYDomain($$value) {
		return this.#_baseYDomain($$value);
	}
	#_isBandDomainTransform = derived(() => {
		const transform = this.props.transform;
		if (transform?.mode !== "domain") return false;
		const axis = transform.axis ?? "both";
		return axis !== "y" && isScaleBand(this._xScaleProp) || axis !== "x" && isScaleBand(this._yScaleProp);
	});
	get _isBandDomainTransform() {
		return this.#_isBandDomainTransform();
	}
	set _isBandDomainTransform($$value) {
		return this.#_isBandDomainTransform($$value);
	}
	#_transformScaleExtent = derived(() => {
		const extent = this.props.transform?.scaleExtent;
		if (!this._isBandDomainTransform) return extent;
		return [Math.max(1, extent?.[0] ?? 1), extent?.[1] ?? 1e400];
	});
	get _transformScaleExtent() {
		return this.#_transformScaleExtent();
	}
	set _transformScaleExtent($$value) {
		return this.#_transformScaleExtent($$value);
	}
	#_initialTransform = derived(() => {
		const initial = this.props.transform?.initial;
		if (initial && !this.#initialZoom) return resolveInitialView(initial, {
			width: this.width,
			height: this.height
		}, this._transformScaleExtent) ?? void 0;
		const zoom = this.#initialZoom ?? (this.props.transform?.initialDomain ? {
			brush: {
				x: this.props.transform.initialDomain.x ?? [null, null],
				y: this.props.transform.initialDomain.y ?? [null, null]
			},
			axis: this.props.transform.axis ?? "x"
		} : void 0);
		if (!zoom) return void 0;
		return transformForBrush(zoom.brush, zoom.axis, {
			xDomain: this._baseXDomain,
			yDomain: this._baseYDomain,
			width: this.width,
			height: this.height
		});
	});
	get _initialTransform() {
		return this.#_initialTransform();
	}
	set _initialTransform($$value) {
		return this.#_initialTransform($$value);
	}
	#transform = derived(() => {
		if (this.transformState) return this.transformState;
		const props = this.props.transform;
		if (!props) return void 0;
		const initial = this._initialTransform;
		const pending = this.#pendingTransform;
		if (!initial && !pending) return void 0;
		return {
			mode: props.mode ?? "none",
			axis: props.axis ?? "both",
			scale: pending?.scale ?? initial?.scale ?? 1,
			translate: pending?.translate ?? initial?.translate ?? {
				x: 0,
				y: 0
			}
		};
	});
	/**
	* The domain a `mode: 'domain'` transform narrows an axis to, at one of its two positions —
	* where it sits now, and where it is heading.  Any other mode leaves the axis alone.
	*
	* The two only differ while the transform itself animates (`transform.motion`).  Drawing follows
	* `'current'`, so the chart moves with the animation; anything sharing the domain follows
	* `'target'`, or it would publish every frame the animation passes through and have whoever
	* listens re-aim at each one.
	*/
	#transformDomain(axis, at) {
		const base = axis === "x" ? this._baseXDomain : this._baseYDomain;
		const transform = this.#transform();
		if (transform?.mode !== "domain") return base;
		if (transform.axis !== axis && transform.axis !== "both") return base;
		const size = axis === "x" ? this.width : this.height;
		if (!(size > 0)) return base;
		const target = at === "target" && this.transformState ? this.transformState : null;
		const scale = target ? target.targetScale : transform.scale;
		const translate = target ? target.targetTranslate : transform.translate;
		return this._computeTransformDomain(base, translate[axis], scale, size);
	}
	#_targetXDomain = derived(() => this.#transformDomain("x", "current"));
	get _targetXDomain() {
		return this.#_targetXDomain();
	}
	set _targetXDomain($$value) {
		return this.#_targetXDomain($$value);
	}
	#_targetYDomain = derived(() => this.#transformDomain("y", "current"));
	get _targetYDomain() {
		return this.#_targetYDomain();
	}
	set _targetYDomain($$value) {
		return this.#_targetYDomain($$value);
	}
	#_transformTargetXDomain = derived(() => this.#transformDomain("x", "target"));
	get _transformTargetXDomain() {
		return this.#_transformTargetXDomain();
	}
	set _transformTargetXDomain($$value) {
		return this.#_transformTargetXDomain($$value);
	}
	#_transformTargetYDomain = derived(() => this.#transformDomain("y", "target"));
	get _transformTargetYDomain() {
		return this.#_transformTargetYDomain();
	}
	set _transformTargetYDomain($$value) {
		return this.#_transformTargetYDomain($$value);
	}
	#xDomain = derived(() => {
		if (this._xDomainMotion) {
			const animated = this._xDomainMotion.current;
			if (this._xDomainIsDate) return animated.map((v) => new Date(v));
			return animated;
		}
		return this._targetXDomain;
	});
	get xDomain() {
		return this.#xDomain();
	}
	set xDomain($$value) {
		return this.#xDomain($$value);
	}
	#yDomain = derived(() => {
		if (this._yDomainMotion) {
			const animated = this._yDomainMotion.current;
			if (this._yDomainIsDate) return animated.map((v) => new Date(v));
			return animated;
		}
		return this._targetYDomain;
	});
	get yDomain() {
		return this.#yDomain();
	}
	set yDomain($$value) {
		return this.#yDomain($$value);
	}
	#zDomain = derived(() => {
		if (this.props.zDomain === void 0 && this.valueAxis === "z" && this.isStacked) {
			const stacked = this.seriesState.getStackedValues(chartDataArray(this.data));
			if (stacked.length > 0) {
				const [min, max] = extent(stacked);
				return [Math.min(0, min), Math.max(0, max)];
			}
		}
		const domain = calcDomain("z", this.extents, this.props.zDomain);
		if (this.props.zDomain !== void 0) return domain;
		const marks = this.#markZExtent();
		if (!Array.isArray(domain) || domain.length !== 2) return marks ? [Math.min(0, marks[0]), Math.max(0, marks[1])] : domain;
		const [min, max] = domain;
		if (typeof min !== "number" || typeof max !== "number") return domain;
		return [Math.min(0, min, marks?.[0] ?? min), Math.max(0, max, marks?.[1] ?? max)];
	});
	get zDomain() {
		return this.#zDomain();
	}
	set zDomain($$value) {
		return this.#zDomain($$value);
	}
	#markZExtent = derived(() => {
		let result = null;
		for (const { info } of this._markInfos) {
			const range = info.zExtent;
			if (!range) continue;
			result = result ? [Math.min(result[0], range[0]), Math.max(result[1], range[1])] : [range[0], range[1]];
		}
		return result;
	});
	#rDomain = derived(() => calcDomain("r", this.extents, this.props.rDomain));
	get rDomain() {
		return this.#rDomain();
	}
	set rDomain($$value) {
		return this.#rDomain($$value);
	}
	#subBandDomain(value) {
		const values = chartDataArray(this.data).map(value);
		if (values.length > 0 && typeof values[0] === "number") return extent(values);
		return unique(values);
	}
	/**
	* An explicit `x1Domain` / `y1Domain`, with the sub-bands of hidden series dropped.
	*
	* A sub-band belongs to a series only when it *names* one: `seriesLayout="group"` puts series
	* keys in this domain, while `x1` / `y1` as a data accessor puts data values in it (and the
	* implicit `default` series names nothing at all).  Filtering values that were never series
	* keys empties the domain, leaving the sub-band scale with nothing to position bars against.
	*/
	#visibleSubBandDomain(domain) {
		if (!Array.isArray(domain)) return domain;
		const seriesKeys = new Set(this.seriesState.series.map((s) => s.key));
		if (seriesKeys.size === 0) return domain;
		const visibleKeys = new Set(this.seriesState.visibleSeries.map((s) => s.key));
		return domain.filter((key) => !seriesKeys.has(key) || visibleKeys.has(key));
	}
	#x1Domain = derived(() => {
		if (this.props.x1Domain) return this.#visibleSubBandDomain(this.props.x1Domain);
		if (this.x1) return this.#subBandDomain(this.x1);
		if (this.seriesLayout === "group" && this.valueAxis === "y") return this.seriesState.visibleSeries.map((s) => s.key);
	});
	get x1Domain() {
		return this.#x1Domain();
	}
	set x1Domain($$value) {
		return this.#x1Domain($$value);
	}
	#y1Domain = derived(() => {
		if (this.props.y1Domain) return this.#visibleSubBandDomain(this.props.y1Domain);
		if (this.y1) return this.#subBandDomain(this.y1);
		if (this.seriesLayout === "group" && this.valueAxis === "x") return this.seriesState.visibleSeries.map((s) => s.key);
	});
	get y1Domain() {
		return this.#y1Domain();
	}
	set y1Domain($$value) {
		return this.#y1Domain($$value);
	}
	#cDomain = derived(() => {
		if (this.props.cDomain) return this.props.cDomain;
		const values = chartDataArray(this.#sourceData()).map(this.c);
		if (values.length > 0 && typeof values[0] === "number") return extent(values);
		return unique(values);
	});
	get cDomain() {
		return this.#cDomain();
	}
	set cDomain($$value) {
		return this.#cDomain($$value);
	}
	#snappedPadding = derived(() => snapshot(this.props.xPadding));
	get snappedPadding() {
		return this.#snappedPadding();
	}
	set snappedPadding($$value) {
		return this.#snappedPadding($$value);
	}
	#floorScale = derived(() => {
		const floor = this.isometricFloor;
		if (!floor || !this.box.width || !this.box.height) return 1;
		return Math.max(floor.width / this.box.width, floor.height / this.box.height);
	});
	get floorScale() {
		return this.#floorScale();
	}
	set floorScale($$value) {
		return this.#floorScale($$value);
	}
	#xPadding = derived(() => scaleFloorPadding(this.snappedPadding, this.floorScale));
	#yPadding = derived(() => scaleFloorPadding(this.props.yPadding, this.floorScale));
	#snappedExtents = derived(() => snapshot(this.extents));
	get snappedExtents() {
		return this.#snappedExtents();
	}
	set snappedExtents($$value) {
		return this.#snappedExtents($$value);
	}
	#xScale = derived(() => createChartScale("x", {
		scale: this._xScaleProp,
		domain: this.xDomain,
		padding: this.#xPadding(),
		nice: this.xNice,
		reverse: this.props.xReverse ?? false,
		percentRange: this.props.percentRange ?? false,
		range: this._xScaleRange,
		height: this.height,
		width: this.width,
		extents: this.snappedExtents
	}));
	get xScale() {
		return this.#xScale();
	}
	set xScale($$value) {
		return this.#xScale($$value);
	}
	#xGet = derived(() => createGetter(this.x, this.xScale));
	get xGet() {
		return this.#xGet();
	}
	set xGet($$value) {
		return this.#xGet($$value);
	}
	#yScale = derived(() => createChartScale("y", {
		scale: this._yScaleProp,
		domain: this.yDomain,
		padding: this.#yPadding(),
		nice: this.yNice,
		reverse: this.yReverse,
		percentRange: this.props.percentRange ?? false,
		range: this._yScaleRange,
		height: this.height,
		width: this.width,
		extents: this.filteredExtents
	}));
	get yScale() {
		return this.#yScale();
	}
	set yScale($$value) {
		return this.#yScale($$value);
	}
	#yGet = derived(() => createGetter(this.y, this.yScale));
	get yGet() {
		return this.#yGet();
	}
	set yGet($$value) {
		return this.#yGet($$value);
	}
	#baseXScale = derived(() => createChartScale("x", {
		scale: this._xScaleProp,
		domain: this._baseXDomain,
		padding: this.#xPadding(),
		nice: this.xNice,
		reverse: this.props.xReverse ?? false,
		percentRange: this.props.percentRange ?? false,
		range: this.xRangeProp,
		height: this.height,
		width: this.width,
		extents: this.snappedExtents
	}));
	get baseXScale() {
		return this.#baseXScale();
	}
	set baseXScale($$value) {
		return this.#baseXScale($$value);
	}
	#baseYScale = derived(() => createChartScale("y", {
		scale: this._yScaleProp,
		domain: this._baseYDomain,
		padding: this.#yPadding(),
		nice: this.yNice,
		reverse: this.yReverse,
		percentRange: this.props.percentRange ?? false,
		range: this.yRangeProp,
		height: this.height,
		width: this.width,
		extents: this.filteredExtents
	}));
	get baseYScale() {
		return this.#baseYScale();
	}
	set baseYScale($$value) {
		return this.#baseYScale($$value);
	}
	#zScale = derived(() => createChartScale("z", {
		scale: this._zScaleProp,
		domain: this.zDomain,
		padding: this.props.zPadding,
		nice: this.props.zNice ?? false,
		reverse: this.props.zReverse ?? false,
		percentRange: this.props.percentRange ?? false,
		range: this.props.zRange,
		height: this.height,
		width: this.width,
		extents: this.filteredExtents
	}));
	get zScale() {
		return this.#zScale();
	}
	set zScale($$value) {
		return this.#zScale($$value);
	}
	#zGet = derived(() => createGetter(this.z, this.zScale));
	get zGet() {
		return this.#zGet();
	}
	set zGet($$value) {
		return this.#zGet($$value);
	}
	#zStack = derived(() => this.valueAxis === "z" ? this.stackAccessorsFor({ stacksImplicitly: true })?.value ?? null : null);
	heightOf(d, z) {
		if (Array.isArray(z)) return z;
		if (z != null) return [0, resolveDataProp(z, d, this.zScale, 0)];
		const value = this.#zStack()?.(d) ?? this.z(d);
		const pixels = (v) => Number(this.zScale(Number(v) || 0)) || 0;
		return Array.isArray(value) ? [pixels(value[0]), pixels(value[1])] : [0, pixels(value)];
	}
	#rScale = derived(() => createChartScale("r", {
		scale: this._rScaleProp,
		domain: this.rDomain,
		padding: this.props.rPadding,
		nice: this.props.rNice ?? false,
		reverse: this.props.rReverse ?? false,
		percentRange: this.props.percentRange ?? false,
		range: this.props.rRange,
		height: this.height,
		width: this.width,
		extents: this.filteredExtents
	}));
	get rScale() {
		return this.#rScale();
	}
	set rScale($$value) {
		return this.#rScale($$value);
	}
	#rGet = derived(() => createGetter(this.r, this.rScale));
	get rGet() {
		return this.#rGet();
	}
	set rGet($$value) {
		return this.#rGet($$value);
	}
	#x1Scale = derived(() => {
		if (this.props.x1Range) return createScale(this.props.x1Scale ?? autoScale(this.props.x1Domain, this.flatData, this.props.x1), this.x1Domain, this.props.x1Range, {
			xScale: this.xScale,
			width: this.width,
			height: this.height
		});
		if (this.seriesLayout === "group" && this.valueAxis === "y" && this.x1Domain) {
			const groupPadding = this.props.groupPadding ?? 0;
			return createScale(band().padding(groupPadding), this.x1Domain, ({ xScale }) => [0, xScale.bandwidth()], {
				xScale: this.xScale,
				width: this.width,
				height: this.height
			});
		}
		return null;
	});
	get x1Scale() {
		return this.#x1Scale();
	}
	set x1Scale($$value) {
		return this.#x1Scale($$value);
	}
	#x1Get = derived(() => this.x1 ? createGetter(this.x1, this.x1Scale) : null);
	get x1Get() {
		return this.#x1Get();
	}
	set x1Get($$value) {
		return this.#x1Get($$value);
	}
	#y1Scale = derived(() => {
		if (this.props.y1Range) return createScale(this.props.y1Scale ?? autoScale(this.props.y1Domain, this.flatData, this.props.y1), this.y1Domain, this.props.y1Range, {
			yScale: this.yScale,
			width: this.width,
			height: this.height
		});
		if (this.seriesLayout === "group" && this.valueAxis === "x" && this.y1Domain) {
			const groupPadding = this.props.groupPadding ?? 0;
			return createScale(band().padding(groupPadding), this.y1Domain, ({ yScale }) => [0, yScale.bandwidth()], {
				yScale: this.yScale,
				width: this.width,
				height: this.height
			});
		}
		return null;
	});
	get y1Scale() {
		return this.#y1Scale();
	}
	set y1Scale($$value) {
		return this.#y1Scale($$value);
	}
	#y1Get = derived(() => this.y1 ? createGetter(this.y1, this.y1Scale) : null);
	get y1Get() {
		return this.#y1Get();
	}
	set y1Get($$value) {
		return this.#y1Get($$value);
	}
	#cScale = derived(() => {
		if (this.props.cScale || this.props.cRange) return createScale(this.props.cScale ?? ordinal(), this.cDomain, this.props.cRange, {
			width: this.width,
			height: this.height
		});
		return this.seriesState?.cScale ?? null;
	});
	get cScale() {
		return this.#cScale();
	}
	set cScale($$value) {
		return this.#cScale($$value);
	}
	#cGet = derived(() => (d) => this.cScale?.(this.c(d)));
	get cGet() {
		return this.#cGet();
	}
	set cGet($$value) {
		return this.#cGet($$value);
	}
	#xDomainPossiblyNice = derived(() => this.xScale.domain());
	get xDomainPossiblyNice() {
		return this.#xDomainPossiblyNice();
	}
	set xDomainPossiblyNice($$value) {
		return this.#xDomainPossiblyNice($$value);
	}
	#yDomainPossiblyNice = derived(() => this.yScale.domain());
	get yDomainPossiblyNice() {
		return this.#yDomainPossiblyNice();
	}
	set yDomainPossiblyNice($$value) {
		return this.#yDomainPossiblyNice($$value);
	}
	#zDomainPossiblyNice = derived(() => this.zScale.domain());
	get zDomainPossiblyNice() {
		return this.#zDomainPossiblyNice();
	}
	set zDomainPossiblyNice($$value) {
		return this.#zDomainPossiblyNice($$value);
	}
	#rDomainPossiblyNice = derived(() => this.rScale.domain());
	get rDomainPossiblyNice() {
		return this.#rDomainPossiblyNice();
	}
	set rDomainPossiblyNice($$value) {
		return this.#rDomainPossiblyNice($$value);
	}
	#xRange = derived(() => {
		if (this.#transform()?.mode === "domain" && (this.#transform().axis === "x" || this.#transform().axis === "both") && isScaleBand(this._xScaleProp)) return getRange(this.baseXScale);
		return getRange(this.xScale);
	});
	get xRange() {
		return this.#xRange();
	}
	set xRange($$value) {
		return this.#xRange($$value);
	}
	#yRange = derived(() => {
		if (this.#transform()?.mode === "domain" && (this.#transform().axis === "y" || this.#transform().axis === "both") && isScaleBand(this._yScaleProp)) return getRange(this.baseYScale);
		return getRange(this.yScale);
	});
	get yRange() {
		return this.#yRange();
	}
	set yRange($$value) {
		return this.#yRange($$value);
	}
	#zRange = derived(() => getRange(this.zScale));
	get zRange() {
		return this.#zRange();
	}
	set zRange($$value) {
		return this.#zRange($$value);
	}
	#rRange = derived(() => getRange(this.rScale));
	get rRange() {
		return this.#rRange();
	}
	set rRange($$value) {
		return this.#rRange($$value);
	}
	#aspectRatio = derived(() => this.width / this.height);
	get aspectRatio() {
		return this.#aspectRatio();
	}
	set aspectRatio($$value) {
		return this.#aspectRatio($$value);
	}
	get percentRange() {
		return this.props.percentRange ?? false;
	}
	get xNice() {
		if (this.props.xNice !== void 0) return this.props.xNice;
		return this.props.valueAxis === "x";
	}
	get yNice() {
		if (this.props.yNice !== void 0) return this.props.yNice;
		return this.props.valueAxis === "y";
	}
	get zNice() {
		return this.props.zNice ?? false;
	}
	get rNice() {
		return this.props.rNice ?? false;
	}
	get xDomainSort() {
		return this.props.xDomainSort ?? false;
	}
	get yDomainSort() {
		return this.props.yDomainSort ?? false;
	}
	get zDomainSort() {
		return this.props.zDomainSort ?? false;
	}
	get rDomainSort() {
		return this.props.rDomainSort ?? false;
	}
	get xReverse() {
		return this.props.xReverse ?? false;
	}
	get zReverse() {
		return this.props.zReverse ?? false;
	}
	get rReverse() {
		return this.props.rReverse ?? false;
	}
	get xPadding() {
		return this.props.xPadding;
	}
	get yPadding() {
		return this.props.yPadding;
	}
	get zPadding() {
		return this.props.zPadding;
	}
	get rPadding() {
		return this.props.rPadding;
	}
	get cRange() {
		return this.props.cRange;
	}
	get x1Range() {
		return this.props.x1Range;
	}
	get y1Range() {
		return this.props.y1Range;
	}
	get xInterval() {
		return this.props.xInterval ?? null;
	}
	get yInterval() {
		return this.props.yInterval ?? null;
	}
	get radial() {
		return this.props.radial ?? false;
	}
	/** The chart's accessor for its value axis */
	get #valueProp() {
		const axis = this.valueAxis;
		return axis === "y" ? this.props.y : axis === "z" ? this.props.z : this.props.x;
	}
	get valueAxis() {
		return this.props.valueAxis ?? (this.props.yScale && isScaleBand(this.props.yScale) ? "x" : this.props.xScale && isScaleBand(this.props.xScale) ? "y" : "y");
	}
	static #fallbackTooltip = {
		x: 0,
		y: 0,
		data: null,
		series: [],
		config: {},
		isHoveringTooltipArea: false,
		isHoveringTooltipContent: false,
		mode: "manual",
		show: () => {},
		hide: () => {}
	};
	/**
	* Stands in for `TransformState` until `TransformContext` has loaded, so a chart driven from the
	* outside doesn't have to wait for it.  Carries every method the transform documents — one that
	* is missing throws rather than doing nothing, which is the opposite of the point.
	*/
	static #fallbackTransform = {
		mode: "none",
		scale: 1,
		translate: {
			x: 0,
			y: 0
		},
		moving: false,
		dragging: false,
		setScale: () => {},
		setTranslate: () => {},
		setScrollMode: () => {},
		reset: () => {},
		zoomIn: () => {},
		zoomOut: () => {},
		zoomTo: () => {},
		scaleTo: () => {},
		translateCenter: () => {}
	};
	static #fallbackSeries = {
		series: [],
		visibleSeries: [],
		highlightKey: null,
		highlightSource: null,
		setHighlight: () => {},
		isVisible: () => true,
		isHighlighted: () => false,
		isDefaultSeries: true,
		allSeriesData: [],
		allSeriesColors: [],
		cScale: null,
		selectedKeys: {
			current: [],
			isEmpty: () => true,
			isSelected: () => false
		}
	};
	static #fallbackBrush = {
		x: [null, null],
		y: [null, null],
		active: false,
		axis: "x",
		handleSize: 0,
		range: {
			x: 0,
			y: 0,
			width: 0,
			height: 0
		},
		reset: () => {},
		selectAll: () => {},
		move: () => {},
		contains: () => true
	};
	get tooltip() {
		return this.tooltipState ?? ChartState.#fallbackTooltip;
	}
	get geo() {
		return this.geoState;
	}
	get brush() {
		return this.brushState ?? ChartState.#fallbackBrush;
	}
	get transform() {
		if (this.transformState) return this.transformState;
		if (!this.props.transform) return ChartState.#fallbackTransform;
		return this.#placeholderTransform ??= this.#createPlaceholderTransform();
	}
	/**
	* `transform` while `TransformContext` loads: where the chart opens (see `_initialTransform`),
	* with pan and zoom set on it meanwhile held for it to take up, rather than dropped.  Reports
	* `mode: 'none'` until there's a view to show other than the default.
	*
	* Only a `canvas` or `domain` transform holds them: they start unzoomed, at a scale of 1 and no
	* translate, as these are worked out from; a `projection`'s starts at the projection's own.
	*/
	#createPlaceholderTransform() {
		const chart = this;
		const view = () => chart.#transform();
		const hold = (next) => {
			const mode = chart.props.transform?.mode;
			if (mode !== "canvas" && mode !== "domain") return;
			chart.#pendingTransform = {
				...chart.#pendingTransform,
				...next
			};
		};
		return {
			...ChartState.#fallbackTransform,
			get mode() {
				return view()?.mode ?? "none";
			},
			get scale() {
				return view()?.scale ?? 1;
			},
			get translate() {
				return view()?.translate ?? {
					x: 0,
					y: 0
				};
			},
			get targetScale() {
				return view()?.scale ?? 1;
			},
			get targetTranslate() {
				return view()?.translate ?? {
					x: 0,
					y: 0
				};
			},
			setScale: (scale) => hold({ scale }),
			setTranslate: (translate) => hold({ translate }),
			zoomTo: (center, rect, options) => {
				const scale = view()?.scale ?? 1;
				const fitted = fitTransform(rect ? {
					x: center.x - rect.width / 2,
					y: center.y - rect.height / 2,
					width: rect.width,
					height: rect.height
				} : {
					...center,
					width: 0,
					height: 0
				}, {
					width: chart.width,
					height: chart.height
				}, {
					...options,
					scale: rect ? void 0 : scale,
					scaleExtent: chart._transformScaleExtent
				});
				hold(fitted);
			},
			reset: () => {
				chart.#pendingTransform = null;
			}
		};
	}
	/**
	* Pan / zoom set before `TransformContext` loaded, for it to take up (once) — or a
	* `zoomToBrush()` from then, which `transform.initial` would otherwise fit over
	*/
	_takePendingTransform() {
		const pending = this.#pendingTransform;
		this.#pendingTransform = null;
		if (pending) return pending;
		if (this.#initialZoom && this.props.transform?.initial) return this._initialTransform ?? null;
		return null;
	}
	get series() {
		return this.seriesState ?? ChartState.#fallbackSeries;
	}
	/**
	* Zoom the chart to a brushed region, converting the selection to transform scale/translate.
	* Used by integrated brush mode when `transform.mode === 'domain'`.
	*/
	zoomToBrush(brush, axis = "x") {
		if (!this.transformState) {
			this.#initialZoom = {
				brush,
				axis
			};
			return;
		}
		const transform = transformForBrush(brush, axis, {
			xDomain: this._baseXDomain,
			yDomain: this._baseYDomain,
			width: this.width,
			height: this.height
		});
		if (!transform) return;
		this.transform.setScale(transform.scale);
		const applied = this.transform.targetScale ?? transform.scale;
		const ratio = transform.scale === 0 ? 1 : applied / transform.scale;
		this.transform.setTranslate({
			x: transform.translate.x * ratio,
			y: transform.translate.y * ratio
		});
	}
	get config() {
		return {
			x: this.props.x,
			y: this.props.y,
			z: this.props.z,
			r: this.props.r,
			c: this.props.c,
			x1: this.props.x1,
			y1: this.props.y1,
			xDomain: this._xDomain,
			yDomain: this._yDomain,
			zDomain: this.props.zDomain,
			rDomain: this.props.rDomain,
			x1Domain: this.props.x1Domain,
			y1Domain: this.props.y1Domain,
			cDomain: this.props.cDomain,
			xRange: this.props.xRange,
			yRange: this.props.yRange,
			zRange: this.props.zRange,
			rRange: this.props.rRange,
			cRange: this.props.cRange,
			x1Range: this.props.x1Range,
			y1Range: this.props.y1Range
		};
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/states/brush.svelte.js
function expandBandBrushDomain(brushDomain, baseDomain) {
	if (brushDomain[0] == null || brushDomain[1] == null || typeof brushDomain[0] !== "string") return brushDomain;
	const startIdx = baseDomain.indexOf(brushDomain[0]);
	const endIdx = baseDomain.indexOf(brushDomain[1]);
	if (startIdx === -1 || endIdx === -1) return brushDomain;
	return baseDomain.slice(startIdx, endIdx + 1);
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Chart/Chart.base.svelte
function Chart_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ChartChildren, ref: refProp = void 0, context: contextProp = void 0, $$slots, $$events, ...props } = $$props, ssr = derived(() => fallback(props.ssr, false)), lazyProp = derived(() => props.lazy), placeholder = derived(() => props.placeholder), pointerEvents = derived(() => fallback(props.pointerEvents, true)), width = derived(() => props.width), height = derived(() => props.height), position = derived(() => fallback(props.position, "relative")), children = derived(() => props.children), geo = derived(() => props.geo), tooltipContext = derived(() => props.tooltipContext), transform = derived(() => props.transform);
		derived(() => props.onTransform);
		derived(() => props.ondragend);
		derived(() => props.ondragstart);
		let brush = derived(() => props.brush), group = derived(() => props.group), groupOptions = derived(() => props.groupOptions);
		derived(() => props.motion);
		derived(() => fallback(props.debug, false));
		let clip = derived(() => fallback(props.clip, false)), onTooltipClick = derived(() => props.onTooltipClick), className = derived(() => props.class), restProps = derived(() => exclude_from_object(props, [
			"ssr",
			"lazy",
			"placeholder",
			"pointerEvents",
			"width",
			"height",
			"position",
			"children",
			"geo",
			"tooltipContext",
			"transform",
			"onTransform",
			"ondragend",
			"ondragstart",
			"brush",
			"group",
			"groupOptions",
			"motion",
			"debug",
			"clip",
			"onTooltipClick",
			"class"
		]));
		const settings = getSettings();
		const chartState = new ChartState(props, settings);
		contextProp = chartState;
		setChartContext(chartState);
		setGeoContext(chartState.geoState);
		const inheritedGroup = getChartGroup();
		const resolvedGroup = derived(() => group() ?? inheritedGroup);
		const groupSync = connectToChartGroup(chartState, () => resolvedGroup(), () => groupOptions());
		const resolvedApply = derived(() => {
			if (transform()?.mode !== "projection") return {
				rotation: false,
				scale: false,
				translate: false
			};
			let isGlobe = false;
			if (geo()?.projection) isGlobe = (geo().projection().clipAngle?.() ?? 0) > 0;
			const result = {
				...isGlobe ? {
					rotation: true,
					scale: true,
					translate: false
				} : {
					rotation: false,
					scale: true,
					translate: true
				},
				...transform()?.apply
			};
			if (transform()?.apply?.rotation === true && transform()?.apply?.translate == null) result.translate = false;
			if (transform()?.apply?.translate === true && transform()?.apply?.rotation == null) result.rotation = false;
			return result;
		});
		/**
		* Where a `projection` transform starts: the projection as its props place it — fitted, and with
		* any `scale` / `translate` — so the chart doesn't jump once `TransformContext` loads
		*/
		const initialTransform = derived(() => {
			if (transform()?.mode !== "projection" || !(resolvedApply().translate || resolvedApply().scale)) return;
			const projection = chartState.geoState.untransformedProjection;
			if (!projection) return void 0;
			const t = projection.translate();
			return {
				translate: {
					x: t[0],
					y: t[1]
				},
				scale: projection.scale()
			};
		});
		/**
		* The zoom a chart opens at, read once `TransformContext` is here to take it.
		*
		* Deliberately untracked: `_initialTransform` follows the chart's width, and `TransformContext`
		* resets whenever its initial values change — so tracking it would snap a panned chart back to
		* where it started on the next resize.  Reading it at this point picks up the laid-out width.
		*/
		const initialZoom = derived(() => {
			if (!TransformContext) return void 0;
			return run(() => chartState._initialTransform);
		});
		derived(() => {
			if (!chartState.viewTransform) return null;
			const { rotate, tilt } = chartState.viewAngles;
			return {
				x: rotate,
				y: tilt
			};
		});
		derived(() => {
			const [[rotate0, tilt0], [rotate1, tilt1]] = turnExtent([[-1e400, 0], [1e400, 90]]);
			return [[rotate0, Math.max(0, tilt0)], [rotate1, Math.min(chartState.isometric ? 89 : 180, tilt1)]];
		});
		/**
		* The transform's `rotationExtent`, with `rotateExtent` / `tiltExtent` over it, and `fallback`
		* for what none of them give
		*/
		function turnExtent(fallback) {
			const [[minRotate, minTilt], [maxRotate, maxTilt]] = transform()?.rotationExtent ?? fallback;
			const [rotate0, rotate1] = transform()?.rotateExtent ?? [minRotate, maxRotate];
			const [tilt0, tilt1] = transform()?.tiltExtent ?? [minTilt, maxTilt];
			return [[rotate0, tilt0], [rotate1, tilt1]];
		}
		derived(() => chartState.isometric ? (from, to, translate, scale) => chartState.isometricPivot(from, to, translate, scale) : void 0);
		derived(() => transform()?.mode === "projection" ? {
			translate: resolvedApply().translate ? initialTransform()?.translate : resolvedApply().rotation && geo()?.rotate ? {
				x: geo().rotate.yaw,
				y: geo().rotate.pitch
			} : void 0,
			scale: resolvedApply().scale ? initialTransform()?.scale : void 0
		} : {
			translate: initialZoom()?.translate,
			scale: initialZoom()?.scale
		});
		derived(() => {
			if (resolvedApply().rotation && chartState.geoState?.projection) return (x, y, deltaX, deltaY) => {
				const projectionScale = chartState.geoState.projection.scale() ?? 0;
				const sensitivity = 75;
				return {
					x: x + deltaX * (sensitivity / projectionScale),
					y: y + deltaY * (sensitivity / projectionScale) * -1
				};
			};
		});
		const domainExtentConstrain = derived(() => {
			const de = transform()?.domainExtent;
			if (!de) return void 0;
			return (t) => {
				let { scale, translate } = t;
				const resolveValue = (val, baseDomainValue) => {
					if (val === void 0) return void 0;
					if (val === "data") {
						if (baseDomainValue instanceof Date) return baseDomainValue.getTime();
						return baseDomainValue;
					}
					if (val instanceof Date) return val.getTime();
					return val;
				};
				const constrainAxis = (axisTranslate, axisScale, dimension, baseDomain, extent) => {
					if (!extent || baseDomain.length < 2 || dimension <= 0) return axisTranslate;
					const d0 = baseDomain[0];
					const d1 = baseDomain[1];
					if (typeof d0 === "string") return axisTranslate;
					const isDate = d0 instanceof Date;
					const rawD0 = isDate ? d0.getTime() : d0;
					const rawD1 = isDate ? d1.getTime() : d1;
					const range = Math.abs(rawD1 - rawD0);
					if (!isFinite(range) || range === 0) return axisTranslate;
					const reversed = rawD0 > rawD1;
					const normTranslate = reversed ? dimension * axisScale - axisTranslate - dimension : axisTranslate;
					const numMin = Math.min(rawD0, rawD1);
					const rawMinVal = resolveValue(extent.min, baseDomain[0]);
					const rawMaxVal = resolveValue(extent.max, baseDomain[1]);
					const minVal = rawMinVal != null && rawMaxVal != null ? Math.min(rawMinVal, rawMaxVal) : rawMinVal;
					const maxVal = rawMinVal != null && rawMaxVal != null ? Math.max(rawMinVal, rawMaxVal) : rawMaxVal;
					const f0 = -normTranslate / axisScale / dimension;
					const f1 = (dimension - normTranslate) / axisScale / dimension;
					let visMin = numMin + f0 * range;
					let visMax = numMin + f1 * range;
					const visRange = visMax - visMin;
					if (extent.minRange != null && visRange < extent.minRange) {
						const center = (visMin + visMax) / 2;
						visMin = center - extent.minRange / 2;
						visMax = center + extent.minRange / 2;
					}
					if (minVal != null && visMin < minVal) {
						visMin = minVal;
						visMax = visMin + (extent.minRange != null && visRange < extent.minRange ? extent.minRange : visRange);
					}
					if (maxVal != null && visMax > maxVal) {
						visMax = maxVal;
						visMin = visMax - (extent.minRange != null && visRange < extent.minRange ? extent.minRange : visRange);
						if (minVal != null && visMin < minVal) visMin = minVal;
					}
					const result = -((visMin - numMin) / range) * axisScale * dimension;
					return reversed ? dimension * axisScale - result - dimension : result;
				};
				const transformAxis = transform()?.axis ?? "both";
				if (de.x && (transformAxis === "x" || transformAxis === "both") && chartState.width > 0) {
					if (de.x.minRange != null && chartState._baseXDomain.length >= 2) {
						const d0 = chartState._baseXDomain[0];
						const d1 = chartState._baseXDomain[1];
						const isDate = d0 instanceof Date;
						const numD0 = isDate ? d0.getTime() : d0;
						const numD1 = isDate ? d1.getTime() : d1;
						const fullRange = Math.abs(numD1 - numD0);
						if (fullRange > 0) {
							const maxScale = fullRange / de.x.minRange;
							scale = Math.min(scale, maxScale);
						}
					}
					translate = {
						...translate,
						x: constrainAxis(translate.x, scale, chartState.width, chartState._baseXDomain, de.x)
					};
				}
				if (de.y && (transformAxis === "y" || transformAxis === "both") && chartState.height > 0) {
					if (de.y.minRange != null && chartState._baseYDomain.length >= 2) {
						const d0 = chartState._baseYDomain[0];
						const d1 = chartState._baseYDomain[1];
						const isDate = d0 instanceof Date;
						const numD0 = isDate ? d0.getTime() : d0;
						const numD1 = isDate ? d1.getTime() : d1;
						const fullRange = Math.abs(numD1 - numD0);
						if (fullRange > 0) {
							const maxScale = fullRange / de.y.minRange;
							scale = Math.min(scale, maxScale);
						}
					}
					translate = {
						...translate,
						y: constrainAxis(translate.y, scale, chartState.height, chartState._baseYDomain, de.y)
					};
				}
				return {
					scale,
					translate
				};
			};
		});
		const isBandDomainTransform = derived(() => chartState._isBandDomainTransform);
		derived(() => {
			if (transform()?.mode === "projection" && transform()?.scaleExtent && initialTransform()) {
				const baseScale = initialTransform().scale;
				return [transform().scaleExtent[0] * baseScale, transform().scaleExtent[1] * baseScale];
			}
			return chartState._transformScaleExtent;
		});
		derived(() => {
			if (transform()?.mode === "projection" && resolvedApply().rotation) {
				if (!transform().rotationExtent && !transform().rotateExtent && !transform().tiltExtent) return transform().translateExtent;
				const [[x0, y0], [x1, y1]] = transform().translateExtent ?? [[-1e400, -1e400], [1e400, 1e400]];
				const [[yaw0, pitch0], [yaw1, pitch1]] = turnExtent([[-1e400, -1e400], [1e400, 1e400]]);
				return [[Math.max(x0, yaw0), Math.max(y0, pitch0)], [Math.min(x1, yaw1), Math.min(y1, pitch1)]];
			}
			if (transform()?.mode === "projection" && transform()?.translateExtent) return;
			return transform()?.translateExtent;
		});
		const projectionTranslateConstrain = derived(() => {
			if (transform()?.mode !== "projection" || !transform()?.translateExtent || !initialTransform() || resolvedApply().rotation) return;
			const baseScale = initialTransform().scale;
			const baseTranslate = initialTransform().translate;
			const [[x0, y0], [x1, y1]] = transform().translateExtent;
			return (t) => {
				let { scale, translate } = t;
				const k = scale / baseScale;
				translate = {
					x: Math.max(baseTranslate.x + x0 * k, Math.min(baseTranslate.x + x1 * k, translate.x)),
					y: Math.max(baseTranslate.y + y0 * k, Math.min(baseTranslate.y + y1 * k, translate.y))
				};
				return {
					scale,
					translate
				};
			};
		});
		const bandScaleConstrain = derived(() => {
			if (!isBandDomainTransform()) return void 0;
			const xIsBand = (transform().axis ?? "both") !== "y" && isScaleBand(chartState._xScaleProp);
			const yIsBand = (transform().axis ?? "both") !== "x" && isScaleBand(chartState._yScaleProp);
			return (t) => {
				let { scale, translate } = t;
				let tx = translate.x;
				let ty = translate.y;
				if (xIsBand) tx = Math.max(chartState.width * (1 - scale), Math.min(0, tx));
				if (yIsBand) ty = Math.max(chartState.height * (1 - scale), Math.min(0, ty));
				return {
					scale,
					translate: {
						x: tx,
						y: ty
					}
				};
			};
		});
		derived(() => {
			const userConstrain = transform()?.constrain;
			const constrains = [
				bandScaleConstrain(),
				domainExtentConstrain(),
				projectionTranslateConstrain(),
				userConstrain
			].filter(Boolean);
			if (constrains.length === 0) return void 0;
			if (constrains.length === 1) return constrains[0];
			return (t) => constrains.reduce((acc, fn) => ({
				...acc,
				...fn(acc)
			}), t);
		});
		derived(() => {
			if (!brush()) return { disabled: true };
			const userProps = typeof brush() === "object" ? brush() : {};
			const userOnChange = userProps.onChange;
			const userOnBrushEnd = userProps.onBrushEnd;
			const zoomOnBrush = "zoomOnBrush" in userProps ? userProps.zoomOnBrush : false;
			const zoomsOnBrush = transform()?.mode === "domain" || zoomOnBrush;
			const sharesBrush = resolvedGroup()?.brushOptions != null;
			if (!zoomsOnBrush && !sharesBrush) return userProps;
			return {
				...userProps,
				onChange: (e) => {
					groupSync.publishBrush(e.brush);
					userOnChange?.(e);
				},
				onBrushEnd: (e) => {
					if (!zoomsOnBrush) {
						userOnBrushEnd?.(e);
						return;
					}
					if (e.brush.active) {
						if (transform()?.mode === "domain") chartState.zoomToBrush(e.brush, userProps.axis ?? "x");
						else if (zoomOnBrush) {
							const axis = userProps.axis ?? "x";
							if (axis === "x" || axis === "both") chartState.brushXDomain = expandBandBrushDomain(e.brush.x, chartState._baseXDomain);
							if (axis === "y" || axis === "both") chartState.brushYDomain = expandBandBrushDomain(e.brush.y, chartState._baseYDomain);
							groupSync.publishDomain(chartState.brushXDomain, chartState.brushYDomain);
						}
						userOnBrushEnd?.(e);
						e.brush.reset();
					} else {
						if (transform()?.mode === "domain") chartState.transform.reset();
						else if (zoomOnBrush) {
							chartState.brushXDomain = void 0;
							chartState.brushYDomain = void 0;
							groupSync.publishDomain(void 0, void 0);
						}
						userOnBrushEnd?.(e);
					}
					groupSync.publishBrush(e.brush);
				}
			};
		});
		let TransformContext = void 0;
		const lazy = derived(() => lazyProp() ?? settings.lazy);
		/**
		* Whether the subtree may be built.  Latched — once a lazy chart has been near the viewport it
		* stays built, so scrolling back past it doesn't tear down and rebuild its marks.
		*/
		let activated = run(() => !lazy());
		const active = derived(() => !lazy() || activated);
		/**
		* Explicit dimensions are already the real ones, and the server has nothing to measure — only an
		* auto-sized chart in the browser has to wait.
		*/
		const needsMeasure = derived(() => typeof window !== "undefined" && (width() == null || height() == null));
		function body($$renderer) {
			if (ChartChildren) {
				$$renderer.push("<!--[0-->");
				if (ChartChildren) {
					$$renderer.push("<!--[-->");
					ChartChildren($$renderer, spread_props([{
						children: children(),
						tooltipContext: tooltipContext()
					}, restProps()]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			} else {
				$$renderer.push("<!--[-1-->");
				children()?.($$renderer, { context: chartState });
				$$renderer.push(`<!---->`);
			}
			$$renderer.push(`<!--]-->`);
		}
		function inner($$renderer) {
			brush();
			$$renderer.push("<!--[-1-->");
			TooltipContext($$renderer, spread_props([
				{ onclick: onTooltipClick() },
				getObjectOrNull(tooltipContext()),
				{
					get state() {
						return chartState.tooltipState;
					},
					set state($$value) {
						chartState.tooltipState = $$value;
						$$settled = false;
					},
					children: ($$renderer) => {
						body($$renderer);
					},
					$$slots: { default: true }
				}
			]));
			$$renderer.push(`<!--]-->`);
		}
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (ssr() === true || typeof window !== "undefined") {
				$$renderer.push(`<!--[0--><div${attributes({
					class: clsx$1(["lc-root-container", className()]),
					...restProps()
				}, "svelte-juptv7", void 0, {
					position: position(),
					top: position() === "absolute" ? 0 : null,
					right: position() === "absolute" ? 0 : null,
					bottom: position() === "absolute" ? 0 : null,
					left: position() === "absolute" ? 0 : null,
					"pointer-events": pointerEvents() === false ? "none" : null,
					overflow: clip() ? "hidden" : null,
					width: width() ? `${width()}px` : "100%",
					height: height() ? `${height()}px` : "100%"
				})}>`);
				if (active() && (!needsMeasure() || chartState.isMeasured)) {
					$$renderer.push("<!--[0-->");
					transform();
					$$renderer.push("<!--[-1-->");
					inner($$renderer);
					$$renderer.push(`<!--]-->`);
				} else {
					$$renderer.push("<!--[-1-->");
					placeholder()?.($$renderer);
					$$renderer.push(`<!---->`);
				}
				$$renderer.push(`<!--]--></div>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, {
			ref: refProp,
			context: contextProp
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/FacetAxis.base.svelte
function FacetAxis_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Axis, Group } = $$props;
		const ctx = getChartContext();
		const panel = getFacetPanel();
		const isFirstPanel = derived(() => {
			const current = panel?.();
			return current == null || current.column === 0 && current.row === 0;
		});
		setFacetPanel(void 0);
		const axis = derived(() => ctx.props.facet?.axis ?? true);
		const axisProps = derived(() => getObjectOrNull(axis()));
		if (ctx.facet.enabled && axis() !== false && isFirstPanel()) {
			$$renderer.push("<!--[0-->");
			if (ctx.facet.xScale && ctx.facet.xDomain.length > 1) {
				$$renderer.push("<!--[0-->");
				if (Axis) {
					$$renderer.push("<!--[-->");
					Axis($$renderer, spread_props([{
						placement: "top",
						scale: ctx.facet.xScale,
						ticks: ctx.facet.xDomain,
						tickLength: 0,
						tickLabelProps: { dy: -8 },
						rule: false,
						class: "lc-facet-axis-x"
					}, axisProps()]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (ctx.facet.yScale && ctx.facet.yDomain.length > 1) {
				$$renderer.push("<!--[0-->");
				if (Group) {
					$$renderer.push("<!--[-->");
					Group($$renderer, {
						x: ctx.plot.width - ctx.facet.width,
						children: ($$renderer) => {
							if (Axis) {
								$$renderer.push("<!--[-->");
								Axis($$renderer, spread_props([{
									placement: "right",
									scale: ctx.facet.yScale,
									ticks: ctx.facet.yDomain,
									tickLength: 0,
									tickLabelProps: { dx: 8 },
									rule: false,
									class: "lc-facet-axis-y"
								}, axisProps()]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						},
						$$slots: { default: true }
					});
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/ticks.js
function getDurationFormat(duration, options = { multiline: false }) {
	const { multiline = false, placement = "bottom" } = options;
	return function(date, i) {
		let result = "";
		if (+duration >= +new Duration({ duration: { years: 1 } })) result = format(date, "year");
		else if (+duration >= +new Duration({ duration: { days: 28 } })) {
			const isFirst = i === 0 || +timeYear.floor(date) === +date;
			if (multiline) result = [format(date, "month", { variant: "short" }), isFirst && format(date, "year")];
			else result = format(date, "month", { variant: "short" }) + (isFirst ? ` '${format(date, "year", { variant: "short" })}` : "");
		} else if (+duration >= +new Duration({ duration: { days: 1 } })) {
			const isFirst = i === 0 || date.getDate() <= duration.days;
			if (multiline) result = [format(date, "custom", { custom: DateToken.DayOfMonth_numeric }), isFirst && format(date, "month", { variant: "short" })];
			else result = format(date, "day", { variant: "short" });
		} else if (+duration >= +new Duration({ duration: { hours: 1 } })) {
			const isFirst = i === 0 || +timeDay.floor(date) === +date;
			if (multiline) result = [format(date, "custom", { custom: DateToken.Hour_numeric }), isFirst && format(date, "day", { variant: "short" })];
			else result = isFirst ? format(date, "day", { variant: "short" }) : format(date, "custom", { custom: DateToken.Hour_numeric });
		} else if (+duration >= +new Duration({ duration: { minutes: 1 } })) {
			const isFirst = i === 0 || +timeDay.floor(date) === +date;
			if (multiline) result = [format(date, "time", { variant: "short" }), isFirst && format(date, "day", { variant: "short" })];
			else result = format(date, "time", { variant: "short" });
		} else if (+duration >= +new Duration({ duration: { seconds: 1 } })) {
			const isFirst = i === 0 || +timeDay.floor(date) === +date;
			result = [format(date, "time"), multiline && isFirst && format(date, "day", { variant: "short" })];
		} else if (+duration >= +new Duration({ duration: { milliseconds: 1 } })) {
			const isFirst = i === 0 || +timeDay.floor(date) === +date;
			result = [format(date, "custom", { custom: [
				DateToken.Hour_2Digit,
				DateToken.Minute_2Digit,
				DateToken.Second_2Digit,
				DateToken.MiliSecond_3,
				DateToken.Hour_woAMPM
			] }), multiline && isFirst && format(date, "day", { variant: "short" })];
		} else result = date.toString();
		if (Array.isArray(result)) switch (placement) {
			case "top": return result.filter(Boolean).reverse().join("\n");
			case "bottom": return result.filter(Boolean).join("\n");
			case "left": return result.filter(Boolean).reverse().join(" ");
			case "right": return result.filter(Boolean).join(" ");
			default: return result.filter(Boolean).join("\n");
		}
		else return result;
	};
}
function autoTickVals(scale, ticks, count) {
	if (Array.isArray(ticks)) return ticks;
	if (typeof ticks === "function") return ticks(scale) ?? [];
	if (isLiteralObject(ticks) && "interval" in ticks) {
		if (ticks.interval === null || !("ticks" in scale) || typeof scale.ticks !== "function") return [];
		return scale.ticks(ticks.interval);
	}
	if (isScaleBand(scale)) {
		const domain = scale.domain();
		const resolvedCount = typeof ticks === "number" ? ticks : count;
		if (resolvedCount != null && resolvedCount < domain.length) {
			const step = Math.max(1, Math.ceil(domain.length / resolvedCount));
			return domain.filter((_, i) => i % step === 0);
		}
		return domain;
	}
	if (scale.ticks && typeof scale.ticks === "function") return scale.ticks(count ?? (typeof ticks === "number" ? ticks : void 0));
	return [];
}
/**
* Keep only ticks that sit exactly on the boundary implied by the format type, so a day-formatted
* axis doesn't repeat the same label on sub-day ticks.
*
* `utc` must match the scale: a `scaleUtc()` produces UTC-midnight ticks, which *local* intervals
* never floor to (outside UTC itself) — filtering those with local intervals drops every tick.
*/
function filterTicksByFormat(tickVals, formatType, options = {}) {
	const utc = options.utc ?? false;
	const type = isLiteralObject(formatType) ? formatType.type : formatType;
	const yearInterval = utc ? utcYear : timeYear;
	const dayInterval = utc ? utcDay : timeDay;
	const hourInterval = utc ? utcHour : timeHour;
	const minuteInterval = utc ? utcMinute : timeMinute;
	const secondInterval = utc ? second : second;
	const millisecondInterval = utc ? millisecond : millisecond;
	const onBoundary = (interval) => (val) => +interval.floor(val) === +val;
	if (type === "integer") return tickVals.filter(Number.isInteger);
	else if (type === "year" || type === PeriodType.CalendarYear) return tickVals.filter(onBoundary(yearInterval));
	else if (type === "month" || type === PeriodType.Month || type === PeriodType.MonthYear) return tickVals.filter((val) => (utc ? val.getUTCDate() : val.getDate()) < 7);
	else if (type === "day" || type === PeriodType.Day) return tickVals.filter(onBoundary(dayInterval));
	else if (type === "hour" || type === PeriodType.Hour) return tickVals.filter(onBoundary(hourInterval));
	else if (type === "minute" || type === PeriodType.Minute) return tickVals.filter(onBoundary(minuteInterval));
	else if (type === "second" || type === PeriodType.Second) return tickVals.filter(onBoundary(secondInterval));
	else if (type === "millisecond" || type === PeriodType.Millisecond) return tickVals.filter(onBoundary(millisecondInterval));
	return tickVals;
}
function autoTickFormat(options) {
	const { scale, ticks, count, formatType, multiline, placement } = options;
	if (formatType) {
		if (isScaleUtc(scale)) {
			const config = isLiteralObject(formatType) ? formatType : { type: formatType };
			return (tick) => format(tick, {
				...config,
				options: {
					...config.options,
					utc: true
				}
			});
		}
		return (tick) => format(tick, formatType);
	}
	if (isScaleTime(scale) && count) {
		let durationFormat;
		if (isLiteralObject(ticks) && "interval" in ticks && ticks.interval != null) durationFormat = getDurationFormat(new Duration({
			start: ticks.interval.floor(/* @__PURE__ */ new Date()),
			end: ticks.interval.ceil(/* @__PURE__ */ new Date())
		}), {
			multiline,
			placement
		});
		else {
			const [start, end] = timeTicks(scale.domain()[0], scale.domain()[1], count);
			durationFormat = getDurationFormat(new Duration({
				start,
				end
			}), {
				multiline,
				placement
			});
		}
		return isScaleUtc(scale) ? (tick, i) => durationFormat(utcToLocalDate(tick), i) : durationFormat;
	}
	if (scale.tickFormat) return scale.tickFormat(count);
	return (tick) => `${tick}`;
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Axis/Axis.shared.svelte.js
var AxisState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	ctx = getChartContext();
	#facetPanel = getFacetPanel();
	#layerIsometric = getLayerIsometric();
	/**
	* Anchors for a `viewport` label hanging off this axis' edge of an `isometric` floor (see
	* `viewportAnchors`), or `undefined` to keep the flat ones.
	*/
	#viewportAnchors(viewport) {
		const m = this.#layerIsometric();
		if (!viewport || !m) return void 0;
		const outward = {
			top: {
				x: 0,
				y: -1
			},
			bottom: {
				x: 0,
				y: 1
			},
			left: {
				x: -1,
				y: 0
			},
			right: {
				x: 1,
				y: 0
			}
		}[this.#props().placement];
		return outward ? this.ctx.isometric.viewportAnchors(m, outward) : void 0;
	}
	#back = derived(
		/**
		* For `placement="back"`: the floor corner the axis stands on, the lift, and screen offsets on
		* the floor.  `null` without an isometric floor and a `z`.
		*/
		() => {
			const m = this.#layerIsometric();
			const lift = this.ctx.isometricLift;
			if (!m || !lift || this.ctx.props.z == null) return null;
			const iso = this.ctx.isometric;
			const corner = iso.floorCorner({
				width: this.ctx.width,
				height: this.ctx.height
			}, m, "left");
			const left = iso.screenToFloor(m, {
				x: -1,
				y: 0
			});
			const up = iso.screenToFloor(m, {
				x: 0,
				y: -1
			});
			if (!left || !up) return null;
			const raise = (height) => ({
				x: corner.x + lift.x * height,
				y: corner.y + lift.y * height
			});
			return {
				corner,
				raise,
				left,
				up,
				top: raise(this.ctx.zDepth)
			};
		}
	);
	get back() {
		return this.#back();
	}
	set back($$value) {
		return this.#back($$value);
	}
	#visible = derived(() => {
		if (this.#props().placement === "back" && !this.back) return false;
		const facet = this.#facetPanel?.();
		if (!facet || this.#props().facetAll) return true;
		switch (this.#props().placement) {
			case "left":
			case "radius": return facet.left;
			case "right": return facet.right;
			case "top": return facet.top;
			case "bottom":
			case "angle": return facet.bottom;
		}
		return true;
	});
	get visible() {
		return this.#visible();
	}
	set visible($$value) {
		return this.#visible($$value);
	}
	constructor(getProps) {
		this.#getProps = getProps;
		this.ctx.registerComponent({
			name: "Axis",
			kind: "composite-mark"
		});
	}
	/** Whether this axis has mounted, and with it any styles its components inject */
	#mounted = false;
	#autoPaddingOverflow = derived(
		/**
		* How far this axis draws past each edge of the plot — its tick labels, and a title pinned to
		* that edge — when the chart has an `'auto'` padding side to fit it to.  `null` otherwise, so
		* a chart without one doesn't measure.
		*/
		() => {
			const placement = this.#props().placement;
			if (this.ctx.paddingState.autoSides.length === 0) return null;
			if (![
				"top",
				"right",
				"bottom",
				"left"
			].includes(placement)) return null;
			if (this.ctx.view || this.ctx.props.radial || !this.visible) return null;
			const width = this.ctx.width;
			const height = this.ctx.height;
			const overflow = {
				top: 0,
				right: 0,
				bottom: 0,
				left: 0
			};
			const tickStyle = this.#tickLabelStyle();
			for (const item of this.tickItems) {
				const rect = this.#tickLabelRect(item.tickLabelProps, tickStyle);
				overflow.left = Math.max(overflow.left, -rect.x);
				overflow.top = Math.max(overflow.top, -rect.y);
				overflow.right = Math.max(overflow.right, rect.x + rect.width - width);
				overflow.bottom = Math.max(overflow.bottom, rect.y + rect.height - height);
			}
			const title = this.resolvedLabelProps;
			if (title.value) {
				const { labelPlacement = "middle" } = this.#props();
				const rect = getTextRect(String(title.value), 0, 0, {
					style: this.#titleStyle(),
					fontSize: Number.parseFloat(String(title.fontSize ?? 10)) || 10,
					rotate: Number(title.rotate) || 0
				});
				const gap = 4;
				if (this.orientation === "vertical" && labelPlacement !== "middle") overflow[labelPlacement === "start" ? "top" : "bottom"] += rect.height + gap;
				else {
					const side = placement;
					overflow[side] += (this.orientation === "vertical" ? rect.width : rect.height) + gap;
				}
			}
			const fit = (value) => value > 0 ? Math.ceil(value + 2) : 0;
			return {
				top: fit(overflow.top),
				right: fit(overflow.right),
				bottom: fit(overflow.bottom),
				left: fit(overflow.left)
			};
		}
	);
	get autoPaddingOverflow() {
		return this.#autoPaddingOverflow();
	}
	set autoPaddingOverflow($$value) {
		return this.#autoPaddingOverflow($$value);
	}
	#tickLabelClass = derived(() => clsx("lc-axis-tick-label", this.#props().classes?.tickLabel, this.#props().tickLabelProps?.class));
	#tickLabelFontSize = derived(() => this.#props().tickLabelProps?.fontSize);
	#titleClass = derived(() => clsx("lc-axis-label", this.#props().classes?.label, this.#props().labelProps?.class));
	#titleFontSize = derived(() => this.#props().labelProps?.fontSize);
	#tickLabelStyle = derived(() => {
		fontsLoaded();
		this.ctx.containerWidth;
		this.#mounted;
		return getTextStyle(this.ctx.containerRef, clsx("lc-text", this.#tickLabelClass()), this.#tickLabelFontSize());
	});
	#titleStyle = derived(() => {
		fontsLoaded();
		this.ctx.containerWidth;
		this.#mounted;
		return getTextStyle(this.ctx.containerRef, clsx("lc-text", this.#titleClass()), this.#titleFontSize());
	});
	#orientation = derived(() => {
		const placement = this.#props().placement;
		if (placement === "back") return "back";
		return placement === "angle" ? "angle" : placement === "radius" ? "radius" : ["top", "bottom"].includes(placement) ? "horizontal" : "vertical";
	});
	get orientation() {
		return this.#orientation();
	}
	set orientation($$value) {
		return this.#orientation($$value);
	}
	#scale = derived(() => {
		const scale = this.#props().scale ?? (this.orientation === "back" ? this.ctx.zScale : ["horizontal", "angle"].includes(this.orientation) ? this.ctx.xScale : this.ctx.yScale);
		const domain = this.#props().domain;
		return domain && scale ? scale.copy().domain(domain) : scale;
	});
	get scale() {
		return this.#scale();
	}
	set scale($$value) {
		return this.#scale($$value);
	}
	#interval = derived(() => this.orientation === "back" ? null : ["horizontal", "angle"].includes(this.orientation) ? this.ctx.xInterval : this.ctx.yInterval);
	get interval() {
		return this.#interval();
	}
	set interval($$value) {
		return this.#interval($$value);
	}
	#defaultTickSpacing = derived(() => {
		const placement = this.#props().placement;
		if (this.ctx.view) return 50;
		return [
			"top",
			"bottom",
			"angle"
		].includes(placement) ? 80 : [
			"left",
			"right",
			"radius",
			"back"
		].includes(placement) ? 50 : void 0;
	});
	get defaultTickSpacing() {
		return this.#defaultTickSpacing();
	}
	set defaultTickSpacing($$value) {
		return this.#defaultTickSpacing($$value);
	}
	#tickSpacing = derived(() => {
		const tickSpacingProp = this.#props().tickSpacing;
		if (tickSpacingProp !== void 0) return tickSpacingProp;
		if (isScaleBand(this.scale) && this.interval == null) return null;
		return this.defaultTickSpacing;
	});
	get tickSpacing() {
		return this.#tickSpacing();
	}
	set tickSpacing($$value) {
		return this.#tickSpacing($$value);
	}
	#resolvedFormat = derived(() => {
		const format = this.#props().format;
		if (format !== void 0) return format;
		if (this.ctx.series.stackLayout === "stackExpand") {
			if (this.ctx.valueAxis === "x" && ["horizontal", "angle"].includes(this.orientation) || this.ctx.valueAxis === "y" && ["vertical", "radius"].includes(this.orientation)) return "percentRound";
		}
	});
	get resolvedFormat() {
		return this.#resolvedFormat();
	}
	set resolvedFormat($$value) {
		return this.#resolvedFormat($$value);
	}
	#xRangeMinMax = derived(() => extent(this.ctx.xRange));
	get xRangeMinMax() {
		return this.#xRangeMinMax();
	}
	set xRangeMinMax($$value) {
		return this.#xRangeMinMax($$value);
	}
	#yRangeMinMax = derived(() => extent(this.ctx.yRange));
	get yRangeMinMax() {
		return this.#yRangeMinMax();
	}
	set yRangeMinMax($$value) {
		return this.#yRangeMinMax($$value);
	}
	#ctxSize = derived(() => {
		if (this.orientation === "vertical") return this.ctx.height;
		if (this.orientation === "horizontal") return this.ctx.width;
		if (this.orientation === "radius") return this.ctx.height / 2;
		if (this.orientation === "back") return this.ctx.zDepth;
		if (this.orientation === "angle") {
			const [a0, a1] = this.xRangeMinMax;
			const outerRadius = Math.max(...this.yRangeMinMax.map(Math.abs));
			const arc = Math.abs(a1 - a0) * outerRadius;
			return Number.isFinite(arc) && arc > 0 ? arc : null;
		}
		return null;
	});
	get ctxSize() {
		return this.#ctxSize();
	}
	set ctxSize($$value) {
		return this.#ctxSize($$value);
	}
	#effectiveSize = derived(() => {
		if (!this.ctxSize) return this.ctxSize;
		const ts = this.ctx.transformState;
		if (ts?.mode === "domain" && isScaleBand(this.scale) && ts.scale > 1) return this.ctxSize * ts.scale;
		return this.ctxSize;
	});
	get effectiveSize() {
		return this.#effectiveSize();
	}
	set effectiveSize($$value) {
		return this.#effectiveSize($$value);
	}
	#tickCount = derived(() => {
		const ticks = this.#props().ticks;
		if (typeof ticks === "number") return ticks;
		if (this.tickSpacing && this.effectiveSize) return Math.round(this.effectiveSize / this.tickSpacing);
	});
	get tickCount() {
		return this.#tickCount();
	}
	set tickCount($$value) {
		return this.#tickCount($$value);
	}
	#formatCount = derived(() => {
		const ticks = this.#props().ticks;
		if (typeof ticks === "number") return ticks;
		if (this.defaultTickSpacing && this.effectiveSize) return Math.round(this.effectiveSize / this.defaultTickSpacing);
	});
	get formatCount() {
		return this.#formatCount();
	}
	set formatCount($$value) {
		return this.#formatCount($$value);
	}
	#tickVals = derived(() => {
		const ticks = this.#props().ticks;
		let tickVals = autoTickVals(this.scale, ticks, this.tickCount);
		if (this.interval != null) {
			const last = tickVals[tickVals.length - 1];
			const domainEnd = this.scale.domain()[1];
			if (last != null && +last >= +domainEnd) tickVals.pop();
		}
		tickVals = filterTicksByFormat(tickVals, this.resolvedFormat, { utc: isScaleUtc(this.scale) });
		return unique(tickVals);
	});
	get tickVals() {
		return this.#tickVals();
	}
	set tickVals($$value) {
		return this.#tickVals($$value);
	}
	#tickFormat = derived(() => autoTickFormat({
		scale: this.scale,
		ticks: this.#props().ticks,
		count: this.formatCount,
		formatType: this.resolvedFormat,
		multiline: this.#props().tickMultiline ?? false,
		placement: this.#props().placement
	}));
	get tickFormat() {
		return this.#tickFormat();
	}
	set tickFormat($$value) {
		return this.#tickFormat($$value);
	}
	getCoords(tick) {
		const placement = this.#props().placement;
		const scale = this.scale;
		switch (placement) {
			case "top":
			case "bottom": return {
				x: scale(tick) + (isScaleBand(scale) ? scale.bandwidth() / 2 : this.ctx.xInterval ? (scale(this.ctx.xInterval.offset(tick)) - scale(tick)) / 2 : 0),
				y: placement === "top" ? this.yRangeMinMax[0] : this.yRangeMinMax[1]
			};
			case "left":
			case "right": return {
				x: placement === "left" ? this.xRangeMinMax[0] : this.xRangeMinMax[1],
				y: scale(tick) + (isScaleBand(scale) ? scale.bandwidth() / 2 : this.ctx.yInterval ? (scale(this.ctx.yInterval.offset(tick)) - scale(tick)) / 2 : 0)
			};
			case "angle": return {
				x: scale(tick),
				y: this.yRangeMinMax[1]
			};
			case "radius": return {
				x: this.xRangeMinMax[0],
				y: scale(tick) + (isScaleBand(scale) ? scale.bandwidth() / 2 : 0)
			};
			case "back": return this.back ? this.back.raise(scale(tick)) : {
				x: 0,
				y: 0
			};
		}
		return {
			x: 0,
			y: 0
		};
	}
	getDefaultTickLabelProps(tick) {
		const { placement, tickLength = 4 } = this.#props();
		const labelPadding = 2;
		switch (placement) {
			case "top": return {
				textAnchor: "middle",
				verticalAnchor: "end",
				dy: -(tickLength + labelPadding)
			};
			case "bottom": return {
				textAnchor: "middle",
				verticalAnchor: "start",
				dy: tickLength + labelPadding
			};
			case "left": return {
				textAnchor: "end",
				verticalAnchor: "middle",
				dx: -tickLength
			};
			case "right": return {
				textAnchor: "start",
				verticalAnchor: "middle",
				dx: tickLength
			};
			case "angle": {
				const xValue = this.scale(tick);
				return {
					textAnchor: xValue === 0 || Math.abs(xValue - Math.PI) < .01 || Math.abs(xValue - Math.PI * 2) < .01 ? "middle" : xValue > Math.PI ? "end" : "start",
					verticalAnchor: "middle",
					dx: Math.sin(xValue) * tickLength,
					dy: -Math.cos(xValue) * (tickLength + 4)
				};
			}
			case "radius": return {
				textAnchor: "middle",
				verticalAnchor: "middle",
				dx: 2
			};
			case "back": {
				const gap = tickLength + labelPadding;
				return {
					textAnchor: "end",
					verticalAnchor: "middle",
					dx: (this.back?.left.x ?? 0) * gap,
					dy: (this.back?.left.y ?? 0) * gap,
					viewport: true
				};
			}
		}
		return {};
	}
	#resolvedLabelX = derived(() => {
		const { placement, labelPlacement = "middle" } = this.#props();
		if (placement === "left" || this.orientation === "horizontal" && labelPlacement === "start") return -this.ctx.padding.left;
		else if (placement === "right" || this.orientation === "horizontal" && labelPlacement === "end") return this.ctx.width + this.ctx.padding.right;
		return this.ctx.width / 2;
	});
	get resolvedLabelX() {
		return this.#resolvedLabelX();
	}
	set resolvedLabelX($$value) {
		return this.#resolvedLabelX($$value);
	}
	#resolvedLabelY = derived(() => {
		const { placement, labelPlacement = "middle" } = this.#props();
		if (placement === "top" || this.orientation === "vertical" && labelPlacement === "start") return -this.ctx.padding.top;
		else if (this.orientation === "vertical" && labelPlacement === "middle") return this.ctx.height / 2;
		else if (placement === "bottom" || labelPlacement === "end") return this.ctx.height + this.ctx.padding.bottom;
		return "0";
	});
	get resolvedLabelY() {
		return this.#resolvedLabelY();
	}
	set resolvedLabelY($$value) {
		return this.#resolvedLabelY($$value);
	}
	#resolvedLabelTextAnchor = derived(() => {
		const { placement, labelPlacement = "middle" } = this.#props();
		if (labelPlacement === "middle") return "middle";
		if (placement === "right" || this.orientation === "horizontal" && labelPlacement === "end") return "end";
		return "start";
	});
	get resolvedLabelTextAnchor() {
		return this.#resolvedLabelTextAnchor();
	}
	set resolvedLabelTextAnchor($$value) {
		return this.#resolvedLabelTextAnchor($$value);
	}
	#resolvedLabelVerticalAnchor = derived(() => {
		const { placement, labelPlacement = "middle" } = this.#props();
		if (placement === "top" || this.orientation === "vertical" && labelPlacement === "start" || placement === "left" && labelPlacement === "middle") return "start";
		return "end";
	});
	get resolvedLabelVerticalAnchor() {
		return this.#resolvedLabelVerticalAnchor();
	}
	set resolvedLabelVerticalAnchor($$value) {
		return this.#resolvedLabelVerticalAnchor($$value);
	}
	#resolvedLabelProps = derived(() => {
		const { label = "", labelPlacement = "middle", labelProps, stroke, fill, classes = {} } = this.#props();
		const anchors = this.#viewportAnchors(labelProps?.viewport);
		if (this.back && this.#props().placement === "back") {
			const gap = 8;
			return {
				value: typeof label === "function" ? "" : label,
				x: this.back.top.x + this.back.up.x * gap,
				y: this.back.top.y + this.back.up.y * gap,
				textAnchor: "middle",
				verticalAnchor: "end",
				viewport: true,
				capHeight: "7px",
				lineHeight: "11px",
				fill,
				stroke,
				...labelProps,
				class: clsx("lc-axis-label", classes.label, labelProps?.class)
			};
		}
		return {
			value: typeof label === "function" ? "" : label,
			x: this.resolvedLabelX,
			y: this.resolvedLabelY,
			textAnchor: this.resolvedLabelTextAnchor,
			verticalAnchor: this.resolvedLabelVerticalAnchor,
			rotate: !anchors && this.orientation === "vertical" && labelPlacement === "middle" ? -90 : 0,
			...anchors,
			capHeight: "7px",
			lineHeight: "11px",
			fill,
			stroke,
			...labelProps,
			class: clsx("lc-axis-label", classes.label, labelProps?.class)
		};
	});
	get resolvedLabelProps() {
		return this.#resolvedLabelProps();
	}
	set resolvedLabelProps($$value) {
		return this.#resolvedLabelProps($$value);
	}
	#tickLabelRect(labelProps, style) {
		const value = labelProps.value;
		return getTextRect((Array.isArray(value) ? value : [value]).filter(Boolean).map(String), Number(labelProps.x) || 0, Number(labelProps.y) || 0, {
			style,
			textAnchor: labelProps.textAnchor,
			verticalAnchor: labelProps.verticalAnchor,
			fontSize: Number.parseFloat(String(labelProps.fontSize ?? 10)) || 10,
			dx: Number(labelProps.dx) || 0,
			dy: Number(labelProps.dy) || 0,
			rotate: Number(labelProps.rotate) || 0
		});
	}
	/**
	* Ticks whose labels fit, in axis order.
	*
	* `occlude()` returns what it kept in *priority* order, so the result is put back into tick
	* order before rendering — otherwise the `{#each}` key order would jump around on resize.
	*/
	#occludeTickItems(items) {
		const config = this.#props().tickOcclusion;
		if (!config || items.length <= 1) return items;
		const { padding = 4, priority = "end" } = config === true ? {} : config;
		const order = new Map(items.map((item, index) => [item, index]));
		const last = items.length - 1;
		/**
		* `occlude()` places the highest priority first, so ranking by index makes the last tick win
		* (`'end'`) and negating it makes the first win (`'start'`).
		*
		* `'start-end'` lifts both ends above every interior tick — `items.length` clears the whole
		* index range — and thins what is left between them from the end inwards.
		*/
		function rank(item) {
			const index = order.get(item);
			if (priority === "start") return -index;
			if (priority === "start-end" && (index === 0 || index === last)) return items.length;
			return index;
		}
		const style = this.#tickLabelStyle();
		return occlude(items, (item) => this.#tickLabelRect(item.tickLabelProps, style), {
			priority: rank,
			padding
		}).sort((a, b) => order.get(a) - order.get(b));
	}
	#tickItems = derived(() => {
		const { motion, stroke, fill, tickLabelProps } = this.#props();
		const items = this.tickVals.map((tick, index) => {
			const tickCoords = this.getCoords(tick);
			const [radialTickCoordsX, radialTickCoordsY] = pointRadial(tickCoords.x, tickCoords.y);
			const [radialTickMarkCoordsX, radialTickMarkCoordsY] = pointRadial(tickCoords.x, tickCoords.y + (this.#props().tickLength ?? 4));
			const labelProps = {
				x: this.orientation === "angle" ? radialTickCoordsX : tickCoords.x,
				y: this.orientation === "angle" ? radialTickCoordsY : tickCoords.y,
				value: this.tickFormat(tick, index),
				...this.getDefaultTickLabelProps(tick),
				...this.#viewportAnchors(tickLabelProps?.viewport),
				motion,
				capHeight: "7px",
				lineHeight: "11px",
				fill,
				stroke,
				...tickLabelProps,
				class: this.#tickLabelClass()
			};
			return {
				key: tick.valueOf(),
				tick,
				tickCoordsX: tickCoords.x,
				tickCoordsY: tickCoords.y,
				radialTickCoordsX,
				radialTickCoordsY,
				radialTickMarkCoordsX,
				radialTickMarkCoordsY,
				tickLabelProps: labelProps
			};
		});
		return this.#occludeTickItems(items);
	});
	get tickItems() {
		return this.#tickItems();
	}
	set tickItems($$value) {
		return this.#tickItems($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Axis/Axis.base.svelte
function Axis_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Group, Line, Text, Rule, placement, label = "", labelPlacement = "middle", labelProps, rule = false, grid = false, ticks, tickSpacing, tickOcclusion = false, tickMultiline = false, tickLength = 4, tickMarks = true, format, tickLabelProps, stroke, fill, motion, transitionIn, transitionInParams, scale, domain, classes = {}, class: className, tickLabel, facetAll, $$slots, $$events, ...restProps } = $$props;
		const c = new AxisState(() => ({
			placement,
			label,
			labelPlacement,
			labelProps,
			rule,
			grid,
			ticks,
			tickSpacing,
			tickOcclusion,
			tickMultiline,
			tickLength,
			tickMarks,
			format,
			tickLabelProps,
			stroke,
			fill,
			motion,
			scale,
			domain,
			classes,
			facetAll
		}));
		if (c.visible) {
			$$renderer.push("<!--[0-->");
			if (Group) {
				$$renderer.push("<!--[-->");
				Group($$renderer, spread_props([restProps, {
					"data-placement": placement,
					class: clsx("lc-axis", `placement-${placement}`, classes.root, className),
					children: ($$renderer) => {
						if (rule !== false && placement === "back") {
							$$renderer.push("<!--[0-->");
							if (c.back) {
								$$renderer.push("<!--[0-->");
								if (Line) {
									$$renderer.push("<!--[-->");
									Line($$renderer, spread_props([{
										x1: c.back.corner.x,
										y1: c.back.corner.y,
										x2: c.back.top.x,
										y2: c.back.top.y,
										stroke
									}, extractLayerProps(rule, "lc-axis-rule", classes.rule ?? "")]));
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]-->`);
						} else if (rule !== false) {
							$$renderer.push("<!--[1-->");
							if (Rule) {
								$$renderer.push("<!--[-->");
								Rule($$renderer, spread_props([{
									x: placement === "left" ? "$left" : placement === "right" ? "$right" : placement === "angle",
									y: placement === "top" ? "$top" : placement === "bottom" ? "$bottom" : placement === "radius",
									stroke,
									motion
								}, extractLayerProps(rule, "lc-axis-rule", classes.rule ?? "")]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (typeof label === "function") {
							$$renderer.push("<!--[0-->");
							label($$renderer, { props: c.resolvedLabelProps });
							$$renderer.push(`<!---->`);
						} else if (label) {
							$$renderer.push("<!--[1-->");
							if (Text) {
								$$renderer.push("<!--[-->");
								Text($$renderer, spread_props([c.resolvedLabelProps]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> <!--[-->`);
						const each_array = ensure_array_like(c.tickItems);
						for (let index = 0, $$length = each_array.length; index < $$length; index++) {
							let item = each_array[index];
							if (Group) {
								$$renderer.push("<!--[-->");
								Group($$renderer, {
									transitionIn,
									transitionInParams,
									class: "lc-axis-tick-group",
									children: ($$renderer) => {
										if (grid !== false && c.orientation !== "back") {
											$$renderer.push("<!--[0-->");
											if (Rule) {
												$$renderer.push("<!--[-->");
												Rule($$renderer, spread_props([{
													x: c.orientation === "horizontal" || c.orientation === "angle" ? item.tick : false,
													y: c.orientation === "vertical" || c.orientation === "radius" ? item.tick : false,
													stroke,
													motion
												}, extractLayerProps(grid, "lc-axis-grid", classes.rule ?? "")]));
												$$renderer.push("<!--]-->");
											} else {
												$$renderer.push("<!--[!-->");
												$$renderer.push("<!--]-->");
											}
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										if (tickMarks) {
											$$renderer.push("<!--[0-->");
											const tickClasses = clsx("lc-axis-tick", classes.tick);
											if (c.orientation === "horizontal") {
												$$renderer.push("<!--[0-->");
												if (Line) {
													$$renderer.push("<!--[-->");
													Line($$renderer, {
														x1: item.tickCoordsX,
														y1: item.tickCoordsY,
														x2: item.tickCoordsX,
														y2: item.tickCoordsY + (placement === "top" ? -tickLength : tickLength),
														stroke,
														motion,
														class: tickClasses
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											} else if (c.orientation === "vertical") {
												$$renderer.push("<!--[1-->");
												if (Line) {
													$$renderer.push("<!--[-->");
													Line($$renderer, {
														x1: item.tickCoordsX,
														y1: item.tickCoordsY,
														x2: item.tickCoordsX + (placement === "left" ? -tickLength : tickLength),
														y2: item.tickCoordsY,
														stroke,
														motion,
														class: tickClasses
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											} else if (c.orientation === "back" && c.back) {
												$$renderer.push("<!--[2-->");
												if (Line) {
													$$renderer.push("<!--[-->");
													Line($$renderer, {
														x1: item.tickCoordsX,
														y1: item.tickCoordsY,
														x2: item.tickCoordsX + c.back.left.x * tickLength,
														y2: item.tickCoordsY + c.back.left.y * tickLength,
														stroke,
														motion,
														class: tickClasses
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											} else if (c.orientation === "angle") {
												$$renderer.push("<!--[3-->");
												if (Line) {
													$$renderer.push("<!--[-->");
													Line($$renderer, {
														x1: item.radialTickCoordsX,
														y1: item.radialTickCoordsY,
														x2: item.radialTickMarkCoordsX,
														y2: item.radialTickMarkCoordsY,
														stroke,
														motion,
														class: tickClasses
													});
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]-->`);
										} else $$renderer.push("<!--[-1-->");
										$$renderer.push(`<!--]--> `);
										if (tickLabel) {
											$$renderer.push("<!--[0-->");
											tickLabel($$renderer, {
												props: item.tickLabelProps,
												index
											});
											$$renderer.push(`<!---->`);
										} else {
											$$renderer.push("<!--[-1-->");
											if (Text) {
												$$renderer.push("<!--[-->");
												Text($$renderer, spread_props([item.tickLabelProps]));
												$$renderer.push("<!--]-->");
											} else {
												$$renderer.push("<!--[!-->");
												$$renderer.push("<!--]-->");
											}
										}
										$$renderer.push(`<!--]-->`);
									},
									$$slots: { default: true }
								});
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						}
						$$renderer.push(`<!--]-->`);
					},
					$$slots: { default: true }
				}]));
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rule/Rule.shared.svelte.js
var RuleState = class {
	#getProps = () => ({});
	ctx = getChartContext();
	markData = getMarkData();
	constructor(getProps) {
		this.#getProps = getProps;
		this.ctx.registerComponent({
			name: "Rule",
			kind: "composite-mark"
		});
	}
	#data = derived(() => this.markData(this.#getProps().data));
	get data() {
		return this.#data();
	}
	set data($$value) {
		return this.#data($$value);
	}
	#singleX = derived(() => {
		const x = this.#getProps().x;
		return typeof x === "number" || x instanceof Date || x === true || x === "$left" || x === "$right" || isScaleBand(this.ctx.xScale) && this.ctx.xDomain.includes(x);
	});
	get singleX() {
		return this.#singleX();
	}
	set singleX($$value) {
		return this.#singleX($$value);
	}
	#singleY = derived(() => {
		const y = this.#getProps().y;
		return typeof y === "number" || y instanceof Date || y === true || y === "$bottom" || y === "$top" || isScaleBand(this.ctx.yScale) && this.ctx.yDomain.includes(y);
	});
	get singleY() {
		return this.#singleY();
	}
	set singleY($$value) {
		return this.#singleY($$value);
	}
	#xRangeMinMax = derived(() => extent(this.ctx.xRange));
	get xRangeMinMax() {
		return this.#xRangeMinMax();
	}
	set xRangeMinMax($$value) {
		return this.#xRangeMinMax($$value);
	}
	#yRangeMinMax = derived(() => extent(this.ctx.yRange));
	get yRangeMinMax() {
		return this.#yRangeMinMax();
	}
	set yRangeMinMax($$value) {
		return this.#yRangeMinMax($$value);
	}
	#lines = derived(() => {
		const props = this.#getProps();
		const x = props.x ?? false;
		const y = props.y ?? false;
		const xOffset = props.xOffset ?? 0;
		const yOffset = props.yOffset ?? 0;
		const strokeProp = props.stroke;
		const result = [];
		if (this.singleX) {
			const _x = x === true || x === "$left" ? this.xRangeMinMax[0] : x === "$right" ? this.xRangeMinMax[1] : this.ctx.xScale(x) + xOffset;
			result.push({
				x1: _x,
				y1: this.ctx.yRange[0] || 0,
				x2: _x,
				y2: this.ctx.yRange[1] || 0,
				axis: "x"
			});
		}
		if (this.singleY) {
			const _y = y === true || y === "$bottom" ? this.yRangeMinMax[1] : y === "$top" ? this.yRangeMinMax[0] : this.ctx.yScale(y) + yOffset;
			result.push({
				x1: this.ctx.xRange[0] || 0,
				y1: _y,
				x2: this.ctx.xRange[1] || 0,
				y2: _y,
				axis: "y"
			});
		}
		if (!this.singleX && !this.singleY) {
			const xAccessor = x !== false ? accessor(x) : this.ctx.x;
			const yAccessor = y !== false ? accessor(y) : this.ctx.y;
			const xBandOffset = isScaleBand(this.ctx.xScale) ? this.ctx.xScale.bandwidth() / 2 : 0;
			const yBandOffset = isScaleBand(this.ctx.yScale) ? this.ctx.yScale.bandwidth() / 2 : 0;
			for (const d of this.data) {
				const xValue = xAccessor(d);
				const yValue = yAccessor(d);
				const x1Value = Array.isArray(xValue) ? xValue[0] : isScaleNumeric(this.ctx.xScale) ? 0 : xValue;
				const x2Value = Array.isArray(xValue) ? xValue[1] : xValue;
				const y1Value = Array.isArray(yValue) ? yValue[0] : isScaleNumeric(this.ctx.yScale) ? 0 : yValue;
				const y2Value = Array.isArray(yValue) ? yValue[1] : yValue;
				result.push({
					x1: this.ctx.xScale(x1Value) + xBandOffset + xOffset,
					y1: this.ctx.yScale(y1Value) + yBandOffset + yOffset,
					x2: this.ctx.xScale(x2Value) + xBandOffset + xOffset,
					y2: this.ctx.yScale(y2Value) + yBandOffset + yOffset,
					axis: Array.isArray(yValue) || isScaleBand(this.ctx.xScale) ? "x" : "y",
					stroke: strokeProp ?? this.ctx.config.c ? this.ctx.cGet(d) : null
				});
			}
		}
		return result.filter((line) => {
			return line.x1 >= this.xRangeMinMax[0] && line.x2 <= this.xRangeMinMax[1] && line.y1 >= this.yRangeMinMax[0] && line.y2 <= this.yRangeMinMax[1];
		});
	});
	get lines() {
		return this.#lines();
	}
	set lines($$value) {
		return this.#lines($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rule/Rule.base.svelte
function Rule_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Group, Line, Circle, data: dataProp, x = false, xOffset = 0, y = false, yOffset = 0, stroke: strokeProp, seriesKey, class: className, children, $$slots, $$events, ...restProps } = $$props;
		const c = new RuleState(() => ({
			data: dataProp,
			x,
			xOffset,
			y,
			yOffset,
			stroke: strokeProp
		}));
		if (Group) {
			$$renderer.push("<!--[-->");
			Group($$renderer, {
				class: "lc-rule-g",
				seriesKey,
				children: ($$renderer) => {
					$$renderer.push(`<!--[-->`);
					const each_array = ensure_array_like(c.lines);
					for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
						let line = each_array[$$index];
						const stroke = line.stroke ?? strokeProp;
						if (c.ctx.radial) {
							$$renderer.push("<!--[0-->");
							if (line.axis === "x") {
								$$renderer.push("<!--[0-->");
								const [x1, y1] = pointRadial(line.x1, line.y1);
								const [x2, y2] = pointRadial(line.x2, line.y2);
								if (Line) {
									$$renderer.push("<!--[-->");
									Line($$renderer, spread_props([restProps, {
										x1,
										y1,
										x2,
										y2,
										stroke,
										class: clsx("lc-rule-x-radial-line", className)
									}]));
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							} else if (line.axis === "y") {
								$$renderer.push("<!--[1-->");
								if (Circle) {
									$$renderer.push("<!--[-->");
									Circle($$renderer, {
										r: line.y1,
										stroke,
										class: clsx("lc-rule-y-radial-circle", className)
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]-->`);
						} else {
							$$renderer.push("<!--[-1-->");
							if (Line) {
								$$renderer.push("<!--[-->");
								Line($$renderer, spread_props([restProps, {
									x1: line.x1,
									y1: line.y1,
									x2: line.x2,
									y2: line.y2,
									stroke,
									class: clsx(line.axis === "x" ? "lc-rule-x-line" : "lc-rule-y-line", className)
								}]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						}
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]-->`);
				},
				$$slots: { default: true }
			});
			$$renderer.push("<!--]-->");
		} else {
			$$renderer.push("<!--[!-->");
			$$renderer.push("<!--]-->");
		}
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rule/Rule.svg.svelte
function Rule_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Rule_base($$renderer, spread_props([{
		Group: Group_svg,
		Line: Line_svg,
		Circle: Circle_svg
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Axis/Axis.svg.svelte
function Axis_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Axis_base($$renderer, spread_props([{
		Group: Group_svg,
		Line: Line_svg,
		Text: Text_svg,
		Rule: Rule_svg
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rule/Rule.canvas.svelte
function Rule_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Rule_base($$renderer, spread_props([{
		Group: Group_canvas,
		Line: Line_canvas,
		Circle: Circle_canvas
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Axis/Axis.canvas.svelte
function Axis_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Axis_base($$renderer, spread_props([{
		Group: Group_canvas,
		Line: Line_canvas,
		Text: Text_canvas,
		Rule: Rule_canvas
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rule/Rule.html.svelte
function Rule_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Rule_base($$renderer, spread_props([{
		Group: Group_html,
		Line: Line_html,
		Circle: Circle_html
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Axis/Axis.html.svelte
function Axis_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Axis_base($$renderer, spread_props([{
		Group: Group_html,
		Line: Line_html,
		Text: Text_html,
		Rule: Rule_html
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Axis/Axis.svelte
function Axis($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Axis_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Axis_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Axis_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/FacetAxis.svelte
function FacetAxis($$renderer) {
	FacetAxis_base($$renderer, {
		Axis,
		Group
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartChildren/ChartChildren.base.svelte
function ChartChildren_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const context = getChartContext();
		const settings = getSettings();
		let { Layer, Axis, Grid, Rule, Highlight, ChartClipPath, Points: PointsProp, Labels: LabelsProp, ChartAnnotations: ChartAnnotationsProp, FacetAxis: FacetAxis$1 = FacetAxis, props = {}, children: childrenProp, belowContext, grid = true, belowMarks, marks, aboveMarks, axis = true, rule = true, points = false, labels = false, highlight = true, aboveContext, legend, tooltip, tooltipContext, annotations = [] } = $$props;
		let snippetProps = derived(() => ({ context }));
		let layer = derived(() => settings.layer);
		let layerTypeProps = derived(() => layer() === "canvas" || layer() === "webgl" ? props.canvas : props.svg);
		if (childrenProp) {
			$$renderer.push("<!--[0-->");
			childrenProp($$renderer, snippetProps());
			$$renderer.push(`<!---->`);
		} else {
			$$renderer.push("<!--[-1-->");
			belowContext?.($$renderer, snippetProps());
			$$renderer.push(`<!----> `);
			{
				function children($$renderer, { facet }) {
					const layerProps = {
						context,
						facet
					};
					if (FacetAxis$1) {
						$$renderer.push("<!--[-->");
						FacetAxis$1($$renderer, {});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
					$$renderer.push(` `);
					if (typeof grid === "function") {
						$$renderer.push("<!--[0-->");
						grid($$renderer, layerProps);
						$$renderer.push(`<!---->`);
					} else if (grid) {
						$$renderer.push("<!--[1-->");
						if (Grid) {
							$$renderer.push("<!--[-->");
							Grid($$renderer, spread_props([
								{
									x: context.valueAxis === "x" || context.radial,
									y: context.valueAxis === "y" || context.radial
								},
								getObjectOrNull(grid),
								props.grid
							]));
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (ChartClipPath) {
						$$renderer.push("<!--[-->");
						ChartClipPath($$renderer, {
							disabled: !context.props.brush && context.transformState?.mode !== "domain",
							children: ($$renderer) => {
								if (annotations.length > 0) {
									$$renderer.push("<!--[0-->");
									await_block($$renderer, ChartAnnotationsProp ?? import("./ChartAnnotations.js").then((m) => m.default), () => {}, (ChartAnnotations) => {
										if (ChartAnnotations) {
											$$renderer.push("<!--[-->");
											ChartAnnotations($$renderer, {
												annotations,
												layer: "below"
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
									});
									$$renderer.push(`<!--]-->`);
								} else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]--> `);
								belowMarks?.($$renderer, layerProps);
								$$renderer.push(`<!----> `);
								marks?.($$renderer, layerProps);
								$$renderer.push(`<!----> `);
								aboveMarks?.($$renderer, layerProps);
								$$renderer.push(`<!---->`);
							},
							$$slots: { default: true }
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
					$$renderer.push(` `);
					if (typeof axis === "function") {
						$$renderer.push("<!--[0-->");
						axis($$renderer, layerProps);
						$$renderer.push(`<!----> `);
						if (typeof rule === "function") {
							$$renderer.push("<!--[0-->");
							rule($$renderer, layerProps);
							$$renderer.push(`<!---->`);
						} else if (rule) {
							$$renderer.push("<!--[1-->");
							if (Rule) {
								$$renderer.push("<!--[-->");
								Rule($$renderer, spread_props([
									{
										x: context.valueAxis === "x" ? 0 : false,
										y: context.valueAxis === "y" ? 0 : false
									},
									getObjectOrNull(rule),
									props.rule
								]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					} else if (axis) {
						$$renderer.push("<!--[1-->");
						if (axis !== "x") {
							$$renderer.push("<!--[0-->");
							if (Axis) {
								$$renderer.push("<!--[-->");
								Axis($$renderer, spread_props([
									{ placement: context.radial ? "radius" : "left" },
									getObjectOrNull(axis),
									props.yAxis
								]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (axis !== "y") {
							$$renderer.push("<!--[0-->");
							if (Axis) {
								$$renderer.push("<!--[-->");
								Axis($$renderer, spread_props([
									{ placement: context.radial ? "angle" : "bottom" },
									getObjectOrNull(axis),
									props.xAxis
								]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]--> `);
						if (typeof rule === "function") {
							$$renderer.push("<!--[0-->");
							rule($$renderer, layerProps);
							$$renderer.push(`<!---->`);
						} else if (rule) {
							$$renderer.push("<!--[1-->");
							if (Rule) {
								$$renderer.push("<!--[-->");
								Rule($$renderer, spread_props([
									{
										x: context.valueAxis === "x" ? 0 : false,
										y: context.valueAxis === "y" ? 0 : false
									},
									getObjectOrNull(rule),
									props.rule
								]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						} else $$renderer.push("<!--[-1-->");
						$$renderer.push(`<!--]-->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					if (ChartClipPath) {
						$$renderer.push("<!--[-->");
						ChartClipPath($$renderer, {
							disabled: !context.props.brush && context.transformState?.mode !== "domain",
							full: true,
							children: ($$renderer) => {
								if (typeof points === "function") {
									$$renderer.push("<!--[0-->");
									points($$renderer, layerProps);
									$$renderer.push(`<!---->`);
								} else if (points) {
									$$renderer.push("<!--[1-->");
									await_block($$renderer, PointsProp ?? Promise.resolve().then(() => Points_exports).then((m) => m.default), () => {}, (Points) => {
										$$renderer.push(`<!--[-->`);
										const each_array = ensure_array_like(context.series.visibleSeries);
										for (let i = 0, $$length = each_array.length; i < $$length; i++) {
											let s = each_array[i];
											if (Points) {
												$$renderer.push("<!--[-->");
												Points($$renderer, spread_props([
													{
														seriesKey: s.key,
														stroke: "var(--color-surface-100, light-dark(white, black))"
													},
													getObjectOrNull(points),
													props.points
												]));
												$$renderer.push("<!--]-->");
											} else {
												$$renderer.push("<!--[!-->");
												$$renderer.push("<!--]-->");
											}
										}
										$$renderer.push(`<!--]-->`);
									});
									$$renderer.push(`<!--]-->`);
								} else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]--> `);
								if (typeof labels === "function") {
									$$renderer.push("<!--[0-->");
									labels($$renderer, layerProps);
									$$renderer.push(`<!---->`);
								} else if (labels) {
									$$renderer.push("<!--[1-->");
									await_block($$renderer, LabelsProp ?? import("./Labels.js").then((m) => m.default), () => {}, (Labels) => {
										const labelSeriesKey = typeof labels === "object" ? labels.seriesKey : void 0;
										$$renderer.push(`<!--[-->`);
										const each_array_1 = ensure_array_like(context.series.visibleSeries.filter((s) => !labelSeriesKey || s.key === labelSeriesKey));
										for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
											let s = each_array_1[i];
											if (Labels) {
												$$renderer.push("<!--[-->");
												Labels($$renderer, spread_props([
													{ seriesKey: s.key },
													getObjectOrNull(labels),
													props.labels
												]));
												$$renderer.push("<!--]-->");
											} else {
												$$renderer.push("<!--[!-->");
												$$renderer.push("<!--]-->");
											}
										}
										$$renderer.push(`<!--]-->`);
									});
									$$renderer.push(`<!--]-->`);
								} else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]--> `);
								if (typeof highlight === "function") {
									$$renderer.push("<!--[0-->");
									highlight($$renderer, layerProps);
									$$renderer.push(`<!---->`);
								} else if (highlight) {
									$$renderer.push("<!--[1-->");
									if (Highlight) {
										$$renderer.push("<!--[-->");
										Highlight($$renderer, spread_props([typeof highlight === "object" ? highlight : {}, props.highlight]));
										$$renderer.push("<!--]-->");
									} else {
										$$renderer.push("<!--[!-->");
										$$renderer.push("<!--]-->");
									}
								} else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]--> `);
								if (annotations.length > 0) {
									$$renderer.push("<!--[0-->");
									await_block($$renderer, ChartAnnotationsProp ?? import("./ChartAnnotations.js").then((m) => m.default), () => {}, (ChartAnnotations) => {
										if (ChartAnnotations) {
											$$renderer.push("<!--[-->");
											ChartAnnotations($$renderer, {
												annotations,
												layer: "above"
											});
											$$renderer.push("<!--]-->");
										} else {
											$$renderer.push("<!--[!-->");
											$$renderer.push("<!--]-->");
										}
									});
									$$renderer.push(`<!--]-->`);
								} else $$renderer.push("<!--[-1-->");
								$$renderer.push(`<!--]-->`);
							},
							$$slots: { default: true }
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				}
				if (Layer) {
					$$renderer.push("<!--[-->");
					Layer($$renderer, spread_props([
						{
							type: layer(),
							center: context.radial
						},
						asAny(layerTypeProps()),
						{
							debug: settings.debug,
							children,
							$$slots: { default: true }
						}
					]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			}
			$$renderer.push(` `);
			aboveContext?.($$renderer, snippetProps());
			$$renderer.push(`<!----> `);
			if (typeof legend === "function") {
				$$renderer.push("<!--[0-->");
				legend($$renderer, snippetProps());
				$$renderer.push(`<!---->`);
			} else if (legend) {
				$$renderer.push("<!--[1-->");
				await_block($$renderer, import("./Legend.js"), () => {}, ({ default: Legend }) => {
					if (Legend) {
						$$renderer.push("<!--[-->");
						Legend($$renderer, spread_props([
							{ placement: "bottom" },
							getObjectOrNull(legend),
							props.legend
						]));
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				});
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (typeof tooltip === "function") {
				$$renderer.push("<!--[0-->");
				tooltip($$renderer, snippetProps());
				$$renderer.push(`<!---->`);
			} else if (tooltipContext) {
				$$renderer.push("<!--[1-->");
				await_block($$renderer, import("./DefaultTooltip.js"), () => {}, ({ default: DefaultTooltip }) => {
					if (DefaultTooltip) {
						$$renderer.push("<!--[-->");
						DefaultTooltip($$renderer, {
							tooltipProps: props.tooltip,
							canHaveTotal: true
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				});
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
		}
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/layers/Canvas.svelte
function Canvas($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref: refProp = void 0, canvasContext: canvasContextProp = void 0, ssrCapture, ssrCaptureCallback, willReadFrequently = false, debug = false, zIndex = 0, pointerEvents = true, fallback, center = false, ignoreTransform = false, disableHitCanvas = false, class: className, children: childrenProp, onclick, ondblclick, onpointerenter, onpointermove, onpointerleave, onpointerdown, ontouchmove, $$slots, $$events, ...restProps } = $$props;
		let ref = void 0;
		let context = void 0;
		const ctx = getChartContext();
		derived(() => ctx.layerMatrix({
			ignoreTransform,
			center
		}));
		new Logger("Canvas");
		const rootNode = ctx.registerComponent({
			name: "Canvas",
			kind: "group"
		});
		let pendingInvalidation = false;
		rgbColorGenerator();
		/**
		* end HitCanvas
		*/
		if (typeof window !== "undefined") {
			const { dark } = new MediaQueryPresets();
		}
		function update() {}
		function createCanvasContext() {
			function register(_component) {
				return () => {};
			}
			function invalidate() {
				if (pendingInvalidation) return;
				if (typeof requestAnimationFrame === "undefined") return;
				pendingInvalidation = true;
				requestAnimationFrame(update);
			}
			function getRootNode() {
				return rootNode;
			}
			return {
				register,
				invalidate,
				getRootNode
			};
		}
		function captureSSR() {
			if (typeof window !== "undefined") return "";
			if (!ssrCapture && !ssrCaptureCallback) return "";
			const captured = {
				chartState: ctx,
				rootNode
			};
			if (ssrCapture) Object.assign(ssrCapture, captured);
			ssrCaptureCallback?.(captured);
			return "";
		}
		setCanvasContext(createCanvasContext());
		setLayerContext("canvas");
		setLayerIsometric(() => ignoreTransform ? null : ctx.isometricMatrix);
		setLayerStretch(() => typeof ignoreTransform === "string" ? stretchOf(ctx.axisTransformMatrix(ignoreTransform)) : null);
		$$renderer.push(`<canvas${attributes({
			class: clsx$1(["lc-layout-canvas", className]),
			...restProps
		}, "svelte-1qzl4q2", { disablePointerEvents: pointerEvents === false }, { "z-index": zIndex })}>`);
		if (fallback) {
			$$renderer.push("<!--[0-->");
			if (typeof fallback === "function") {
				$$renderer.push("<!--[0-->");
				fallback($$renderer);
				$$renderer.push(`<!---->`);
			} else $$renderer.push(`<!--[-1-->${escape_html(fallback)}`);
			$$renderer.push(`<!--]-->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></canvas> <canvas${attr_class("lc-hit-canvas svelte-1qzl4q2", void 0, { "debug": debug })}></canvas> `);
		{
			function children($$renderer, { facet }) {
				childrenProp?.($$renderer, {
					ref,
					canvasContext: context,
					facet
				});
				$$renderer.push(`<!---->`);
			}
			Facet($$renderer, {
				children,
				$$slots: { default: true }
			});
		}
		$$renderer.push(`<!----> ${escape_html(captureSSR())}`);
		bind_props($$props, {
			ref: refProp,
			canvasContext: canvasContextProp
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/layers/Html.svelte
function Html($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref: refProp = void 0, zIndex = 0, pointerEvents = true, role, "aria-label": label, "aria-labelledby": labelledBy, "aria-describedby": describedBy, center = false, ignoreTransform = false, clip, class: className, children: childrenProp, $$slots, $$events, ...restProps } = $$props;
		let ref = void 0;
		const roleVal = derived(() => role || (label || labelledBy || describedBy ? "figure" : void 0));
		const ctx = getChartContext();
		const matrix = derived(() => ctx.layerMatrix({
			ignoreTransform,
			center
		}));
		const transform = derived(() => matrix() ? matrixToString(matrix()) : void 0);
		setLayerContext("html");
		setLayerIsometric(() => ignoreTransform ? null : ctx.isometricMatrix);
		setLayerStretch(() => typeof ignoreTransform === "string" ? stretchOf(ctx.axisTransformMatrix(ignoreTransform)) : null);
		const clipped = derived(() => clip ?? (ctx.props.transform?.mode ?? "none") !== "none");
		const clipPath = derived(() => {
			if (!clipped()) return void 0;
			const inverse = matrix() ? invertMatrix(matrix()) : {
				a: 1,
				b: 0,
				c: 0,
				d: 1,
				e: 0,
				f: 0
			};
			if (!inverse) return void 0;
			const left = -ctx.padding.left;
			const top = -ctx.padding.top;
			const right = left + ctx.containerWidth;
			const bottom = top + ctx.containerHeight;
			return `polygon(${[
				{
					x: left,
					y: top
				},
				{
					x: right,
					y: top
				},
				{
					x: right,
					y: bottom
				},
				{
					x: left,
					y: bottom
				}
			].map((corner) => applyMatrix(inverse, corner)).map(({ x, y }) => `${x}px ${y}px`).join(", ")})`;
		});
		$$renderer.push(`<div${attributes({
			class: clsx$1(["lc-layout-html", className]),
			role: roleVal(),
			"aria-label": label,
			"aria-labelledby": labelledBy,
			"aria-describedby": describedBy,
			...restProps
		}, "svelte-eafqwf", { disablePointerEvents: pointerEvents === false }, {
			transform: transform(),
			"transform-origin": "top left",
			"clip-path": clipPath(),
			"z-index": zIndex,
			top: `${stringify(ctx.padding.top)}px`,
			bottom: `${stringify(ctx.padding.bottom)}px`,
			left: `${stringify(ctx.padding.left)}px`,
			right: `${stringify(ctx.padding.right)}px`
		})}>`);
		{
			function children($$renderer, { facet }) {
				childrenProp?.($$renderer, {
					ref,
					facet
				});
				$$renderer.push(`<!---->`);
			}
			Facet($$renderer, {
				children,
				$$slots: { default: true }
			});
		}
		$$renderer.push(`<!----></div>`);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Frame/Frame.base.svelte
function Frame_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Rect, ref: refProp = void 0, full = false, $$slots, $$events, ...restProps } = $$props;
		let ref = void 0;
		const ctx = getChartContext();
		const layerIsometric = getLayerIsometric();
		/**
		* On an `isometric` chart with a `z`, a wall on each of the floor's far edges, as tall as the `z`
		* range: a zero-depth rect stood up by `z`.
		*/
		const walls = derived(() => {
			if (!layerIsometric() || ctx.props.z == null || ctx.zDepth <= 0) return [];
			return ctx.isometric.backWalls({
				width: ctx.width,
				height: ctx.height
			}, layerIsometric()).map(({ from, to }) => ({
				x: Math.min(from.x, to.x),
				y: Math.min(from.y, to.y),
				width: Math.abs(to.x - from.x),
				height: Math.abs(to.y - from.y)
			}));
		});
		const wallProps = derived(() => extractLayerProps(restProps, "lc-frame lc-frame-wall"));
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			$$renderer.push(`<!--[-->`);
			const each_array = ensure_array_like(walls());
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let wall = each_array[$$index];
				if (Rect) {
					$$renderer.push("<!--[-->");
					Rect($$renderer, spread_props([
						wall,
						{
							z: ctx.zDepth,
							shade: false
						},
						wallProps()
					]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			}
			$$renderer.push(`<!--]--> `);
			if (Rect) {
				$$renderer.push("<!--[-->");
				Rect($$renderer, spread_props([
					{
						x: full && ctx.padding?.left ? -ctx.padding.left : 0,
						y: full && ctx.padding?.top ? -ctx.padding.top : 0,
						width: ctx.width + (full ? (ctx.padding?.left ?? 0) + (ctx.padding?.right ?? 0) : 0),
						height: ctx.height + (full ? (ctx.padding?.top ?? 0) + (ctx.padding?.bottom ?? 0) : 0)
					},
					extractLayerProps(restProps, "lc-frame"),
					{
						get ref() {
							return ref;
						},
						set ref($$value) {
							ref = $$value;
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
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Frame/Frame.svg.svelte
function Frame_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Frame_base($$renderer, spread_props([{ Rect: Rect_svg }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Frame/Frame.canvas.svelte
function Frame_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Frame_base($$renderer, spread_props([{ Rect: Rect_canvas }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Frame/Frame.html.svelte
function Frame_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Frame_base($$renderer, spread_props([{ Rect: Rect_html }, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Frame/Frame.svelte
function Frame($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Frame_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Frame_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Frame_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/layers/Layer.svelte
function Layer($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { type, children: childrenProp, $$slots, $$events, ...restProps } = $$props;
		let settings = getSettings();
		let requested = derived(() => type ?? settings.layer);
		let layer = derived(() => requested() === "webgl" ? "canvas" : requested());
		if (layer() === "canvas") {
			$$renderer.push("<!--[0-->");
			{
				function children($$renderer, props) {
					if (settings.debug) {
						$$renderer.push("<!--[0-->");
						Frame($$renderer, { class: "lc-debug-frame" });
						$$renderer.push(`<!----> `);
						Frame($$renderer, {
							class: "lc-debug-frame",
							full: true
						});
						$$renderer.push(`<!---->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					childrenProp?.($$renderer, props);
					$$renderer.push(`<!---->`);
				}
				Canvas($$renderer, spread_props([restProps, {
					children,
					$$slots: { default: true }
				}]));
			}
		} else if (layer() === "svg") {
			$$renderer.push("<!--[1-->");
			{
				function children($$renderer, props) {
					if (settings.debug) {
						$$renderer.push("<!--[0-->");
						Frame($$renderer, { class: "lc-debug-frame" });
						$$renderer.push(`<!----> `);
						Frame($$renderer, {
							class: "lc-debug-frame",
							full: true
						});
						$$renderer.push(`<!---->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					childrenProp?.($$renderer, props);
					$$renderer.push(`<!---->`);
				}
				Svg($$renderer, spread_props([restProps, {
					children,
					$$slots: { default: true }
				}]));
			}
		} else if (layer() === "html") {
			$$renderer.push("<!--[2-->");
			{
				function children($$renderer, props) {
					if (settings.debug) {
						$$renderer.push("<!--[0-->");
						Frame($$renderer, { class: "lc-debug-frame" });
						$$renderer.push(`<!----> `);
						Frame($$renderer, {
							class: "lc-debug-frame",
							full: true
						});
						$$renderer.push(`<!---->`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--> `);
					childrenProp?.($$renderer, props);
					$$renderer.push(`<!---->`);
				}
				Html($$renderer, spread_props([restProps, {
					children,
					$$slots: { default: true }
				}]));
			}
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Grid/Grid.shared.svelte.js
var GridState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	ctx = getChartContext();
	constructor(getProps) {
		this.#getProps = getProps;
		this.ctx.registerComponent({
			name: "Grid",
			kind: "composite-mark"
		});
	}
	#yTicks = derived(() => this.#props().yTicks ?? (!isScaleBand(this.ctx.yScale) ? 4 : void 0));
	get yTicks() {
		return this.#yTicks();
	}
	set yTicks($$value) {
		return this.#yTicks($$value);
	}
	#tweenConfig = derived(() => extractTweenConfig(this.#props().motion));
	get tweenConfig() {
		return this.#tweenConfig();
	}
	set tweenConfig($$value) {
		return this.#tweenConfig($$value);
	}
	#defaultTransitionIn = derived(() => this.#props().transitionIn ?? this.tweenConfig?.options ? fade : () => ({}));
	get defaultTransitionIn() {
		return this.#defaultTransitionIn();
	}
	set defaultTransitionIn($$value) {
		return this.#defaultTransitionIn($$value);
	}
	defaultTransitionInParams = { easing: cubicIn };
	#xTickVals = derived(() => autoTickVals(this.ctx.xScale, this.#props().xTicks));
	get xTickVals() {
		return this.#xTickVals();
	}
	set xTickVals($$value) {
		return this.#xTickVals($$value);
	}
	#yTickVals = derived(() => autoTickVals(this.ctx.yScale, this.yTicks));
	get yTickVals() {
		return this.#yTickVals();
	}
	set yTickVals($$value) {
		return this.#yTickVals($$value);
	}
	#zTickVals = derived(() => autoTickVals(this.ctx.zScale, this.#props().zTicks ?? 4));
	get zTickVals() {
		return this.#zTickVals();
	}
	set zTickVals($$value) {
		return this.#zTickVals($$value);
	}
	#xBandOffset = derived(() => {
		const bandAlign = this.#props().bandAlign ?? "center";
		if (!isScaleBand(this.ctx.xScale)) return 0;
		return bandAlign === "between" ? -(this.ctx.xScale.padding() * this.ctx.xScale.step()) / 2 : this.ctx.xScale.step() / 2 - this.ctx.xScale.padding() * this.ctx.xScale.step() / 2;
	});
	get xBandOffset() {
		return this.#xBandOffset();
	}
	set xBandOffset($$value) {
		return this.#xBandOffset($$value);
	}
	#yBandOffset = derived(() => {
		const bandAlign = this.#props().bandAlign ?? "center";
		if (!isScaleBand(this.ctx.yScale)) return 0;
		return bandAlign === "between" ? -(this.ctx.yScale.padding() * this.ctx.yScale.step()) / 2 : this.ctx.yScale.step() / 2 - this.ctx.yScale.padding() * this.ctx.yScale.step() / 2;
	});
	get yBandOffset() {
		return this.#yBandOffset();
	}
	set yBandOffset($$value) {
		return this.#yBandOffset($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Grid/Grid.base.svelte
function Grid_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Group, Line, Circle, Rule, x = false, y = false, z = false, xTicks, yTicks, zTicks, bandAlign = "center", radialY = "circle", stroke, motion, transitionIn: transitionInProp, transitionInParams: transitionInParamsProp, classes = {}, class: className, ref: refProp = void 0, $$slots, $$events, ...restProps } = $$props;
		const c = new GridState(() => ({
			x,
			y,
			z,
			xTicks,
			yTicks,
			zTicks,
			bandAlign,
			radialY,
			stroke,
			motion,
			transitionIn: transitionInProp,
			transitionInParams: transitionInParamsProp,
			classes
		}));
		let ref = void 0;
		const transitionIn = derived(() => transitionInProp ?? c.defaultTransitionIn);
		const transitionInParams = derived(() => transitionInParamsProp ?? c.defaultTransitionInParams);
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			if (Group) {
				$$renderer.push("<!--[-->");
				Group($$renderer, spread_props([
					{ class: clsx("lc-grid", classes.root, className) },
					restProps,
					{
						get ref() {
							return ref;
						},
						set ref($$value) {
							ref = $$value;
							$$settled = false;
						},
						children: ($$renderer) => {
							if (x) {
								$$renderer.push("<!--[0-->");
								const splineProps = extractLayerProps(x, "lc-grid-x-line");
								if (Group) {
									$$renderer.push("<!--[-->");
									Group($$renderer, {
										transitionIn: transitionIn(),
										transitionInParams: transitionInParams(),
										class: "lc-grid-x",
										children: ($$renderer) => {
											$$renderer.push(`<!--[-->`);
											const each_array = ensure_array_like(c.xTickVals);
											for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
												let tick = each_array[$$index];
												if (c.ctx.radial) {
													$$renderer.push("<!--[0-->");
													const [x1, y1] = pointRadial(c.ctx.xScale(tick), c.ctx.yRange[0]);
													const [x2, y2] = pointRadial(c.ctx.xScale(tick), c.ctx.yRange[1]);
													if (Line) {
														$$renderer.push("<!--[-->");
														Line($$renderer, spread_props([
															{
																x1,
																y1,
																x2,
																y2,
																stroke,
																motion: c.tweenConfig
															},
															splineProps,
															{ class: clsx("lc-grid-x-radial-line", classes.line, splineProps?.class) }
														]));
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												} else {
													$$renderer.push("<!--[-1-->");
													if (Rule) {
														$$renderer.push("<!--[-->");
														Rule($$renderer, spread_props([
															{
																x: tick,
																xOffset: c.xBandOffset,
																stroke,
																motion
															},
															splineProps,
															{ class: clsx("lc-grid-x-rule", classes.line, splineProps?.class) }
														]));
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												}
												$$renderer.push(`<!--]-->`);
											}
											$$renderer.push(`<!--]--> `);
											if (isScaleBand(c.ctx.xScale) && bandAlign === "between" && !c.ctx.radial && c.xTickVals.length) {
												$$renderer.push("<!--[0-->");
												if (Rule) {
													$$renderer.push("<!--[-->");
													Rule($$renderer, spread_props([
														{
															x: c.xTickVals[c.xTickVals.length - 1],
															xOffset: c.ctx.xScale.step() + c.xBandOffset,
															stroke,
															motion
														},
														splineProps,
														{ class: clsx("lc-grid-x-end-rule", classes.line, splineProps?.class) }
													]));
													$$renderer.push("<!--]-->");
												} else {
													$$renderer.push("<!--[!-->");
													$$renderer.push("<!--]-->");
												}
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]-->`);
										},
										$$slots: { default: true }
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (y) {
								$$renderer.push("<!--[0-->");
								const splineProps = extractLayerProps(y, "lc-grid-y-line");
								if (Group) {
									$$renderer.push("<!--[-->");
									Group($$renderer, {
										transitionIn: transitionIn(),
										transitionInParams: transitionInParams(),
										class: "lc-grid-y",
										children: ($$renderer) => {
											$$renderer.push(`<!--[-->`);
											const each_array_1 = ensure_array_like(c.yTickVals);
											for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
												let tick = each_array_1[$$index_1];
												if (c.ctx.radial) {
													$$renderer.push("<!--[0-->");
													if (radialY === "circle") {
														$$renderer.push("<!--[0-->");
														if (Circle) {
															$$renderer.push("<!--[-->");
															Circle($$renderer, spread_props([
																{
																	r: c.ctx.yScale(tick) + c.yBandOffset,
																	stroke,
																	motion
																},
																splineProps,
																{ class: clsx("lc-grid-y-radial-circle", classes.line, splineProps?.class) }
															]));
															$$renderer.push("<!--]-->");
														} else {
															$$renderer.push("<!--[!-->");
															$$renderer.push("<!--]-->");
														}
													} else {
														$$renderer.push("<!--[-1-->");
														await_block($$renderer, Promise.resolve().then(() => Spline_exports), () => {}, ({ default: Spline }) => {
															if (Spline) {
																$$renderer.push("<!--[-->");
																Spline($$renderer, spread_props([
																	{
																		data: c.xTickVals.map((tx) => ({
																			x: tx,
																			y: tick
																		})),
																		x: "x",
																		y: "y",
																		stroke,
																		motion: c.tweenConfig,
																		curve: linearClosed
																	},
																	splineProps,
																	{ class: clsx("lc-grid-y-radial-line", classes.line, splineProps?.class) }
																]));
																$$renderer.push("<!--]-->");
															} else {
																$$renderer.push("<!--[!-->");
																$$renderer.push("<!--]-->");
															}
														});
														$$renderer.push(`<!--]-->`);
													}
													$$renderer.push(`<!--]-->`);
												} else {
													$$renderer.push("<!--[-1-->");
													if (Line) {
														$$renderer.push("<!--[-->");
														Line($$renderer, spread_props([
															{
																x1: c.ctx.xRange[0],
																y1: c.ctx.yScale(tick) + c.yBandOffset,
																x2: c.ctx.xRange[1],
																y2: c.ctx.yScale(tick) + c.yBandOffset,
																stroke,
																motion
															},
															splineProps,
															{ class: clsx("lc-grid-y-rule", classes.line, splineProps?.class) }
														]));
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												}
												$$renderer.push(`<!--]-->`);
											}
											$$renderer.push(`<!--]--> `);
											if (isScaleBand(c.ctx.yScale) && bandAlign === "between" && c.yTickVals.length) {
												$$renderer.push("<!--[0-->");
												if (c.ctx.radial) {
													$$renderer.push("<!--[0-->");
													if (Circle) {
														$$renderer.push("<!--[-->");
														Circle($$renderer, spread_props([
															{
																r: c.ctx.yScale(c.yTickVals[c.yTickVals.length - 1]) + c.ctx.yScale.step() + c.yBandOffset,
																stroke,
																motion
															},
															splineProps,
															{ class: clsx("lc-grid-y-radial-circle", classes.line, splineProps?.class) }
														]));
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												} else {
													$$renderer.push("<!--[-1-->");
													const yEnd = c.ctx.yScale(c.yTickVals[c.yTickVals.length - 1]) + c.ctx.yScale.step() + c.yBandOffset;
													if (Line) {
														$$renderer.push("<!--[-->");
														Line($$renderer, spread_props([
															{
																x1: c.ctx.xRange[0],
																y1: yEnd,
																x2: c.ctx.xRange[1],
																y2: yEnd,
																stroke,
																motion
															},
															splineProps,
															{ class: clsx("lc-grid-y-end-rule", classes.line, splineProps?.class) }
														]));
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												}
												$$renderer.push(`<!--]-->`);
											} else $$renderer.push("<!--[-1-->");
											$$renderer.push(`<!--]-->`);
										},
										$$slots: { default: true }
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]--> `);
							if (z && c.ctx.isometric) {
								$$renderer.push("<!--[0-->");
								const GridWalls = c.ctx.isometric.GridWalls;
								if (GridWalls) {
									$$renderer.push("<!--[-->");
									GridWalls($$renderer, {
										Group,
										Line,
										grid: c,
										x,
										y,
										z,
										stroke,
										lineClass: classes.line,
										transitionIn: transitionIn(),
										transitionInParams: transitionInParams()
									});
									$$renderer.push("<!--]-->");
								} else {
									$$renderer.push("<!--[!-->");
									$$renderer.push("<!--]-->");
								}
							} else $$renderer.push("<!--[-1-->");
							$$renderer.push(`<!--]-->`);
						},
						$$slots: { default: true }
					}
				]));
				$$renderer.push("<!--]-->");
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push("<!--]-->");
			}
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, { ref: refProp });
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Grid/Grid.svg.svelte
function Grid_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Grid_base($$renderer, spread_props([{
		Group: Group_svg,
		Line: Line_svg,
		Circle: Circle_svg,
		Rule: Rule_svg
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Grid/Grid.canvas.svelte
function Grid_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Grid_base($$renderer, spread_props([{
		Group: Group_canvas,
		Line: Line_canvas,
		Circle: Circle_canvas,
		Rule: Rule_canvas
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Grid/Grid.html.svelte
function Grid_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Grid_base($$renderer, spread_props([{
		Group: Group_html,
		Line: Line_html,
		Circle: Circle_html,
		Rule: Rule_html
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Grid/Grid.svelte
function Grid($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Grid_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Grid_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Grid_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Rule/Rule.svelte
function Rule($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Rule_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Rule_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Rule_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Highlight/Highlight.shared.svelte.js
var HighlightState = class {
	#getProps = () => ({});
	/**
	* Memoized props — the component's props closure allocates a fresh object
	* (it spreads `rest`), so calling it once per derived meant one allocation
	* per derived per update. Read it once here instead.
	*/
	#props = derived(() => this.#getProps());
	ctx = getChartContext();
	#facetPanel = getFacetPanel();
	constructor(getProps) {
		this.#getProps = getProps;
	}
	#x = derived(() => accessor(this.#props().x ?? this.ctx.x));
	get x() {
		return this.#x();
	}
	set x($$value) {
		return this.#x($$value);
	}
	#y = derived(() => accessor(this.#props().y ?? this.ctx.y));
	get y() {
		return this.#y();
	}
	set y($$value) {
		return this.#y($$value);
	}
	#highlightData = derived(() => this.#props().data ?? this.ctx.tooltip.data);
	get highlightData() {
		return this.#highlightData();
	}
	set highlightData($$value) {
		return this.#highlightData($$value);
	}
	#layerIsometric = getLayerIsometric();
	#lift = derived(() => {
		const lift = this.ctx.isometricLift;
		const height = this.#height();
		if (!lift || height == null) return null;
		return {
			x: lift.x * height,
			y: lift.y * height
		};
	});
	get lift() {
		return this.#lift();
	}
	set lift($$value) {
		return this.#lift($$value);
	}
	#height = derived(() => {
		const z = this.#props().z ?? this.ctx.props.z;
		if (!this.#layerIsometric() || !this.ctx.isometricLift || z == null) return null;
		if (this.highlightData == null) return null;
		const own = this.#props().z;
		return this.ctx.heightOf(this.highlightData, own == null ? void 0 : accessor(own))[1];
	});
	#inPanel = derived(() => this.#facetPanel?.().has(this.highlightData) ?? true);
	get inPanel() {
		return this.#inPanel();
	}
	set inPanel($$value) {
		return this.#inPanel($$value);
	}
	#xValue = derived(() => this.x(this.highlightData));
	get xValue() {
		return this.#xValue();
	}
	set xValue($$value) {
		return this.#xValue($$value);
	}
	#xCoord = derived(() => Array.isArray(this.xValue) ? this.xValue.map((v) => this.ctx.xScale(v)) : this.ctx.xScale(this.xValue));
	get xCoord() {
		return this.#xCoord();
	}
	set xCoord($$value) {
		return this.#xCoord($$value);
	}
	#xOffset = derived(() => isScaleBand(this.ctx.xScale) && !this.ctx.radial ? this.ctx.xScale.bandwidth() / 2 : 0);
	get xOffset() {
		return this.#xOffset();
	}
	set xOffset($$value) {
		return this.#xOffset($$value);
	}
	#xCoordScalar = derived(() => Array.isArray(this.xCoord) ? (this.xCoord[0] + this.xCoord[this.xCoord.length - 1]) / 2 : this.xCoord);
	get xCoordScalar() {
		return this.#xCoordScalar();
	}
	set xCoordScalar($$value) {
		return this.#xCoordScalar($$value);
	}
	#yValue = derived(() => this.y(this.highlightData));
	get yValue() {
		return this.#yValue();
	}
	set yValue($$value) {
		return this.#yValue($$value);
	}
	#yCoord = derived(() => Array.isArray(this.yValue) ? this.yValue.map((v) => this.ctx.yScale(v)) : this.ctx.yScale(this.yValue));
	get yCoord() {
		return this.#yCoord();
	}
	set yCoord($$value) {
		return this.#yCoord($$value);
	}
	#yOffset = derived(() => isScaleBand(this.ctx.yScale) && !this.ctx.radial ? this.ctx.yScale.bandwidth() / 2 : 0);
	get yOffset() {
		return this.#yOffset();
	}
	set yOffset($$value) {
		return this.#yOffset($$value);
	}
	#yCoordScalar = derived(() => Array.isArray(this.yCoord) ? (this.yCoord[0] + this.yCoord[this.yCoord.length - 1]) / 2 : this.yCoord);
	get yCoordScalar() {
		return this.#yCoordScalar();
	}
	set yCoordScalar($$value) {
		return this.#yCoordScalar($$value);
	}
	#axis = derived(() => {
		const axisProp = this.#props().axis;
		return axisProp == null ? isScaleBand(this.ctx.yScale) || isScaleTime(this.ctx.yScale) || this.ctx.valueAxis === "x" ? "y" : "x" : axisProp;
	});
	get axis() {
		return this.#axis();
	}
	set axis($$value) {
		return this.#axis($$value);
	}
	getPointRadius(d) {
		const rProp = this.#props().r;
		if (!rProp || !d) return void 0;
		if (rProp === true) return this.ctx.config.r ? this.ctx.rGet(d) : void 0;
		const value = accessor(rProp)(d);
		return value != null ? this.ctx.rScale(value) : void 0;
	}
	#lines = derived(
		/**
		* The row's position traced on the grid: across the plot at its `x` / `y`, and on an `isometric`
		* chart with a `z`, also up and across each back wall.
		*/
		() => {
			const floor = this.#flatLines();
			const at = this.#isometricAt();
			return at ? [...floor, ...this.ctx.isometric.highlightWallLines(at, this.axis)] : floor;
		}
	);
	get lines() {
		return this.#lines();
	}
	set lines($$value) {
		return this.#lines($$value);
	}
	#shadows = derived(() => {
		const at = this.#isometricAt();
		if (!at) return [];
		const shadowsProp = this.#props().shadows;
		const r = (typeof shadowsProp === "object" ? shadowsProp.r : void 0) ?? 6;
		return this.ctx.isometric.highlightShadows(at, r);
	});
	get shadows() {
		return this.#shadows();
	}
	set shadows($$value) {
		return this.#shadows($$value);
	}
	#isometricAt = derived(() => {
		const m = this.#layerIsometric();
		const lift = this.ctx.isometricLift;
		const height = this.#height();
		const depth = this.ctx.zDepth;
		if (!m || !lift || height == null || depth <= 0) return null;
		if (this.xCoordScalar == null || this.yCoordScalar == null) return null;
		return {
			x: this.xCoordScalar + this.xOffset,
			y: this.yCoordScalar + this.yOffset,
			height,
			depth,
			lift,
			floor: {
				width: this.ctx.width,
				height: this.ctx.height
			},
			m
		};
	});
	#flatLines = derived(() => {
		let tmpLines = [];
		if (!this.highlightData) return tmpLines;
		if (!this.inPanel && !this.#props().facetAll) return tmpLines;
		const axis = this.axis;
		if (axis === "x" || axis === "both") {
			if (Array.isArray(this.xCoord)) tmpLines = [...tmpLines, ...this.xCoord.filter(notNull).map((xItem) => ({
				x1: xItem + this.xOffset,
				y1: min(this.ctx.yRange),
				x2: xItem + this.xOffset,
				y2: max(this.ctx.yRange)
			}))];
			else if (this.xCoord != null) tmpLines = [...tmpLines, {
				x1: this.xCoord + this.xOffset,
				y1: min(this.ctx.yRange),
				x2: this.xCoord + this.xOffset,
				y2: max(this.ctx.yRange)
			}];
		}
		if (axis === "y" || axis === "both") {
			if (Array.isArray(this.yCoord)) tmpLines = [...tmpLines, ...this.yCoord.filter(notNull).map((yItem) => ({
				x1: min(this.ctx.xRange),
				y1: yItem + this.yOffset,
				x2: max(this.ctx.xRange),
				y2: yItem + this.yOffset
			}))];
			else if (this.yCoord != null) tmpLines = [...tmpLines, {
				x1: min(this.ctx.xRange),
				y1: this.yCoord + this.yOffset,
				x2: max(this.ctx.xRange),
				y2: this.yCoord + this.yOffset
			}];
		}
		if (this.ctx.radial) tmpLines = tmpLines.map((l) => {
			const [x1, y1] = pointRadial(l.x1, l.y1);
			const [x2, y2] = pointRadial(l.x2, l.y2);
			return {
				...l,
				x1,
				y1,
				x2,
				y2
			};
		});
		return tmpLines;
	});
	#area = derived(() => {
		const tmpArea = {
			x: 0,
			y: 0,
			width: 0,
			height: 0
		};
		if (!this.highlightData) return tmpArea;
		if (this.ctx.facetBand) return {
			x: min(this.ctx.xRange),
			y: min(this.ctx.yRange),
			width: max(this.ctx.xRange) - min(this.ctx.xRange),
			height: max(this.ctx.yRange) - min(this.ctx.yRange)
		};
		const axis = this.axis;
		if (axis === "x" || axis === "both") {
			if (Array.isArray(this.xCoord)) {
				tmpArea.x = min(this.xCoord);
				tmpArea.width = max(this.xCoord) - min(this.xCoord);
			} else if (isScaleBand(this.ctx.xScale)) {
				tmpArea.x = this.xCoord - this.ctx.xScale.padding() * this.ctx.xScale.step() / 2;
				tmpArea.width = this.ctx.xScale.step();
			} else if (this.ctx.xInterval) {
				const start = this.ctx.xInterval.floor(this.xValue);
				const end = this.ctx.xInterval.offset(start);
				const xStart = this.ctx.xScale(start);
				const xEnd = this.ctx.xScale(end);
				tmpArea.x = Math.min(xStart, xEnd);
				tmpArea.width = Math.abs(xEnd - xStart);
			} else {
				const index = this.ctx.flatData.findIndex((d) => Number(this.x(d)) === Number(this.x(this.highlightData)));
				const nextDataPoint = index + 1 === this.ctx.flatData.length ? max(this.ctx.xDomain) : this.x(this.ctx.flatData[index + 1]);
				tmpArea.x = this.xCoord;
				tmpArea.width = (this.ctx.xScale(nextDataPoint) ?? 0) - (this.xCoord ?? 0);
			}
			if (axis === "x") {
				tmpArea.y = min(this.ctx.yRange);
				tmpArea.height = max(this.ctx.yRange) - min(this.ctx.yRange);
			}
		}
		if (axis === "y" || axis === "both") {
			if (Array.isArray(this.yCoord)) {
				tmpArea.y = min(this.yCoord);
				tmpArea.height = max(this.yCoord) - min(this.yCoord);
			} else if (isScaleBand(this.ctx.yScale)) {
				tmpArea.y = this.yCoord - this.ctx.yScale.padding() * this.ctx.yScale.step() / 2;
				tmpArea.height = this.ctx.yScale.step();
			} else if (this.ctx.yInterval) {
				const start = this.ctx.yInterval.floor(this.yValue);
				const end = this.ctx.yInterval.offset(start);
				const yStart = this.ctx.yScale(start);
				const yEnd = this.ctx.yScale(end);
				tmpArea.y = Math.min(yStart, yEnd);
				tmpArea.height = Math.abs(yEnd - yStart);
			} else {
				const index = this.ctx.flatData.findIndex((d) => Number(this.y(d)) === Number(this.y(this.highlightData)));
				const nextDataPoint = index + 1 === this.ctx.flatData.length ? max(this.ctx.yDomain) : this.y(this.ctx.flatData[index + 1]);
				tmpArea.y = this.yCoord;
				tmpArea.height = (this.ctx.yScale(nextDataPoint) ?? 0) - (this.yCoord ?? 0);
			}
			if (axis === "y") tmpArea.width = max(this.ctx.xRange);
		}
		return tmpArea;
	});
	get area() {
		return this.#area();
	}
	set area($$value) {
		return this.#area($$value);
	}
	#pointFill(seriesInfo) {
		if (this.ctx.cChannel && this.ctx.series.isDefaultSeries) return this.ctx.cGet(this.highlightData) ?? seriesInfo.color ?? "";
		return seriesInfo.color ?? "";
	}
	/**
	* The row this panel marks when the hovered one belongs to another — `facetAll` only.
	*
	* Resolved by position rather than copied, so each panel shows *its* value there, and a panel
	* with no row at that position shows nothing.
	*/
	#facetMatch = derived(() => {
		const panel = this.#facetPanel?.();
		if (!this.#props().facetAll || !panel || !this.highlightData) return null;
		const match = panelDatum(this.ctx, panel, this.highlightData);
		if (match == null) return null;
		const x = this.x(match);
		const y = this.y(match);
		return {
			x: this.ctx.xScale(x) + this.xOffset,
			y: this.ctx.yScale(y) + this.yOffset,
			fill: this.ctx.cChannel ? this.ctx.cGet(match) : null,
			data: {
				x,
				y
			},
			seriesKey: void 0
		};
	});
	#points = derived(() => {
		let tmpPoints = [];
		if (!this.highlightData) return tmpPoints;
		if (!this.inPanel) return this.#facetMatch() ? [this.#facetMatch()] : tmpPoints;
		const props = this.#props();
		const valueIsPosition = this.ctx.valueAxis !== "z";
		if (valueIsPosition && props.data === void 0 && this.ctx.cGroups && this.ctx.series.isDefaultSeries && !isSinglePointMode(this.ctx.tooltip.mode)) {
			const value = this.ctx.valueAxis === "y" ? this.ctx.y : this.ctx.x;
			const rows = (this.#facetPanel?.().data ?? chartDataArray(this.ctx.flatData)).filter((d) => isEqualValue(this.x(d), this.xValue));
			if (!rows.some((row) => Array.isArray(value(row)))) return rows.map((row) => {
				const seriesValue = value(row);
				return {
					x: this.ctx.valueAxis === "x" ? this.ctx.xScale(seriesValue) + this.xOffset : this.xCoordScalar + this.xOffset,
					y: this.ctx.valueAxis === "x" ? this.yCoordScalar + this.yOffset : this.ctx.yScale(seriesValue) + this.yOffset,
					fill: this.ctx.cChannel ? this.ctx.cGet(row) : null,
					data: {
						x: this.xValue,
						y: seriesValue
					},
					seriesKey: this.ctx.cKey(row) ?? void 0
				};
			}).filter(notNull);
		}
		if (valueIsPosition && props.data === void 0 && this.ctx.tooltip.series.length > 0) tmpPoints = this.ctx.tooltip.series.flatMap((seriesInfo) => {
			if (!seriesInfo.visible) return [];
			let pointX;
			let pointY;
			let dataX;
			let dataY;
			if (this.ctx.isStacked) {
				const matchingData = this.ctx.flatData.find((d) => this.x(d) === this.xValue);
				const stackValue = matchingData ? this.ctx.series.getStackValue(seriesInfo.key, matchingData) : null;
				const stackedY1 = stackValue ? this.ctx.series.stackLayout === "stackDiverging" && stackValue[1] <= 0 ? stackValue[0] : stackValue[1] : 0;
				if (this.ctx.valueAxis === "x") {
					pointX = this.ctx.xScale(stackedY1) + this.xOffset;
					pointY = this.yCoordScalar + this.yOffset;
					dataX = stackedY1;
					dataY = this.yValue;
				} else {
					pointX = this.xCoordScalar + this.xOffset;
					pointY = this.ctx.yScale(stackedY1) + this.yOffset;
					dataX = this.xValue;
					dataY = stackedY1;
				}
			} else {
				const seriesValue = seriesInfo.value;
				if (seriesValue == null) return [];
				if (Array.isArray(seriesValue)) {
					if (this.ctx.valueAxis === "x") return seriesValue.map((sv) => ({
						x: this.ctx.xScale(sv) + this.xOffset,
						y: this.yCoordScalar + this.yOffset,
						fill: this.#pointFill(seriesInfo),
						data: {
							x: sv,
							y: this.yValue
						},
						seriesKey: seriesInfo.key
					}));
					else return seriesValue.map((sv) => ({
						x: this.xCoordScalar + this.xOffset,
						y: this.ctx.yScale(sv) + this.yOffset,
						fill: this.#pointFill(seriesInfo),
						data: {
							x: this.xValue,
							y: sv
						},
						seriesKey: seriesInfo.key
					}));
				}
				if (this.ctx.valueAxis === "x") {
					pointX = this.ctx.xScale(seriesValue) + this.xOffset;
					pointY = this.yCoordScalar + this.yOffset;
					dataX = seriesValue;
					dataY = this.yValue;
				} else {
					pointX = this.xCoordScalar + this.xOffset;
					pointY = this.ctx.yScale(seriesValue) + this.yOffset;
					dataX = this.xValue;
					dataY = seriesValue;
				}
			}
			return {
				x: pointX,
				y: pointY,
				fill: this.#pointFill(seriesInfo),
				data: {
					x: dataX,
					y: dataY
				},
				seriesKey: seriesInfo.key
			};
		}).filter(notNull);
		else if (Array.isArray(this.xCoord)) {
			if (Array.isArray(this.highlightData)) {
				const highlightSeriesPoint = this.highlightData;
				if (Array.isArray(this.ctx.data)) tmpPoints = this.ctx.data.map((series) => ({
					series,
					point: series.find((d) => this.y(d) === this.y(highlightSeriesPoint))
				})).filter((d) => d.point).map((seriesPoint) => {
					const fill = this.ctx.cChannel ? this.ctx.cGet(seriesPoint.series) : null;
					return {
						x: this.ctx.xScale(seriesPoint.point[1]) + this.xOffset,
						y: this.yCoordScalar + this.yOffset,
						fill,
						data: {
							x: seriesPoint.point[1],
							y: this.yValue
						},
						seriesKey: void 0
					};
				}).filter(notNull);
			} else tmpPoints = this.xCoord.map((xItem, i) => {
				if (xItem == null) return null;
				const _key = this.ctx.config.x?.[i];
				const fill = this.ctx.cChannel ? this.ctx.cGet({
					...this.highlightData,
					$key: _key
				}) : null;
				return {
					x: xItem + this.xOffset,
					y: this.yCoordScalar + this.yOffset,
					fill,
					data: {
						x: this.xValue,
						y: this.yValue
					},
					seriesKey: _key
				};
			}).filter(notNull);
		} else if (Array.isArray(this.yCoord)) {
			if (Array.isArray(this.highlightData)) {
				const highlightSeriesPoint = this.highlightData;
				if (Array.isArray(this.ctx.data)) tmpPoints = this.ctx.data.map((series) => ({
					series,
					point: series.find((d) => this.x(d) === this.x(highlightSeriesPoint))
				})).filter((d) => d.point).map((seriesPoint) => {
					const fill = this.ctx.cChannel ? this.ctx.cGet(seriesPoint.series) : null;
					return {
						x: this.xCoord + this.xOffset,
						y: this.ctx.yScale(seriesPoint.point[1]) + this.yOffset,
						fill,
						data: {
							x: this.xValue,
							y: seriesPoint.point[1]
						},
						seriesKey: void 0
					};
				}).filter(notNull);
			} else tmpPoints = this.yCoord.map((yItem, i) => {
				if (yItem == null) return null;
				const _key = this.ctx.config.y[i];
				const fill = this.ctx.cChannel ? this.ctx.cGet({
					...this.highlightData,
					$key: _key
				}) : null;
				return {
					x: this.xCoord + this.xOffset,
					y: yItem + this.yOffset,
					fill,
					data: {
						x: this.xValue,
						y: this.yValue
					},
					seriesKey: _key
				};
			}).filter(notNull);
		} else if (this.xCoord != null && this.yCoord != null) {
			const fill = this.ctx.cChannel ? this.ctx.cGet(this.highlightData) : null;
			tmpPoints = [{
				x: this.xCoord + this.xOffset,
				y: this.yCoord + this.yOffset,
				fill,
				data: {
					x: this.xValue,
					y: this.yValue
				},
				seriesKey: void 0
			}];
		} else tmpPoints = [];
		if (this.ctx.radial) tmpPoints = tmpPoints.map((p) => {
			const [x, y] = pointRadial(p.x, p.y);
			return {
				...p,
				x,
				y
			};
		});
		if (props.r) {
			const pointR = this.getPointRadius(this.highlightData);
			if (pointR != null) tmpPoints = tmpPoints.map((p) => ({
				...p,
				r: pointR
			}));
		}
		const lift = this.lift;
		if (lift) tmpPoints = tmpPoints.map((p) => ({
			...p,
			x: p.x + lift.x,
			y: p.y + lift.y
		}));
		return tmpPoints;
	});
	get points() {
		return this.#points();
	}
	set points($$value) {
		return this.#points($$value);
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Highlight/Highlight.base.svelte
function Highlight_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Circle, Path, Line, Rect, Arc, points = false, lines: linesProp = false, shadows = false, area = false, bar = false, opacity, motion: motionProp, onAreaClick, onBarClick, onPointClick, onPointEnter, onPointLeave, $$slots, $$events, ...rest } = $$props;
		const chart = getChartContext();
		const motion = derived(() => motionProp ?? "spring");
		derived(() => chart.props.transform?.mode === "domain" ? JSON.stringify([chart.xScale, chart.yScale].map((scale) => [scale.domain(), scale.range()])) : null);
		const c = new HighlightState(() => ({
			...rest,
			points,
			lines: linesProp,
			shadows,
			area,
			bar,
			opacity,
			motion: motion()
		}));
		if (c.highlightData) {
			$$renderer.push(`<!--[0--><!---->`);
			if (area && c.inPanel) {
				$$renderer.push("<!--[0-->");
				if (typeof area === "function") {
					$$renderer.push("<!--[0-->");
					area($$renderer, { area: c.area });
					$$renderer.push(`<!---->`);
				} else if (c.ctx.radial) {
					$$renderer.push("<!--[1-->");
					if (Arc) {
						$$renderer.push("<!--[-->");
						Arc($$renderer, {
							motion: motion() === "spring" ? "spring" : void 0,
							startAngle: c.area.x,
							endAngle: c.area.x + c.area.width,
							innerRadius: c.area.y,
							outerRadius: c.area.y + c.area.height,
							opacity,
							class: "lc-highlight-area",
							onclick: onAreaClick && ((e) => onAreaClick(e, { data: c.highlightData }))
						});
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				} else {
					$$renderer.push("<!--[-1-->");
					if (Rect) {
						$$renderer.push("<!--[-->");
						Rect($$renderer, spread_props([
							{
								motion: motion() === "spring" ? "spring" : void 0,
								opacity
							},
							c.area,
							extractLayerProps(area, "lc-highlight-area"),
							{ onclick: onAreaClick && ((e) => onAreaClick(e, { data: c.highlightData })) }
						]));
						$$renderer.push("<!--]-->");
					} else {
						$$renderer.push("<!--[!-->");
						$$renderer.push("<!--]-->");
					}
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
			$$renderer.push(`<!----> `);
			if (bar && c.inPanel) {
				$$renderer.push("<!--[0-->");
				if (typeof bar === "function") {
					$$renderer.push("<!--[0-->");
					bar($$renderer);
					$$renderer.push(`<!---->`);
				} else {
					$$renderer.push("<!--[-1-->");
					await_block($$renderer, import("./Bar.js"), () => {}, ({ default: Bar }) => {
						if (Bar) {
							$$renderer.push("<!--[-->");
							Bar($$renderer, spread_props([
								{
									motion: motion() === "spring" ? "spring" : void 0,
									data: c.highlightData,
									opacity
								},
								extractLayerProps(bar, "lc-highlight-bar"),
								{ onclick: onBarClick && ((e) => onBarClick(e, { data: c.highlightData })) }
							]));
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					});
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <!---->`);
			if (linesProp) {
				$$renderer.push("<!--[0-->");
				if (typeof linesProp === "function") {
					$$renderer.push("<!--[0-->");
					linesProp($$renderer, { lines: c.lines });
					$$renderer.push(`<!---->`);
				} else {
					$$renderer.push(`<!--[-1--><!--[-->`);
					const each_array = ensure_array_like(c.lines);
					for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
						let line = each_array[$$index];
						if (Line) {
							$$renderer.push("<!--[-->");
							Line($$renderer, spread_props([{
								motion: motion() === "spring" ? "spring" : void 0,
								x1: line.x1,
								y1: line.y1,
								x2: line.x2,
								y2: line.y2,
								dashArray: [2, 2],
								opacity
							}, extractLayerProps(linesProp, "lc-highlight-line")]));
							$$renderer.push("<!--]-->");
						} else {
							$$renderer.push("<!--[!-->");
							$$renderer.push("<!--]-->");
						}
					}
					$$renderer.push(`<!--]-->`);
				}
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (shadows && c.shadows.length) {
				$$renderer.push("<!--[0-->");
				const { r: _r, ...shadowProps } = typeof shadows === "object" ? shadows : {};
				const HighlightShadows = c.ctx.isometric.HighlightShadows;
				if (HighlightShadows) {
					$$renderer.push("<!--[-->");
					HighlightShadows($$renderer, {
						Path,
						Rect,
						shadows: c.shadows,
						opacity,
						props: shadowProps
					});
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> `);
			if (points) {
				$$renderer.push("<!--[0-->");
				if (typeof points === "function") {
					$$renderer.push("<!--[0-->");
					points($$renderer, { points: c.points });
					$$renderer.push(`<!---->`);
				} else {
					$$renderer.push(`<!--[-1--><!--[-->`);
					const each_array_1 = ensure_array_like(c.points);
					for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
						let point = each_array_1[$$index_1];
						const pointOpacity = opacity ?? (point.seriesKey ? c.ctx.series.isHighlighted(point.seriesKey, true) ? 1 : .1 : void 0);
						if (Circle) {
							$$renderer.push("<!--[-->");
							Circle($$renderer, spread_props([
								{
									motion: motion() === "spring" ? "spring" : void 0,
									cx: point.x,
									cy: point.y,
									fill: point.fill,
									r: point.r ?? 4,
									strokeWidth: point.r ? 2 : 6,
									opacity: pointOpacity,
									viewport: c.lift != null
								},
								extractLayerProps(points, "lc-highlight-point"),
								{
									onpointerdown: onPointClick && ((e) => {
										e.stopPropagation();
									}),
									onclick: onPointClick && ((e) => onPointClick(e, {
										point,
										data: c.highlightData
									})),
									onpointerenter: (e) => {
										if (onPointClick) asAny(e.target).style.cursor = "pointer";
										if (point.seriesKey) c.ctx.series.highlightKey = point.seriesKey;
										onPointEnter?.(e, {
											point,
											data: c.highlightData
										});
									},
									onpointerleave: (e) => {
										if (onPointClick) asAny(e.target).style.cursor = "default";
										if (point.seriesKey) c.ctx.series.highlightKey = null;
										onPointLeave?.(e, {
											point,
											data: c.highlightData
										});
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
				$$renderer.push(`<!--]-->`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]-->`);
			$$renderer.push(`<!---->`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Highlight/Highlight.svg.svelte
function Highlight_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Highlight_base($$renderer, spread_props([{
		Circle: Circle_svg,
		Path: Path_svg,
		Line: Line_svg,
		Rect: Rect_svg,
		Arc: Arc_svg
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Highlight/Highlight.canvas.svelte
function Highlight_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Highlight_base($$renderer, spread_props([{
		Circle: Circle_canvas,
		Path: Path_canvas,
		Line: Line_canvas,
		Rect: Rect_canvas,
		Arc: Arc_canvas
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Highlight/Highlight.html.svelte
function Highlight_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Highlight_base($$renderer, spread_props([{
		Circle: Circle_html,
		Line: Line_html,
		Rect: Rect_html,
		Arc: Arc_svg
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Highlight/Highlight.svelte
function Highlight($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Highlight_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Highlight_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Highlight_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/ChartChildren/ChartChildren.svelte
function ChartChildren($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	ChartChildren_base($$renderer, spread_props([{
		Layer,
		Axis,
		Grid,
		Rule,
		Highlight,
		ChartClipPath
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Chart/Chart.svelte
function Chart($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = void 0, context = void 0, $$slots, $$events, ...props } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			Chart_base($$renderer, spread_props([
				{ ChartChildren },
				props,
				{
					get ref() {
						return ref;
					},
					set ref($$value) {
						ref = $$value;
						$$settled = false;
					},
					get context() {
						return context;
					},
					set context($$value) {
						context = $$value;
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
		bind_props($$props, {
			ref,
			context
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/charts/LineChart/LineChart.base.svelte
function LineChart_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Chart, Spline, data = [], x: xProp, xScale, xDomain, y: yProp, yScale, radial = false, orientation = "horizontal", valueAxis: valueAxisProp, series: seriesProp, axis = true, brush = false, highlight = {
			lines: true,
			points: true
		}, legend = false, onPointClick, props = {}, profile = false, tooltipContext = true, marks: marksProp, ref = void 0, context = void 0, $$slots, $$events, ...restProps } = $$props;
		const valueAxis = derived(() => valueAxisProp ?? (orientation === "horizontal" ? "y" : "x"));
		const series = derived(() => seriesProp === void 0 ? [{
			key: "default",
			label: valueAxis() == "x" ? typeof xProp === "string" ? xProp : "value" : typeof yProp === "string" ? yProp : "value",
			value: valueAxis() == "x" ? xProp : yProp,
			color: "var(--color-primary, currentColor)"
		}] : seriesProp);
		const highlightWithPointClick = derived(() => typeof highlight === "function" ? highlight : onPointClick ? {
			...getObjectOrNull(highlight),
			...props.highlight,
			onPointClick
		} : highlight);
		if (profile) console.time("LineChart render");
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			{
				function marks($$renderer, { context, facet }) {
					if (typeof marksProp === "function") {
						$$renderer.push("<!--[0-->");
						marksProp($$renderer, {
							context,
							facet
						});
						$$renderer.push(`<!---->`);
					} else {
						$$renderer.push(`<!--[-1--><!--[-->`);
						const each_array = ensure_array_like(context.series.visibleSeries);
						for (let i = 0, $$length = each_array.length; i < $$length; i++) {
							let s = each_array[i];
							if (Spline) {
								$$renderer.push("<!--[-->");
								Spline($$renderer, spread_props([{ seriesKey: s.key }, props.spline]));
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
						}
						$$renderer.push(`<!--]-->`);
					}
					$$renderer.push(`<!--]-->`);
				}
				if (Chart) {
					$$renderer.push("<!--[-->");
					Chart($$renderer, spread_props([
						{
							data,
							xScale,
							x: xProp ?? (valueAxis() === "x" ? series().map((s) => s.value ?? s.key) : void 0),
							xDomain,
							xBaseline: valueAxis() === "y" || xScale && isScaleTime(xScale) ? void 0 : 0,
							yScale,
							y: yProp ?? (valueAxis() === "y" ? series().map((s) => s.value ?? s.key) : void 0),
							yBaseline: valueAxis() === "x" || yScale && isScaleTime(yScale) ? void 0 : 0,
							radial,
							valueAxis: valueAxis(),
							axis
						},
						restProps,
						{
							tooltipContext: tooltipContext === false ? false : {
								mode: valueAxis() === "x" ? "quadtree-y" : "quadtree-x",
								...props.tooltip?.context,
								...typeof tooltipContext === "object" ? tooltipContext : null
							},
							brush: brush ? {
								axis: "x",
								zoomOnBrush: true,
								...typeof brush === "object" ? brush : null,
								...props.brush
							} : false,
							series: series(),
							highlight: highlightWithPointClick(),
							legend,
							props,
							get ref() {
								return ref;
							},
							set ref($$value) {
								ref = $$value;
								$$settled = false;
							},
							get context() {
								return context;
							},
							set context($$value) {
								context = $$value;
								$$settled = false;
							},
							marks,
							$$slots: { marks: true }
						}
					]));
					$$renderer.push("<!--]-->");
				} else {
					$$renderer.push("<!--[!-->");
					$$renderer.push("<!--]-->");
				}
			}
		}
		do {
			$$settled = true;
			$$inner_renderer = $$renderer.copy();
			$$render_inner($$inner_renderer);
		} while (!$$settled);
		$$renderer.subsume($$inner_renderer);
		bind_props($$props, {
			ref,
			context
		});
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/charts/LineChart/LineChart.svelte
function LineChart($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { ref = void 0, context = void 0, $$slots, $$events, ...props } = $$props;
		let $$settled = true;
		let $$inner_renderer;
		function $$render_inner($$renderer) {
			LineChart_base($$renderer, spread_props([
				{
					Chart,
					Spline
				},
				props,
				{
					get ref() {
						return ref;
					},
					set ref($$value) {
						ref = $$value;
						$$settled = false;
					},
					get context() {
						return context;
					},
					set context($$value) {
						context = $$value;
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
		bind_props($$props, {
			ref,
			context
		});
	});
}
export { getLayerIsometric as $, rotation as A, sum as At, Path_canvas as B, stepBefore as Bt, fontsLoaded as C, extent as Ct, centroid as D, min as Dt, area as E, max as Et, Rect_svg as F, linearClosed as Ft, Arc_svg as G, createPattern as H, extractLayerProps as Ht, createDimensionGetter as I, linkRadial as It, Group_html as J, Path_svg as K, resolveInsets as L, pointRadial as Lt, transform as M, bumpY as Mt, Rect_html as N, line as Nt, distance as O, quantile as Ot, Rect_canvas as P, lineRadial_default as Pt, invertMatrix as Q, isScaleBand as R, step as Rt, occlude as S, value as St, getTextStyle as T, group as Tt, getComputedStyles as U, getChartContext as Ut, createLinearGradient as V, path as Vt, setBoxPaint as W, getLayerContext as Wt, Group_svg as X, Group_canvas as Y, applyMatrix as Z, Text_canvas as _, createSubscriber as _t, Line_canvas as a, isEqualValue as at, Text_svg as b, quantize as bt, ClipPath_svg as c, resolveGeoDataPair as ct, asAny as d, greatestAbs as dt, getGeoContext as et, Points_html as f, createId as ft, Circle_canvas as g, on as gt, Points_canvas as h, extractTweenConfig as ht, Line_html as i, chartDataArray as it, stereographic as j, bumpX as jt, index as k, range$1 as kt, Spline as l, resolveStyleProp as lt, Text_html as m, createMotion as mt, isSinglePointMode as n, getMarkData as nt, Line_svg as o, resolveMaybeFn as ot, Circle_html as p, parsePercent as pt, interpolatePath as q, panelDatum as r, accessor as rt, ClipPath_canvas as s, resolveDataProp as st, LineChart as t, getFacetPanel as tt, Points as u, format as ut, Points_svg as v, band as vt, getTextRect as w, greatest as wt, getPixelValue as x, round$1 as xt, Circle_svg as y, linear$1 as yt, Arc_canvas as z, stepAfter as zt };

//# sourceMappingURL=LineChart.js.map