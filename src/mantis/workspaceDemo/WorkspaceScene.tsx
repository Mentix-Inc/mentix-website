import type React from 'react';

import { ComposerInput, ComposerPane, MessageCard, StatusChip, ToolRow, UserMessage } from '../visuals/workspace/ComposerPane';
import { CitationChip, type ClusterRow, ClustersPane, MapPane } from '../visuals/workspace/MapPane';
import WorkspaceWindow from '../visuals/workspace/WorkspaceWindow';
import type { WorkspaceFrame } from './frame';
import type { AnswerPart, WorkspaceScript } from './scripts';

export interface WorkspaceSceneProps {
    script: WorkspaceScript;
    frame: WorkspaceFrame;
    /** The map drawing (canvas or static poster). */
    map: React.ReactNode;
    minimap?: React.ReactNode;
    /** Over the map: the record card. */
    mapOverlay?: React.ReactNode;
    /** Over the window: cursors. */
    overlay?: React.ReactNode;
    /** The Space's clusters for the right panel, largest first. */
    clusters: ClusterRow[];
    /** Index in `clusters` of the cluster the agent outlines, or -1. */
    focusIndex: number;
    /** Status bar figures. */
    loaded: string;
    clusterCount: string;
    feedOffset?: number;
    feedRef?: React.Ref<HTMLDivElement>;
    /** Accessible description of the whole window. */
    label: string;
    /** Extra classes for the window's frame. */
    className?: string;
    /** Bag colour: the outlined cluster's. */
    bagColor: string;
}

const numberFormat = new Intl.NumberFormat('en-US');

function Answer({ parts, chars, cite }: { parts: readonly AnswerPart[]; chars: number; cite: number }) {
    let left = chars;
    const out: React.ReactNode[] = [];
    parts.forEach((part, index) => {
        if ('text' in part) {
            if (left <= 0) return;
            out.push(part.text.slice(0, left));
            left -= part.text.length;
        } else {
            out.push(<CitationChip key={index} n={part.cite} active={cite === part.cite} shown={left > 0} />);
        }
    });
    return <>{out}</>;
}

/**
 * The workspace demo at one frame: the window, the Composer feed, the map
 * with its tools, and the clusters and bags. A pure function of the frame,
 * so the server can render the poster and the player can render every
 * moment of the loop.
 *
 * @param props - Scene properties.
 * @param props.script
 * @param props.frame
 * @param props.map
 * @param props.minimap
 * @param props.mapOverlay
 * @param props.overlay
 * @param props.clusters
 * @param props.focusIndex
 * @param props.loaded
 * @param props.clusterCount
 * @param props.feedOffset
 * @param props.feedRef
 * @param props.label
 * @param props.bagColor
 * @param props.className
 */
export default function WorkspaceScene({
    script,
    frame,
    map,
    minimap,
    mapOverlay,
    overlay,
    clusters,
    focusIndex,
    loaded,
    clusterCount,
    feedOffset,
    feedRef,
    label,
    bagColor,
    className,
}: WorkspaceSceneProps) {
    const [context, search, command] = script.tools;
    const tools = [context, search, command] as const;
    const running = frame.working;
    const statusLabel = frame.tools[2].running ? 'Running a command' : frame.compare.shown ? 'Comparing groups' : frame.select.shown ? 'Saving a bag' : 'Working';
    return (
        <WorkspaceWindow
            space={script.space}
            thread={script.thread}
            loaded={loaded}
            clusters={clusterCount}

            phonePane={frame.phonePane}
            overlay={overlay}
            label={label}
            className={className}
        >
            <ComposerPane
                agent="Mantis"
                working={running}
                feedOffset={feedOffset}
                feedRef={feedRef}
                status={<StatusChip shown={frame.status.shown} label={statusLabel} detail={script.statusDetail} time={frame.status.time} />}
                input={(
                    <ComposerInput
                        placeholder="Ask a follow-up, or point Mantis at a file…"
                        typed={frame.typed}
                        model="Continuum-1"
                        ring={Math.round(8 + frame.ring * 30)}
                        ringFill={frame.ring}
                        running={running}
                    />
                )}
            >
                <div className="wsFeedFade" style={frame.feedOpacity < 1 ? { opacity: frame.feedOpacity } : undefined}>
                    <UserMessage shown={frame.asked}>{script.question}</UserMessage>
                    <MessageCard shown={frame.opening}>{script.opening}</MessageCard>
                    {tools.map((tool, index) => (
                        <ToolRow
                            key={tool.title}
                            shown={frame.tools[index].shown}
                            running={frame.tools[index].running}
                            resulted={frame.tools[index].resulted}
                            title={tool.title}
                            duration={tool.duration}
                            kind={tool.kind}
                            detail={tool.detail}
                            result={tool.result}
                        />
                    ))}
                    <MessageCard shown={frame.finding}>{script.finding}</MessageCard>
                    <ToolRow {...script.select} shown={frame.select.shown} running={frame.select.running} resulted={frame.select.resulted} />
                    <ToolRow {...script.compare} shown={frame.compare.shown} running={frame.compare.running} resulted={frame.compare.resulted} />
                    <MessageCard shown={frame.answerShown} actions>
                        <span className="wsAnswer">
                            <span className="wsAnswerGhost"><Answer parts={script.answer} chars={Number.MAX_SAFE_INTEGER} cite={0} /></span>
                            <span className="wsAnswerLive">
                                <Answer parts={script.answer} chars={frame.answerChars} cite={frame.cite} />
                                {frame.answerShown && !frame.done ? <span className="wsCaret" /> : null}
                            </span>
                        </span>
                    </MessageCard>
                </div>
            </ComposerPane>
            <MapPane
                title={script.mapTitle}
                search={frame.search}
                searchMode={frame.searchMode}
                tool={frame.lasso > 0 && frame.lasso < 1 ? 'lasso' : 'pointer'}
                minimap={minimap}
                overlay={mapOverlay}
            >
                {map}
            </MapPane>
            <ClustersPane
                clusters={clusters}
                focus={frame.focus === 'lasso' ? focusIndex : -1}
                bag={{ name: script.bag.name, color: bagColor, count: numberFormat.format(frame.bagCount || script.bag.count) }}
                bagShown={frame.bagShown}
            />
        </WorkspaceWindow>
    );
}
