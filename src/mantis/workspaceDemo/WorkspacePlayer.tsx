
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import type { LabelRect } from '../visuals/labelLayout';
import { buildPointCloud, clusterNamed, compactCount, type PointCloud, pointsNear } from '../visuals/pointCloud';
import PointCloudCanvas, { lassoRing, projection } from '../visuals/PointCloudCanvas';
import { loadPreview } from '../visuals/previewCache';
import { pointAt } from '../visuals/timeline';
import { usePlayback } from '../visuals/usePlayback';
import { type BeatId, captionFor, type CursorAnchor, WORKSPACE_BEATS, WORKSPACE_LOOP_MS, WORKSPACE_POSTER_MS, workspaceFrame } from './frame';
import type { WorkspaceScript } from './scripts';
import WorkspaceScene from './WorkspaceScene';

export interface WorkspacePlayerProps {
    script: WorkspaceScript;
    /** The featured Space whose preview the map draws. */
    spaceId: string;
    /** Advance the loop. */
    playing: boolean;
    /** Motion allowed; without it the player holds the finished frame. */
    motion: boolean;
    /** Where the loop starts, in milliseconds (the poster's moment, so the swap is seamless). */
    startAt?: number;
    /** A phone-width window's pane, when the visitor picked one. */
    pane?: 'composer' | 'map' | null;
    /** Called once the map has drawn, so a poster underneath can step aside. */
    onReady?: () => void;
    /** Called when the loop enters a new beat. */
    onBeat?: (id: BeatId, caption: string) => void;
    /** Accessible description of the window. */
    label: string;
    /** Fill the parent's height instead of keeping the window's own proportions. */
    fill?: boolean;
}

const CURSOR_PATH = 'M3 2l14 8.2-6.2 1.6L8 18z';

/** The product's cluster label size, in the window's design pixels. */
const LABEL_DESIGN_PX = 14;
/**
 * The map's inset, matched to the poster's (mapGeometry's 6% margin), so the
 * canvas lands every cluster where the poster drew it.
 */
const MAP_PADDING = 0.06;
/** Controls drawn over the map, which the names stay clear of. */
const MAP_CONTROLS = ['.wsSearch', '.wsMinimap', '.wsViewCard', '.wsToolRail', '.wsActionRail'];

/**
 * Plays the workspace demo: the real map of a featured Space drawn as a
 * dense canvas, and the investigation's choreography over it, with a
 * researcher's cursor, the agent's cursor tracing its lasso, and citation
 * chips that light the exact records behind the answer.
 *
 * Holds still while `playing` is false (off screen, hidden tab, paused) and
 * resumes where it stopped. Under reduced motion it shows the finished frame.
 *
 * @param props - Player properties.
 * @param props.script
 * @param props.spaceId
 * @param props.playing
 * @param props.motion
 * @param props.startAt
 * @param props.pane
 * @param props.onReady
 * @param props.onBeat
 * @param props.label
 * @param props.fill
 */
