import { useEffect, useRef, useState } from 'react';
import { mantisSpaceUrl, showcaseSpaces } from '../data/showcase';
import type { PreviewLabel, PreviewPoint } from '../data/types';
import { Icon } from '../mantis/visuals/workspace/icons';
import { MapPane } from '../mantis/visuals/workspace/MapPane';
import '../mantis/visuals/workspace/workspace.css';

const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const FONT_MONO = 'MantisMono, ui-monospace, monospace';
const FONT_SANS = '"Hanken Grotesk", Arial, sans-serif';

interface HitInfo {
  label: string;
  count: number;
}

const MAX_POINTS = 3072;

function padPoints(points: PreviewPoint[]): PreviewPoint[] {
  if (points.length >= MAX_POINTS) return points.slice(0, MAX_POINTS);
  const out = points.slice();
  let i = 0;
  while (out.length < MAX_POINTS) {
    const p = points[i % points.length] ?? [0.5, 0.5, 0];
    out.push([p[0], p[1], p[2]]);
    i++;
  }
  return out;
}

function labelCluster(points: PreviewPoint[], lb: PreviewLabel): number {
  let best = 0;
  let bestD = Infinity;
  for (const pt of points) {
    const dx = pt[0] - lb.x;
    const dy = pt[1] - lb.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = pt[2];
    }
  }
  return best;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function ShowcaseExplorer() {
  const [selected, setSelected] = useState(0);
  const [hit, setHit] = useState<HitInfo | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedRef = useRef(0);

  useEffect(() => {
    selectedRef.current = selected;
    setHit(null);
  }, [selected]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spaces = showcaseSpaces.map((s) => ({
      space: s,
      points: padPoints(s.preview.points),
      raw: s.preview.points,
      palette: s.preview.palette,
      labels: s.preview.labels,
      labelClusters: [] as number[],
    }));
    for (const s of spaces) {
      s.labelClusters = s.labels.map((lb) => labelCluster(s.raw, lb));
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let raf = 0;

    let current = selectedRef.current;
    let previous = current;
    let morphStart = reduced ? -1 : performance.now();
    let morphing = false;

    const pointer = { x: -9999, y: -9999, active: false };
    const para = { x: 0, y: 0 };
    let activeLabel = -1;
    let labelPositions: { x: number; y: number }[] = [];

    const drawPoints = (
      s: (typeof spaces)[number],
      from: (typeof spaces)[number] | null,
      t: number,
      alphaMul: number,
      now: number,
      fill: boolean,
    ) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const span = Math.min(width, height) * 0.92;
      const angle = reduced ? 0 : Math.sin(now * 0.00005) * 0.03;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const scale = 1 + (reduced ? 0 : Math.sin(now * 0.00025) * 0.012);
      const ox = para.x * 8;
      const oy = para.y * 6;
      const lensR = Math.min(width, height) * 0.2;
      const baseR = width < 560 ? 1.25 : 1.7;

      const project = (p: PreviewPoint, q: PreviewPoint | undefined) => {
        let nx = p[0];
        let ny = p[1];
        if (q && t < 1) {
          nx = q[0] + (p[0] - q[0]) * t;
          ny = q[1] + (p[1] - q[1]) * t;
        }
        const dx = (nx - 0.5) * span;
        const dy = (ny - 0.5) * span;
        const rx = dx * cosA - dy * sinA;
        const ry = dx * sinA + dy * cosA;
        return [cx + rx * scale + ox, cy + ry * scale + oy] as const;
      };

      const order = s.points
        .map((_, i) => i)
        .sort((a, b) => s.points[a][2] - s.points[b][2]);

      let lastCluster = -1;
      for (const idx of order) {
        const p = s.points[idx];
        const c = p[2];
        if (c !== lastCluster) {
          lastCluster = c;
          ctx.fillStyle = s.palette[c % s.palette.length];
        }
        const [sx, sy] = project(p, from ? from.points[idx] : undefined);
        let alpha = 0.8 * alphaMul;
        let r = baseR;
        if (fill && activeLabel >= 0) {
          if (c === s.labelClusters[activeLabel]) {
            alpha = Math.min(1, alpha + 0.2);
            r = baseR * 1.55;
          } else {
            alpha *= 0.22;
          }
        }
        if (pointer.active && alphaMul > 0.6) {
          const pdx = sx - pointer.x;
          const pdy = sy - pointer.y;
          const pd = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pd < lensR) {
            const k = 1 - pd / lensR;
            alpha = Math.min(1, alpha + k * 0.25);
            r += k * (width < 560 ? 0.7 : 1.15);
          }
        }
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const drawLabels = (s: (typeof spaces)[number], alphaMul: number) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const span = Math.min(width, height) * 0.92;
      const now = performance.now();
      const angle = reduced ? 0 : Math.sin(now * 0.00005) * 0.03;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const scale = 1 + (reduced ? 0 : Math.sin(now * 0.00025) * 0.012);
      const ox = para.x * 8;
      const oy = para.y * 6;
      const compact = width < 560;

      labelPositions = [];
      ctx.textBaseline = 'middle';
      const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];

      const order = s.labels
        .map((_, i) => i)
        .sort((a, b) => (a === activeLabel ? -1 : b === activeLabel ? 1 : 0));

      for (const i of order) {
        const lb = s.labels[i];
        const dx = (lb.x - 0.5) * span;
        const dy = (lb.y - 0.5) * span;
        const rx = dx * cosA - dy * sinA;
        const ry = dx * sinA + dy * cosA;
        const lx = cx + rx * scale + ox;
        const ly = cy + ry * scale + oy;
        labelPositions[i] = { x: lx, y: ly };
        if (lx < 16 || lx > width - 16 || ly < 30 || ly > height - 30) continue;

        const isActive = i === activeLabel;
        const size = isActive ? (compact ? 11 : 12) : compact ? 9.5 : 10.5;
        ctx.font = `600 ${size}px ${FONT_SANS}`;
        const textW = ctx.measureText(lb.label).width;
        const pad = isActive ? 8 : 0;
        const bx1 = lx - 4;
        const by1 = ly - size;
        const bx2 = lx + textW + pad * 2 + 8;
        const by2 = ly + size + 2;
        if (!isActive && boxes.some((b) => bx1 < b.x2 && bx2 > b.x1 && by1 < b.y2 && by2 > b.y1)) continue;
        boxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });

        ctx.globalAlpha = alphaMul;
        ctx.lineJoin = 'round';
        if (isActive) {
          // Mantis map label: ink text over a white halo; focus gets a blue ring.
          ctx.fillStyle = 'rgba(255,255,255,0.96)';
          roundRect(ctx, lx - 2, ly - size - 4, textW + pad * 2 + 6, size * 2 + 8, 7);
          ctx.fill();
          ctx.strokeStyle = '#2f6fde';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#111827';
          ctx.fillText(lb.label, lx + pad + 1, ly);
        } else {
          ctx.lineWidth = Math.max(3, size * 0.32);
          ctx.strokeStyle = 'rgba(251,250,247,0.95)';
          ctx.strokeText(lb.label, lx + 4, ly);
          ctx.fillStyle = '#111827';
          ctx.fillText(lb.label, lx + 4, ly);
        }
      }
      ctx.globalAlpha = 1;
    };

    const draw = (now: number) => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      // Mantis map ground: warm paper with a quiet dot grid.
      ctx.fillStyle = '#fbfaf7';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(31,31,29,0.08)';
      const gap = 28;
      for (let x = gap; x < width; x += gap) {
        for (let y = gap; y < height; y += gap) {
          ctx.beginPath();
          ctx.arc(x, y, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cur = spaces[current];
      const prev = spaces[previous];
      const m = reduced ? 1 : clamp01((now - morphStart) / 720);
      const e = easeInOut(m);

      if (morphing && m < 1 && prev !== cur) {
        drawPoints(prev, null, 1, 1 - e, now, false);
        drawPoints(cur, prev, e, e, now, true);
        drawLabels(cur, Math.max(0, e * 1.4 - 0.4));
      } else {
        morphing = false;
        drawPoints(cur, null, 1, 1, now, true);
        drawLabels(cur, 1);
      }

    };

    const loop = (now: number) => {
      const targetX = pointer.active ? (pointer.x / Math.max(1, width) - 0.5) * 2 : 0;
      const targetY = pointer.active ? (pointer.y / Math.max(1, height) - 0.5) * 2 : 0;
      para.x += (targetX - para.x) * 0.06;
      para.y += (targetY - para.y) * 0.06;

      if (selectedRef.current !== current && !morphing) {
        previous = current;
        current = selectedRef.current;
        morphStart = now;
        morphing = !reduced;
        activeLabel = -1;
        setHit(null);
      }

      let nearest = -1;
      if (pointer.active) {
        let bestD = 54;
        for (let i = 0; i < labelPositions.length; i++) {
          const p = labelPositions[i];
          if (!p) continue;
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < bestD) {
            bestD = d;
            nearest = i;
          }
        }
      }
      if (nearest !== activeLabel) {
        activeLabel = nearest;
        const cur = spaces[current];
        if (nearest >= 0) {
          setHit({ label: cur.labels[nearest].label, count: cur.labels[nearest].sampled_point_count });
        } else {
          setHit(null);
        }
      }

      draw(now);
      if (!reduced && visible && !document.hidden) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw(performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !reduced && !raf && !document.hidden) {
          raf = requestAnimationFrame(loop);
        }
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
      if (reduced) draw(performance.now());
    };
    const onLeave = () => {
      pointer.active = false;
      if (reduced) {
        activeLabel = -1;
        setHit(null);
        draw(performance.now());
      }
    };
    const onVisibility = () => {
      if (!document.hidden && visible && !reduced && !raf) {
        raf = requestAnimationFrame(loop);
      }
    };

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);

    if ('fonts' in document) {
      (document as Document & { fonts: FontFaceSet }).fonts.ready.then(() => draw(performance.now()));
    }
    resize();
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const space = showcaseSpaces[selected];

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    const next = (selected + delta + showcaseSpaces.length) % showcaseSpaces.length;
    setSelected(next);
    tabsRef.current[next]?.focus();
  };

  return (
    <div className="wsFrame explorerFrame" data-reveal>
      <div className="wsWindow explorerWin" role="group" aria-label="Mantis featured spaces explorer">
        <div className="wsRail" aria-hidden="true">
          <span className="wsRailToggle"><Icon name="panel" /></span>
          <span className="wsRailBtn isActiveWs"><Icon name="home" /></span>
          <span className="wsRailBtn"><Icon name="library" /></span>
          <span className="wsRailBtn"><Icon name="shapes" /></span>
          <span className="wsRailBtn"><Icon name="search" /></span>
        </div>
        <div className="wsMain">
          <div className="wsTop" aria-hidden="true">
            <img className="wsMark" src="/brand/mantis-mark.png" alt="" width={40} height={40} />
            <span className="wsSlash">/</span>
            <span className="wsCrumb">Featured spaces</span>
            <span className="wsSlash">/</span>
            <span className="wsCrumbThread"><Icon name="thread" />{space.name}<Icon name="chevron" /></span>
            <span className="wsPill wsLoaded">295,292 records<span className="wsSep">·</span>open preview</span>
            <span className="wsPill wsSpaces"><Icon name="layers" />Spaces<span className="wsCount">7</span><Icon name="chevron" /></span>
            <span className="wsTopIcons"><Icon name="scan" /><Icon name="columns" /><Icon name="grid" /></span>
            <span className="wsAvatar" />
          </div>

          <div className="wsBody explorerBody">
            <section className="wsComposer explorerSpaces" aria-label="Featured spaces">
              <div className="wsPaneHead">
                <span className="wsTab isActiveWs"><Icon name="tree" />Spaces<Icon name="close" className="wsTabClose" /></span>
                <span className="wsHeadIcons"><Icon name="more" /></span>
              </div>
              <div
                className="expSpaceList"
                role="tablist"
                aria-label="Featured maps"
                aria-orientation="vertical"
                onKeyDown={onKeyDown}
              >
                {showcaseSpaces.map((s, i) => (
                  <button
                    key={s.id}
                    ref={(el) => { tabsRef.current[i] = el; }}
                    type="button"
                    role="tab"
                    id={`space-tab-${s.id}`}
                    aria-selected={i === selected}
                    aria-controls="space-panel"
                    tabIndex={i === selected ? 0 : -1}
                    className={`expSpace${i === selected ? ' is-active' : ''}`}
                    onClick={() => setSelected(i)}
                  >
                    <span className="expSpaceTop">
                      <span className="expSpaceRank">{String(s.rank).padStart(2, '0')}</span>
                      <span className="expSpaceCat">{s.category}</span>
                    </span>
                    <span className="expSpaceName">{s.name}</span>
                    <span className="expSpaceMeta">{s.points.toLocaleString('en-US')} records</span>
                  </button>
                ))}
              </div>
              <div className="expSpaceFoot">
                <Icon name="eye" />
                <span>Public previews from the Mantis home page</span>
              </div>
            </section>

            <MapPane
              title={space.name}
              searchMode="semantic"
              tool="pointer"
              overlay={
                <span className="expReadout" aria-live="polite">
                  {hit ? `${hit.label} · ${hit.count.toLocaleString('en-US')} sampled points` : 'Hover a cluster name to inspect'}
                </span>
              }
            >
              <div className="expMapStage" id="space-panel" role="tabpanel" aria-labelledby={`space-tab-${space.id}`}>
                <canvas
                  ref={canvasRef}
                  className="explorerCanvas"
                  aria-label={`Point map preview of ${space.name}`}
                />
              </div>
            </MapPane>

            <aside className="wsClusters expInspector" aria-live="polite">
              <div className="wsPaneHead">
                <span className="wsTab"><Icon name="layers" />Inspector<Icon name="close" className="wsTabClose" /></span>
                <span className="wsHeadIcons"><Icon name="more" /></span>
              </div>
              <div className="expInspScroll">
                <p className="expInspCategory">{space.category}</p>
                <h3 className="expInspTitle">{space.name}</h3>
                <p className="expInspDesc">{space.description}</p>
                <div className="expInspStats">
                  <div><span>Records</span><strong>{space.points.toLocaleString('en-US')}</strong></div>
                  <div><span>Clusters</span><strong>{space.preview.labels.length}</strong></div>
                  <div><span>Points shown</span><strong>{space.preview.points.length.toLocaleString('en-US')}</strong></div>
                </div>
                <div className="expInspBlock">
                  <p className="wsMono expInspLabel">Cluster labels</p>
                  <ul className="expClusters">
                    {space.preview.labels.map((lb) => {
                      const c = labelCluster(space.preview.points, lb);
                      const color = space.preview.palette[c % space.preview.palette.length];
                      return (
                        <li key={lb.label}>
                          <i style={{ background: color }} aria-hidden="true" />
                          <span>{lb.label}</span>
                          <em>{lb.sampled_point_count.toLocaleString('en-US')}</em>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <div className="expInspBlock">
                  <p className="wsMono expInspLabel">Source</p>
                  <p className="expInspSource">{space.source}</p>
                </div>
              </div>
              <div className="expInspFoot">
                <a
                  className="expOpenBtn"
                  href={mantisSpaceUrl(space.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Mantis <Icon name="arrowRight" />
                </a>
                <span className="expHint">Use ← → to switch maps</span>
              </div>
            </aside>
          </div>
        </div>
      </div>

      <div className="explorerFallback">
        <div className="expFallbackHead">
          <span className="expFallbackCat">{space.category}</span>
          <a href={mantisSpaceUrl(space.id)} target="_blank" rel="noopener noreferrer">
            Open in Mantis ↗
          </a>
        </div>
        <p className="expFallbackDesc">{space.description}</p>
        <p className="expFallbackSource"><span>Source</span> {space.source}</p>
      </div>
    </div>
  );
}
