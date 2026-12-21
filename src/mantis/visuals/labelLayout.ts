/**
 * Cluster names on a map, placed the way the Mantis map places them.
 *
 * One layout for every map on the public site: the canvas players, the
 * server-rendered SVG posters and the featured Space cards. It follows the
 * product's label layer (`src/app/components/map/experimental/pointmap/render/labels.ts`):
 * labels are ranked by their cluster's size, each tries its cluster's centre
 * first and then a ladder of nearby offsets, and a label that fits nowhere
 * is left out rather than drawn over another one. The largest clusters are
 * set one step larger and bolder. A viewport gets a label budget by area,
 * so a small plate shows a few names, not a wall of them.
 *
 * On top of the product's rules: names keep whole words (a long name wraps
 * onto a second line instead of being cut short), the map's own controls
 * can be passed as obstacles so no name hides under them, and a name pushed
 * clear of its cluster's centre gets a short leader back to it.
 *
 * Widths come from the face's own advance widths (Hanken Grotesk, the
 * site's sans), so the server poster and the canvas that replaces it agree
 * on every box, before or after the web font has loaded.
 */

/** Characters with a measured advance: printable ASCII, then a few the data uses. */
const MEASURED = `${Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)).join('')}·–—×’‘“”…é`;

/* Advance widths in thousandths of an em, read from public/marketing/fonts/HankenGrotesk-latin.woff2
   at each weight (fontTools instancer; hmtx), in the order of MEASURED. */
const ADVANCE_600 = [
    260, 248, 357, 696, 560, 739, 696, 186, 259, 259, 399, 560, 240, 327, 240, 420, 560, 560, 560, 560, 560, 560, 560, 560,
    560, 560, 240, 240, 560, 560, 560, 515, 874, 661, 608, 708, 676, 580, 560, 734, 688, 258, 554, 653, 501, 851, 685, 748,
    559, 782, 607, 572, 585, 657, 666, 972, 660, 617, 598, 286, 460, 286, 602, 463, 306, 544, 579, 521, 579, 541, 344, 520,
    559, 239, 239, 550, 273, 838, 559, 574, 579, 579, 420, 471, 360, 559, 530, 752, 534, 530, 471, 268, 267, 268, 560, 316,
    422, 1058, 560, 268, 267, 453, 455, 684, 541,
];
const ADVANCE_650 = [
    260, 250, 362, 695, 560, 737, 698, 190, 268, 268, 399, 560, 240, 327, 240, 420, 560, 560, 560, 560, 560, 560, 560, 560,
    560, 560, 240, 240, 560, 560, 560, 515, 874, 668, 610, 709, 675, 579, 559, 735, 691, 261, 555, 658, 503, 854, 687, 748,
    561, 784, 610, 574, 585, 657, 669, 976, 665, 621, 602, 293, 464, 293, 615, 478, 309, 545, 577, 522, 577, 541, 346, 521,
    562, 242, 242, 555, 276, 841, 562, 573, 577, 577, 423, 472, 364, 562, 533, 754, 538, 533, 471, 276, 269, 276, 560, 312,
    425, 1058, 560, 269, 269, 458, 459, 688, 541,
];
const INDEX = new Map([...MEASURED].map((character, index) => [character, index]));
/** The `size-adjust` the site's `@font-face` applies to Hanken Grotesk. */
const SIZE_ADJUST = 1.010043;
/** Advance for a character outside the table: the face's figure width. */
const FALLBACK_ADVANCE = 560;

/** The canvas font stack for map labels; the site's sans with its metric-matched fallback. */
export const LABEL_FONT_FAMILY = '"Hanken Grotesk", "Hanken Grotesk Fallback", ui-sans-serif, system-ui, sans-serif';

export type LabelWeight = 600 | 650;

/**
 * Width of a label's text, from the face's advance widths.
 *
 * @param text - The label.
 * @param size - Font size, in the units the width comes back in.
 * @param weight - 600 for most names, 650 for the largest clusters'.
 * @returns The advance of the whole string.
 */
