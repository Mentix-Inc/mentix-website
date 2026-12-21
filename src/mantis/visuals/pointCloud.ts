import type { LandingPreview } from '../data/featuredSpaces';
import { convexHull, corePoints } from './mapGeometry';

/**
 * A dense point cloud for drawing a Mantis map on canvas, built from a
 * featured Space's preview.
 *
 * A preview carries a few thousand sampled points. The product draws every
 * record, so the cloud fills each sampled point out into a small seeded
 * neighbourhood of its own cluster, scaled to that cluster's spacing: the
 * shapes, colours and proportions stay the map's own, at the density the
 * product shows. Deterministic for a given preview and seed.
 */

/** One cluster of the cloud. */
export interface CloudCluster {
    color: string;
    /** First and one-past-last index of the cluster's points (points are grouped by cluster). */
    start: number;
    end: number;
    /** Centroid, in cloud units. */
    cx: number;
    cy: number;
    /** Outline of the cluster's dense core, in cloud units (a lasso). */
    hull: [number, number][];
    /** Name from the preview's labels, when one was matched. */
    name: string | null;
}

/** A cluster name placed on the cloud. */
export interface CloudLabel {
    text: string;
    x: number;
    y: number;
    /** Index into `clusters`. */
    cluster: number;
}

export interface PointCloud {
    /** Interleaved x, y per point, in cloud units: 0 to 1 on the longer side, centred. */
    xy: Float32Array;
    /** A per-point random number, 0 to 1, for staggering arrivals. */
    jitter: Float32Array;
    /** Clusters, largest first; their points are contiguous. */
    clusters: CloudCluster[];
    labels: CloudLabel[];
    /** Width over height of the cloud's extent. */
    aspect: number;
    /** Records in the full map. */
    sourceCount: number;
}

export interface PointCloudOptions {
    /** Points generated per sampled point. Defaults to 8. */
    density?: number;
    /** Upper bound on the points generated. Defaults to 32,000. */
    maxPoints?: number;
    /** Seed for the neighbourhoods. */
    seed?: number;
    /** Upper bound on the labels kept. Defaults to 16. */
    maxLabels?: number;
}

/**
 * A small, fast, seeded generator (mulberry32).
 *
 * @param seed - Any 32-bit integer.
 * @returns A function returning numbers in [0, 1).
 */
