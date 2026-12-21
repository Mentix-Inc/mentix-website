'use client';

import { useEffect, useRef } from 'react';

import { drawCanvasLabels, type LabelRect, layoutLabels, type MapLabelScheme, type PlacedLabel } from './labelLayout';
import type { PointCloud } from './pointCloud';

export interface PointCloudView {
    /** Arrival of the points, 0 (none) to 1 (all in place): they fly in and settle into their clusters. */
    arrive?: number;
    /** Clusters in focus; the others fade by `dim`. Empty for none. */
    focus?: readonly number[];
    /** How far the clusters out of focus fade, 0 to 1. */
    dim?: number;
    /** A lasso drawn around the first focused cluster, 0 (none) to 1 (closed). */
    lasso?: number;
    /** Cluster names, 0 (hidden) to 1 (shown); they resolve one after another. */
    labels?: number;
    /** Points to ring, such as the records an answer cites. */
    lit?: readonly number[];
    /** Strength of the rings, 0 to 1. */
    litStrength?: number;
    /** Camera move toward the first focused cluster, 0 (whole map) to 1 (zoomed). */
    zoom?: number;
}

export interface PointCloudCanvasProps extends PointCloudView {
    cloud: PointCloud | null;
    /** Dot size in CSS pixels. Defaults to a size that suits the canvas's width. */
    dot?: number;
    /** Draw every nth point (a minimap). Defaults to 1. */
    stride?: number;
    /** Label size in CSS pixels; 0 draws no labels. Defaults to a size that suits the canvas's width. */
    labelSize?: number;
    /** Inset of the cloud from the canvas edge, as a share of the shorter side. */
    padding?: number;
    /** Scale at full zoom. Defaults to 1.45. */
    zoomScale?: number;
    /** Colour of the lasso and the rings. */
    accent?: string;
    /** Areas over the canvas that names must stay clear of (the map's own controls), in CSS pixels. */
    obstacles?: readonly LabelRect[];
    /** Light or dark map: the colour of the names and their halo. */
    scheme?: MapLabelScheme;
    className?: string;
    /** Accessible name. Omit for a decorative canvas. */
    label?: string;
}

function fract(value: number): number {
    return value - Math.floor(value);
}

/**
 * Draws a {@link PointCloud} on a canvas, at device resolution, with the
 * product's map vocabulary: points arriving into their clusters, names
 * resolving over them, focus and dimming, a lasso, a camera move, and rings
 * around cited records.
 *
 * The canvas redraws only when its inputs or size change, at most once per
 * animation frame; a player drives it by changing the view props.
 *
 * @param props - Canvas properties.
 */
export default function PointCloudCanvas(props: PointCloudCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const latest = useRef(props);
    latest.current = props;
    const frame = useRef(0);
    const size = useRef({ width: 0, height: 0, ratio: 1 });
    // Where each name sat on the last frame, so the layout keeps it there
    // while the camera moves instead of letting it hop between spots.
    const placements = useRef(new Map<string, readonly [number, number]>());

    const schedule = useRef(() => {});
    schedule.current = () => {
        if (frame.current) return;
        frame.current = window.requestAnimationFrame(() => {
            frame.current = 0;
            const canvas = canvasRef.current;
            if (canvas) draw(canvas, latest.current, size.current, placements.current);
        });
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            const ratio = Math.min(2, window.devicePixelRatio || 1);
            const width = Math.max(1, Math.round(rect.width * ratio));
            const height = Math.max(1, Math.round(rect.height * ratio));
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
            }
            size.current = { width: rect.width, height: rect.height, ratio };
            schedule.current();
        };
        resize();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
        observer?.observe(canvas);
        return () => {
            observer?.disconnect();
            if (frame.current) window.cancelAnimationFrame(frame.current);
            frame.current = 0;
        };
    }, []);

    const { cloud, arrive, focus, dim, lasso, labels, lit, litStrength, zoom, dot, stride, labelSize, padding, zoomScale, accent, obstacles, scheme } = props;
    useEffect(() => {
        schedule.current();
    }, [cloud, arrive, focus, dim, lasso, labels, lit, litStrength, zoom, dot, stride, labelSize, padding, zoomScale, accent, obstacles, scheme]);

    return (
        <canvas
            ref={canvasRef}
            className={props.className}
            role={props.label ? 'img' : undefined}
            aria-label={props.label}
            aria-hidden={props.label ? undefined : true}
        />
    );
}