export function labelTextWidth(text: string, size: number, weight: LabelWeight = 600): number {
    const table = weight === 650 ? ADVANCE_650 : ADVANCE_600;
    let total = 0;
    for (const character of text) {
        const index = INDEX.get(character);
        total += index === undefined ? FALLBACK_ADVANCE : table[index];
    }
    return (total / 1000) * size * SIZE_ADJUST;
}

/** A rectangle in the drawing's own units (CSS pixels on a canvas, user units in an SVG). */
export interface LabelRect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface LabelCandidate {
    /** Stable identity, for keeping a label where it was between frames. */
    id: string;
    text: string;
    /** The cluster's centre, in drawing units. */
    x: number;
    y: number;
    /** Ranking: the cluster's size. Larger is placed first. */
    priority: number;
}

export interface PlacedLabel {
    id: string;
    text: string;
    /** The name as set, one entry per line, whole words only. */
    lines: string[];
    /** Centre of the text block. */
    x: number;
    y: number;
    /** Distance between line centres. */
    lineHeight: number;
    size: number;
    weight: LabelWeight;
    /** Width of the widest line. */
    textWidth: number;
    /** The cluster's centre the label belongs to. */
    anchorX: number;
    anchorY: number;
    /** The label was placed well clear of its anchor and draws a leader back to it. */
    leader: boolean;
    /** The space the label claims, padding included. */
    box: LabelRect;
    /** Offset from the anchor, for keeping the placement on the next layout. */
    dx: number;
    dy: number;
}

export interface LabelLayoutOptions {
    /** The drawing's extent; labels stay inside it. */
    width: number;
    height: number;
    /** Base font size, in drawing units. */
    size: number;
    /** Areas no label may cover: the map's own controls drawn over it. */
    obstacles?: readonly LabelRect[];
    /** Most labels to show. Defaults to the product's budget by area. */
    budget?: number;
    /** Widest a line may run before the name wraps. Defaults to the product's 190 px at 14 px. */
    maxWidth?: number;
    /** Most lines a name may take. Defaults to 2. */
    maxLines?: number;
    /** Placements from the previous layout, tried first so labels do not hop between frames. */
    previous?: ReadonlyMap<string, readonly [number, number]>;
    /** Allow far placements with a leader line. Defaults to true. */
    leaders?: boolean;
}

/* The product's label metrics at its 14 px default, scaled to the size in use. */
const PRODUCT_SIZE = 14;
const PRODUCT_MAX_WIDTH = 190;
const PRODUCT_COMPACT_MAX_WIDTH = 145;
const PAD_X = 8;
const PAD_Y = 6;
const LINE_HEIGHT = 1.15;
const AREA_PER_LABEL = 26_000;
const MIN_BUDGET = 4;
const MAJOR_SHARE = 0.45;
/** Slack on the drawing's edge for a box slid exactly against it. */
const EPSILON = 1e-6;
/** The product's offset ladder (labels.ts LABEL_OFFSETS), in pixels at 14 px. */
const NEAR_OFFSETS: readonly (readonly [number, number])[] = [
    [0, 0], [0, -18], [0, 18], [22, 0], [-22, 0],
    [20, -14], [-20, -14], [20, 14], [-20, 14],
    [0, -28], [0, 28], [34, 0], [-34, 0],
];
/** Farther placements, each drawn with a leader back to the cluster. */
const FAR_OFFSETS: readonly (readonly [number, number])[] = [
    [0, -44], [0, 44], [58, -24], [-58, -24], [58, 24], [-58, 24], [0, -60], [0, 60],
];

/**
 * Labels a drawing has room for: the product's area budget, scaled to the font size in use.
 *
 * @param width - Drawing width.
 * @param height - Drawing height.
 * @param size - Base font size, in the same units.
 * @returns The most labels to show at once.
 */
export function labelBudget(width: number, height: number, size: number = PRODUCT_SIZE): number {
    const scale = (size / PRODUCT_SIZE) ** 2;
    return Math.max(MIN_BUDGET, Math.floor((width * height) / (AREA_PER_LABEL * scale)));
}

