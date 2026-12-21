import { useEffect, useRef, useState } from 'react';
import { mantisSpaceUrl, showcaseSpaces } from '../data/showcase';
import type { PreviewLabel, PreviewPoint } from '../data/types';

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
        const size = isActive ? (compact ? 10.5 : 11.5) : compact ? 8.6 : 10;
        ctx.font = `${isActive ? 600 : 500} ${size}px ${isActive ? FONT_SANS : FONT_MONO}`;
        const textW = ctx.measureText(lb.label).width;
        const pad = isActive ? 7 : 0;
        const bx1 = lx - 6;
        const by1 = ly - size;
        const bx2 = lx + textW + (isActive ? pad * 2 : 0) + 8;
        const by2 = ly + size + 3;
        if (!isActive && boxes.some((b) => bx1 < b.x2 && bx2 > b.x1 && by1 < b.y2 && by2 > b.y1)) continue;
        boxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });

        ctx.globalAlpha = alphaMul;
        if (isActive) {
          // Leader tick + navy pill.
          ctx.strokeStyle = '#183efa';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(lx - 7, ly);
          ctx.lineTo(lx - 1, ly);
          ctx.stroke();
          ctx.fillStyle = '#0a1440';
          roundRect(ctx, lx + pad, ly - size - 5, textW + pad * 2, size * 2 + 7, 6);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lb.label, lx + pad + pad, ly);
        } else {
          ctx.strokeStyle = 'rgba(10,20,64,0.5)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(lx - 6, ly);
          ctx.lineTo(lx - 2, ly);
          ctx.moveTo(lx, ly - 4);
          ctx.lineTo(lx, ly + 4);
          ctx.stroke();
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeText(lb.label, lx + 4, ly);
          ctx.fillStyle = 'rgba(10,20,64,0.82)';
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

      // Light product-canvas background.
      const bg = ctx.createRadialGradient(
        width * 0.5, height * 0.48, 0,
        width * 0.5, height * 0.48, Math.max(width, height) * 0.75,
      );
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.7, '#f7f9fe');
      bg.addColorStop(1, '#eef2fa');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Dot grid.
      ctx.fillStyle = 'rgba(10,20,64,0.07)';
      const gap = 28;
      for (let x = gap; x < width; x += gap) {
        for (let y = gap; y < height; y += gap) {
          ctx.beginPath();
          ctx.arc(x, y, 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crosshair.
      ctx.strokeStyle = 'rgba(10,20,64,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - 10, height * 0.5);
      ctx.lineTo(width * 0.5 + 10, height * 0.5);
      ctx.moveTo(width * 0.5, height * 0.5 - 10);
      ctx.lineTo(width * 0.5, height * 0.5 + 10);
      ctx.stroke();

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

      // Hairline inner frame + corner ticks.
      ctx.strokeStyle = 'rgba(10,20,64,0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
      const tick = 12;
      const m0 = 14;
      ctx.strokeStyle = 'rgba(10,20,64,0.32)';
      ctx.beginPath();
      ctx.moveTo(m0, m0 + tick); ctx.lineTo(m0, m0); ctx.lineTo(m0 + tick, m0);
      ctx.moveTo(width - m0 - tick, m0); ctx.lineTo(width - m0, m0); ctx.lineTo(width - m0, m0 + tick);
      ctx.moveTo(m0, height - m0 - tick); ctx.lineTo(m0, height - m0); ctx.lineTo(m0 + tick, height - m0);
      ctx.moveTo(width - m0 - tick, height - m0); ctx.lineTo(width - m0, height - m0); ctx.lineTo(width - m0, height - m0 - tick);
      ctx.stroke();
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
    <div className="explorerWindow" data-reveal>
      <div className="winBar">
        <span className="winDots" aria-hidden="true"><i /><i /><i /></span>
        <span className="winTitle">mantis / featured spaces</span>
        <span className="winPill">Live preview</span>
        <a className="winLink" href="https://mantis.csail.mit.edu/" target="_blank" rel="noopener noreferrer">
          mantis.csail.mit.edu <span aria-hidden="true">↗</span>
        </a>
      </div>

      <div className="explorerBody">
        <div
          className="spaceList"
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
              className={`spaceTab${i === selected ? ' is-active' : ''}`}
              onClick={() => setSelected(i)}
            >
              <span className="spaceTabTop">
                <span className="spaceTabRank">{String(s.rank).padStart(2, '0')}</span>
                <span className="spaceTabCat">{s.category}</span>
              </span>
              <span className="spaceTabName">{s.name}</span>
              <span className="spaceTabMeta">{s.points.toLocaleString('en-US')} records</span>
              <span className="spaceTabArrow" aria-hidden="true">›</span>
            </button>
          ))}
        </div>

        <div
          className="mapPane"
          id="space-panel"
          role="tabpanel"
          aria-labelledby={`space-tab-${space.id}`}
        >
          <canvas
            ref={canvasRef}
            className="explorerCanvas"
            aria-label={`Point map preview of ${space.name}`}
          />
          <div className="mapTop">
            <span className="mapMono">Live map — {String(space.rank).padStart(2, '0')} / 07</span>
            <span className="mapReadout" aria-live="polite">
              {hit ? `${hit.label} · ${hit.count.toLocaleString('en-US')} pts` : 'Hover to inspect'}
            </span>
          </div>
          <div className="mapBottom">
            <span className="mapMono">{space.preview.points.length.toLocaleString('en-US')} sampled points</span>
            <span className="mapMono mapHint">Use ← → to switch maps</span>
          </div>
        </div>

        <aside className="inspector" aria-live="polite">
          <p className="inspCat">{space.category}</p>
          <h3 className="inspTitle">{space.name}</h3>
          <p className="inspDesc">{space.description}</p>
          <dl className="inspStats">
            <div>
              <dt>Records</dt>
              <dd>{space.points.toLocaleString('en-US')}</dd>
            </div>
            <div>
              <dt>Labelled clusters</dt>
              <dd>{space.preview.labels.length}</dd>
            </div>
          </dl>
          <p className="inspSource"><span>Source</span>{space.source}</p>
          <a
            className="btn btnDark btnSmall inspBtn"
            href={mantisSpaceUrl(space.id)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Mantis <span className="btnArrow" aria-hidden="true">↗</span>
          </a>
        </aside>
      </div>

      <div className="winFoot">
        <span>Real records</span>
        <span>Real cluster labels</span>
        <span>Source named</span>
        <span>Evidence linked</span>
      </div>
    </div>
  );
}
