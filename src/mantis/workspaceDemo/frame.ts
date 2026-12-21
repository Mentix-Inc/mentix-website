import { type Beat, beatStart, easeInOut, easeOut, reached, spanProgress, timelineLength } from '../visuals/timeline';
import type { AnswerPart, WorkspaceScript } from './scripts';

/**
 * The workspace demo's choreography: one investigation as a loop of beats,
 * and what the window shows at any moment of it. Pure, so the server poster,
 * the player and the tests all read the same frames.
 *
 * The loop: the map's points fly in and settle into clusters, names resolve,
 * a researcher types a question, the agent reads the Space, searches the map
 * (matching clusters light), runs a command, outlines the cluster with a
 * lasso and saves it as a bag, compares the groups, and streams an answer
 * whose citation chips light the exact records behind it.
 */

export type BeatId =
    | 'reset' |
    'arrive' |
    'labels' |
    'type' |
    'send' |
    'opening' |
    'context' |
    'search' |
    'command' |
    'finding' |
    'lasso' |
    'select' |
    'compare' |
    'answer' |
    'cite' |
    'hold';

export const WORKSPACE_BEATS: readonly Beat<BeatId>[] = [
    { id: 'reset', ms: 700 },
    { id: 'arrive', ms: 1700 },
    { id: 'labels', ms: 900 },
    { id: 'type', ms: 1900 },
    { id: 'send', ms: 500 },
    { id: 'opening', ms: 1100 },
    { id: 'context', ms: 900 },
    { id: 'search', ms: 1700 },
    { id: 'command', ms: 1900 },
    { id: 'finding', ms: 1100 },
    { id: 'lasso', ms: 1700 },
    { id: 'select', ms: 900 },
    { id: 'compare', ms: 1000 },
    { id: 'answer', ms: 3000 },
    { id: 'cite', ms: 2600 },
    { id: 'hold', ms: 2500 },
];

export const WORKSPACE_LOOP_MS = timelineLength(WORKSPACE_BEATS);

/** The finished investigation: the poster, and what reduced motion shows. */
export const WORKSPACE_POSTER_MS = WORKSPACE_LOOP_MS - 1;

/** Where a cursor is headed, by anchor name; the player resolves anchors to positions. */
export interface CursorMove {
    from: CursorAnchor;
    to: CursorAnchor;
    /** Progress of the move, eased, 0 to 1. */
    progress: number;
    /** A click ripple, 0 (none) to 1. */
    click: number;
    visible: boolean;
}

export type CursorAnchor = 'rest' | 'input' | 'cite1' | 'cite2';

export interface StepState {
    shown: boolean;
    running: boolean;
    resulted: boolean;
}

export interface WorkspaceFrame {
    /** Points arriving, 0 to 1. */
    arrive: number;
    /** Cluster names resolving, 0 to 1. */
    labels: number;
    /** Text in the input. */
    typed: string;
    asked: boolean;
    working: boolean;
    opening: boolean;
    tools: [StepState, StepState, StepState];
    finding: boolean;
    select: StepState;
    compare: StepState;
    /** Answer characters revealed. */
    answerChars: number;
    answerShown: boolean;
    /** The answer is complete: copy and rating actions show. */
    done: boolean;
    /** The map's search bar. */
    search: string;
    searchMode: 'keyword' | 'semantic';
    /** What the map focuses: the search's clusters, the lassoed cluster, or nothing. */
    focus: 'search' | 'lasso' | null;
    dim: number;
    lasso: number;
    zoom: number;
    bagShown: boolean;
    bagCount: number;
    /** The citation whose records are lit, or 0. */
    cite: number;
    litStrength: number;
    /** The record card for the lit citation. */
    recordShown: boolean;
    status: { shown: boolean; time: string };
    /** Fill of the input's context ring, 0 to 1. */
    ring: number;
    user: CursorMove;
    /** The agent's cursor, tracing the lasso: progress along the outline, 0 to 1. */
    agent: { visible: boolean; along: number };
    /** Opacity of the feed (it fades out as the loop restarts). */
    feedOpacity: number;
    /** Which pane a phone-width window shows. */
    phonePane: 'composer' | 'map';
}

/**
 * Characters of answer text.
 * @param answer
 */
export function answerLength(answer: readonly AnswerPart[]): number {
    return answer.reduce((sum, part) => sum + ('text' in part ? part.text.length : 0), 0);
}

function step(t: number, id: BeatId, doneAt = 0.75): StepState {
    const shown = reached(WORKSPACE_BEATS, t, id);
    const progress = spanProgress(WORKSPACE_BEATS, t, id);
    const finished = progress >= doneAt;
    return { shown, running: shown && !finished, resulted: shown && finished };
}

/**
 * The window at time `t` of the loop.
 *
 * @param script - The investigation.
 * @param time - Milliseconds into the loop; times past its end wrap.
 * @returns What every part of the window shows.
 */
