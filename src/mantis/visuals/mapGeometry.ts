import type { LandingPreview } from '../data/featuredSpaces';

/**
 * Geometry for drawing a Mantis map preview as a static SVG.
 *
 * A preview is a few thousand normalised points, each with a cluster colour.
 * Drawing them as SVG circles would put thousands of nodes in the page; this
 * module instead writes one path per colour in which every point is a
 * zero-length segment (`M x y h0`). With a round line cap and a stroke as wide
 * as the dot, each segment renders as a dot, so a whole map is a handful of
 * elements and a few kilobytes of markup that paint with the HTML.
 */

/** Side of the square drawing space, in SVG user units. */
export const MAP_VIEWBOX = 1000;

/** One colour group of the map. */
export interface MapLayer {
    color: string;
    /** Number of points drawn in this layer. */
    count: number;
    /** Path data: one zero-length segment per point. */
    d: string;
    /** Convex outline of the layer's points (a lasso around the cluster). */
    hull: [number, number][];
    /** Centroid of the layer's points. */
    cx: number;
    cy: number;
}

/** A cluster name placed on the map. */
export interface MapLabel {
    text: string;
    x: number;
    y: number;
    /** Index of the layer the label belongs to, when it can be matched. */
    layer: number | null;
    /** Points of this cluster in the preview sample. */
    count: number;
}

/** Everything a poster needs to draw one map. */
export interface MapGeometry {
    layers: MapLayer[];
    labels: MapLabel[];
    /** Points drawn, after sampling. */
    drawn: number;
}

export interface MapGeometryOptions {
    /** Upper bound on the points drawn; extra points are sampled evenly. */
    maxPoints?: number;
    /** Upper bound on the labels placed. */
    maxLabels?: number;
    /** Inset from each edge, as a fraction of the drawing space. */
    margin?: number;
}

const DEFAULT_MAX_POINTS = 1500;
const DEFAULT_MAX_LABELS = 5;
const DEFAULT_MARGIN = 0.06;
/** Below this extent the sample is a point, and is drawn unscaled. */
const MIN_FIT_EXTENT = 0.02;

function clamp01(value: number): number {
    return Math.min(1, Math.max(0, value));
}

/**
 * Convex hull of a point set (Andrew's monotone chain), counter-clockwise,
 * without repeated points. Fewer than three distinct points come back as is.
 *
 * @param points - Points in drawing units.
 */