export default function WorkspacePlayer({ script, spaceId, playing, motion, startAt = WORKSPACE_POSTER_MS, pane = null, onReady, onBeat, label, fill = false }: WorkspacePlayerProps) {
    const [cloud, setCloud] = useState<PointCloud | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const feedRef = useRef<HTMLDivElement>(null);
    const userRef = useRef<HTMLDivElement>(null);
    const agentRef = useRef<HTMLDivElement>(null);
    const recordRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;
        loadPreview(spaceId).then((preview) => {
            if (cancelled || !preview || preview.points.length === 0) return;
            const wide = (rootRef.current?.getBoundingClientRect().width ?? 1200) >= 900;
            // Product density on wide screens; a lighter cloud on phones.
            setCloud(buildPointCloud(preview, { density: wide ? 14 : 4, maxPoints: wide ? 44_000 : 12_000 }));
        });
        return () => {
            cancelled = true;
        };
    }, [spaceId]);

    const { t } = usePlayback({ playing: playing && motion && cloud !== null, length: WORKSPACE_LOOP_MS, start: startAt });
    const now = motion ? t : WORKSPACE_POSTER_MS;
    const frame = workspaceFrame(script, now);
    const sceneFrame = pane ? { ...frame, phonePane: pane } : frame;
    const beat = pointAt(WORKSPACE_BEATS, now).id;

    const beatRef = useRef<BeatId | null>(null);
    useEffect(() => {
        if (beatRef.current === beat) return;
        beatRef.current = beat;
        onBeat?.(beat, captionFor(beat));
    }, [beat, onBeat]);

    const readyRef = useRef(false);
    useEffect(() => {
        if (!cloud || readyRef.current) return undefined;
        // Let the canvas draw its first frame before the poster steps aside.
        let inner = 0;
        const outer = window.requestAnimationFrame(() => {
            inner = window.requestAnimationFrame(() => {
                readyRef.current = true;
                onReady?.();
            });
        });
        return () => {
            window.cancelAnimationFrame(outer);
            window.cancelAnimationFrame(inner);
        };
    }, [cloud, onReady]);

    const focusIndex = cloud ? clusterNamed(cloud, script.focus) : -1;
    const searchIndices = useMemo(
        () => (cloud ? script.searchClusters.map((name) => clusterNamed(cloud, name)).filter((index) => index >= 0) : []),
        [cloud, script.searchClusters],
    );
    // Records each citation lights: a few points of its cluster, near a spot
    // set off from the centre so the two citations light different records.
    const citedPoints = useMemo(() => {
        if (!cloud) return new Map<number, number[]>();
        return new Map(script.citations.map((citation, index) => {
            const cluster = clusterNamed(cloud, citation.cluster);
            const entry = cloud.clusters[cluster];
            if (!entry) return [citation.n, []];
            const angle = index * 2.4 + 0.6;
            return [citation.n, pointsNear(cloud, cluster, entry.cx + Math.cos(angle) * 0.03, entry.cy + Math.sin(angle) * 0.03, 5)];
        }));
    }, [cloud, script.citations]);

    // Stable arrays, so the canvas redraws only when the view really changes.
    const focus = useMemo(
        () => (frame.focus === 'lasso' && focusIndex >= 0 ? [focusIndex] : frame.focus === 'search' ? searchIndices : []),
        [frame.focus, focusIndex, searchIndices],
    );
    const lit = useMemo(() => (frame.cite ? citedPoints.get(frame.cite) ?? [] : []), [frame.cite, citedPoints]);
    const clusters = cloud
        ? cloud.clusters.filter((cluster) => cluster.name).map((cluster) => ({ name: cluster.name, color: cluster.color }))
        : [];
    const clusterRowFocus = cloud && focusIndex >= 0 ? clusters.findIndex((row) => row.name === cloud.clusters[focusIndex].name) : -1;
    const camera = useMemo(() => ({ focus: focus.length > 0 ? focus[0] : -1, zoom: frame.zoom }), [focus, frame.zoom]);

    // Rest the newest shown feed item at the bottom of the feed.
    const [feedOffset, setFeedOffset] = useState(0);
    const shownKey = [frame.asked, frame.opening, ...frame.tools.map((tool) => tool.shown), frame.finding, frame.select.shown, frame.compare.shown, frame.answerShown].join();
    useLayoutEffect(() => {
        const inner = feedRef.current;
        if (!inner) return;
        const items = inner.querySelectorAll<HTMLElement>('.wsFeedFade > .isShownWs');
        const last = items[items.length - 1];
        const bottom = last ? last.offsetTop + last.offsetHeight : inner.offsetHeight;
        setFeedOffset(Math.max(0, inner.offsetHeight - bottom));
    }, [shownKey]);

    // Where things sit inside the window, measured only when the layout can
    // have changed (a resize, a new feed position, the answer completing),
    // so placing the overlays each frame is arithmetic, not layout reads.
    const layout = useRef<WindowLayout | null>(null);
    const [layoutVersion, setLayoutVersion] = useState(0);
    const [mapView, setMapView] = useState<{ labelSize: number; obstacles: readonly LabelRect[] }>({ labelSize: 13, obstacles: [] });
    useLayoutEffect(() => {
        const root = rootRef.current;
        const windowEl = root?.querySelector<HTMLElement>('.wsWindow');
        if (!root || !windowEl) return undefined;
        const measure = () => {
            layout.current = measureWindow(root, windowEl, recordRef.current);
            setLayoutVersion((version) => version + 1);
            const next = layout.current?.mapView;
            if (next) setMapView((current) => (sameView(current, next) ? current : next));
        };
        measure();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
        observer?.observe(windowEl);
        return () => observer?.disconnect();
    }, [cloud, feedOffset, frame.done, frame.cite, sceneFrame.phonePane]);

    useLayoutEffect(() => {
        const geometry = layout.current;
        if (!geometry || !cloud) return;
        const { box, draw, mapBody, anchors } = geometry;
        const project = projection(cloud, draw.width, draw.height, { ...camera, padding: MAP_PADDING });
        const toWindow = (x: number, y: number): [number, number] => [draw.left + project.toX(x), draw.top + project.toY(y)];
        const anchor = (name: CursorAnchor): [number, number] => anchors[name] ?? [box.width * 0.74, box.height * 0.8];

        const user = userRef.current;
        if (user) {
            const [fx, fy] = anchor(frame.user.from);
            const [tx, ty] = anchor(frame.user.to);
            const p = Math.min(1, Math.max(0, frame.user.progress));
            user.style.transform = `translate(${fx + (tx - fx) * p}px, ${fy + (ty - fy) * p}px)`;
            user.style.opacity = frame.user.visible ? '1' : '0';
            user.style.setProperty('--click', String(frame.user.click));
        }

        const agent = agentRef.current;
        const target = focusIndex >= 0 ? cloud.clusters[focusIndex] : undefined;
        if (agent) {
            if (frame.agent.visible && target && target.hull.length >= 3) {
                const ring = lassoRing(target);
                const position = frame.agent.along * ring.length;
                const index = Math.floor(position) % ring.length;
                const next = (index + 1) % ring.length;
                const local = position - Math.floor(position);
                const [ax, ay] = toWindow(
                    ring[index][0] + (ring[next][0] - ring[index][0]) * local,
                    ring[index][1] + (ring[next][1] - ring[index][1]) * local,
                );
                agent.style.transform = `translate(${ax}px, ${ay}px)`;
                agent.style.opacity = '1';
            } else {
                agent.style.opacity = '0';
            }
        }

        const record = recordRef.current;
        if (record && lit.length > 0) {
            const sx = lit.reduce((sum, index) => sum + cloud.xy[index * 2], 0) / lit.length;
            const sy = lit.reduce((sum, index) => sum + cloud.xy[index * 2 + 1], 0) / lit.length;
            const px = draw.left - mapBody.left + project.toX(sx);
            const py = draw.top - mapBody.top + project.toY(sy);
            const left = Math.min(mapBody.width - geometry.record.width - 12, Math.max(12, px + 18));
            const top = Math.min(mapBody.height - geometry.record.height - 12, Math.max(60, py - geometry.record.height - 14));
            record.style.left = `${left}px`;
            record.style.top = `${top}px`;
        }
    }, [cloud, camera, frame.user, frame.agent, focusIndex, lit, layoutVersion]);

    const citation = script.citations.find((entry) => entry.n === frame.cite);

    return (
        <div ref={rootRef} className={fill ? 'wsFillRoot' : undefined}>
            <WorkspaceScene
                className={fill ? 'wsFill' : undefined}
                script={script}
                frame={sceneFrame}
                label={label}
                loaded={`${compactCount(cloud?.sourceCount ?? 0)} loaded`}
                clusterCount={`${cloud?.clusters.length ?? 0} clusters`}
                clusters={clusters}
                focusIndex={clusterRowFocus}
                bagColor={bagColorFor(cloud, focusIndex)}
                feedOffset={feedOffset}
                feedRef={feedRef}
                map={(
                    <PointCloudCanvas
                        cloud={cloud}
                        arrive={frame.arrive}
                        labels={frame.labels}
                        focus={focus}
                        dim={frame.dim}
                        lasso={frame.lasso}
                        zoom={frame.zoom}
                        lit={lit}
                        litStrength={frame.litStrength}
                        labelSize={mapView.labelSize}
                        obstacles={mapView.obstacles}
                        padding={MAP_PADDING}
                    />
                )}
                minimap={<PointCloudCanvas cloud={cloud} arrive={frame.arrive} stride={3} dot={1.1} labelSize={0} padding={0.04} accent="#2f6fde" />}
                mapOverlay={(
                    <div ref={recordRef} className={frame.recordShown ? 'wsRecord isShownWs' : 'wsRecord'}>
                        <b>{citation?.record ?? ''}</b>
                        <span>{citation?.meta ?? ''}</span>
                    </div>
                )}
                overlay={(
                    <>
                        <div ref={agentRef} className="wsCursor wsAgentCursor" style={{ opacity: 0 }} aria-hidden="true">
                            <svg viewBox="0 0 20 20" aria-hidden="true"><path d={CURSOR_PATH} fill="#2f8a6a" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                            <span className="wsCursorTag">Mantis</span>
                        </div>
                        <div ref={userRef} className="wsCursor" style={{ opacity: 0 }} aria-hidden="true">
                            <span className="wsClick" />
                            <svg viewBox="0 0 20 20" aria-hidden="true"><path d={CURSOR_PATH} fill="#1f1f1d" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" /></svg>
                        </div>
                    </>
                )}
            />
        </div>
    );
}

