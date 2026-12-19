import { Tt as group, k as index, kt as range } from "./LineChart.js";
// node_modules/.pnpm/layerchart@2.17.0_svelte@5.61.1/node_modules/layerchart/dist/utils/polygon.js
/**
* Polygon helpers shared by marks that measure shapes on screen (ex. `Voronoi`'s `clip`, `Labels`'
* `layout="shape"`).  Internal: not exported from the package.
*/
/**
* A GeoJSON object's polygons on screen (clipped and resampled by the projection), each ring as its
* own polygon (holes are rare, and only cost a label some room)
*/
function geoPolygons(projection, object) {
	const polygons = [];
	let ring = [];
	index(projection, {
		beginPath() {},
		moveTo(x, y) {
			ring = [[x, y]];
		},
		lineTo(x, y) {
			ring.push([x, y]);
		},
		closePath() {
			if (ring.length > 2) polygons.push([ring]);
			ring = [];
		},
		arc() {}
	})(object);
	return polygons;
}
/**
* `subject` (any polygon) cut to within the convex `clip` polygon (Sutherland–Hodgman), keeping
* `subject`'s winding.  Empty (or fewer than 3 points) when they don't overlap.
*/
function clipToConvex(subject, clip) {
	let area = 0;
	for (let i = 0, n = clip.length; i < n; i++) {
		const [x, y] = clip[i];
		const [nx, ny] = clip[(i + 1) % n];
		area += x * ny - nx * y;
	}
	const sign = Math.sign(area);
	let output = subject;
	for (let i = 0, n = clip.length; i < n && output.length; i++) {
		const [ax, ay] = clip[i];
		const [bx, by] = clip[(i + 1) % n];
		if (ax === bx && ay === by) continue;
		const side = ([x, y]) => sign * ((bx - ax) * (y - ay) - (by - ay) * (x - ax));
		const input = output;
		output = [];
		for (let j = 0; j < input.length; j++) {
			const current = input[j];
			const previous = input[(j + input.length - 1) % input.length];
			const sc = side(current);
			const sp = side(previous);
			if (sp >= 0 !== sc >= 0) {
				const t = sp / (sp - sc);
				output.push([previous[0] + t * (current[0] - previous[0]), previous[1] + t * (current[1] - previous[1])]);
			}
			if (sc >= 0) output.push(current);
		}
	}
	return output;
}
/**
* Points sharing a position moved a pixel apart, around it, so each gets a share of what they'd
* otherwise contest (ex. two teams sharing a stadium, in a Voronoi diagram)
*/
function spreadApart(points) {
	const spread = points.map(([x, y]) => [x, y]);
	const shared = group(range(points.length), (i) => `${points[i][0]},${points[i][1]}`);
	for (const indexes of shared.values()) {
		if (indexes.length === 1) continue;
		indexes.forEach((i, k) => {
			const angle = 2 * Math.PI * k / indexes.length;
			spread[i] = [points[i][0] + Math.cos(angle), points[i][1] + Math.sin(angle)];
		});
	}
	return spread;
}
/** SVG path data for polygons' rings */
function ringsToPath(rings) {
	return rings.map((ring) => `M${ring.join("L")}Z`).join("");
}
export { spreadApart as i, geoPolygons as n, ringsToPath as r, clipToConvex as t };

//# sourceMappingURL=polygon.js.map