export function convexHull(points: readonly [number, number][]): [number, number][] {
    const sorted = [...new Map(points.map((p) => [`${p[0]},${p[1]}`, p])).values()]
        .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (sorted.length < 3) return sorted;
    const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
        (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower: [number, number][] = [];
    for (const p of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
        lower.push(p);
    }
    const upper: [number, number][] = [];
    for (let index = sorted.length - 1; index >= 0; index -= 1) {
        const p = sorted[index];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
        upper.push(p);
    }
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Share of a cluster's points, nearest its centre, that its outline wraps. */
const CORE_SHARE = 0.85;

/**
 * The dense core of a cluster: the points nearest its centroid, so a few
 * outlying points do not stretch the outline drawn around it.
 *
 * @param points - The cluster's points.
 */
export function corePoints(points: readonly [number, number][]): [number, number][] {
    if (points.length < 8) return [...points];
    const cx = points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const cy = points.reduce((sum, p) => sum + p[1], 0) / points.length;
    const ranked = [...points].sort((a, b) => ((a[0] - cx) ** 2 + (a[1] - cy) ** 2) - ((b[0] - cx) ** 2 + (b[1] - cy) ** 2));
    return ranked.slice(0, Math.max(3, Math.ceil(points.length * CORE_SHARE)));
}

/**
 * Evenly sample indices so at most `limit` of `total` items remain, keeping the
 * spread of the original order (and so of every cluster) intact.
 *
 * @param total - Number of items.
 * @param limit - Items to keep.
 */
export function sampleIndices(total: number, limit: number): number[] {
    if (total <= limit) return Array.from({ length: total }, (_, index) => index);
    const step = total / limit;
    return Array.from({ length: limit }, (_, index) => Math.floor(index * step));
}

/**
 * Build the layers and labels of a static map from a preview payload.
 *
 * Layers are ordered largest first, so the smaller clusters draw on top and
 * stay visible. Labels go to the clusters with the most sampled points, and
 * each is matched to the layer whose points sit nearest to it, so a label can
 * light up with its own cluster.
 *
 * @param preview - The trimmed preview of a featured Space.
 * @param options - Sampling and placement bounds.
 */
export function buildMapGeometry(preview: LandingPreview, options: MapGeometryOptions = {}): MapGeometry {
    const maxPoints = options.maxPoints ?? DEFAULT_MAX_POINTS;
    const maxLabels = options.maxLabels ?? DEFAULT_MAX_LABELS;
    const margin = options.margin ?? DEFAULT_MARGIN;
    const indices = sampleIndices(preview.points.length, maxPoints);

    // Fit the drawn points' own extent, with one scale on both axes so the
    // map keeps its shape, centred in the square. A preview is normalised to
    // its full map's bounds, which can leave the sample small in the frame.
    let minX = 1;
    let minY = 1;
    let maxX = 0;
    let maxY = 0;
    for (const index of indices) {
        const [x, y] = preview.points[index];
        minX = Math.min(minX, clamp01(x));
        minY = Math.min(minY, clamp01(y));
        maxX = Math.max(maxX, clamp01(x));
        maxY = Math.max(maxY, clamp01(y));
    }
    const extent = Math.max(maxX - minX, maxY - minY);
    const span = MAP_VIEWBOX * (1 - margin * 2);
    const scale = extent >= MIN_FIT_EXTENT ? span / extent : span;
    const centreX = indices.length > 0 ? (minX + maxX) / 2 : 0.5;
    const centreY = indices.length > 0 ? (minY + maxY) / 2 : 0.5;
    const fitX = (value: number) => Math.round(MAP_VIEWBOX / 2 + (clamp01(value) - centreX) * scale);
    const fitY = (value: number) => Math.round(MAP_VIEWBOX / 2 + (clamp01(value) - centreY) * scale);

    const groups = new Map<number, { parts: string[]; sumX: number; sumY: number; points: [number, number][] }>();
    for (const index of indices) {
        const [x, y, colour] = preview.points[index];
        let group = groups.get(colour);
        if (!group) {
            group = { parts: [], sumX: 0, sumY: 0, points: [] };
            groups.set(colour, group);
        }
        const px = fitX(x);
        const py = fitY(y);
        group.parts.push(`M${px} ${py}h0`);
        group.points.push([px, py]);
        group.sumX += px;
        group.sumY += py;
    }

    const ordered = [...groups.entries()].sort((a, b) => b[1].parts.length - a[1].parts.length || a[0] - b[0]);
    const layers: MapLayer[] = ordered.map(([colour, group]) => ({
        color: preview.palette[colour] ?? '#6b8f71',
        count: group.parts.length,
        d: group.parts.join(''),
        hull: convexHull(corePoints(group.points)),
        cx: group.sumX / group.parts.length,
        cy: group.sumY / group.parts.length,
    }));
    const centroids = ordered.map(([, group]) => ({
        x: group.sumX / group.parts.length,
        y: group.sumY / group.parts.length,
    }));

    const labels = [...preview.labels]
        .sort((a, b) => b.sampled_point_count - a.sampled_point_count || a.label.localeCompare(b.label))
        .slice(0, maxLabels)
        .map((label) => {
            // Match the name to its cluster where it really sits. Where it is
            // drawn is the label layout's job (see MapPoster), which keeps it
            // on the plate and clear of the other names.
            const fx = fitX(label.x);
            const fy = fitY(label.y);
            let layer: number | null = null;
            let best = Infinity;
            centroids.forEach((centroid, index) => {
                const distance = (centroid.x - fx) ** 2 + (centroid.y - fy) ** 2;
                if (distance < best) {
                    best = distance;
                    layer = index;
                }
            });
            return { text: label.label, x: fx, y: fy, layer, count: label.sampled_point_count };
        });

    return { layers, labels, drawn: indices.length };
}

/**
 * Index of the layer a named cluster was matched to, or null.
 *
 * @param geometry - A built map.
 * @param name - Cluster name, compared case-insensitively by prefix.
 */
export function layerForLabel(geometry: MapGeometry, name: string): number | null {
    const wanted = name.toLowerCase();
    const label = geometry.labels.find((entry) => entry.text.toLowerCase().startsWith(wanted));
    return label?.layer ?? null;
}