interface Rect {
    left: number;
    top: number;
    width: number;
    height: number;
}

interface WindowLayout {
    box: Rect;
    /** The drawing and the map body, relative to the window. */
    draw: Rect;
    mapBody: Rect;
    anchors: Partial<Record<CursorAnchor, [number, number]>>;
    record: { width: number; height: number };
    /** The names' size and the controls they stay clear of, in drawing pixels. */
    mapView: { labelSize: number; obstacles: readonly LabelRect[] };
}

function sameView(a: WindowLayout['mapView'], b: WindowLayout['mapView']): boolean {
    return a.labelSize === b.labelSize &&
        a.obstacles.length === b.obstacles.length &&
        a.obstacles.every((rect, index) => {
            const other = b.obstacles[index];
            return rect.left === other.left && rect.top === other.top && rect.right === other.right && rect.bottom === other.bottom;
        });
}

/**
 * The window's design pixel, as workspace.css sets it: the frame's width
 * over 1440 with three panes, 900 with two and 400 with one.
 * @param frameWidth
 */
function designPixel(frameWidth: number): number {
    const design = frameWidth < 600 ? 400 : frameWidth < 980 ? 900 : 1440;
    return frameWidth / design;
}

function relative(element: Element | null | undefined, box: DOMRect): Rect | null {
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return { left: rect.left - box.left, top: rect.top - box.top, width: rect.width, height: rect.height };
}