/**
 * Break a name into lines of whole words no wider than `maxWidth`.
 *
 * Breaks at spaces, and after a hyphen or a slash when a word is wider than
 * the line on its own. A single word wider than the line keeps its own line.
 *
 * @param text - The name.
 * @param size - Font size.
 * @param weight - Font weight.
 * @param maxWidth - Widest line.
 * @returns The lines and the widest line's width.
 */
export function wrapLabel(text: string, size: number, weight: LabelWeight, maxWidth: number): { lines: string[]; width: number } {
    // Each piece, and whether it joins the previous one without a space (the
    // second half of a word broken after its hyphen or slash).
    const pieces = text.trim().split(/\s+/).filter(Boolean).flatMap((word) => {
        if (labelTextWidth(word, size, weight) <= maxWidth) return [{ text: word, glued: false }];
        return word.split(/(?<=[-/])/).map((part, index) => ({ text: part, glued: index > 0 }));
    });
    const lines: string[] = [];
    let line = '';
    for (const piece of pieces) {
        const joined = line ? `${line}${piece.glued ? '' : ' '}${piece.text}` : piece.text;
        if (line && labelTextWidth(joined, size, weight) > maxWidth) {
            lines.push(line);
            line = piece.text;
        } else {
            line = joined;
        }
    }
    if (line) lines.push(line);
    return { lines, width: Math.max(0, ...lines.map((entry) => labelTextWidth(entry, size, weight))) };
}

