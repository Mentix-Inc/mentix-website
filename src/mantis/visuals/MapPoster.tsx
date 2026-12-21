import './mapPoster.css';

import type React from 'react';

import type { LandingPreview } from '../data/featuredSpaces';
import { type LabelRect, layoutLabels, leaderEnd, type PlacedLabel } from './labelLayout';
import { buildMapGeometry, MAP_VIEWBOX, type MapGeometry, type MapGeometryOptions } from './mapGeometry';

/**
 * One layout of the map's names, for one rendered size of the poster. The
 * poster is drawn in a fixed 1000-unit space, so a name that reads at 14 px
 * on a phone and on a desktop takes a different number of units on each; a
 * poster carries one set per size, and its stylesheet shows the set that
 * matches (see `.mapLabelsVis[data-labels]`).
 */
export interface PosterLabelSet {
    /** Names the set for the stylesheet: `data-labels` on its group. */
    key: string;
    /** Font size in SVG units. */
    size: number;
    /** Areas, in SVG units, that names stay clear of (controls drawn over the map). */
    obstacles?: readonly LabelRect[];
    /** Most names to show. Defaults to the area budget of the 1000-unit square. */
    budget?: number;
}

/** Narrow screens (the plate renders small) and from 1024 px. */
export const DEFAULT_LABEL_SETS: readonly PosterLabelSet[] = [
    { key: 'narrow', size: 38 },
    { key: 'wide', size: 25 },
];

interface MapPosterProps {
    /** The map's preview; or pass `geometry` when it is already built. */
    preview?: LandingPreview;
    geometry?: MapGeometry;
    /**
     * A cluster the agent is working on: the other layers fade, and with
     * `lasso` a dashed outline is drawn around it with the agent's badge.
     */
    focusLayer?: number | null;
    lasso?: boolean;
    /** Text of the badge on the lasso, e.g. "Mantis". */
    badge?: string;
    /** Show cluster names. Defaults to on. */
    labels?: boolean;
    /** The label layouts to carry, one per rendered size. Defaults to {@link DEFAULT_LABEL_SETS}. */
    labelSets?: readonly PosterLabelSet[];
    /** Accessible name of the map, e.g. "Map of COVID-19 PBMC". */
    title: string;
    /**
     * Light up the named clusters one at a time (CSS only; still under
     * reduced motion, and paused offscreen by `PauseOffscreen`).
     */
    spotlight?: boolean;
    /** Dot diameter in SVG units. */
    dot?: number;
    className?: string;
    options?: MapGeometryOptions;
}

/** Seconds each named cluster holds the spotlight. */
const SPOTLIGHT_SECONDS = 3.2;

/**
 * A real Mantis map, drawn as static SVG on the server.
 *
 * The map paints with the page's HTML: no image request, no script, no layout
 * shift. With `spotlight`, the largest named clusters take turns: their dots
 * grow slightly and their name comes forward, which is how a map reads in the
 * product when a cluster is selected.
 *
 * @param props - Component properties.
 * @param props.preview - The map's preview payload.
 * @param props.title - Accessible name of the map.
 * @param props.spotlight - Cycle through the named clusters.
 * @param props.dot - Dot diameter in SVG units.
 * @param props.className - Extra classes for the SVG.
 * @param props.options - Sampling and placement bounds.
 * @param props.geometry
 * @param props.focusLayer
 * @param props.lasso
 * @param props.badge
 * @param props.labels
 * @param props.labelSets
 */
export default function MapPoster({
    preview,
    geometry: built,
    focusLayer = null,
    lasso = false,
    badge,
    labels: showLabels = true,
    labelSets = DEFAULT_LABEL_SETS,
    title,
    spotlight = false,
    dot = 8,
    className,
    options,
}: MapPosterProps) {
    const geometry = built ?? (preview ? buildMapGeometry(preview, options) : { layers: [], labels: [], drawn: 0 });
    const focus = focusLayer !== null && geometry.layers[focusLayer] ? geometry.layers[focusLayer] : null;
    const outline = focus && lasso && focus.hull.length >= 3 ? focus.hull : null;
    const badgeAt = outline ? outline.reduce((top, point) => (point[1] < top[1] ? point : top), outline[0]) : null;
    const spotLayers = new Map<number, number>();
    geometry.labels.forEach((label, index) => {
        if (label.layer !== null && !spotLayers.has(label.layer)) spotLayers.set(label.layer, index);
    });
    const cycle = Math.max(1, geometry.labels.length) * SPOTLIGHT_SECONDS;
    const names = geometry.labels.map((label) => label.text).join(', ');
    const sets = showLabels ? labelSets.map((set) => ({ set, placed: placeLabels(geometry, set) })) : [];

    return (
        <svg
            className={['mapPosterVis', spotlight ? 'isSpotlightVis' : '', className ?? ''].filter(Boolean).join(' ')}
            viewBox={`0 0 ${MAP_VIEWBOX} ${MAP_VIEWBOX}`}
            role="img"
            aria-label={names ? `${title}, with clusters named ${names}` : title}
            style={{ '--spot-cycle': `${cycle}s`, '--spot-dot': dot } as React.CSSProperties}
        >
            <g className={focus ? 'mapLayersVis hasFocusVis' : 'mapLayersVis'} strokeLinecap="round" fill="none">
                {geometry.layers.map((layer, index) => {
                    const slot = spotLayers.get(index);
                    const classes = [
                        slot === undefined ? null : 'mapSpotLayerVis',
                        focus && geometry.layers[index] === focus ? 'isFocusVis' : null,
                    ].filter(Boolean).join(' ');
                    return (
                        <path
                            key={layer.color + index}
                            d={layer.d}
                            stroke={layer.color}
                            strokeWidth={dot}
                            className={classes || undefined}
                            style={slot === undefined ? undefined : ({ '--spot-delay': `${slot * SPOTLIGHT_SECONDS}s` } as React.CSSProperties)}
                        />
                    );
                })}
            </g>
            {outline ? (
                <g className="mapLassoVis">
                    <path d={smoothRing(growRing(outline, focus?.cx ?? 0, focus?.cy ?? 0))} pathLength={1} className="mapLassoLineVis" />
                    {badge && badgeAt ? (
                        <g transform={`translate(${badgeAt[0]} ${Math.max(40, badgeAt[1] - 34)})`} className="mapBadgeVis">
                            <rect x={-8} y={-24} width={badge.length * 17 + 52} height={44} rx={22} />
                            <circle cx={16} cy={-2} r={7} />
                            <text x={34} y={0}>{badge}</text>
                        </g>
                    ) : null}
                </g>
            ) : null}
            {sets.map(({ set, placed }) => (
                <g key={set.key} className="mapLabelsVis" data-labels={set.key} style={{ fontSize: set.size }}>
                    {placed.map(({ label, index }) => (
                        <PosterLabel
                            key={label.id}
                            label={label}
                            spot={index}
                            faded={focus !== null && geometry.labels[index]?.layer !== focusLayer}
                        />
                    ))}
                </g>
            ))}
        </svg>
    );
}