function draw(
    canvas: HTMLCanvasElement,
    props: PointCloudCanvasProps,
    box: { width: number; height: number; ratio: number },
    placements: Map<string, readonly [number, number]>,
): void {
    const context = canvas.getContext('2d');
    if (!context) return;
    const { cloud } = props;
    const { width, height, ratio } = box;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!cloud || width < 24 || height < 24) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const arrive = props.arrive ?? 1;
    const focus = props.focus ?? [];
    const dim = props.dim ?? 0;
    // Dots are whole device pixels on the device pixel grid, so every point
    // renders at the same size and sharpness at any pixel ratio.
    const dotCss = props.dot ?? Math.max(1.2, Math.min(2, width / 260));
    const dotDevice = Math.max(1, Math.round(dotCss * ratio));
    const dot = dotDevice / ratio;
    const snap = (value: number) => Math.round(value * ratio - dotDevice / 2) / ratio;
    const stride = Math.max(1, Math.round(props.stride ?? 1));
    const accent = props.accent ?? '#2f6fde';

    const target = focus.length > 0 ? cloud.clusters[focus[0]] : undefined;
    const { toX, toY } = projection(cloud, width, height, {
        focus: focus.length > 0 ? focus[0] : -1,
        zoom: props.zoom,
        zoomScale: props.zoomScale,
        padding: props.padding,
    });

    const focused = new Set(focus);
    const { xy, jitter } = cloud;
    // Points fly in from a scatter across the field, each on its own delay.
    const flying = arrive < 1;
    for (let c = 0; c < cloud.clusters.length; c += 1) {
        const cluster = cloud.clusters[c];
        const faded = focused.size > 0 && !focused.has(c);
        context.fillStyle = cluster.color;
        context.globalAlpha = faded ? Math.max(0.12, 1 - dim * 0.85) : 0.9;
        for (let index = cluster.start; index < cluster.end; index += stride) {
            let x = xy[index * 2];
            let y = xy[index * 2 + 1];
            if (flying) {
                const delay = jitter[index] * 0.55;
                const local = Math.min(1, Math.max(0, (arrive - delay) / 0.45));
                if (local <= 0) continue;
                const eased = 1 - (1 - local) ** 3;
                // From a diffuse haze around each point's place, so the
                // points read as condensing into their clusters.
                const fromX = x + (fract(jitter[index] * 7919.3) - 0.5) * 0.7;
                const fromY = y + (fract(jitter[index] * 104_729.7) - 0.5) * 0.7;
                x = fromX + (x - fromX) * eased;
                y = fromY + (y - fromY) * eased;
            }
            context.fillRect(snap(toX(x)), snap(toY(y)), dot, dot);
        }
    }
    context.globalAlpha = 1;

    // Lasso: a smooth closed outline around the focused cluster's core,
    // drawn on as it closes.
    const lasso = Math.min(1, Math.max(0, props.lasso ?? 0));
    if (target && lasso > 0 && target.hull.length >= 3) {
        const ring = lassoRing(target).map(([x, y]) => [toX(x), toY(y)] as [number, number]);
        context.beginPath();
        const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
        const first = mid(ring[ring.length - 1], ring[0]);
        context.moveTo(first[0], first[1]);
        let perimeter = 0;
        for (let index = 0; index < ring.length; index += 1) {
            const next = ring[(index + 1) % ring.length];
            const end = mid(ring[index], next);
            context.quadraticCurveTo(ring[index][0], ring[index][1], end[0], end[1]);
            perimeter += Math.hypot(next[0] - ring[index][0], next[1] - ring[index][1]);
        }
        context.closePath();
        context.fillStyle = accent;
        context.globalAlpha = 0.07 * lasso;
        context.fill();
        context.globalAlpha = 1;
        context.strokeStyle = accent;
        context.lineWidth = 1.6;
        context.setLineDash([perimeter * 1.1 * lasso, perimeter * 2]);
        context.stroke();
        context.setLineDash([]);
    }

    // Rings around the cited records.
    const lit = props.lit ?? [];
    const litStrength = Math.min(1, Math.max(0, props.litStrength ?? 0));
    if (lit.length > 0 && litStrength > 0) {
        context.strokeStyle = accent;
        context.fillStyle = accent;
        for (const index of lit) {
            const x = toX(xy[index * 2]);
            const y = toY(xy[index * 2 + 1]);
            context.globalAlpha = 0.18 * litStrength;
            context.beginPath();
            context.arc(x, y, 9 + 3 * litStrength, 0, Math.PI * 2);
            context.fill();
            context.globalAlpha = litStrength;
            context.lineWidth = 1.5;
            context.beginPath();
            context.arc(x, y, 4.5, 0, Math.PI * 2);
            context.stroke();
            context.beginPath();
            context.arc(x, y, 1.8, 0, Math.PI * 2);
            context.fill();
        }
        context.globalAlpha = 1;
    }

    // Names, placed without collisions and clear of the map's controls,
    // resolving largest cluster first.
    const labelSize = props.labelSize ?? Math.max(10, Math.min(14, width / 34));
    const shown = Math.min(1, Math.max(0, props.labels ?? 1));
    if (labelSize > 0 && shown > 0 && cloud.labels.length > 0) {
        const placed = layoutLabels(
            cloud.labels.map((label, index) => {
                const cluster = cloud.clusters[label.cluster];
                return {
                    id: `${index}`,
                    text: label.text,
                    x: toX(label.x),
                    y: toY(label.y),
                    priority: cluster ? cluster.end - cluster.start : 0,
                };
            }),
            { width, height, size: labelSize, obstacles: props.obstacles, previous: placements },
        );
        placements.clear();
        placed.forEach((label) => placements.set(label.id, [label.dx, label.dy]));
        const step = 1 / placed.length;
        const progress = (index: number) => Math.min(1, Math.max(0, (shown - index * step * 0.6) / (step * 2)));
        const clusterOf = new Map(cloud.labels.map((label, index) => [`${index}`, label.cluster]));
        drawCanvasLabels(context, placed, {
            scheme: props.scheme,
            ratio,
            alpha: (label: PlacedLabel, index: number) => {
                const cluster = clusterOf.get(label.id) ?? -1;
                const faded = focused.size > 0 && !focused.has(cluster);
                return progress(index) * (faded ? Math.max(0.25, 1 - dim) : 1);
            },
            rise: (_label: PlacedLabel, index: number) => (1 - progress(index)) * 4,
        });
    }
}

