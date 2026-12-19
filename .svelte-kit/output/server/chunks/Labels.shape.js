import { Ct as extent, Tt as group, rt as accessor, ut as format, w as getTextRect } from "./LineChart.js";
import { n as geoPolygons } from "./polygon.js";
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/shapeLabel.js
/**
* Where to label a shape (or place an image in it): its pole of inaccessibility, the point inside
* it farthest from its edges, where there's the most room.  Unlike the centroid, it is always
* inside, even for concave shapes (ex. Florida) or ones with holes.
*
* Adapted from Mapbox's polylabel (ISC, © Mapbox: https://github.com/mapbox/polylabel), with:
* - `aspect` to find the most room for a box of that shape (ex. a label's text) rather than a
*   circle ("stretched polylabel")
* - `fit: 'rect'` for the largest rectangle (of `aspect`, a square by default) rather than circle
*   (or ellipse), measuring to the edges by the larger of the horizontal and vertical gaps
* - `centroidWeight` to settle ties (ex. a rectangle, whose best points form a line) near the
*   centroid (https://github.com/mapbox/polylabel/pull/63)
* - `minDistance` for the point nearest the visual center with enough room, rather than the most
* - `prefer` to keep a point (ex. a label's last position) while it's about as good
* - multiple polygons (the best spot across all of them)
*/
/**
* The point inside `polygon` (or across several polygons) farthest from its edges.
*
* ```ts
* const { x, y, width, height } = shapeLabel([[[0, 0], [100, 0], [100, 50], [0, 50]]]);
* ```
*/
function shapeLabel(polygon, options = {}) {
	const { precision = 1, aspect = 1, centroidWeight = 0, minDistance, prefer } = options;
	const rect = options.fit === "rect";
	const polygons = isMultiPolygon(polygon) ? polygon : [polygon];
	let best = null;
	for (const p of polygons) {
		if (!p[0]?.length) continue;
		const stretched = aspect === 1 ? p : p.map((ring) => ring.map(([x, y]) => [x, y * aspect]));
		const result = poleOfInaccessibility(stretched, precision, mostRoom(centroidWeight, precision), { rect });
		if (!best || result.distance > best.result.distance) best = {
			original: p,
			polygon: stretched,
			result
		};
	}
	if (!best) return {
		x: NaN,
		y: NaN,
		distance: 0,
		width: 0,
		height: 0
	};
	let { result } = best;
	if (minDistance != null && result.distance >= minDistance) {
		const center = aspect === 1 && !rect ? result : poleOfInaccessibility(best.original, precision, mostRoom(centroidWeight, precision));
		const anchor = {
			x: center.x,
			y: center.y * aspect
		};
		const nearest = poleOfInaccessibility(best.polygon, precision, nearestRoom(minDistance), {
			guesses: [result, anchor],
			anchor,
			rect
		});
		if (nearest.distance >= minDistance) result = nearest;
		if (prefer) {
			const kept = keepPreferred(best, prefer, aspect, rect, center, minDistance, precision);
			if (kept) result = kept;
		}
	}
	const { distance } = result;
	return {
		x: result.x,
		y: result.y / aspect,
		distance,
		width: 2 * distance,
		height: 2 * distance / aspect
	};
}
/**
* `prefer` (in the polygon's stretched space) if a box of `aspect` has `minDistance` of room there
* (give or take 2 × `precision`, as a point found at the edge of having enough can come up a
* fraction short as the shape changes), and it has at least 75% of the visual `center`'s room.
* Judged by its own room rather than its distance to the center, which can move between
* equally roomy spots (ex. a band's thick stretches) as the shape changes.
*/
function keepPreferred(shape, prefer, aspect, rect, center, minDistance, precision) {
	const distance = distanceAt(shape.polygon, prefer.x, prefer.y * aspect, rect);
	if (distance < minDistance - 2 * precision) return null;
	if (distanceAt(shape.original, prefer.x, prefer.y) < .75 * center.distance) return null;
	return {
		x: prefer.x,
		y: prefer.y * aspect,
		distance
	};
}
/**
* Signed distance from a point to the polygon's edges (negative if outside), by the larger of the
* horizontal and vertical gaps with `rect`
*/
function distanceAt(polygon, x, y, rect = false) {
	return distanceToOutline({
		x,
		y,
		h: 0,
		d: 0,
		fitness: 0,
		max: 0,
		edge: [
			0,
			0,
			0,
			0
		]
	}, createOutline(polygon, rect), -1e400, false);
}
/** The most room, less `centroidWeight` × the distance to the centroid */
function mostRoom(centroidWeight, precision) {
	const pull = (toCentroid) => centroidWeight * toCentroid;
	const reachablePull = (toCentroid, reach) => centroidWeight * Math.max(0, toCentroid - reach);
	return {
		fitness: (d, toCentroid) => d - pull(toCentroid),
		max: (d, toCentroid, reach) => d + reach - reachablePull(toCentroid, reach),
		useless: (best, toCentroid, reach) => Math.min(best + pull(toCentroid), best + precision - reach + reachablePull(toCentroid, reach))
	};
}
/**
* Nearest the anchor (`toCentroid` measures to it), a point with less than `minDistance` paying
* heavily for what it's short
*/
function nearestRoom(minDistance) {
	const SHORT_PENALTY = 10;
	return {
		fitness: (d, toCentroid) => -toCentroid - SHORT_PENALTY * Math.max(0, minDistance - d),
		max: (d, toCentroid, reach) => -Math.max(0, toCentroid - reach) - SHORT_PENALTY * Math.max(0, minDistance - d - reach),
		useless: () => -1e400
	};
}
function isMultiPolygon(polygon) {
	return Array.isArray(polygon[0]?.[0]?.[0]);
}
/**
* The best point by `scoring` (searching cells in order of their potential, splitting the
* promising ones), starting from the centroid, the bounding box's center, and any `guesses`.
* `scoring` measures to `anchor` (the centroid by default), and room by the largest circle, or
* square with `rect`.
*/
function poleOfInaccessibility(polygon, precision, scoring, { guesses = [], anchor, rect = false } = {}) {
	let minX = 1e400;
	let minY = 1e400;
	let maxX = -1e400;
	let maxY = -1e400;
	for (const [x, y] of polygon[0]) {
		if (x < minX) minX = x;
		if (y < minY) minY = y;
		if (x > maxX) maxX = x;
		if (y > maxY) maxY = y;
	}
	const width = maxX - minX;
	const height = maxY - minY;
	const cellSize = Math.max(precision, Math.min(width, height));
	if (cellSize === precision) return {
		x: minX + width / 2,
		y: minY + height / 2,
		distance: 0
	};
	const outline = createOutline(polygon, rect);
	const centroid = getCentroid(polygon);
	const target = anchor ?? centroid;
	/**
	* With `best` (the fitness to beat), the scan stops once a cell can neither beat it nor contain
	* a point that could
	*/
	const createCell = (x, y, h, best = -1e400, parent) => {
		const toCentroid = Math.hypot(x - target.x, y - target.y);
		const reach = h * Math.SQRT2;
		const useless = scoring.useless(best, toCentroid, reach);
		const cell = {
			x,
			y,
			h,
			d: 0,
			fitness: 0,
			max: 0,
			edge: parent?.edge ?? [
				0,
				0,
				0,
				0
			]
		};
		cell.d = distanceToOutline(cell, outline, useless, parent != null);
		cell.fitness = scoring.fitness(cell.d, toCentroid);
		cell.max = scoring.max(cell.d, toCentroid, reach);
		return cell;
	};
	let best = createCell(centroid.x, centroid.y, 0);
	if (best.d < 0) best = createCell(polygon[0][0][0], polygon[0][0][1], 0);
	const bboxCell = createCell(minX + width / 2, minY + height / 2, 0);
	if (bboxCell.fitness > best.fitness) best = bboxCell;
	for (const guess of guesses) {
		const guessCell = createCell(guess.x, guess.y, 0);
		if (guessCell.fitness > best.fitness) best = guessCell;
	}
	const queue = new MaxHeap((cell) => cell.max);
	const consider = (x, y, h, parent) => {
		const cell = createCell(x, y, h, best.fitness, parent);
		if (cell.max > best.fitness + precision) queue.push(cell);
		if (cell.fitness > best.fitness) best = cell;
	};
	const h = cellSize / 2;
	for (let x = minX; x < maxX; x += cellSize) for (let y = minY; y < maxY; y += cellSize) consider(x + h, y + h, h);
	while (queue.size) {
		const cell = queue.pop();
		if (cell.max - best.fitness <= precision) break;
		const childH = cell.h / 2;
		consider(cell.x - childH, cell.y - childH, childH, cell);
		consider(cell.x + childH, cell.y - childH, childH, cell);
		consider(cell.x - childH, cell.y + childH, childH, cell);
		consider(cell.x + childH, cell.y + childH, childH, cell);
	}
	return {
		x: best.x,
		y: best.y,
		distance: Math.max(0, best.d)
	};
}
function createOutline(polygon, rect = false) {
	const coords = new Float64Array(polygon.reduce((n, ring) => n + ring.length, 0) * 2);
	const ringEnds = [];
	let c = 0;
	for (const ring of polygon) {
		for (const [x, y] of ring) {
			coords[c++] = x;
			coords[c++] = y;
		}
		ringEnds.push(c);
	}
	const stride = 64;
	const blocks = [];
	let ringStart = 0;
	for (const ringEnd of ringEnds) {
		for (let s = ringStart; s < ringEnd; s += stride) {
			const end = Math.min(s + stride, ringEnd);
			const prev = s === ringStart ? ringEnd - 2 : s - 2;
			let bMinX = coords[prev];
			let bMinY = coords[prev + 1];
			let bMaxX = bMinX;
			let bMaxY = bMinY;
			for (let i = s; i < end; i += 2) {
				bMinX = Math.min(bMinX, coords[i]);
				bMaxX = Math.max(bMaxX, coords[i]);
				bMinY = Math.min(bMinY, coords[i + 1]);
				bMaxY = Math.max(bMaxY, coords[i + 1]);
			}
			blocks.push(bMinX, bMinY, bMaxX, bMaxY);
		}
		ringStart = ringEnd;
	}
	return {
		rect,
		coords,
		ringEnds,
		blocks: Float64Array.from(blocks)
	};
}
/**
* Signed distance from a cell's center to the outline (negative if outside), recording its
* nearest edge.  Returns `useless` as soon as the center is proven no farther than it (the cell
* can't help), checking the parent's nearest edge first so that happens sooner.
*/
function distanceToOutline(cell, outline, useless, seeded) {
	const { x, y } = cell;
	const { rect, coords, ringEnds, blocks } = outline;
	const segmentDistance = rect ? segmentGapSq : segmentDistanceSq;
	const uselessSq = useless > 0 ? useless * useless : -1;
	let inside = false;
	let minDistSq = 1e400;
	if (seeded) {
		const [ax, ay, bx, by] = cell.edge;
		minDistSq = segmentDistance(x, y, ax, ay, bx, by);
		if (minDistSq <= uselessSq) return useless;
	}
	const stride = 64;
	let block = 0;
	let ringStart = 0;
	for (const ringEnd of ringEnds) {
		let bx = coords[ringEnd - 2];
		let by = coords[ringEnd - 1];
		for (let s = ringStart; s < ringEnd; s += stride, block += 4) {
			const end = Math.min(s + stride, ringEnd);
			const bMinX = blocks[block];
			const bMinY = blocks[block + 1];
			const bMaxX = blocks[block + 2];
			const bMaxY = blocks[block + 3];
			const dx = x < bMinX ? bMinX - x : x > bMaxX ? x - bMaxX : 0;
			const dy = y < bMinY ? bMinY - y : y > bMaxY ? y - bMaxY : 0;
			const skipDistance = (rect ? Math.max(dx, dy) ** 2 : dx * dx + dy * dy) >= minDistSq;
			const skipCrossing = y < bMinY || y >= bMaxY || x > bMaxX;
			if (skipDistance && skipCrossing) {
				bx = coords[end - 2];
				by = coords[end - 1];
				continue;
			}
			for (let i = s; i < end; i += 2) {
				const ax = coords[i];
				const ay = coords[i + 1];
				if (!skipCrossing && ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
				if (!skipDistance) {
					const distSq = segmentDistance(x, y, ax, ay, bx, by);
					if (distSq < minDistSq) {
						minDistSq = distSq;
						cell.edge = [
							ax,
							ay,
							bx,
							by
						];
						if (minDistSq <= uselessSq) return useless;
					}
				}
				bx = ax;
				by = ay;
			}
		}
		ringStart = ringEnd;
	}
	return minDistSq === 0 ? 0 : (inside ? 1 : -1) * Math.sqrt(minDistSq);
}
/** Squared distance from a point to a segment */
function segmentDistanceSq(px, py, ax, ay, bx, by) {
	let x = ax;
	let y = ay;
	const dx = bx - ax;
	const dy = by - ay;
	if (dx !== 0 || dy !== 0) {
		const t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
		if (t > 1) {
			x = bx;
			y = by;
		} else if (t > 0) {
			x += dx * t;
			y += dy * t;
		}
	}
	return (px - x) ** 2 + (py - y) ** 2;
}
/**
* Squared distance from a point to a segment by the larger of the horizontal and vertical gaps
* (Chebyshev): the half-size of the largest square around the point clear of the segment
*/
function segmentGapSq(px, py, ax, ay, bx, by) {
	const ux = ax - px;
	const uy = ay - py;
	const dx = bx - ax;
	const dy = by - ay;
	const gap = (t) => Math.max(Math.abs(ux + t * dx), Math.abs(uy + t * dy));
	let min = Math.min(gap(0), gap(1));
	for (const t of [
		-ux / dx,
		-uy / dy,
		(uy - ux) / (dx - dy),
		-(ux + uy) / (dx + dy)
	]) if (t > 0 && t < 1) min = Math.min(min, gap(t));
	return min * min;
}
/** Centroid of the outer ring */
function getCentroid(polygon) {
	const ring = polygon[0];
	let area = 0;
	let x = 0;
	let y = 0;
	for (let i = 0, len = ring.length, j = len - 1; i < len; j = i++) {
		const [ax, ay] = ring[i];
		const [bx, by] = ring[j];
		const f = ax * by - bx * ay;
		x += (ax + bx) * f;
		y += (ay + by) * f;
		area += f * 3;
	}
	return area === 0 ? {
		x: ring[0][0],
		y: ring[0][1]
	} : {
		x: x / area,
		y: y / area
	};
}
/** Binary max-heap */
var MaxHeap = class {
	#items = [];
	#value;
	constructor(value) {
		this.#value = value;
	}
	get size() {
		return this.#items.length;
	}
	push(item) {
		const items = this.#items;
		items.push(item);
		let i = items.length - 1;
		while (i > 0) {
			const parent = i - 1 >> 1;
			if (this.#value(items[parent]) >= this.#value(item)) break;
			items[i] = items[parent];
			i = parent;
		}
		items[i] = item;
	}
	pop() {
		const items = this.#items;
		const top = items[0];
		const last = items.pop();
		if (items.length && last !== void 0) {
			let i = 0;
			const half = items.length >> 1;
			while (i < half) {
				let child = 2 * i + 1;
				const right = child + 1;
				if (right < items.length && this.#value(items[right]) > this.#value(items[child])) child = right;
				if (this.#value(items[child]) <= this.#value(last)) break;
				items[i] = items[child];
				i = child;
			}
			items[i] = last;
		}
		return top;
	}
};
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/components/Labels/Labels.shape.js
/**
* `<Labels layout="shape">`: one label per shape, placed where it has the most room.  Imported
* only by charts using the layout (it brings `d3-geo`'s `geoPath` and `shapeLabel`).
*/
/**
* A label for each shape: each GeoJSON feature of the data in a geo chart (named by its
* `properties.name`), or else each series' (or `c` category's) area, named by its label.
*/
function getShapeLabels(options) {
	const { ctx, projection, markData, fontSize } = options;
	const data = markData(options.data);
	return (projection && data.length && data.every(isGeoJson) ? data.map((d, i) => ({
		key: d.id ?? i,
		seriesKey: void 0,
		data: d,
		defaultValue: d.properties?.name ?? d.id ?? "",
		polygons: geoPolygons(projection, d)
	})) : seriesShapes(options)).map(({ key, seriesKey, data: d, defaultValue, polygons }) => {
		const raw = options.value ? accessor(options.value)(d) : defaultValue;
		const value = String(options.format ? format(raw, options.format) : raw);
		const fill = typeof options.fill === "function" ? accessor(options.fill)(d) : options.fill;
		const { width, height } = getTextRect(value, 0, 0, {
			fontSize,
			style: options.style
		});
		const bounds = polygonBounds(polygons);
		const last = options.previous?.get(key);
		const kept = last?.value === value ? last : void 0;
		let pole = shapeLabel(polygons, {
			aspect: width / height || 1,
			minDistance: width / 2,
			centroidWeight: .01,
			prefer: kept && {
				x: bounds.x0 + kept.u * (bounds.x1 - bounds.x0),
				y: bounds.y0 + kept.v * (bounds.y1 - bounds.y0)
			}
		});
		const fits = width / 2 <= pole.distance + 2;
		if (!fits) {
			pole = shapeLabel(polygons, { centroidWeight: .01 });
			options.previous?.delete(key);
		} else options.previous?.set(key, {
			u: (pole.x - bounds.x0) / (bounds.x1 - bounds.x0 || 1),
			v: (pole.y - bounds.y0) / (bounds.y1 - bounds.y0 || 1),
			value
		});
		return {
			data: d,
			x: pole.x,
			y: pole.y,
			value,
			fill,
			fits,
			seriesKey
		};
	});
}
/** Bounds of the polygons' outer rings */
function polygonBounds(polygons) {
	const points = polygons.flatMap((polygon) => polygon[0] ?? []);
	const [x0, x1] = extent(points, (p) => p[0]);
	const [y0, y1] = extent(points, (p) => p[1]);
	return {
		x0,
		y0,
		x1,
		y1
	};
}
var GEOJSON_TYPES = /* @__PURE__ */ new Set([
	"Feature",
	"Polygon",
	"MultiPolygon",
	"GeometryCollection"
]);
function isGeoJson(d) {
	return d != null && GEOJSON_TYPES.has(d.type);
}
/**
* Each series' area (its top edge out, and its bottom edge, the stack below or the baseline, back),
* or each `c` category's when the chart's rows name their layers (ex. `c="fruit"`) rather than
* `series` do
*/
function seriesShapes({ ctx, markData, data, seriesKey }) {
	if (ctx.series.isDefaultSeries && ctx.cGroups) {
		const { y0, y1 } = ctx.areaAccessorsFor({ ownData: data != null });
		return [...group(markData(data), ctx.c)].map(([category, rows]) => ({
			key: category,
			seriesKey: category,
			data: {
				key: category,
				label: String(category),
				color: ctx.cScale?.(category)
			},
			defaultValue: String(category),
			polygons: areaPolygons(ctx, rows, y0, y1)
		}));
	}
	if (ctx.series.isDefaultSeries) {
		const { y0, y1 } = ctx.areaAccessorsFor({ ownData: data != null });
		return [{
			key: "default",
			seriesKey: void 0,
			data: ctx.series.series[0] ?? { key: "default" },
			defaultValue: "",
			polygons: areaPolygons(ctx, markData(data), y0, y1)
		}];
	}
	return (seriesKey ? ctx.series.series.filter((s) => s.key === seriesKey) : ctx.series.visibleSeries).map((s) => {
		const { y0, y1 } = ctx.areaAccessorsFor({
			seriesKey: s.key,
			ownData: data != null
		});
		return {
			key: s.key,
			seriesKey: s.key,
			data: s,
			defaultValue: s.label ?? s.key,
			polygons: areaPolygons(ctx, markData(data, s.data), y0, y1)
		};
	});
}
/** The area between `y0` and `y1` across the rows, on screen */
function areaPolygons(ctx, rows, y0, y1) {
	const defined = rows.filter((d) => ctx.x(d) != null && y1(d) != null);
	const x = (d) => ctx.xScale(ctx.x(d));
	const top = defined.map((d) => [x(d), ctx.yScale(y1(d))]);
	const bottom = defined.map((d) => [x(d), ctx.yScale(y0(d))]);
	return top.length > 1 ? [[[...top, ...bottom.reverse()]]] : [];
}
export { getShapeLabels };

//# sourceMappingURL=Labels.shape.js.map