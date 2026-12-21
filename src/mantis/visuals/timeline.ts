/**
 * Choreography for coded product demos: a loop described as named beats, each
 * with a duration, read at any moment as "which beat, and how far through it".
 *
 * Pure functions only, so a scene can be rendered at any time `t` (the server
 * poster, a paused frame, a test) and a player only has to advance `t`.
 */

/** One beat of a loop. */
export interface Beat<Id extends string = string> {
    id: Id;
    /** How long the beat lasts, in milliseconds. */
    ms: number;
}

/** Where a loop is at one moment. */
export interface TimelinePoint<Id extends string = string> {
    /** Index of the current beat. */
    index: number;
    id: Id;
    /** Progress through the current beat, 0 to 1. */
    progress: number;
    /** Milliseconds since the loop started. */
    t: number;
}

/**
 * Total length of a loop.
 *
 * @param beats - The loop's beats.
 * @returns Its length in milliseconds.
 */
export function timelineLength(beats: readonly Beat[]): number {
    return beats.reduce((sum, beat) => sum + beat.ms, 0);
}

/**
 * Start time of a beat.
 *
 * @param beats - The loop's beats.
 * @param id - The beat.
 * @returns Milliseconds from the loop's start, or the loop's length when the beat is absent.
 */
export function beatStart<Id extends string>(beats: readonly Beat<Id>[], id: Id): number {
    let start = 0;
    for (const beat of beats) {
        if (beat.id === id) return start;
        start += beat.ms;
    }
    return start;
}

/**
 * The beat at time `t`, wrapping past the end of the loop.
 *
 * @param beats - The loop's beats.
 * @param t - Milliseconds since the loop started.
 * @returns The current beat and the progress through it.
 */
export function pointAt<Id extends string>(beats: readonly Beat<Id>[], t: number): TimelinePoint<Id> {
    const length = timelineLength(beats);
    const local = length > 0 ? ((t % length) + length) % length : 0;
    let start = 0;
    for (let index = 0; index < beats.length; index += 1) {
        const beat = beats[index];
        if (local < start + beat.ms || index === beats.length - 1) {
            const progress = beat.ms > 0 ? Math.min(1, Math.max(0, (local - start) / beat.ms)) : 1;
            return { index, id: beat.id, progress, t: local };
        }
        start += beat.ms;
    }
    return { index: 0, id: beats[0]?.id, progress: 0, t: local };
}

/**
 * Progress of a span of the loop at time `t`: 0 before it starts, 1 once it
 * has ended, linear in between. Spans are given by beat ids, so retiming a
 * beat moves everything tied to it.
 *
 * @param beats - The loop's beats.
 * @param t - Milliseconds since the loop started (within one loop).
 * @param from - First beat of the span.
 * @param to - Last beat of the span (defaults to `from`).
 * @returns Progress through the span, 0 to 1.
 */
export function spanProgress<Id extends string>(beats: readonly Beat<Id>[], t: number, from: Id, to: Id = from): number {
    const start = beatStart(beats, from);
    const toIndex = beats.findIndex((beat) => beat.id === to);
    const end = beatStart(beats, to) + (toIndex >= 0 ? beats[toIndex].ms : 0);
    if (end <= start) return t >= start ? 1 : 0;
    return Math.min(1, Math.max(0, (t - start) / (end - start)));
}

/**
 * Whether the loop has reached a beat at time `t`.
 *
 * @param beats - The loop's beats.
 * @param t - Milliseconds since the loop started (within one loop).
 * @param id - The beat.
 * @returns True from the beat's start onward.
 */
export function reached<Id extends string>(beats: readonly Beat<Id>[], t: number, id: Id): boolean {
    return t >= beatStart(beats, id);
}

/**
 * Smooth start and end, for moves and fades.
 * @param x
 */
export function easeInOut(x: number): number {
    const v = Math.min(1, Math.max(0, x));
    return v < 0.5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2;
}

/**
 * Fast start, gentle landing, for things arriving.
 * @param x
 */
export function easeOut(x: number): number {
    const v = Math.min(1, Math.max(0, x));
    return 1 - (1 - v) ** 3;
}

/**
 * Linear interpolation between keyframes `[t, value]`, held flat before the
 * first and after the last.
 *
 * @param keys - Keyframes in time order.
 * @param t - Time.
 * @param ease - Easing between keyframes.
 * @returns The interpolated value.
 */
export function keyframes(keys: readonly (readonly [number, number])[], t: number, ease: (x: number) => number = easeInOut): number {
    if (keys.length === 0) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let index = 1; index < keys.length; index += 1) {
        const [t1, v1] = keys[index];
        const [t0, v0] = keys[index - 1];
        if (t <= t1) {
            const span = t1 - t0;
            return span <= 0 ? v1 : v0 + (v1 - v0) * ease((t - t0) / span);
        }
    }
    return keys[keys.length - 1][1];
}