function placeLabels(geometry: MapGeometry, set: PosterLabelSet): { label: PlacedLabel; index: number }[] {
    return layoutLabels(
        geometry.labels.map((label, index) => ({ id: `${index}`, text: label.text, x: label.x, y: label.y, priority: label.count })),
        { width: MAP_VIEWBOX, height: MAP_VIEWBOX, size: set.size, obstacles: set.obstacles, budget: set.budget },
    ).map((label) => ({ label, index: Number(label.id) }));
}

/**
 * One placed name: its lines over a thin halo, and a leader back to its
 * cluster when the layout moved it clear of the centre.
 *
 * @param props - The placed label and its spotlight slot.
 * @param props.label
 * @param props.spot
 * @param props.faded - Its cluster is out of focus: the name fades with it.
 */
function PosterLabel({ label, spot, faded }: { label: PlacedLabel; spot: number; faded: boolean }) {
    const top = label.y - ((label.lines.length - 1) * label.lineHeight) / 2;
    const [ex, ey] = label.leader ? leaderEnd(label) : [0, 0];
    const style = { '--spot-delay': `${spot * SPOTLIGHT_SECONDS}s` } as React.CSSProperties;
    return (
        <>
            {label.leader ? (
                <g className={faded ? 'mapLeaderVis isFadedVis' : 'mapLeaderVis'} style={style}>
                    <line x1={label.anchorX} y1={label.anchorY} x2={Math.round(ex)} y2={Math.round(ey)} />
                    <circle cx={label.anchorX} cy={label.anchorY} r={label.size * 0.12} />
                </g>
            ) : null}
            <text
                className={faded ? 'mapLabelVis isFadedVis' : 'mapLabelVis'}
                x={Math.round(label.x)}
                y={Math.round(top)}
                fontSize={label.size}
                fontWeight={label.weight}
                style={style}
            >
                {label.lines.length === 1
                    ? label.lines[0]
                    : label.lines.map((line, row) => (
                        <tspan key={row} x={Math.round(label.x)} y={Math.round(top + row * label.lineHeight)}>{line}</tspan>
                    ))}
            </text>
        </>
    );
}

/** How far the lasso sits outside its cluster's core, in drawing units (the canvas's 0.022). */
const LASSO_GROW = 22;

/**
 * A cluster's outline pushed outward from the centroid of its points, so
 * the lasso runs clear of them, as the canvas draws it (lassoRing).
 * @param ring
 * @param cx
 * @param cy
 */
function growRing(ring: readonly [number, number][], cx: number, cy: number): [number, number][] {
    return ring.map(([x, y]) => {
        const length = Math.hypot(x - cx, y - cy) || 1;
        return [x + ((x - cx) / length) * LASSO_GROW, y + ((y - cy) / length) * LASSO_GROW];
    });
}

/**
 * A closed, smooth path through a ring of corners: quadratic curves from
 * midpoint to midpoint with each corner as the control point, the same
 * curve the canvas player draws, so the lasso is one shape on both.
 * @param ring
 */
export function smoothRing(ring: readonly [number, number][]): string {
    if (ring.length < 3) return '';
    const round = (value: number) => Math.round(value * 10) / 10;
    const mid = (a: readonly [number, number], b: readonly [number, number]) => [round((a[0] + b[0]) / 2), round((a[1] + b[1]) / 2)];
    const start = mid(ring[ring.length - 1], ring[0]);
    let d = `M${start[0]} ${start[1]}`;
    ring.forEach((corner, index) => {
        const end = mid(corner, ring[(index + 1) % ring.length]);
        d += `Q${round(corner[0])} ${round(corner[1])} ${end[0]} ${end[1]}`;
    });
    return `${d}Z`;
}