export function seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = state;
        value = Math.imul(value ^ (value >>> 15), value | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

function gaussian(random: () => number): number {
    const u = Math.max(1e-9, random());
    const v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Build a dense cloud from a preview.
 *
 * @param preview - The Space's preview payload.
 * @param options - Density and bounds.
 * @returns The cloud, ready to draw.
 */
export function buildPointCloud(preview: LandingPreview, options: PointCloudOptions = {}): PointCloud {
    const source = preview.points;
    const density = Math.max(1, Math.round(options.density ?? 8));
    const maxPoints = options.maxPoints ?? 32_000;
    const perPoint = Math.max(1, Math.min(density, Math.floor(maxPoints / Math.max(1, source.length))));
    const random = seededRandom(options.seed ?? 7);

    // Extent of the sample, fitted to 0..1 on the longer side and centred.
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of source) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
    }
    if (!Number.isFinite(minX)) {
        return { xy: new Float32Array(0), jitter: new Float32Array(0), clusters: [], labels: [], aspect: 1, sourceCount: preview.sourcePointCount };
    }
    const width = Math.max(1e-6, maxX - minX);
    const height = Math.max(1e-6, maxY - minY);
    const extent = Math.max(width, height);
    const offsetX = (extent - width) / 2;
    const offsetY = (extent - height) / 2;
    const fitX = (x: number) => (x - minX + offsetX) / extent;
    const fitY = (y: number) => (y - minY + offsetY) / extent;

    // Group the sample by colour.
    const groups = new Map<number, [number, number][]>();
    for (const [x, y, colour] of source) {
        let group = groups.get(colour);
        if (!group) {
            group = [];
            groups.set(colour, group);
        }
        group.push([fitX(x), fitY(y)]);
    }
    const ordered = [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]);

    const total = source.length * perPoint;
    const xy = new Float32Array(total * 2);
    const jitter = new Float32Array(total);
    const clusters: CloudCluster[] = [];
    let cursor = 0;
    for (const [colour, points] of ordered) {
        const count = points.length;
        const mx = points.reduce((sum, p) => sum + p[0], 0) / count;
        const my = points.reduce((sum, p) => sum + p[1], 0) / count;
        const sx = Math.sqrt(points.reduce((sum, p) => sum + (p[0] - mx) ** 2, 0) / count);
        const sy = Math.sqrt(points.reduce((sum, p) => sum + (p[1] - my) ** 2, 0) / count);
        // Typical spacing between the cluster's sampled points; each one is
        // filled out to about that radius.
        const spacing = Math.sqrt((4 * Math.max(sx, 0.002) * Math.max(sy, 0.002)) / count);
        const sigma = Math.min(0.02, Math.max(0.0015, spacing * 0.55));
        const start = cursor;
        for (const [px, py] of points) {
            for (let k = 0; k < perPoint; k += 1) {
                const spread = k === 0 ? 0 : sigma;
                xy[cursor * 2] = Math.min(1, Math.max(0, px + gaussian(random) * spread));
                xy[cursor * 2 + 1] = Math.min(1, Math.max(0, py + gaussian(random) * spread));
                jitter[cursor] = random();
                cursor += 1;
            }
        }
        clusters.push({
            color: preview.palette[colour] ?? '#6b8f71',
            start,
            end: cursor,
            cx: mx,
            cy: my,
            hull: convexHull(corePoints(points)),
            name: null,
        });
    }

    const labels: CloudLabel[] = [];
    const named = new Set<number>();
    [...preview.labels]
        .sort((a, b) => b.sampled_point_count - a.sampled_point_count || a.label.localeCompare(b.label))
        .slice(0, options.maxLabels ?? 16)
        .forEach((label) => {
            const lx = fitX(label.x);
            const ly = fitY(label.y);
            let best = -1;
            let bestDistance = Infinity;
            clusters.forEach((cluster, index) => {
                const distance = (cluster.cx - lx) ** 2 + (cluster.cy - ly) ** 2;
                if (distance < bestDistance) {
                    bestDistance = distance;
                    best = index;
                }
            });
            if (best < 0) return;
            if (!named.has(best)) {
                clusters[best].name = label.label;
                named.add(best);
            }
            labels.push({ text: label.label, x: lx, y: ly, cluster: best });
        });

    return { xy, jitter, clusters, labels, aspect: width / height, sourceCount: preview.sourcePointCount };
}

/**
 * Index of the cluster with a given name (case-insensitive prefix), or -1.
 *
 * @param cloud - A built cloud.
 * @param name - The cluster's name or its start.
 * @returns The cluster's index.
 */
export function clusterNamed(cloud: PointCloud, name: string): number {
    const wanted = name.toLowerCase();
    const label = cloud.labels.find((entry) => entry.text.toLowerCase().startsWith(wanted));
    return label ? label.cluster : -1;
}

/**
 * Points of a cluster nearest a spot, for lighting the records an answer
 * cites. Deterministic.
 *
 * @param cloud - A built cloud.
 * @param cluster - Cluster index.
 * @param x - Spot, in cloud units.
 * @param y - Spot, in cloud units.
 * @param count - How many points.
 * @returns Point indices, nearest first.
 */
export function pointsNear(cloud: PointCloud, cluster: number, x: number, y: number, count: number): number[] {
    const entry = cloud.clusters[cluster];
    if (!entry) return [];
    const ranked: [number, number][] = [];
    // Every fifth point keeps this cheap on large clusters.
    for (let index = entry.start; index < entry.end; index += 5) {
        ranked.push([index, (cloud.xy[index * 2] - x) ** 2 + (cloud.xy[index * 2 + 1] - y) ** 2]);
    }
    ranked.sort((a, b) => a[1] - b[1]);
    return ranked.slice(0, count).map(([index]) => index);
}

/**
 * Compact display of a record count, as the product's status bar shows it.
 *
 * @param count - Records.
 * @returns For example "59.6k".
 */
export function compactCount(count: number): string {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    return String(count);
}
