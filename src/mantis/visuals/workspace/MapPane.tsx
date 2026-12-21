import type React from 'react';

import { Icon, type IconName } from './icons';

const TOOLS: IconName[] = ['pointer', 'lasso', 'wand', 'flow', 'note', 'landmark', 'sparkle', 'gauge', 'ruler'];
const TOOLS_AFTER: IconName[] = ['eraser', 'trash'];
const ACTIONS: IconName[] = ['focus', 'list', 'edit', 'share', 'fit'];

export interface MapPaneProps {
    /** The map's name, shown on its tab after "Map - ". */
    title: string;
    /** Text typed into the map's search bar; empty shows the placeholder. */
    search?: string;
    /** The search mode in use. */
    searchMode?: 'keyword' | 'semantic';
    /** The tool in use on the rail. */
    tool?: 'pointer' | 'lasso';
    /** The map drawing: a canvas or a static poster. */
    children: React.ReactNode;
    /** The overview inset, top right. */
    minimap?: React.ReactNode;
    /** Overlays over the drawing, such as a record card. */
    overlay?: React.ReactNode;
}

/**
 * The map panel: its tab, the vertical tool rail, the search bar with
 * Keyword and Semantic modes, the drawing, an overview inset, the view card
 * (boundaries, 2D or 2.5D, filter, colour) and the action rail.
 *
 * @param props - Panel properties.
 * @param props.title
 * @param props.search
 * @param props.searchMode
 * @param props.tool
 * @param props.children
 * @param props.minimap
 * @param props.overlay
 */
export function MapPane({ title, search = '', searchMode = 'keyword', tool = 'pointer', children, minimap, overlay }: MapPaneProps) {
    return (
        <section className="wsMap" aria-hidden="true">
            <div className="wsPaneHead">
                <span className="wsTab wsMapTab"><Icon name="pin" />Map - {title}</span>
                <span className="wsHeadIcons"><Icon name="more" /></span>
            </div>
            <div className="wsMapBody">
                <div className="wsMapDrawing">{children}</div>
                <div className="wsToolRail">
                    {TOOLS.map((icon) => (
                        <span key={icon} className={icon === tool ? 'wsToolBtn isActiveWs' : 'wsToolBtn'}><Icon name={icon} /></span>
                    ))}
                    <span className="wsToolSep" />
                    {TOOLS_AFTER.map((icon) => <span key={icon} className="wsToolBtn"><Icon name={icon} /></span>)}
                    <span className="wsToolSep" />
                    <span className="wsToolBtn"><Icon name="layers" /></span>
                    <span className="wsToolBtn"><Icon name="gear" /></span>
                </div>
                <div className="wsSearch">
                    <Icon name="search" className="wsSearchIcon" />
                    {search ? <span className="wsSearchText">{search}</span> : <span className="wsSearchPlaceholder">Search this map</span>}
                    <span className="wsModes">
                        <span className={searchMode === 'keyword' ? 'wsMode isActiveWs' : 'wsMode'}><b>Aa</b> Keyword</span>
                        <span className={searchMode === 'semantic' ? 'wsMode isActiveWs' : 'wsMode'}><Icon name="sparkle" />Semantic</span>
                    </span>
                    <Icon name="sliders" className="wsSearchFilter" />
                </div>
                {minimap ? <div className="wsMinimap">{minimap}</div> : null}
                <div className="wsViewCard">
                    <span className="wsViewLabel">Boundaries</span><span className="wsSelect">Off<Icon name="chevron" /></span>
                    <span className="wsViewLabel">View</span><span className="wsSeg"><b>2D</b><span>2.5D</span></span>
                    <span className="wsViewLabel wsStrong">Filter</span><span className="wsSelect wsWide">None<Icon name="chevron" /></span>
                    <span className="wsViewLabel wsStrong">Color</span><span className="wsViewValue">Clusters</span>
                </div>
                <div className="wsActionRail">
                    {ACTIONS.map((icon) => <span key={icon} className="wsActionBtn"><Icon name={icon} /></span>)}
                    <span className="wsActionBtn isActiveWs"><Icon name="eye" /></span>
                </div>
                {overlay}
            </div>
        </section>
    );
}

export interface ClusterRow {
    name: string;
    color: string;
}

export interface BagRow {
    name: string;
    color: string;
    /** Records in the bag, as shown. */
    count: string;
}

export interface ClustersPaneProps {
    clusters: ClusterRow[];
    /** Index of the cluster in focus, or -1. */
    focus?: number;
    /** The bag being filled, shown in place of the empty state once present. */
    bag?: BagRow | null;
    /** The bag has appeared. */
    bagShown?: boolean;
}

/**
 * The right panel: "Clusters & Bags" with its count, a filter field, the
 * regular map row, the cluster list (colour bar, name, visibility, focus)
 * and the bags section, which shows "No bags yet" until a bag is saved.
 *
 * @param props - Panel properties.
 * @param props.clusters
 * @param props.focus
 * @param props.bag
 * @param props.bagShown
 */
export function ClustersPane({ clusters, focus = -1, bag = null, bagShown = false }: ClustersPaneProps) {
    return (
        <section className="wsClusters" aria-hidden="true">
            <div className="wsPaneHead">
                <span className="wsTab"><Icon name="tree" />Clusters &amp; Bags</span>
                <span className="wsHeadIcons"><span className="wsHeadCount">▾ {bagShown ? 4 : 3}</span><Icon name="more" /></span>
            </div>
            <div className="wsFilter">Filter nodes…</div>
            <div className="wsRegular">Regular Map</div>
            <ul className="wsClusterList">
                {clusters.map((cluster, index) => (
                    <li key={cluster.name} className={index === focus ? 'wsCluster isFocusWs' : 'wsCluster'}>
                        <span className="wsSwatch" style={{ background: cluster.color }} />
                        <span className="wsClusterName">{cluster.name}</span>
                        <Icon name="eye" className="wsEye" />
                        <Icon name="focus" />
                    </li>
                ))}
            </ul>
            <div className="wsBags">
                <p className="wsBagsHead">BAGS<span /></p>
                <div className="wsBagButtons">
                    <span className="wsChipBtn"><Icon name="plus" />New bag</span>
                    <span className="wsChipBtn"><Icon name="landmark" />Landmarks</span>
                </div>
                <div className="wsBagSlot">
                    <div className={bagShown ? 'wsBagsEmpty' : 'wsBagsEmpty isShownWs'}>
                        <Icon name="layers" className="wsBagsEmptyIcon" />
                        <b>No bags yet</b>
                        <span>Select points, then <b>New bag</b> keeps them as a saved group.</span>
                    </div>
                    {bag ? (
                        <div className={bagShown ? 'wsBag isShownWs' : 'wsBag'}>
                            <span className="wsSwatch" style={{ background: bag.color }} />
                            <span className="wsBagName">{bag.name}</span>
                            <span className="wsBagCount">{bag.count}</span>
                        </div>
                    ) : null}
                </div>
            </div>
        </section>
    );
}

/**
 * A numbered citation chip in an answer; `active` when its records are lit on the map.
 * @param root0
 * @param root0.n
 * @param root0.active
 * @param root0.shown
 */
export function CitationChip({ n, active = false, shown = true }: { n: number; active?: boolean; shown?: boolean }) {
    return <span className={`wsCite${active ? ' isActiveWs' : ''}${shown ? '' : ' isHiddenWs'}`}>{n}</span>;
}
