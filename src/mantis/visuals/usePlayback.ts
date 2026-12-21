'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

/**
 * Whether motion is allowed: false under `prefers-reduced-motion: reduce`,
 * and false on the server and the first client render, so the first paint
 * always matches the static poster.
 *
 * @returns True when the visitor allows motion.
 */
export function useMotionAllowed(): boolean {
    const [allowed, setAllowed] = useState(false);
    useEffect(() => {
        const query = window.matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setAllowed(!query.matches);
        update();
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return allowed;
}

/**
 * Whether an element is on screen and its tab is visible.
 *
 * @param ref - The element to watch.
 * @param threshold - Share of the element that must be in view.
 * @returns True while the element can be seen.
 */
export function useOnScreen(ref: RefObject<Element | null>, threshold = 0.15): boolean {
    const [inView, setInView] = useState(false);
    const [pageVisible, setPageVisible] = useState(true);
    useEffect(() => {
        const element = ref.current;
        if (!element) return undefined;
        const observer = typeof IntersectionObserver === 'undefined'
            ? null
            : new IntersectionObserver((entries) => setInView(entries.some((entry) => entry.isIntersecting)), { threshold });
        if (observer) observer.observe(element);
        else setInView(true);
        const onVisibility = () => setPageVisible(document.visibilityState !== 'hidden');
        onVisibility();
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            observer?.disconnect();
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [ref, threshold]);
    return inView && pageVisible;
}

export interface PlaybackOptions {
    /** Advance time. When false the clock holds where it is. */
    playing: boolean;
    /** Loop length in milliseconds; time wraps to 0 past it. */
    length: number;
    /** Where the clock starts, in milliseconds. */
    start?: number;
    /** Frames per second at which the returned time updates. Defaults to 30. */
    fps?: number;
}

/**
 * A looping clock for a coded demo: milliseconds into the loop, advanced on
 * animation frames while `playing`, and held (not reset) while paused, so a
 * demo resumes where it stopped when it comes back on screen.
 *
 * Updates are throttled to `fps` so a scene re-renders at a steady, modest
 * rate; canvases that need every frame can read `clock.current` instead.
 *
 * @param options - Playback options.
 * @param options.playing
 * @param options.length
 * @param options.start
 * @param options.fps
 * @returns The current time and a ref that always holds the latest value.
 */
export function usePlayback({ playing, length, start = 0, fps = 30 }: PlaybackOptions): { t: number; clock: RefObject<number> } {
    const [t, setT] = useState(start);
    const clock = useRef(start);
    useEffect(() => {
        if (!playing || length <= 0) return undefined;
        let frame = 0;
        let last = performance.now();
        let lastEmit = 0;
        const interval = 1000 / fps;
        const tick = (now: number) => {
            // Clamp long gaps (a background tab, a debugger) to one frame.
            const delta = Math.min(100, now - last);
            last = now;
            clock.current = (clock.current + delta) % length;
            if (now - lastEmit >= interval) {
                lastEmit = now;
                setT(clock.current);
            }
            frame = window.requestAnimationFrame(tick);
        };
        frame = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(frame);
    }, [playing, length, fps]);
    return { t, clock };
}

/**
 * Runs `callback` once the browser is idle (or after `fallbackMs` where idle
 * callbacks are unavailable), once `ready` turns true.
 *
 * @param ready - Start waiting once true.
 * @param callback - What to run.
 * @param fallbackMs - Delay when `requestIdleCallback` is missing.
 */
export function useWhenIdle(ready: boolean, callback: () => void, fallbackMs = 300): void {
    const saved = useRef(callback);
    saved.current = callback;
    useEffect(() => {
        if (!ready) return undefined;
        if (typeof window.requestIdleCallback === 'function' && typeof window.cancelIdleCallback === 'function') {
            const handle = window.requestIdleCallback(() => saved.current(), { timeout: 2500 });
            return () => window.cancelIdleCallback(handle);
        }
        const handle = window.setTimeout(() => saved.current(), fallbackMs);
        return () => window.clearTimeout(handle);
    }, [ready, fallbackMs]);
}
