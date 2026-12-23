import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

const LAYERS = [
  {
    id: 'sources',
    n: '01',
    name: 'Sources',
    note: 'connectors',
    hue: '#5a3fd6',
    light: '#e3ddfb',
    desc: 'Mentix connects the documents, data, and media your team already uses.',
    chips: ['Google Workspace', 'Microsoft 365', 'PDFs & tables', 'Media & code'],
  },
  {
    id: 'map',
    n: '02',
    name: 'The map',
    note: 'one shared space',
    hue: '#183efa',
    light: '#d9e3ff',
    desc: 'Mantis places every record on one shared map and keeps its source attached.',
    chips: ['Clusters', 'Evidence links', 'Bags', 'Search'],
  },
  {
    id: 'agents',
    n: '03',
    name: 'Agents',
    note: 'map-grounded answers',
    hue: '#0e8f84',
    light: '#d3f0ec',
    desc: 'Composer and your own agents read the map, search it, and answer with citations.',
    chips: ['Composer', 'Custom agents', 'MCP', 'CLI'],
  },
  {
    id: 'workflows',
    n: '04',
    name: 'Workflows',
    note: 'scheduled & shared',
    hue: '#0f6fd8',
    light: '#d8e8fb',
    desc: 'Mapped evidence moves into repeatable workflows, shared panels, and your own products.',
    chips: ['Visual flows', 'Schedules', 'API', 'Embedded views'],
  },
] as const;

type LayerId = (typeof LAYERS)[number]['id'];

/* Isometric slab geometry (2:1 projection, modeled on the aifordevs layer stack). */
const CX = 360;
const W = 170;
const D = 98;
const TH = 14;
const CYCLE_MS = 4200;

const CY: Record<LayerId, number> = { workflows: 166, agents: 236, map: 306, sources: 376 };
const DRAW_FROM_BACK: LayerId[] = ['sources', 'map', 'agents', 'workflows'];
const LAYER_INDEX = (id: LayerId) => LAYERS.findIndex((l) => l.id === id);

const r1 = (n: number) => Math.round(n * 10) / 10;
const pts = (list: [number, number][]) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');

const topPts = (cy: number) => `${CX},${cy - D} ${CX + W},${cy} ${CX},${cy + D} ${CX - W},${cy}`;
const leftPts = (cy: number) => `${CX - W},${cy} ${CX},${cy + D} ${CX},${cy + D + TH} ${CX - W},${cy + TH}`;
const rightPts = (cy: number) => `${CX},${cy + D} ${CX + W},${cy} ${CX + W},${cy + TH} ${CX},${cy + D + TH}`;
const rimPts = (cy: number) => `${CX},${cy - D + 9} ${CX + W - 14},${cy} ${CX},${cy + D - 9} ${CX - W + 14},${cy}`;
const edgePts = (cy: number) => `${CX - W},${cy} ${CX},${cy + D} ${CX + W},${cy}`;

