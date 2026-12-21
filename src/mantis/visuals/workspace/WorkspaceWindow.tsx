import './workspace.css';

import type React from 'react';

import { Icon } from './icons';

export interface WorkspaceWindowProps {
    /** The Space's name, shown in the breadcrumb. */
    space: string;
    /** The open thread's title, shown after the Space. */
    thread?: string;
    /** Status bar figures, for example "59.6k loaded" and "15 clusters". */
    loaded: string;
    clusters: string;
    /** Spaces open in the switcher. */
    spacesOpen?: number;
    /** A tag in the corner, for example "Illustrative data". */
    tag?: string;
    /** Which pane a phone-width window shows: the Composer or the map. */
    phonePane?: 'composer' | 'map';
    /** The panes: Composer, map and clusters, in that order. */
    children: React.ReactNode;
    /** An overlay over the whole window, such as a cursor. */
    overlay?: React.ReactNode;
    className?: string;
    /** Accessible description of the window. */
    label?: string;
}

const RAIL: { icon: 'home' | 'library' | 'notebook' | 'shapes' | 'search'; active?: boolean }[] = [
    { icon: 'home', active: true },
    { icon: 'library' },
    { icon: 'notebook' },
    { icon: 'shapes' },
    { icon: 'search' },
];

const MENUS = ['File', 'Export', 'Plugins', 'Layouts', 'View', 'Maps', 'Help'];

/**
 * The Mantis workspace as an app window: the far-left icon rail, the top bar
 * (breadcrumb, menus, undo and sync, threads, load status, Spaces switcher,
 * layout buttons, avatar) and a body for the panes.
 *
 * Sized in design pixels that scale with the window's container, so the
 * mockup keeps the product's density at any width: three panes from 980px,
 * Composer and map from 600px, and one pane at a time below that.
 * Server-safe: no hooks, no client code.
 *
 * @param props - Window properties.
 * @param props.space
 * @param props.thread
 * @param props.loaded
 * @param props.clusters
 * @param props.spacesOpen
 * @param props.tag
 * @param props.phonePane
 * @param props.children
 * @param props.overlay
 * @param props.className
 * @param props.label
 */
export default function WorkspaceWindow({
    space,
    thread,
    loaded,
    clusters,
    spacesOpen = 1,
    tag,
    phonePane = 'composer',
    children,
    overlay,
    className,
    label,
}: WorkspaceWindowProps) {
    return (
        <div className={className ? `wsFrame ${className}` : 'wsFrame'}>
            <div className="wsWindow" data-phone-pane={phonePane} role={label ? 'img' : undefined} aria-label={label}>
                <div className="wsRail" aria-hidden="true">
                    <span className="wsRailToggle"><Icon name="panel" /></span>
                    {RAIL.map((item) => (
                        <span key={item.icon} className={item.active ? 'wsRailBtn isActiveWs' : 'wsRailBtn'}>
                            <Icon name={item.icon} />
                        </span>
                    ))}
                </div>
                <div className="wsMain">
                    <div className="wsTop" aria-hidden="true">
                        <img className="wsMark" src="/brand/mantis-mark.png" alt="" width={40} height={40} />
                        <span className="wsSlash">/</span>
                        <span className="wsCrumb">{space}</span>
                        {thread ? (
                            <>
                                <span className="wsSlash">/</span>
                                <span className="wsCrumbThread"><Icon name="thread" />{thread}<Icon name="chevron" /></span>
                            </>
                        ) : null}
                        <span className="wsMenus">
                            {MENUS.map((menu) => <span key={menu}>{menu}</span>)}
                        </span>
                        <span className="wsSync"><Icon name="undo" /><Icon name="redo" /><Icon name="cloud" /></span>
                        <span className="wsPill wsThreads"><span className="wsDot" /><Icon name="signal" />Threads <em>Default</em></span>
                        <span className="wsPill wsLoaded">{loaded}<span className="wsSep">·</span>{clusters}</span>
                        <span className="wsPill wsSpaces"><Icon name="layers" />Spaces<span className="wsCount">{spacesOpen}</span><Icon name="chevron" /></span>
                        <span className="wsTopIcons"><Icon name="scan" /><Icon name="columns" /><Icon name="grid" /></span>
                        <span className="wsAvatar" />
                    </div>
                    <div className="wsBody">{children}</div>
                </div>
                {tag ? <span className="wsTag">{tag}</span> : null}
                {overlay}
            </div>
        </div>
    );
}