function measureWindow(root: HTMLElement, windowEl: HTMLElement, record: HTMLElement | null): WindowLayout | null {
    const box = windowEl.getBoundingClientRect();
    const drawing = root.querySelector('.wsMapDrawing');
    const draw = relative(drawing, box);
    const mapBody = relative(drawing?.parentElement, box);
    if (!draw || !mapBody) return null;
    const anchors: WindowLayout['anchors'] = {};
    const input = relative(root.querySelector('.wsInputText'), box);
    if (input) anchors.input = [input.left + input.width * 0.45, input.top + input.height * 0.45];
    root.querySelectorAll('.wsAnswerLive .wsCite').forEach((chip, index) => {
        const rect = relative(chip, box);
        if (rect && index < 2) anchors[index === 0 ? 'cite1' : 'cite2'] = [rect.left + rect.width * 0.55, rect.top + rect.height * 0.6];
    });
    const unit = designPixel(root.querySelector<HTMLElement>('.wsFrame')?.clientWidth ?? box.width);
    const gap = 4 * unit;
    const obstacles: LabelRect[] = [];
    for (const selector of MAP_CONTROLS) {
        const rect = relative(root.querySelector(selector), box);
        if (!rect || rect.width === 0 || rect.height === 0) continue;
        const left = rect.left - draw.left - gap;
        const top = rect.top - draw.top - gap;
        const right = left + rect.width + gap * 2;
        const bottom = top + rect.height + gap * 2;
        // Only what overlaps the drawing matters.
        if (right <= 0 || bottom <= 0 || left >= draw.width || top >= draw.height) continue;
        obstacles.push({ left: Math.round(left), top: Math.round(top), right: Math.round(right), bottom: Math.round(bottom) });
    }
    return {
        box: { left: 0, top: 0, width: box.width, height: box.height },
        draw,
        mapBody,
        anchors,
        record: { width: record?.offsetWidth ?? 210, height: record?.offsetHeight ?? 60 },
        mapView: { labelSize: Math.round(LABEL_DESIGN_PX * unit * 10) / 10, obstacles },
    };
}

function bagColorFor(cloud: PointCloud | null, index: number): string {
    return cloud && index >= 0 ? cloud.clusters[index].color : '#2f6fde';
}
