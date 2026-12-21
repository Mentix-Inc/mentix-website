import type React from 'react';

import { Icon } from './icons';

/**
 * Class list for an item that is laid out from the start and fades in when shown.
 * @param shown
 * @param base
 */
export function reveal(shown: boolean, base: string): string {
    return shown ? `${base} wsReveal isShownWs` : `${base} wsReveal`;
}

export interface ComposerPaneProps {
    /** The agent's name in the header. */
    agent: string;
    /** The agent is working: spinner and "Working" in the header. */
    working: boolean;
    /** Threads open and tasks running, in the header. */
    threads?: number;
    /** The feed: messages, tool rows and answers. */
    children: React.ReactNode;
    /** Moves the feed so its newest shown item rests at the bottom (pixels, a transform). */
    feedOffset?: number;
    feedRef?: React.Ref<HTMLDivElement>;
    /** The status chip above the input. */
    status?: React.ReactNode;
    /** The input card. */
    input: React.ReactNode;
}

/**
 * The Composer panel: tab, header row (history, agent status, threads and
 * tasks, new thread, visibility), a feed over a soft gradient, a status chip
 * and the input card. The feed never reflows the page: every item is laid
 * out at its final size and fades in, and the block moves by transform.
 *
 * @param props - Panel properties.
 * @param props.agent
 * @param props.working
 * @param props.threads
 * @param props.children
 * @param props.feedOffset
 * @param props.feedRef
 * @param props.status
 * @param props.input
 */
export function ComposerPane({ agent, working, threads = 2, children, feedOffset = 0, feedRef, status, input }: ComposerPaneProps) {
    return (
        <section className="wsComposer" aria-hidden="true">
            <div className="wsPaneHead">
                <span className="wsTab isActiveWs"><Icon name="thread" />Composer<Icon name="close" className="wsTabClose" /></span>
                <span className="wsHeadIcons"><Icon name="compass" /><Icon name="more" /></span>
            </div>
            <div className="wsAgentRow">
                <Icon name="history" />
                <span className={working ? 'wsSpinner isSpinningWs' : 'wsSpinner'} />
                <span className="wsAgentName">{agent}</span>
                <span className="wsAgentState">{working ? 'Working' : 'Ready'}</span>
                <span className="wsAgentTools">
                    <span className="wsMini"><Icon name="thread" /></span>
                    <span className="wsMini"><Icon name="flow" />{threads}<span className="wsBadgeDot" /></span>
                    <Icon name="plus" />
                    <Icon name="eye" />
                </span>
            </div>
            <div className="wsFeed">
                <div ref={feedRef} className="wsFeedInner" style={feedOffset ? { transform: `translateY(${feedOffset}px)` } : undefined}>
                    {children}
                </div>
            </div>
            <div className="wsComposerFoot">
                {status}
                {input}
            </div>
        </section>
    );
}

/**
 * The researcher's message.
 * @param root0
 * @param root0.shown
 * @param root0.children
 */
export function UserMessage({ shown, children }: { shown: boolean; children: React.ReactNode }) {
    return <div className={reveal(shown, 'wsUser')}>{children}</div>;
}

/**
 * A white message card from the agent, with copy and rating actions when finished.
 * @param root0
 * @param root0.shown
 * @param root0.children
 * @param root0.actions
 */
export function MessageCard({ shown, children, actions = false }: { shown: boolean; children: React.ReactNode; actions?: boolean }) {
    return (
        <div className={reveal(shown, 'wsCardBlock')}>
            <div className="wsCard">{children}</div>
            {actions ? (
                <div className="wsCardActions"><Icon name="copy" /><Icon name="thumbUp" /><Icon name="thumbDown" /></div>
            ) : null}
        </div>
    );
}

export interface ToolRowProps {
    shown: boolean;
    /** What the step does, for example "Run command". */
    title: string;
    /** Still running: a green "Running" pill instead of the duration. */
    running?: boolean;
    /** Duration once done, for example "1s". */
    duration: string;
    /** The call, in mono: kind, then detail. */
    kind: string;
    detail: string;
    /** A result line under the call, starting with an arrow. */
    result?: string;
    /** The result line has arrived. */
    resulted?: boolean;
}

