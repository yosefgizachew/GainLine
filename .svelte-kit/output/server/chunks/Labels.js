import { Vt as clsx, d as spread_props, i as await_block, o as derived, s as ensure_array_like } from "./server2.js";
import { C as fontsLoaded, Ht as extractLayerProps, I as createDimensionGetter, J as Group_html, R as isScaleBand, S as occlude, T as getTextStyle, Ut as getChartContext, Wt as getLayerContext, X as Group_svg, Y as Group_canvas, _ as Text_canvas, b as Text_svg, et as getGeoContext, f as Points_html, h as Points_canvas, m as Text_html, nt as getMarkData, rt as accessor, ut as format, v as Points_svg, w as getTextRect, x as getPixelValue } from "./LineChart.js";
import { n as centroid, r as Delaunay, t as area } from "./d3-polygon.js";
import { i as getPointLabelRect, n as Link_svg, r as getPointLabelLayout, t as Link_canvas } from "./Link.canvas.js";
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.shared.svelte.js
var LabelsState = class {
	#getProps = () => ({});
	ctx = getChartContext();
	constructor(getProps) {
		this.#getProps = getProps;
		this.ctx.registerComponent({
			name: "Labels",
			kind: "composite-mark"
		});
	}
	#getDimensions = derived(() => createDimensionGetter(this.ctx, () => ({
		x: this.#getProps().x,
		y: this.#getProps().y
	})));
	get getDimensions() {
		return this.#getDimensions();
	}
	set getDimensions($$value) {
		return this.#getDimensions($$value);
	}
	#series = derived(() => {
		const seriesKey = this.#getProps().seriesKey;
		return seriesKey ? this.ctx.series.series.find((s) => s.key === seriesKey) : void 0;
	});
	get series() {
		return this.#series();
	}
	set series($$value) {
		return this.#series($$value);
	}
	#derivedOpacity = derived(() => {
		return this.#getProps().opacity ?? (this.series?.key == null || this.ctx.series.visibleSeries.length <= 1 || this.ctx.series.isHighlighted(this.series.key, true) ? 1 : .1);
	});
	get derivedOpacity() {
		return this.#derivedOpacity();
	}
	set derivedOpacity($$value) {
		return this.#derivedOpacity($$value);
	}
	getTextProps(point, points, i) {
		const props = this.#getProps();
		const placement = props.placement ?? "outside";
		const offset = props.offset ?? (placement === "center" || placement === "middle" ? 0 : 4);
		const pointValue = isScaleBand(this.ctx.yScale) ? point.xValue : point.yValue;
		const isLowEdge = point.edgeIndex != null ? point.edgeIndex === 0 : pointValue < 0;
		const fillValue = typeof props.fill === "function" ? accessor(props.fill)(point.data) : props.fill;
		const displayValue = props.value ? accessor(props.value)(point.data) : isScaleBand(this.ctx.yScale) ? point.xValue : point.yValue;
		const formattedValue = format(displayValue, props.format ?? (props.value ? void 0 : isScaleBand(this.ctx.yScale) ? this.ctx.xScale.tickFormat?.() : this.ctx.yScale.tickFormat?.()));
		let result;
		if (isScaleBand(this.ctx.yScale)) {
			if (placement === "center") {
				const dims = this.getDimensions(point.data) ?? {
					x: point.x,
					y: point.y,
					width: 0,
					height: 0
				};
				result = {
					value: formattedValue,
					fill: fillValue,
					x: dims.x + dims.width / 2,
					y: dims.y + dims.height / 2,
					textAnchor: "middle",
					verticalAnchor: "middle",
					capHeight: ".6rem"
				};
			} else if (isLowEdge) result = {
				value: formattedValue,
				fill: fillValue,
				x: point.x + (placement === "outside" ? -offset : offset),
				y: point.y,
				textAnchor: placement === "middle" ? "middle" : placement === "outside" ? "end" : "start",
				verticalAnchor: "middle",
				capHeight: ".6rem"
			};
			else result = {
				value: formattedValue,
				fill: fillValue,
				x: point.x + (placement === "outside" ? offset : -offset),
				y: point.y,
				textAnchor: placement === "middle" ? "middle" : placement === "outside" ? "start" : "end",
				verticalAnchor: "middle",
				capHeight: ".6rem"
			};
		} else if (placement === "center") {
			const dims = this.getDimensions(point.data) ?? {
				x: point.x,
				y: point.y,
				width: 0,
				height: 0
			};
			result = {
				value: formattedValue,
				fill: fillValue,
				x: dims.x + dims.width / 2,
				y: dims.y + dims.height / 2,
				capHeight: ".6rem",
				textAnchor: "middle",
				verticalAnchor: "middle"
			};
		} else if (isLowEdge) result = {
			value: formattedValue,
			fill: fillValue,
			x: point.x,
			y: point.y + (placement === "outside" ? offset : -offset),
			capHeight: ".6rem",
			textAnchor: "middle",
			verticalAnchor: placement === "middle" ? "middle" : placement === "outside" ? "start" : "end"
		};
		else result = {
			value: formattedValue,
			fill: fillValue,
			x: point.x,
			y: point.y + (placement === "outside" ? -offset : offset),
			capHeight: ".6rem",
			textAnchor: "middle",
			verticalAnchor: placement === "middle" ? "middle" : placement === "outside" ? "end" : "start"
		};
		if (placement === "smart" && points != null && i != null) {
			const getValue = (p) => isScaleBand(this.ctx.yScale) ? p.xValue : p.yValue;
			const curr = getValue(point);
			const prev = i > 0 ? getValue(points[i - 1]) : curr;
			const next = i < points.length - 1 ? getValue(points[i + 1]) : curr;
			const xPrevTight = Math.abs(prev - curr) < offset;
			const xNextTight = Math.abs(curr - next) < offset;
			const isPeak = prev <= curr && curr >= next || xPrevTight && xNextTight;
			const isTrough = prev >= curr && curr <= next || xPrevTight && xNextTight;
			const isRising = !isPeak && !isTrough && prev < curr;
			const isFalling = !isPeak && !isTrough && prev >= curr;
			const markOffset = (point.r ?? 0) + offset;
			return {
				...result,
				x: point.x,
				y: point.y,
				dx: isRising ? xPrevTight ? markOffset : -markOffset : isFalling ? xNextTight ? -markOffset : markOffset : 0,
				dy: isPeak ? -markOffset : isTrough ? markOffset : 0,
				textAnchor: isRising ? xPrevTight ? "start" : "end" : isFalling ? xNextTight ? "end" : "start" : "middle",
				verticalAnchor: isPeak ? "end" : isTrough ? "start" : "middle"
			};
		}
		return result;
	}
	/**
	* `layout="voronoi"`: orient each label towards the open space of its Voronoi cell.
	* With `links`, move the label out to the cell centroid and draw a leader back to the
	* point (using AnnotationPoint's `smart` geometry). When `occlude` is set, drop labels
	* that would overlap a roomier-cell label. Returns per-point `{ textProps, link, visible }`,
	* index-aligned to `points`.
	*/
	getVoronoiLabels(points) {
		const props = this.#getProps();
		const offset = props.offset ?? 4;
		const fontSize = getPixelValue(props.fontSize ?? 12);
		const links = props.links != null && props.links !== false;
		const maxMove = this.ctx.width * .2;
		const orient = [
			{
				textAnchor: "start",
				dx: offset,
				dy: 0
			},
			{
				textAnchor: "middle",
				dx: 0,
				dy: offset + fontSize / 2
			},
			{
				textAnchor: "end",
				dx: -offset,
				dy: 0
			},
			{
				textAnchor: "middle",
				dx: 0,
				dy: -(offset + fontSize / 2)
			}
		];
		const voronoi = Delaunay.from(points, (p) => p.x, (p) => p.y).voronoi([
			0,
			0,
			this.ctx.width,
			this.ctx.height
		]);
		const candidates = points.map((point, i) => {
			const polygon = voronoi.cellPolygon(i);
			const centroid$1 = polygon ? centroid(polygon) : [point.x, point.y];
			const area$1 = polygon ? Math.abs(area(polygon)) : 0;
			const displayValue = props.value ? accessor(props.value)(point.data) : isScaleBand(this.ctx.yScale) ? point.xValue : point.yValue;
			const text = String(format(displayValue, props.format));
			const fill = typeof props.fill === "function" ? accessor(props.fill)(point.data) : props.fill;
			if (links) {
				const dist = Math.hypot(centroid$1[0] - point.x, centroid$1[1] - point.y);
				const move = polygon != null && dist > 1e-6 && dist <= maxMove;
				const opts = {
					x: point.x,
					y: point.y,
					labelPlacement: "smart",
					labelX: move ? centroid$1[0] : point.x,
					labelY: move ? centroid$1[1] : point.y,
					fontSize,
					link: move
				};
				const layout = getPointLabelLayout(opts);
				return {
					point,
					i,
					area: area$1,
					textProps: {
						value: text,
						fill,
						x: layout.text.x,
						y: layout.text.y,
						textAnchor: layout.text.textAnchor,
						verticalAnchor: layout.text.verticalAnchor
					},
					box: getPointLabelRect(text, opts),
					link: move ? {
						x1: point.x,
						y1: point.y,
						x2: layout.anchor.x,
						y2: layout.anchor.y
					} : null
				};
			}
			const angle = (Math.round(Math.atan2(centroid$1[1] - point.y, centroid$1[0] - point.x) / Math.PI * 2) + 4) % 4;
			const o = orient[angle];
			return {
				point,
				i,
				area: area$1,
				textProps: {
					value: text,
					fill,
					x: point.x,
					y: point.y,
					dx: o.dx,
					dy: o.dy,
					textAnchor: o.textAnchor,
					verticalAnchor: "middle"
				},
				box: getTextRect(text, point.x, point.y, {
					dx: o.dx,
					dy: o.dy,
					textAnchor: o.textAnchor,
					fontSize
				}),
				link: null
			};
		});
		const occludeOn = props.occlude != null && props.occlude !== false;
		const padding = typeof props.occlude === "object" ? props.occlude.padding ?? 2 : 2;
		const visible = occludeOn ? new Set(occlude(candidates, (c) => c.box, {
			priority: (c) => c.area,
			padding
		}).map((c) => c.i)) : null;
		return candidates.map((c) => ({
			textProps: c.textProps,
			link: c.link,
			visible: visible == null || visible.has(c.i)
		}));
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.base.svelte
function Labels_base($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { Text, Group, Points, Link, data, value, x, y, seriesKey, placement = "outside", layout, occlude, links, offset = placement === "center" || placement === "middle" ? 0 : 4, format, key = (_, i) => i, children: childrenProp, class: className, fill, opacity, z, $$slots, $$events, ...restProps } = $$props;
		const linkProps = derived(() => typeof links === "object" ? links : {});
		const geo = getGeoContext();
		const markData = getMarkData();
		/** `layout="shape"`: each label's last position, to keep it from jumping (ex. on resize) */
		const shapeLabelPositions = /* @__PURE__ */ new Map();
		/** A label's height in pixels, from `z` or the chart's, or `undefined` */
		function labelHeight(point) {
			if (z == null && c.ctx.config.z == null) return void 0;
			return c.ctx.heightOf(point.data, z)[1];
		}
		const c = new LabelsState(() => ({
			data,
			value,
			x,
			y,
			seriesKey,
			placement,
			layout,
			occlude,
			links,
			offset,
			format,
			fill,
			opacity,
			fontSize: restProps.fontSize
		}));
		const fontSizeVar = derived(() => restProps.fontSize != null ? `--labels-font-size: ${getPixelValue(restProps.fontSize)}px` : void 0);
		/**
		* `layout="shape"`: the font the labels render in (their class, ex. `font-semibold`, the
		* `fontSize` prop, and what they inherit), to measure whether each fits its shape.  Read again
		* only when the class or size, the chart's width (a responsive class) or web fonts change.
		*/
		const shapeTextStyle = derived(() => {
			if (layout !== "shape") return void 0;
			fontsLoaded();
			c.ctx.containerWidth;
			return getTextStyle(c.ctx.containerRef, clsx("lc-text", "lc-labels-text", typeof className === "string" ? className : void 0), void 0, fontSizeVar());
		});
		if (Group) {
			$$renderer.push("<!--[-->");
			Group($$renderer, {
				class: "lc-labels-g",
				opacity: c.derivedOpacity,
				style: fontSizeVar(),
				children: ($$renderer) => {
					if (layout === "shape") {
						$$renderer.push("<!--[0-->");
						await_block($$renderer, import("./Labels.shape.js"), () => {}, ({ getShapeLabels }) => {
							const shapeLabels = getShapeLabels({
								ctx: c.ctx,
								projection: geo.projection,
								markData,
								data,
								seriesKey,
								value,
								format,
								fill,
								fontSize: getPixelValue(restProps.fontSize ?? 12),
								style: shapeTextStyle(),
								previous: shapeLabelPositions
							});
							$$renderer.push(`<!--[-->`);
							const each_array = ensure_array_like(shapeLabels);
							for (let i = 0, $$length = each_array.length; i < $$length; i++) {
								let label = each_array[i];
								if (Number.isFinite(label.x) && (label.fits || !occlude)) {
									$$renderer.push("<!--[0-->");
									const baseProps = {
										value: label.value,
										fill: label.fill,
										x: label.x,
										y: label.y,
										textAnchor: "middle",
										verticalAnchor: "middle",
										opacity: label.seriesKey != null && !c.ctx.series.isHighlighted(label.seriesKey, true) ? .1 : void 0
									};
									const textProps = extractLayerProps(baseProps, "lc-labels-text");
									if (childrenProp) {
										$$renderer.push("<!--[0-->");
										const point = {
											x: label.x,
											y: label.y,
											r: 0,
											xValue: void 0,
											yValue: void 0,
											data: label.data
										};
										childrenProp($$renderer, {
											data: point,
											textProps
										});
										$$renderer.push(`<!---->`);
									} else {
										$$renderer.push("<!--[-1-->");
										if (Text) {
											$$renderer.push("<!--[-->");
											Text($$renderer, spread_props([
												{ "data-layout": "shape" },
												textProps,
												restProps,
												extractLayerProps(baseProps, "lc-labels-text", className ?? "")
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
							}
							$$renderer.push(`<!--]-->`);
						});
						$$renderer.push(`<!--]-->`);
					} else {
						$$renderer.push("<!--[-1-->");
						{
							function children($$renderer, { points }) {
								if (layout === "voronoi") {
									$$renderer.push("<!--[0-->");
									const voronoiLabels = c.getVoronoiLabels(points);
									$$renderer.push(`<!--[-->`);
									const each_array_1 = ensure_array_like(points);
									for (let i = 0, $$length = each_array_1.length; i < $$length; i++) {
										let point = each_array_1[i];
										const item = voronoiLabels[i];
										if (item.visible) {
											$$renderer.push("<!--[0-->");
											const textProps = extractLayerProps(item.textProps, "lc-labels-text");
											if (childrenProp) {
												$$renderer.push("<!--[0-->");
												childrenProp($$renderer, {
													data: point,
													textProps,
													link: item.link
												});
												$$renderer.push(`<!---->`);
											} else {
												$$renderer.push("<!--[-1-->");
												if (item.link && Link) {
													$$renderer.push("<!--[0-->");
													if (Link) {
														$$renderer.push("<!--[-->");
														Link($$renderer, spread_props([
															{
																x1: item.link.x1,
																y1: item.link.y1,
																x2: item.link.x2,
																y2: item.link.y2,
																type: "straight"
															},
															linkProps(),
															{ class: clsx("lc-labels-link", typeof linkProps().class === "string" ? linkProps().class : void 0) }
														]));
														$$renderer.push("<!--]-->");
													} else {
														$$renderer.push("<!--[!-->");
														$$renderer.push("<!--]-->");
													}
												} else $$renderer.push("<!--[-1-->");
												$$renderer.push(`<!--]--> `);
												if (Text) {
													$$renderer.push("<!--[-->");
													Text($$renderer, spread_props([
														textProps,
														restProps,
														{ z: labelHeight(point) },
														extractLayerProps(item.textProps, "lc-labels-text", className ?? "")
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
									}
									$$renderer.push(`<!--]-->`);
								} else {
									$$renderer.push(`<!--[-1--><!--[-->`);
									const each_array_2 = ensure_array_like(points);
									for (let i = 0, $$length = each_array_2.length; i < $$length; i++) {
										let point = each_array_2[i];
										const baseProps = c.getTextProps(point, points, i);
										const textProps = extractLayerProps(baseProps, "lc-labels-text");
										if (childrenProp) {
											$$renderer.push("<!--[0-->");
											childrenProp($$renderer, {
												data: point,
												textProps
											});
											$$renderer.push(`<!---->`);
										} else {
											$$renderer.push("<!--[-1-->");
											if (Text) {
												$$renderer.push("<!--[-->");
												Text($$renderer, spread_props([
													{ "data-placement": placement },
													textProps,
													restProps,
													{ z: labelHeight(point) },
													extractLayerProps(baseProps, "lc-labels-text", className ?? "")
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
								}
								$$renderer.push(`<!--]-->`);
							}
							if (Points) {
								$$renderer.push("<!--[-->");
								Points($$renderer, {
									data,
									x,
									y,
									seriesKey,
									children,
									$$slots: { default: true }
								});
								$$renderer.push("<!--]-->");
							} else {
								$$renderer.push("<!--[!-->");
								$$renderer.push("<!--]-->");
							}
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
	});
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.svg.svelte
function Labels_svg($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Labels_base($$renderer, spread_props([{
		Text: Text_svg,
		Group: Group_svg,
		Points: Points_svg,
		Link: Link_svg
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.canvas.svelte
function Labels_canvas($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Labels_base($$renderer, spread_props([{
		Text: Text_canvas,
		Group: Group_canvas,
		Points: Points_canvas,
		Link: Link_canvas
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.html.svelte
function Labels_html($$renderer, $$props) {
	let { $$slots, $$events, ...props } = $$props;
	Labels_base($$renderer, spread_props([{
		Text: Text_html,
		Group: Group_html,
		Points: Points_html
	}, props]));
}
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.svelte
function Labels($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const layerCtx = getLayerContext();
		let { $$slots, $$events, ...props } = $$props;
		if (layerCtx === "svg") {
			$$renderer.push("<!--[0-->");
			Labels_svg($$renderer, spread_props([props]));
		} else if (layerCtx === "canvas") {
			$$renderer.push("<!--[1-->");
			Labels_canvas($$renderer, spread_props([props]));
		} else if (layerCtx === "html") {
			$$renderer.push("<!--[2-->");
			Labels_html($$renderer, spread_props([props]));
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]-->`);
	});
}
export { Labels as default };

//# sourceMappingURL=Labels.js.map