function intersects(a: LabelRect, b: LabelRect): boolean {
    return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

/**
 * Whether a segment passes through a rectangle (Liang-Barsky clipping).
 * @param x1
 * @param y1
 * @param x2
 * @param y2
 * @param rect
 */
function segmentCrosses(x1: number, y1: number, x2: number, y2: number, rect: LabelRect): boolean {
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const edges: [number, number][] = [[-dx, x1 - rect.left], [dx, rect.right - x1], [-dy, y1 - rect.top], [dy, rect.bottom - y1]];
    for (const [p, q] of edges) {
        if (p === 0) {
            if (q < 0) return false;
        } else {
            const t = q / p;
            if (p < 0) t0 = Math.max(t0, t);
            else t1 = Math.min(t1, t);
            if (t0 > t1) return false;
        }
    }
    return true;
}

interface Tier {
    size: number;
    weight: LabelWeight;
    lines: string[];
    width: number;
}

const tierCache = new Map<string, Tier[]>();

function tiers(text: string, size: number, major: boolean, maxWidth: number, maxLines: number): Tier[] {
    const key = `${text}|${size}|${major ? 1 : 0}|${maxWidth}|${maxLines}`;
    const cached = tierCache.get(key);
    if (cached) return cached;
    const out = setTiers(text, size, major, maxWidth, maxLines);
    // Players re-run the layout every frame at a handful of sizes; a small
    // cache keeps that to a lookup.
    if (tierCache.size > 2_000) tierCache.clear();
    tierCache.set(key, out);
    return out;
}

function setTiers(text: string, size: number, major: boolean, maxWidth: number, maxLines: number): Tier[] {
    const scale = size / PRODUCT_SIZE;
    const out: Tier[] = [];
    const weight: LabelWeight = major ? 650 : 600;
    const base = { size: major ? size + scale : size, weight };
    const set = wrapLabel(text, base.size, base.weight, maxWidth);
    if (set.lines.length <= maxLines) out.push({ ...base, ...set });
    // The product's compact tier: two pixels smaller and narrower, for tight spots.
    const compactSize = size - 2 * scale;
    const compact = wrapLabel(text, compactSize, 600, maxWidth * (PRODUCT_COMPACT_MAX_WIDTH / PRODUCT_MAX_WIDTH));
    if (compact.lines.length <= maxLines) out.push({ size: compactSize, weight: 600, ...compact });
    else if (out.length === 0) {
        const wide = wrapLabel(text, compactSize, 600, maxWidth);
        if (wide.lines.length <= maxLines) out.push({ size: compactSize, weight: 600, ...wide });
    }
    return out;
}

/**
 * Place cluster names on a map without collisions.
 *
 * @param candidates - One per cluster name, in any order.
 * @param options - The drawing's extent, the font size, obstacles and limits.
 * @returns The labels that fit, largest cluster first.
 */
export function layoutLabels(candidates: readonly LabelCandidate[], options: LabelLayoutOptions): PlacedLabel[] {
    const { width, height, size } = options;
    if (width <= 0 || height <= 0 || size <= 0 || candidates.length === 0) return [];
    const scale = size / PRODUCT_SIZE;
    const budget = Math.max(0, Math.floor(options.budget ?? labelBudget(width, height, size)));
    const maxWidth = options.maxWidth ?? PRODUCT_MAX_WIDTH * scale;
    const maxLines = Math.max(1, options.maxLines ?? 2);
    const padX = PAD_X * scale;
    const padY = PAD_Y * scale;
    const far = options.leaders === false ? [] : FAR_OFFSETS;
    const taken: LabelRect[] = [...(options.obstacles ?? [])];
    const ranked = candidates.filter((candidate) => candidate.text.trim().length > 0).sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const largest = ranked[0]?.priority ?? 0;
    const placed: PlacedLabel[] = [];

    for (const candidate of ranked) {
        if (placed.length >= budget) break;
        const major = largest > 0 && candidate.priority >= largest * MAJOR_SHARE;
        const previous = options.previous?.get(candidate.id);
        let found: PlacedLabel | null = null;
        for (const tier of tiers(candidate.text, size, major, maxWidth, maxLines)) {
            const lineHeight = tier.size * LINE_HEIGHT;
            const halfW = tier.width / 2 + padX;
            const halfH = (tier.lines.length * lineHeight) / 2 + padY;
            // The ladder, then the centre slid just inside the drawing, for a
            // cluster at the edge whose name would otherwise overhang it.
            const slid: readonly [number, number] = [
                (Math.min(width - halfW, Math.max(halfW, candidate.x)) - candidate.x) / scale,
                (Math.min(height - halfH, Math.max(halfH, candidate.y)) - candidate.y) / scale,
            ];
            const ladder = [...(previous ? [previous] : []), ...NEAR_OFFSETS, slid, ...far];
            for (const [ox, oy] of ladder) {
                const dx = ox * scale;
                const dy = oy * scale;
                const x = candidate.x + dx;
                const y = candidate.y + dy;
                const box = { left: x - halfW, right: x + halfW, top: y - halfH, bottom: y + halfH };
                if (box.left < -EPSILON || box.top < -EPSILON || box.right > width + EPSILON || box.bottom > height + EPSILON) continue;
                if (taken.some((rect) => intersects(box, rect))) continue;
                // A leader only when the name sits well clear of its cluster: a
                // near placement still reads as its cluster's name, and a stub
                // of a line would read as noise.
                const near = NEAR_OFFSETS.some(([nx, ny]) => nx === ox && ny === oy) ||
                    (Math.abs(dx) <= halfW && Math.abs(dy) <= halfH);
                const leader = !near;
                if (leader) {
                    // The leader may not run through another name or a control.
                    const end = leaderEnd({ x, y, lines: tier.lines, lineHeight, textWidth: tier.width, anchorX: candidate.x, anchorY: candidate.y });
                    if (taken.some((rect) => segmentCrosses(candidate.x, candidate.y, end[0], end[1], rect))) continue;
                }
                found = {
                    id: candidate.id,
                    text: candidate.text,
                    lines: tier.lines,
                    x,
                    y,
                    lineHeight,
                    size: tier.size,
                    weight: tier.weight,
                    textWidth: tier.width,
                    anchorX: candidate.x,
                    anchorY: candidate.y,
                    leader,
                    box,
                    dx: ox,
                    dy: oy,
                };
                break;
            }
            if (found) break;
        }
        if (!found) continue;
        taken.push(found.box);
        placed.push(found);
    }
    return placed;
}

/**
 * Where a leader meets its label: the point on the text block's edge
 * nearest the anchor, so the line ends at the type.
 *
 * @param label - A placed label with a leader.
 * @returns The leader's end at the label.
 */
export function leaderEnd(label: Pick<PlacedLabel, 'x' | 'y' | 'lines' | 'lineHeight' | 'textWidth' | 'anchorX' | 'anchorY'>): [number, number] {
    const halfH = (label.lines.length * label.lineHeight) / 2;
    const halfW = label.textWidth / 2;
    const x = Math.min(label.x + halfW, Math.max(label.x - halfW, label.anchorX));
    const y = Math.min(label.y + halfH, Math.max(label.y - halfH, label.anchorY));
    return [x, y];
}

/** Ink and halo for names over a light or a dark map: the product's own label colours. */
export const MAP_LABEL_INK = {
    light: { ink: '#111827', halo: 'rgba(255, 255, 255, 0.92)', leader: 'rgba(17, 24, 39, 0.5)' },
    dark: { ink: '#ffffff', halo: 'rgba(0, 0, 0, 0.88)', leader: 'rgba(255, 255, 255, 0.55)' },
} as const;

export type MapLabelScheme = keyof typeof MAP_LABEL_INK;

/**
 * Draw placed labels on a 2D canvas: a thin halo under the type (the
 * product sets its names over a one-pixel ring of the ground colour), then
 * the ink, and a short leader where a name sits clear of its cluster.
 *
 * @param context - A context already scaled to CSS pixels.
 * @param labels - From {@link layoutLabels}.
 * @param options - Colours, and an opacity per label (for names resolving one by one).
 * @param options.scheme - Light or dark map.
 * @param options.ratio - Device pixel ratio (shadows are not scaled by the transform).
 * @param options.alpha - Opacity for a label, 0 to 1.
 * @param options.rise - Vertical offset for a label while it resolves.
 */
export function drawCanvasLabels(
    context: CanvasRenderingContext2D,
    labels: readonly PlacedLabel[],
    options: { scheme?: MapLabelScheme; ratio?: number; alpha?: (label: PlacedLabel, index: number) => number; rise?: (label: PlacedLabel, index: number) => number } = {},
): void {
    if (labels.length === 0) return;
    const colours = MAP_LABEL_INK[options.scheme ?? 'light'];
    const ratio = options.ratio ?? 1;
    context.save();
    // Linear glyph advances: the type sets at the face's own spacing at any
    // size, instead of on whole pixels (which opens gaps inside words).
    const styled = context as CanvasRenderingContext2D & { textRendering?: string; fontKerning?: string };
    if ('textRendering' in styled) styled.textRendering = 'geometricPrecision';
    if ('fontKerning' in styled) styled.fontKerning = 'normal';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.lineJoin = 'round';
    labels.forEach((label, index) => {
        const alpha = options.alpha ? options.alpha(label, index) : 1;
        if (alpha <= 0) return;
        const rise = options.rise ? options.rise(label, index) : 0;
        context.globalAlpha = alpha;
        if (label.leader) {
            const [ex, ey] = leaderEnd(label);
            context.strokeStyle = colours.leader;
            context.lineWidth = 1;
            context.beginPath();
            context.moveTo(label.anchorX, label.anchorY);
            context.lineTo(ex, ey + rise);
            context.stroke();
            context.fillStyle = colours.leader;
            context.beginPath();
            context.arc(label.anchorX, label.anchorY, 1.6, 0, Math.PI * 2);
            context.fill();
        }
        context.font = `${label.weight} ${label.size}px ${LABEL_FONT_FAMILY}`;
        const top = label.y + rise - ((label.lines.length - 1) * label.lineHeight) / 2;
        context.strokeStyle = colours.halo;
        context.lineWidth = Math.max(2, label.size * 0.2);
        context.shadowColor = colours.halo;
        context.shadowBlur = 2.5 * ratio;
        label.lines.forEach((line, row) => context.strokeText(line, label.x, top + row * label.lineHeight));
        context.shadowBlur = 0;
        context.shadowColor = 'transparent';
        context.fillStyle = colours.ink;
        label.lines.forEach((line, row) => context.fillText(line, label.x, top + row * label.lineHeight));
    });
    context.restore();
}