/* Top-face point of a flat tile: (u, v) in [-0.5, 0.5] fills the rhombus (half sizes a, b). */
const face = (a: number, b: number, u: number, v: number): [number, number] => [(u - v) * a, (u + v) * b];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fmt = (list: number[][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/* ---------- Checkered isometric floor ---------- */

const FLOOR_TINTS = ['#e3e9fb', '#e6dffb', '#d8f0ed', '#dce8fc', '#f0f3fd'];

const FLOOR: { x: number; y: number; fill: string; key: string }[] = (() => {
  const rand = mulberry32(2027);
  const tiles: { x: number; y: number; fill: string; key: string }[] = [];
  for (let i = -14; i <= 14; i++) {
    for (let j = -14; j <= 14; j++) {
      const x = CX + (i - j) * 44;
      const y = 284 + (i + j) * 22;
      const dx = (x - CX) / 400;
      const dy = (y - 284) / 286;
      if (dx * dx + dy * dy > 1.08) continue;
      const even = (((i + j) % 2) + 2) % 2 === 0;
      let fill = even ? '#e8eefb' : '#f4f7fe';
      if (rand() < 0.14) fill = FLOOR_TINTS[Math.floor(rand() * FLOOR_TINTS.length)];
      tiles.push({ x, y, fill, key: `${i}-${j}` });
    }
  }
  return tiles;
})();

/* ---------- Small isometric tile (shared by the layer illustrations) ---------- */

type TileProps = {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  a: number;
  b: number;
  t?: number;
  lift?: number;
  n?: number;
  cls?: string;
  shadow?: boolean;
  children?: ReactNode;
};

function SlabTile({ cx, cy, dx, dy, a, b, t = 5, lift = 0, n = 0, cls = '', shadow = true, children }: TileProps) {
  const x = r1(cx + dx);
  const y = r1(cy + dy - lift);
  return (
    <g>
      {shadow && (
        <ellipse className="isoTileShadow" cx={x} cy={r1(y + b + t + 3)} rx={r1(a * 1.02)} ry={r1(b * 0.46)} />
      )}
      <g transform={`translate(${x} ${y})`}>
        <g className={`isoTile${cls ? ` ${cls}` : ''}`} style={{ '--n': n } as CSSProperties}>
          <polygon className="isoTileL" points={`${-a},0 0,${b} 0,${b + t} ${-a},${t}`} />
          <polygon className="isoTileR" points={`0,${b} ${a},0 ${a},${t} 0,${b + t}`} />
          <polygon className="isoTileT" points={`0,${-b} ${a},0 0,${b} ${-a},0`} />
          {children}
        </g>
      </g>
    </g>
  );
}

/* ==========================================================================
   01 · Sources — documents, a data table, a media tile and a database stack
   feed connector lines into a dark hub.
   ========================================================================== */

const SOURCE_LINKS: [[number, number], [number, number]][] = [
  [[-44, -16], [-17, 0]],
  [[28, -18], [3, -3]],
  [[32, 18], [8, 11]],
  [[-26, 24], [-15, 14]],
];

/* Text line on a sheet: parallel to the top-right edge, placed at fraction k. */
const docLine = (a: number, b: number, k: number) =>
  `${r1(-a * (1 - k))},${r1(-b * k)} ${r1(a * k)},${r1(b * (1 - k))}`;

const tableCell = (a: number, b: number, u0: number, v0: number, u1: number, v1: number) =>
  pts([face(a, b, u0, v0), face(a, b, u1, v0), face(a, b, u1, v1), face(a, b, u0, v1)]);

function SourcesArt({ cy }: { cy: number }) {
  const ta = 30;
  const tb = 17;
  return (
    <g className="srcArt">
      {SOURCE_LINKS.map(([a, b], i) => (
        <line key={i} className="srcLink" x1={CX + a[0]} y1={cy + a[1]} x2={CX + b[0]} y2={cy + b[1]} />
      ))}

      {/* Documents: a stack of three sheets */}
      {[0, 1, 2].map((k) => (
        <SlabTile
          key={k}
          cx={CX}
          cy={cy}
          dx={-72}
          dy={-22}
          a={ta}
          b={tb}
          t={3}
          lift={k * 3}
          n={k}
          cls="srcDoc"
          shadow={k === 0}
        >
          {k === 2 &&
            [0.34, 0.58, 0.8].map((f, i) => (
              <polyline key={i} className="srcDocLine" points={docLine(ta, tb, f)} />
            ))}
        </SlabTile>
      ))}

      {/* Data table: a 3 × 3 grid with two filled cells */}
      <SlabTile cx={CX} cy={cy} dx={54} dy={-28} a={ta} b={tb} t={5} n={1} cls="srcTable">
        <polygon className="srcCell" points={tableCell(ta, tb, 1 / 6, -1 / 2, 1 / 2, -1 / 6)} />
        <polygon className="srcCell" points={tableCell(ta, tb, -1 / 2, 1 / 6, -1 / 6, 1 / 2)} />
        {[-1 / 6, 1 / 6].map((c, i) => (
          <line
            key={`u${i}`}
            className="srcGridLine"
            x1={face(ta, tb, c, -0.5)[0]}
            y1={face(ta, tb, c, -0.5)[1]}
            x2={face(ta, tb, c, 0.5)[0]}
            y2={face(ta, tb, c, 0.5)[1]}
          />
        ))}
        {[-1 / 6, 1 / 6].map((c, i) => (
          <line
            key={`v${i}`}
            className="srcGridLine"
            x1={face(ta, tb, -0.5, c)[0]}
            y1={face(ta, tb, -0.5, c)[1]}
            x2={face(ta, tb, 0.5, c)[0]}
            y2={face(ta, tb, 0.5, c)[1]}
          />
        ))}
      </SlabTile>

      {/* Media: a play tile */}
      <SlabTile cx={CX} cy={cy} dx={58} dy={26} a={ta} b={tb} t={5} n={2} cls="srcMedia">
        <g className="srcGlyph" transform="scale(1 .78)">
          <rect x="-12" y="-9.5" width="24" height="19" rx="4.5" />
          <polygon points="-3.6,-4.8 5.4,0 -3.6,4.8" />
        </g>
      </SlabTile>

      {/* Database: a small cylinder */}
      <g transform={`translate(${CX - 48} ${cy + 34})`}>
        <g className="srcDb">
          <ellipse className="isoTileShadow" cx="0" cy="3.5" rx="21" ry="8" />
          <path className="srcDbBody" d="M -18 -20 V -4 A 18 8.5 0 0 0 18 -4 V -20 Z" />
          <path className="srcDbBand" d="M -18 -12 A 18 8.5 0 0 0 18 -12" />
          <path className="srcDbBand" d="M -18 -6.5 A 18 8.5 0 0 0 18 -6.5" />
          <ellipse className="srcDbTop" cx="0" cy="-20" rx="18" ry="8.5" />
        </g>
      </g>

      {/* Hub: the connector joining them */}
      <SlabTile cx={CX} cy={cy} dx={-6} dy={6} a={16} b={9} t={5} n={3} cls="srcHub">
        <circle className="srcHubDot" cx="-6" cy="0" r="1.7" />
        <circle className="srcHubDot" cx="0" cy="0" r="1.7" />
        <circle className="srcHubDot" cx="6" cy="0" r="1.7" />
      </SlabTile>
    </g>
  );
}

/* ==========================================================================
   02 · The map — a cluster map: faint graticule, dashed clusters, evidence
   links and a pulsing hub node.
   ========================================================================== */

const MAP_NODES: [number, number, number][] = [
  [-92, -10, 4.8],
  [-62, -32, 2.8],
  [-42, -10, 5.8],
  [-18, -40, 3],
  [-2, -16, 3.8],
  [26, -38, 2.8],
  [54, -12, 5.2],
  [74, -26, 2.8],
  [96, -6, 3.6],
  [60, 18, 3],
  [28, 2, 4.4],
  [8, 30, 6.2],
  [38, 44, 2.8],
  [70, 30, 3.4],
  [-24, 22, 4],
  [-56, 26, 2.8],
  [-84, 18, 3.4],
  [-42, 44, 2.6],
];

const MAP_LINKS: [number, number][] = [
  [0, 2],
  [1, 2],
  [2, 4],
  [3, 4],
  [1, 3],
  [4, 5],
  [5, 6],
  [6, 7],
  [6, 8],
  [7, 8],
  [6, 9],
  [9, 10],
  [10, 4],
  [10, 11],
  [11, 9],
  [11, 12],
  [12, 13],
  [9, 13],
  [11, 14],
  [14, 15],
  [15, 16],
  [15, 0],
  [14, 17],
];

const MAP_CLUSTERS: [number, number, number, number][] = [
  [-42, -12, 46, 24],
  [64, -12, 42, 24],
  [6, 32, 48, 26],
];

const MAP_GRID: [[number, number], [number, number]][] = (() => {
  const out: [[number, number], [number, number]][] = [];
  for (const c of [-0.24, 0, 0.24]) {
    out.push([face(W, D, c, -0.42), face(W, D, c, 0.42)]);
    out.push([face(W, D, -0.42, c), face(W, D, 0.42, c)]);
  }
  return out;
})();

function MapArt({ cy }: { cy: number }) {
  return (
    <g className="mapArt">
      <g className="mapGrid">
        {MAP_GRID.map(([a, b], i) => (
          <line key={i} x1={CX + a[0]} y1={cy + a[1]} x2={CX + b[0]} y2={cy + b[1]} />
        ))}
      </g>
      {MAP_CLUSTERS.map(([dx, dy, rx, ry], i) => (
        <ellipse key={i} className="mapCluster" cx={CX + dx} cy={cy + dy} rx={rx} ry={ry} />
      ))}
      <g className="mapLinks">
        {MAP_LINKS.map(([a, b], i) => (
          <line
            key={i}
            x1={CX + MAP_NODES[a][0]}
            y1={cy + MAP_NODES[a][1]}
            x2={CX + MAP_NODES[b][0]}
            y2={cy + MAP_NODES[b][1]}
          />
        ))}
      </g>
      <g className="mapNodes">
        {MAP_NODES.map(([dx, dy, r], i) => (
          <circle
            key={i}
            className={`mapNode${i === 11 ? ' mapNode--hub' : ''}`}
            cx={CX + dx}
            cy={cy + dy}
            r={i === 11 ? r : r * 0.86}
            style={{ '--n': i } as CSSProperties}
          />
        ))}
      </g>
      <circle className="mapPulse" cx={CX + 8} cy={cy + 30} r="11" />
      <circle className="mapPulse mapPulse--late" cx={CX + 8} cy={cy + 30} r="11" />
    </g>
  );
}

/* ==========================================================================
   03 · Agents — three agent figures stand on the layer; the lead agent scans
   the map, finds a record and cites it.
   ========================================================================== */

const AGENTS: { dx: number; dy: number; h: number }[] = [
  { dx: -14, dy: -36, h: 28 },
  { dx: -48, dy: -8, h: 34 },
  { dx: -78, dy: 20, h: 26 },
];
const AGENT_TARGET: [number, number] = [44, 22];

function AgentFigure({ cx, cy, dx, dy, h, n }: { cx: number; cy: number; dx: number; dy: number; h: number; n: number }) {
  return (
    <g transform={`translate(${r1(cx + dx)} ${r1(cy + dy)})`} style={{ '--n': n } as CSSProperties}>
      <g className="isoAgent">
        <ellipse className="isoAgentShadow" cx="3" cy="3" rx="15" ry="6.4" />
        <ellipse className="isoAgentBase" cx="0" cy="0" rx="15" ry="5.6" />
        <rect className="isoAgentSide" x="-7" y={-h - 2} width="22" height={h} rx="9" />
        <rect className="isoAgentBody" x="-11" y={-h} width="22" height={h} rx="9" />
        <rect className="isoAgentVisor" x="-8" y={-h + 7} width="16" height="9" rx="4.5" />
        <circle className="isoAgentEye" cx="-3.2" cy={-h + 11.5} r="1.7" />
        <circle className="isoAgentEye" cx="3.2" cy={-h + 11.5} r="1.7" />
        <line className="isoAgentAnt" x1="0" y1={-h - 1} x2="0" y2={-h - 7} />
        <circle className="isoAgentTip" cx="0" cy={-h - 8.5} r="2.3" />
      </g>
    </g>
  );
}

function AgentsArt({ cy }: { cy: number }) {
  const [tx, ty] = AGENT_TARGET;
  const beam = pts([
    [-36, -27],
    [tx + 8, ty - 13],
    [tx - 8, ty + 13],
  ]);
  return (
    <g className="agentArt">
      <polygon className="isoBeam" points={beam} />
      <line
        className="isoBeamLine"
        x1={CX - 36}
        y1={cy - 27}
        x2={CX + tx}
        y2={cy + ty}
      />

      <g transform={`translate(${CX + tx} ${cy + ty})`}>
        <circle className="isoRipple" cx="0" cy="0" r="9" />
        <circle className="isoRipple isoRipple--2" cx="0" cy="0" r="9" />
        <circle className="isoFound" cx="0" cy="0" r="5.4" />
      </g>
      <g className="isoCite" transform={`translate(${CX + tx + 10} ${cy + ty - 22})`}>
        <rect x="0" y="0" width="15" height="13" rx="3.5" />
        <polygon points="4,12 9,12 6,17" />
        <text x="7.5" y="9.6" textAnchor="middle">
          1
        </text>
      </g>

      {AGENTS.map((a, i) => (
        <AgentFigure key={i} cx={CX} cy={cy} dx={a.dx} dy={a.dy} h={a.h} n={i} />
      ))}
    </g>
  );
}

/* ==========================================================================
   04 · Workflows — a five-step flow with arrows, two running pulses, and a
   schedule clock turning on the slab.
   ========================================================================== */

const WF_STEPS: { dx: number; dy: number; glyph: 'play' | 'rows' | 'merge' | 'code' | 'check' }[] = [
  { dx: -86, dy: -8, glyph: 'play' },
  { dx: -42, dy: -32, glyph: 'rows' },
  { dx: 8, dy: -10, glyph: 'merge' },
  { dx: 54, dy: -32, glyph: 'code' },
  { dx: 86, dy: 2, glyph: 'check' },
];

type FlowSeg = { x1: number; y1: number; x2: number; y2: number; arrow: string };

function flowSegment(ax: number, ay: number, bx: number, by: number, padA = 20, padB = 23): FlowSeg {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const x1 = ax + ux * padA;
  const y1 = ay + uy * padA;
  const x2 = bx - ux * padB;
  const y2 = by - uy * padB;
  const px = -uy;
  const py = ux;
  const tipX = x2 + ux * 7;
  const tipY = y2 + uy * 7;
  const arrow = pts([
    [tipX, tipY],
    [x2 + px * 3.5, y2 + py * 3.5],
    [x2 - px * 3.5, y2 - py * 3.5],
  ]);
  return { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), arrow };
}

function WorkflowsArt({ cy }: { cy: number }) {
  const segs = WF_STEPS.slice(0, -1).map((s, i) => {
    const b = WF_STEPS[i + 1];
    return flowSegment(CX + s.dx, cy + s.dy, CX + b.dx, cy + b.dy);
  });
  const flowPath = WF_STEPS.map((s, i) => `${i === 0 ? 'M' : 'L'} ${r1(CX + s.dx)} ${r1(cy + s.dy)}`).join(' ');
  const clockX = CX + 10;
  const clockY = cy + 36;
  return (
    <g className="wfArt">
      {segs.map((s, i) => (
        <g key={i}>
          <line className="wfLine" x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
          <polygon className="wfArrow" points={s.arrow} />
        </g>
      ))}
      <circle className="wfPulse" r="3.4">
        <animateMotion dur="3.6s" repeatCount="indefinite" path={flowPath} />
      </circle>
      <circle className="wfPulse" r="2.6">
        <animateMotion dur="3.6s" begin="1.8s" repeatCount="indefinite" path={flowPath} />
      </circle>

      <g className="wfClock">
        <ellipse className="isoTileShadow" cx={clockX + 2} cy={clockY + 4} rx="19" ry="8.5" />
        <circle className="wfClockFace" cx={clockX} cy={clockY} r="18" />
        <line className="wfClockTick" x1={clockX} y1={clockY - 14.5} x2={clockX} y2={clockY - 11.5} />
        <line className="wfClockTick" x1={clockX + 14.5} y1={clockY} x2={clockX + 11.5} y2={clockY} />
        <line className="wfClockTick" x1={clockX} y1={clockY + 14.5} x2={clockX} y2={clockY + 11.5} />
        <line className="wfClockTick" x1={clockX - 14.5} y1={clockY} x2={clockX - 11.5} y2={clockY} />
        <g className="wfHand" style={{ '--ox': `${clockX}px`, '--oy': `${clockY}px` } as CSSProperties}>
          <line x1={clockX} y1={clockY} x2={clockX} y2={clockY - 10.5} />
          <circle cx={clockX} cy={clockY} r="2" />
        </g>
      </g>

      {WF_STEPS.map((s, i) => (
        <SlabTile key={i} cx={CX} cy={cy} dx={s.dx} dy={s.dy} a={18} b={10.3} t={4.5} n={i} cls="wfTile">
          <g className="wfGlyph" transform="scale(1 .68)">
            {s.glyph === 'play' && <polygon className="wfGlyphFill" points="-4,-5.5 5.5,0 -4,5.5" />}
            {s.glyph === 'rows' && (
              <>
                <rect className="wfGlyphFill" x="-6" y="-6" width="12" height="2" rx="1" />
                <rect className="wfGlyphFill" x="-6" y="-1" width="12" height="2" rx="1" />
                <rect className="wfGlyphFill" x="-6" y="4" width="7" height="2" rx="1" />
              </>
            )}
            {s.glyph === 'merge' && (
              <>
                <circle className="wfGlyphFill" cx="-4.5" cy="-3.2" r="2.2" />
                <circle className="wfGlyphFill" cx="-4.5" cy="3.2" r="2.2" />
                <path className="wfGlyphLine" d="M -2.4 -3.2 L 2 0 L -2.4 3.2" />
                <circle className="wfGlyphFill" cx="4.6" cy="0" r="2.6" />
              </>
            )}
            {s.glyph === 'code' && (
              <>
                <polyline className="wfGlyphLine" points="-3.6,-4.5 -8,0 -3.6,4.5" />
                <polyline className="wfGlyphLine" points="3.6,-4.5 8,0 3.6,4.5" />
                <line className="wfGlyphLine" x1="-1.4" y1="5.5" x2="1.4" y2="-5.5" />
              </>
            )}
            {s.glyph === 'check' && <polyline className="wfGlyphLine" points="-5.5,0.5 -1.5,4.5 6.5,-4.5" />}
          </g>
        </SlabTile>
      ))}
    </g>
  );
}

/* ---------- Flowing cubes along the route (sources -> workflows) ---------- */

const ROUTE = {
  p0: { x: 508, y: 486 },
  p1: { x: 650, y: 420 },
  p2: { x: 642, y: 176 },
  p3: { x: 470, y: 128 },
};
const ROUTE_PATH = `M ${ROUTE.p0.x} ${ROUTE.p0.y} C ${ROUTE.p1.x} ${ROUTE.p1.y} ${ROUTE.p2.x} ${ROUTE.p2.y} ${ROUTE.p3.x} ${ROUTE.p3.y}`;

type TokenDef = {
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  p3: { x: number; y: number };
  speed: number;
  t0: number;
  scale: number;
  seed: number;
  tone: 0 | 1 | 2 | 3;
};

const TOKENS: TokenDef[] = (() => {
  const rand = mulberry32(611);
  return Array.from({ length: 11 }, (_, i) => ({
    p0: { x: ROUTE.p0.x + (rand() - 0.5) * 24, y: ROUTE.p0.y + (rand() - 0.5) * 12 },
    p1: { x: ROUTE.p1.x + (rand() - 0.5) * 34, y: ROUTE.p1.y + (rand() - 0.5) * 34 },
    p2: { x: ROUTE.p2.x + (rand() - 0.5) * 34, y: ROUTE.p2.y + (rand() - 0.5) * 44 },
    p3: { x: ROUTE.p3.x + (rand() - 0.5) * 42, y: ROUTE.p3.y + (rand() - 0.5) * 18 },
    speed: 0.085 + rand() * 0.06,
    t0: i / 11 + rand() * 0.07,
    scale: 0.78 + rand() * 0.3,
    seed: rand() * 10,
    tone: (i % 4) as 0 | 1 | 2 | 3,
  }));
})();

function bezier(tk: TokenDef, t: number) {
  const mt = 1 - t;
  const a = mt * mt * mt;
  const b = 3 * mt * mt * t;
  const c = 3 * mt * t * t;
  const d = t * t * t;
  return {
    x: a * tk.p0.x + b * tk.p1.x + c * tk.p2.x + d * tk.p3.x,
    y: a * tk.p0.y + b * tk.p1.y + c * tk.p2.y + d * tk.p3.y,
  };
}

function TokenShape({ tone }: { tone: 0 | 1 | 2 | 3 }) {
  const s = 8.5;
  const h = 13;
  const y = 5;
  return (
    <g className={`isoTok isoTok--${tone}`}>
      <polygon
        className="isoTokL"
        points={fmt([
          [-s, y],
          [0, y + s * 0.5],
          [0, y + s * 0.5 - h],
          [-s, y - h],
        ])}
      />
      <polygon
        className="isoTokR"
        points={fmt([
          [0, y + s * 0.5],
          [s, y],
          [s, y - h],
          [0, y + s * 0.5 - h],
        ])}
      />
      <polygon
        className="isoTokT"
        points={fmt([
          [0, y - h - s * 0.5],
          [s, y - h],
          [0, y - h + s * 0.5],
          [-s, y - h],
        ])}
      />
    </g>
  );
}

/* ---------- Overlay callouts ---------- */

function layerCallout(id: LayerId, cy: number) {
  if (id === 'agents') {
    return (
      <g transform={`translate(${CX + 58} ${cy - 86})`}>
        <g className="isoCallout isoCallout--bubble">
          <rect x="0" y="0" width="98" height="36" rx="18" className="isoBubbleBox" />
          <polygon points="16,35 32,35 18,50" className="isoBubbleBox" />
          <circle cx="26" cy="18" r="3.4" className="isoBubbleDot" />
          <circle cx="40" cy="18" r="3.4" className="isoBubbleDot" />
          <circle cx="54" cy="18" r="3.4" className="isoBubbleDot" />
          <line x1="68" y1="18" x2="82" y2="18" className="isoBubbleBar" />
        </g>
      </g>
    );
  }
  if (id === 'workflows') {
    return (
      <g transform={`translate(${CX + 72} ${cy - 84})`}>
        <g className="isoCallout isoCallout--badge">
          <polygon points="0,-25 27,-12 0,1 -27,-12" className="isoBadgeBg" />
          <polyline points="-9,-12 -3,-6 10,-18" className="isoBadgeCheck" />
        </g>
      </g>
    );
  }
  return null;
}

function layerArt(id: LayerId) {
  if (id === 'sources') return <SourcesArt cy={CY.sources} />;
  if (id === 'map') return <MapArt cy={CY.map} />;
  if (id === 'agents') return <AgentsArt cy={CY.agents} />;
  return <WorkflowsArt cy={CY.workflows} />;
}

export default function ModularBuilder() {
  const [active, setActive] = useState(1);
  const [hover, setHover] = useState<number | null>(null);
  const [hold, setHold] = useState(false);
  const [tick, setTick] = useState(0);
  const tokensRef = useRef<SVGGElement | null>(null);
  const focus = hover ?? active;
  const focusLayer = LAYERS[focus] ?? LAYERS[1];
  const activeLayer = LAYERS[active] ?? LAYERS[1];

  useEffect(() => {
    if (hold) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % LAYERS.length), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [hold, tick]);

  useEffect(() => {
    const group = tokensRef.current;
    if (!group) return;
    const els = Array.from(group.querySelectorAll<SVGGElement>('.isoToken'));
    if (!els.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const place = (now: number) => {
      for (let i = 0; i < els.length; i++) {
        const tk = TOKENS[i];
        const el = els[i];
        if (!tk || !el) continue;
        const t = reduced ? (tk.t0 * 0.7 + 0.15) % 1 : ((now / 1000) * tk.speed + tk.t0) % 1;
        const p = bezier(tk, t);
        const wob = Math.sin(t * Math.PI * 4 + tk.seed) * 5 * t;
        const scale = tk.scale * (1.1 - 0.34 * t);
        el.setAttribute(
          'transform',
          `translate(${(p.x + wob).toFixed(2)} ${p.y.toFixed(2)}) scale(${scale.toFixed(3)})`,
        );
        const edge = Math.min(1, t * 7, (1 - t) * 7);
        el.style.opacity = Math.max(0, edge).toFixed(3);
      }
    };

    if (reduced) {
      place(0);
      return;
    }

    let raf = 0;
    let visible = true;
    const loop = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      place(now);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || !visible || document.hidden) return;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 },
    );
    io.observe(group);

    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener('visibilitychange', onVis);
    start();

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const selectLayer = (i: number) => {
    setActive(i);
    setHover(null);
    setTick((t) => t + 1);
  };

  const activeId = activeLayer.id;
  const drawOrder: LayerId[] = [...DRAW_FROM_BACK.filter((id) => id !== activeId), activeId];

  return (
    <div className="iso" data-reveal>
      <div className="isoHud">
        <div className="isoHudLeft">
          <span className="isoLive" aria-hidden="true" />
          <span>Live stack</span>
          <span className="isoHudDot" aria-hidden="true" />
          <span>{focusLayer.name} in focus</span>
          <span className="isoHudDot" aria-hidden="true" />
          <span className="isoHudHint">Hover a layer to inspect it</span>
        </div>
        <button
          type="button"
          className="isoReset"
          onClick={() => {
            setActive(1);
            setHover(null);
            setTick((t) => t + 1);
          }}
        >
          <span aria-hidden="true">↺</span> Reset view
        </button>
      </div>

      <div
        className={`isoPanel${hold ? ' is-hold' : ''}`}
        onPointerEnter={() => setHold(true)}
        onPointerLeave={() => {
          setHold(false);
          setTick((t) => t + 1);
        }}
      >
        <div className="isoStage">
          <svg viewBox="0 0 680 520" className="isoSvg" role="img" aria-label="Your stack as four connected layers: sources, the map, agents, and workflows">
            <defs>
              <radialGradient id="isoVig" cx="50%" cy="48%" r="64%">
                <stop offset="52%" stopColor="#eef2fb" stopOpacity="0" />
                <stop offset="100%" stopColor="#eef2fb" stopOpacity="0.94" />
              </radialGradient>
            </defs>

            <g className="isoFloor" aria-hidden="true">
              {FLOOR.map((t) => (
                <polygon
                  key={t.key}
                  points={`${t.x},${t.y - 22} ${t.x + 44},${t.y} ${t.x},${t.y + 22} ${t.x - 44},${t.y}`}
                  fill={t.fill}
                />
              ))}
              <rect x="0" y="0" width="680" height="520" fill="url(#isoVig)" />
            </g>

            {drawOrder.map((id) => {
              const s = CY[id];
              const idx = LAYER_INDEX(id);
              const layer = LAYERS[idx];
              const isOn = active === idx;
              const isFocus = focus === idx;
              return (
                <g
                  key={id}
                  className={`isoSlab${isOn ? ' is-on' : ''}${isFocus ? ' is-focus' : ''}${isOn ? ' is-top' : ''}`}
                  style={{ '--hue': layer.hue, '--hue-l': layer.light } as CSSProperties}
                  onPointerEnter={() => setHover(idx)}
                  onPointerLeave={() => setHover(null)}
                  onClick={() => selectLayer(idx)}
                >
                  <ellipse className="isoShadow" cx={CX} cy={s + D + TH + 4} rx={W * 0.84} ry={D * 0.4} />
                  <polygon className="isoFace isoFaceL" points={leftPts(s)} />
                  <polygon className="isoFace isoFaceR" points={rightPts(s)} />
                  <polygon className="isoFace isoFaceT" points={topPts(s)} />
                  <polygon className="isoRim" points={rimPts(s)} />
                  <polyline className="isoEdge" points={edgePts(s)} />

                  {layerArt(id)}

                  <g className="isoLabel">
                    <rect className="isoSwatch" x="8" y={s - 15} width="10" height="10" rx="2.5" />
                    <text className="isoLabelName" x="24" y={s - 4}>
                      {layer.n} · {layer.name}
                    </text>
                    <text className="isoLabelNote" x="24" y={s + 13}>
                      {layer.note}
                    </text>
                    <line className="isoLabelLine" x1="146" y1={s} x2={CX - W - 2} y2={s} />
                  </g>
                </g>
              );
            })}

            <g aria-hidden="true">
              <path className="isoRouteLine" d={ROUTE_PATH} />
              {LAYERS.map((layer, idx) => {
                const art = layerCallout(layer.id as LayerId, CY[layer.id as LayerId]);
                if (!art) return null;
                const isFocus = focus === idx;
                const isOn = active === idx;
                return (
                  <g
                    key={layer.id}
                    className={`isoArt${isFocus ? ' is-focus' : ''}${isOn ? ' is-on' : ''}`}
                  >
                    {art}
                  </g>
                );
              })}
            </g>

            <g ref={tokensRef} className="isoTokens" aria-hidden="true">
              {TOKENS.map((tk, i) => (
                <g key={i} className="isoToken" style={{ opacity: 0 }}>
                  <TokenShape tone={tk.tone} />
                </g>
              ))}
            </g>
          </svg>
        </div>

        <div className="isoSide">
          {LAYERS.map((l, i) => {
            const on = active === i;
            const hot = focus === i;
            return (
              <button
                key={l.id}
                type="button"
                className={`isoCard${on ? ' is-on' : ''}${hot ? ' is-focus' : ''}`}
                style={{ '--hue': l.hue } as CSSProperties}
                aria-pressed={on}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                onClick={() => selectLayer(i)}
              >
                <span className="isoCardHead">
                  <span className="isoCardNum">{l.n}</span>
                  <span className="isoCardName">{l.name}</span>
                  <span className="isoCardSwatch" aria-hidden="true" />
                </span>
                <span className="isoCardDesc">{l.desc}</span>
                <span className="isoCardChips">
                  {l.chips.map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </span>
                {on && (
                  <span
                    className="isoTimer"
                    key={`tm-${active}-${tick}`}
                    style={{ '--cycle': `${CYCLE_MS}ms` } as CSSProperties}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="isoFoot">
        <p>
          <b>Your stack becomes one shared map.</b> Mentix connects the modules you already use,
          then adds the agents and workflows your team needs on top.
        </p>
        <div className="isoFlowSteps" aria-hidden="true">
          <span>
            <i>01</i> Connect the pieces
          </span>
          <span className="isoFlowArrow">→</span>
          <span>
            <i>02</i> Map the evidence
          </span>
          <span className="isoFlowArrow">→</span>
          <span>
            <i>03</i> Put it to work
          </span>
        </div>
      </div>
    </div>
  );
}
