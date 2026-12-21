import type React from 'react';

/**
 * Line icons for the workspace mockups: 24-unit grid, 1.6 stroke, current
 * colour. Drawn for these mockups; decorative, so hidden from assistive tech.
 */
const paths = {
    panel: 'M4 5h16v14H4zM9 5v14M12.5 10l2 2-2 2',
    home: 'M4 11l8-6.5 8 6.5M6.5 9.5V19h11V9.5M10 19v-5h4v5',
    library: 'M5 5v14M9 5v14M13 6l3.5 13M19 6l-2.5.8',
    notebook: 'M7 4h11v13a3 3 0 0 1-3 3H7a2 2 0 0 1-2-2V7M7 4a2 2 0 0 0-2 2M9 9h6M9 12.5h6M9 16h4',
    shapes: 'M12 3.5l3.5 6h-7zM4.5 13.5h6.5v6.5H4.5zM17 13.5a3.25 3.25 0 1 1 0 6.5 3.25 3.25 0 0 1 0-6.5z',
    search: 'M11 4.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM16 16l4 4',
    thread: 'M5 6h11v8H9l-4 3zM16 9h3v8l-3-2.5h-5',
    chevron: 'M7 10l5 5 5-5',
    undo: 'M9 7L5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2',
    redo: 'M15 7l4 4-4 4M19 11h-9a5 5 0 0 0 0 10h2',
    cloud: 'M7.5 18a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.3A3.4 3.4 0 0 1 17 18z',
    signal: 'M5 10a10 10 0 0 1 14 0M8 13a6 6 0 0 1 8 0M11 16a2 2 0 0 1 2 0',
    layers: 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4',
    scan: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0',
    columns: 'M4 5h16v14H4zM10 5v14',
    grid: 'M4 5h7v6H4zM13 5h7v14h-7zM4 13h7v6H4z',
    history: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 5v3.5H8M12 8.5V12l2.5 2',
    plus: 'M12 5v14M5 12h14',
    eye: 'M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    compass: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM14.5 9.5l-1.5 3.5-3.5 1.5 1.5-3.5z',
    more: 'M6 12h.01M12 12h.01M18 12h.01',
    pin: 'M12 20s6-5.5 6-10a6 6 0 0 0-12 0c0 4.5 6 10 6 10zM12 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
    pointer: 'M6 4l12 7-5.5 1.5L10 18z',
    lasso: 'M12 5c4.5 0 8 2 8 4.5S16.5 14 12 14s-8-2-8-4.5S7.5 5 12 5zM8 13.5c-1 1.5-.5 3 1 3.5s1.5 2-.5 3',
    wand: 'M5 19L15 9M14 5v2M18 9h2M17.5 5.5l-1.3 1.3M9 4.5v1.5M19.5 13.5H18',
    flow: 'M6 7a2 2 0 1 0 0-.01M18 17a2 2 0 1 0 0-.01M8 7h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7',
    note: 'M8 4h9v16H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM10 9h5M10 12.5h5M4.5 7h3M4.5 11h3M4.5 15h3',
    landmark: 'M4 19h16M5 9h14l-7-4.5zM7 9.5V17M10.3 9.5V17M13.7 9.5V17M17 9.5V17',
    sparkle: 'M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6zM18 15l.7 1.8 1.8.7-1.8.7L18 20l-.7-1.8-1.8-.7 1.8-.7z',
    gauge: 'M12 4a2 2 0 0 1 2 2v8.5a3.5 3.5 0 1 1-4 0V6a2 2 0 0 1 2-2z',
    ruler: 'M4.5 15.5l11-11 4 4-11 11zM8 12l1.5 1.5M10.5 9.5L12 11M13 7l1.5 1.5',
    eraser: 'M8.5 19h11M5 14.5l8.5-8.5 5 5L12 17.5H8z',
    trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12',
    gear: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6',
    sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
    copy: 'M9 9h10v10H9zM15 9V5H5v10h4',
    thumbUp: 'M8 11v8H5v-8zM8 11l3.5-6.5c1.3 0 2 1 1.7 2.3L12.5 10H18a1.5 1.5 0 0 1 1.5 1.8l-1.3 6A1.5 1.5 0 0 1 16.7 19H8',
    thumbDown: 'M8 13V5H5v8zM8 13l3.5 6.5c1.3 0 2-1 1.7-2.3L12.5 14H18a1.5 1.5 0 0 0 1.5-1.8l-1.3-6A1.5 1.5 0 0 0 16.7 5H8',
    paperclip: 'M12 5v14M5 12h14',
    artifacts: 'M6 5h12v4H6zM6 11h12v8H6zM9 14h6',
    mic: 'M12 4a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-5 0v-5A2.5 2.5 0 0 1 12 4zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3',
    focus: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M12 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
    list: 'M6 5h12v14H6zM9 9h6M9 12h6M9 15h4',
    edit: 'M5 19h4l10-10-4-4L5 15zM13 7l4 4',
    share: 'M7 12a2 2 0 1 0 0-.01M17 6a2 2 0 1 0 0-.01M17 18a2 2 0 1 0 0-.01M8.8 11l6.4-3.8M8.8 13l6.4 3.8',
    fit: 'M5 5h5v5H5zM14 14h5v5h-5zM10 7.5h2.5V10M14 16.5h-2.5V14',
    close: 'M7 7l10 10M17 7L7 17',
    arrowRight: 'M5 12h14M14 7l5 5-5 5',
    tree: 'M12 5v4M12 9H7v4M12 9h5v4M5 13h4v6H5zM15 13h4v6h-4z',
} as const;

export type IconName = keyof typeof paths;

/**
 * One workspace icon. Its size and stroke live in workspace.css, so each
 * icon in the server-rendered poster is just an SVG and one path.
 *
 * @param props - Icon properties.
 * @param props.name - Which icon.
 * @param props.size - Size in CSS pixels or a CSS length; defaults to 1em (set in CSS).
 * @param props.className - Extra classes.
 */
export function Icon({ name, size, className }: { name: IconName; size?: number | string; className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={className ? `wsIcon ${className}` : 'wsIcon'}
            style={size === undefined ? undefined : { inlineSize: size, blockSize: size }}
            aria-hidden="true"
        >
            <path d={paths[name]} />
        </svg>
    );
}