export interface ProjectionOptions {
    /** Cluster the camera moves toward, or -1. */
    focus?: number;
    zoom?: number;
    zoomScale?: number;
    padding?: number;
}

/**
 * How the canvas maps cloud units to CSS pixels: the cloud fitted into the
 * canvas with its shape kept, then the camera moved toward the focused
 * cluster. Shared by the drawing and by overlays placed over it (a cursor
 * tracing the lasso, a record card beside a cited point).
 *
 * @param cloud - The cloud.
 * @param width - Canvas width in CSS pixels.
 * @param height - Canvas height in CSS pixels.
 * @param options - Camera and inset.
 * @returns Functions from cloud units to canvas pixels.
 */
export function projection(cloud: PointCloud, width: number, height: number, options: ProjectionOptions = {}): { toX: (x: number) => number; toY: (y: number) => number } {
    const pad = Math.min(width, height) * (options.padding ?? 0.07);
    const availW = width - pad * 2;
    const availH = height - pad * 2;
    const scale0 = cloud.aspect >= 1
        ? Math.min(availW, availH * cloud.aspect)
        : Math.min(availW / Math.max(cloud.aspect, 1e-3), availH);
    const target = options.focus !== undefined && options.focus >= 0 ? cloud.clusters[options.focus] : undefined;
    const z = target ? Math.min(1, Math.max(0, options.zoom ?? 0)) : 0;
    const scale = scale0 * (1 + ((options.zoomScale ?? 1.45) - 1) * z);
    const cx = 0.5 + ((target?.cx ?? 0.5) - 0.5) * z;
    const cy = 0.5 + ((target?.cy ?? 0.5) - 0.5) * z;
    return {
        toX: (x: number) => width / 2 + (x - cx) * scale,
        toY: (y: number) => height / 2 + (y - cy) * scale,
    };
}

/**
 * The lasso around a cluster, in cloud units: its core outline pushed
 * slightly outward so the line sits clear of the points.
 *
 * @param cluster - The cluster.
 * @param cluster.hull
 * @param cluster.cx
 * @param cluster.cy
 * @returns The outline's corners.
 */
export function lassoRing(cluster: { hull: [number, number][]; cx: number; cy: number }): [number, number][] {
    const grow = 0.022;
    return cluster.hull.map(([x, y]) => {
        const dx = x - cluster.cx;
        const dy = y - cluster.cy;
        const length = Math.hypot(dx, dy) || 1;
        return [x + (dx / length) * grow, y + (dy / length) * grow];
    });
}