export function workspaceFrame(script: WorkspaceScript, time: number): WorkspaceFrame {
    const t = ((time % WORKSPACE_LOOP_MS) + WORKSPACE_LOOP_MS) % WORKSPACE_LOOP_MS;
    const at = (id: BeatId) => reached(WORKSPACE_BEATS, t, id);
    const span = (from: BeatId, to?: BeatId) => spanProgress(WORKSPACE_BEATS, t, from, to);

    const reset = span('reset');
    const restarting = !at('arrive');
    const typing = span('type');
    const typedChars = Math.round(script.question.length * Math.min(1, Math.max(0, (typing - 0.3) / 0.65)));
    const asked = at('send') && !restarting;
    const answerTotal = answerLength(script.answer);
    const answerChars = at('cite') ? answerTotal : Math.round(answerTotal * easeOut(span('answer')) * 0.98 + (span('answer') >= 1 ? answerTotal * 0.02 : 0));

    const searchProgress = span('search');
    const searchTyped = at('search') ? script.search.slice(0, Math.round(script.search.length * Math.min(1, searchProgress / 0.45))) : '';
    const searching = at('search') && !at('lasso');
    const lassoing = at('lasso');

    const commandProgress = span('command');
    const runningCommand = at('command') && commandProgress < 0.85;

    const cite = span('cite');
    const citeNumber = at('cite') ? (cite < 0.62 ? 1 : 2) : 0;

    // The researcher's cursor: to the input to type, back to rest, then to
    // the first and second citations.
    let user: CursorMove;
    if (at('cite')) {
        user = cite < 0.62
            ? { from: 'rest', to: 'cite1', progress: easeInOut(cite / 0.3), click: clickAt(cite, 0.33), visible: true }
            : { from: 'cite1', to: 'cite2', progress: easeInOut((cite - 0.62) / 0.2), click: clickAt(cite, 0.85), visible: true };
    } else if (at('opening')) {
        user = { from: 'input', to: 'rest', progress: easeInOut(span('opening')), click: 0, visible: true };
    } else if (at('type')) {
        user = { from: 'rest', to: 'input', progress: easeInOut(typing / 0.3), click: clickAt(typing, 0.32), visible: true };
    } else {
        user = { from: 'rest', to: 'rest', progress: 1, click: 0, visible: at('labels') };
    }
    if (at('hold')) user = { from: 'cite2', to: 'cite2', progress: 1, click: 0, visible: true };

    const phonePane: 'composer' | 'map' =
        (at('search') && !at('command')) || (at('lasso') && !at('compare')) || !at('type') ? 'map' : 'composer';

    return {
        // As the loop restarts the points scatter out, then fly back in.
        arrive: restarting ? 1 - easeInOut(reset) : easeOut(span('arrive')),
        labels: restarting ? 0 : span('labels'),
        typed: at('type') && !at('send') ? script.question.slice(0, typedChars) : '',
        asked,
        working: at('send') && !at('cite') && !restarting,
        opening: at('opening'),
        tools: [step(t, 'context'), { ...step(t, 'search'), running: at('search') && searchProgress < 0.8, resulted: searchProgress >= 0.8 }, { shown: at('command'), running: runningCommand, resulted: at('command') && !runningCommand }],
        finding: at('finding'),
        select: step(t, 'select', 0.5),
        compare: step(t, 'compare', 0.7),
        answerChars: at('answer') ? answerChars : 0,
        answerShown: at('answer'),
        done: at('cite'),
        search: searchTyped,
        searchMode: at('search') ? 'semantic' : 'keyword',
        focus: lassoing ? 'lasso' : searching && searchProgress > 0.45 ? 'search' : null,
        dim: lassoing ? 0.55 + 0.3 * easeInOut(span('lasso')) : searching ? 0.6 * easeInOut(Math.max(0, (searchProgress - 0.45) / 0.3)) : 0,
        lasso: lassoing ? easeInOut(Math.min(1, span('lasso') / 0.85)) : 0,
        zoom: lassoing ? easeInOut(Math.min(1, span('lasso', 'select') * 1.6)) : 0,
        bagShown: at('select') && span('select') >= 0.35,
        bagCount: at('select') ? Math.round(script.bag.count * easeOut(Math.min(1, Math.max(0, (span('select') - 0.35) / 0.5)))) : 0,
        cite: citeNumber,
        litStrength: at('cite') ? Math.min(1, Math.max(0, (cite - (citeNumber === 1 ? 0.3 : 0.82)) / 0.1)) : 0,
        recordShown: at('cite') && (citeNumber === 1 ? cite > 0.36 : cite > 0.86),
        status: { shown: at('context') && !at('answer'), time: elapsed(t - workspaceBeatStart('context')) },
        ring: Math.min(1, 0.18 + 0.6 * span('send', 'answer')),
        user,
        agent: { visible: lassoing && !at('select'), along: Math.min(1, span('lasso') / 0.85) },
        feedOpacity: restarting ? 1 - easeInOut(reset) : 1,
        phonePane,
    };
}

/**
 * Elapsed time as the status chip shows it, m:ss.
 * @param ms
 */
function elapsed(ms: number): string {
    const seconds = Math.max(0, Math.floor(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function clickAt(progress: number, at: number): number {
    const distance = progress - at;
    return distance >= 0 && distance < 0.12 ? 1 - distance / 0.12 : 0;
}

/**
 * Start time of a beat, for tests and players.
 * @param id
 */
export function workspaceBeatStart(id: BeatId): number {
    return beatStart(WORKSPACE_BEATS, id);
}

const CAPTIONS: Record<BeatId, string> = {
    reset: 'Every record placed by meaning, every cluster named',
    arrive: 'Every record placed by meaning, every cluster named',
    labels: 'Every record placed by meaning, every cluster named',
    type: 'Ask in plain language',
    send: 'Ask in plain language',
    opening: 'Mantis reads the Space',
    context: 'Mantis reads the Space',
    search: 'It searches the map by meaning',
    command: 'It runs the analysis in its own environment',
    finding: 'It outlines the cluster and saves it as a bag',
    lasso: 'It outlines the cluster and saves it as a bag',
    select: 'It outlines the cluster and saves it as a bag',
    compare: 'It compares the groups and answers',
    answer: 'It compares the groups and answers',
    cite: 'Every citation lights the exact records behind it',
    hold: 'Every citation lights the exact records behind it',
};

/**
 * A short line narrating the current beat, shown under the window.
 *
 * @param id - The beat.
 * @returns The caption.
 */
export function captionFor(id: BeatId): string {
    return CAPTIONS[id];
}