/**
 * One tool step: title, status, the call in mono, and its result line.
 * @param root0
 * @param root0.shown
 * @param root0.title
 * @param root0.running
 * @param root0.duration
 * @param root0.kind
 * @param root0.detail
 * @param root0.result
 * @param root0.resulted
 */
export function ToolRow({ shown, title, running = false, duration, kind, detail, result, resulted = false }: ToolRowProps) {
    return (
        <div className={reveal(shown, 'wsTool')}>
            <div className="wsToolHead">
                <span className="wsToolTitle">{title}</span>
                <span className={running ? 'wsRunning isOnWs' : 'wsRunning'}>Running</span>
                <span className="wsToolTime">({running ? '0s' : duration})</span>
                <span className="wsToolChevron">›</span>
            </div>
            <div className="wsToolCall"><span>{kind}</span> · {detail}</div>
            {result ? <div className={resulted ? 'wsToolResult isShownWs' : 'wsToolResult'}>→ {result}</div> : null}
        </div>
    );
}

/**
 * The chip above the input while the agent works: what it is running, the elapsed time and the tasks.
 * @param root0
 * @param root0.shown
 * @param root0.label
 * @param root0.detail
 * @param root0.time
 * @param root0.tasks
 */
export function StatusChip({ shown, label, detail, time, tasks = 2 }: { shown: boolean; label: string; detail: string; time: string; tasks?: number }) {
    return (
        <div className={shown ? 'wsStatus isShownWs' : 'wsStatus'}>
            <span className="wsStatusDot" />
            <span className="wsStatusLabel">{label}</span>
            <span className="wsStatusDetail">{detail}</span>
            <span className="wsStatusTime">{time}</span>
            <span className="wsStatusTasks"><Icon name="flow" />{tasks}</span>
        </div>
    );
}

export interface ComposerInputProps {
    placeholder: string;
    /** Text being typed into the input; empty shows the placeholder. */
    typed?: string;
    /** Model chip label. */
    model: string;
    /** Context ring value (a count) and fill, 0 to 1. */
    ring?: number;
    ringFill?: number;
    /** The agent is running: a red stop button instead of send. */
    running?: boolean;
}

/**
 * The input card: prompt, attachments row, context ring, model chip, mic and send or stop.
 * @param root0
 * @param root0.placeholder
 * @param root0.typed
 * @param root0.model
 * @param root0.ring
 * @param root0.ringFill
 * @param root0.running
 */
export function ComposerInput({ placeholder, typed = '', model, ring = 17, ringFill = 0.3, running = false }: ComposerInputProps) {
    const circumference = 2 * Math.PI * 9;
    return (
        <div className="wsInput">
            <div className="wsInputText">
                <span className="wsPrompt">&gt;</span>
                {typed ? <span className="wsTyped">{typed}<span className="wsCaret" /></span> : <span className="wsPlaceholder">{placeholder}</span>}
            </div>
            <div className="wsInputRow">
                <span className="wsInputBtn"><Icon name="plus" />Attach</span>
                <span className="wsInputBtn"><Icon name="artifacts" />Artifacts</span>
                <span className="wsInputBtn wsSlashBtn">/</span>
                <span className="wsInputBtn wsMono">[+]</span>
                <span className="wsInputEnd">
                    <span className="wsRing">
                        <svg viewBox="0 0 22 22" aria-hidden="true">
                            <circle cx="11" cy="11" r="9" fill="none" stroke="#e6e4df" strokeWidth="2" />
                            <circle
                                cx="11"
                                cy="11"
                                r="9"
                                fill="none"
                                stroke="#2f8a6a"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeDasharray={`${circumference * ringFill} ${circumference}`}
                                transform="rotate(-90 11 11)"
                            />
                        </svg>
                        <span>{ring}</span>
                    </span>
                    <span className="wsModel"><span className="wsMono">[m]</span>{model}<Icon name="chevron" /></span>
                    <Icon name="mic" className="wsMic" />
                    <span className={running ? 'wsSend isStopWs' : 'wsSend'}>{running ? <span className="wsStopSquare" /> : <Icon name="arrowRight" />}</span>
                </span>
            </div>
        </div>
    );
}
