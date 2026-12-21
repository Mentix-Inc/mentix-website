import { useEffect, useRef, useState } from 'react';
import { leadSpace } from '../data/showcase';
import type { PreviewPoint } from '../data/types';

const FONT_MONO = 'MantisMono, ui-monospace, monospace';

function clusterOf(lb: { x: number; y: number }, points: PreviewPoint[]): number {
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

function MiniMap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hit, setHit] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const space = leadSpace;
    const points = space.preview.points;
    const labels = space.preview.labels;
    const palette = space.preview.palette;
    const labelClusters = labels.map((lb) => clusterOf(lb, points));

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let raf = 0;
    let activeLabel = -1;
    const pointer = { x: -9999, y: -9999, active: false };
    let labelPositions: { x: number; y: number }[] = [];

    const draw = (now: number) => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      const bg = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, width * 0.7);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(1, '#f1f4fb');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(10,20,64,0.07)';
      for (let x = 22; x < width; x += 24) {
        for (let y = 22; y < height; y += 24) {
          ctx.beginPath();
          ctx.arc(x, y, 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const spanX = width * 0.8;
      const spanY = height * 0.94;
      const angle = reduced ? 0 : Math.sin(now * 0.00007) * 0.02;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const project = (nx: number, ny: number) => {
        const dx = (nx - 0.5) * spanX;
        const dy = (ny - 0.5) * spanY;
        return [cx + dx * cosA - dy * sinA, cy + dx * sinA + dy * cosA] as const;
      };

      const lensR = Math.min(width, height) * 0.28;
      const order = points.map((_, i) => i).sort((a, b) => points[a][2] - points[b][2]);
      let lastCluster = -1;
      for (const idx of order) {
        const p = points[idx];
        const c = p[2];
        if (c !== lastCluster) {
          lastCluster = c;
          ctx.fillStyle = palette[c % palette.length];
        }
        const [sx, sy] = project(p[0], p[1]);
        let alpha = 0.7;
        let r = 1.35;
        if (activeLabel >= 0) {
          if (c === labelClusters[activeLabel]) {
            alpha = 1;
            r = 2.1;
          } else {
            alpha = 0.16;
          }
        }
        if (pointer.active) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < lensR) {
            const k = 1 - d / lensR;
            alpha = Math.min(1, alpha + k * 0.35);
            r += k * 0.9;
          }
        }
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Labels.
      labelPositions = [];
      ctx.textBaseline = 'middle';
      const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const labelOrder = labels.map((_, i) => i).sort((a, b) => (a === activeLabel ? -1 : b === activeLabel ? 1 : 0));
      for (const i of labelOrder) {
        const lb = labels[i];
        const [lx, ly] = project(lb.x, lb.y);
        labelPositions[i] = { x: lx, y: ly };
        if (lx < 12 || lx > width - 12 || ly < 18 || ly > height - 18) continue;
        const isActive = i === activeLabel;
        const size = isActive ? 10.5 : 8.8;
        ctx.font = `${isActive ? 600 : 500} ${size}px ${isActive ? '"Hanken Grotesk", Arial, sans-serif' : FONT_MONO}`;
        const tw = ctx.measureText(lb.label).width;
        const pad = isActive ? 7 : 0;
        const bx1 = lx - 4;
        const by1 = ly - size;
        const bx2 = lx + tw + pad * 2 + 8;
        const by2 = ly + size + 3;
        if (!isActive && boxes.some((b) => bx1 < b.x2 && bx2 > b.x1 && by1 < b.y2 && by2 > b.y1)) continue;
        boxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });
        if (isActive) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#0a1440';
          roundRect(ctx, lx + pad, ly - size - 4, tw + pad * 2, size * 2 + 6, 5);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lb.label, lx + pad + pad, ly);
        } else {
          ctx.globalAlpha = 0.85;
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeText(lb.label, lx + 4, ly);
          ctx.fillStyle = 'rgba(10,20,64,0.74)';
          ctx.fillText(lb.label, lx + 4, ly);
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (pointer.active || activeLabel >= 0) {
        let nearest = -1;
        let bestD = 44;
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
        if (nearest !== activeLabel) {
          activeLabel = nearest;
          setHit(nearest >= 0 ? `${labels[nearest].label} · ${labels[nearest].sampled_point_count.toLocaleString('en-US')} pts` : null);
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
      pointer.x = -9999;
      pointer.y = -9999;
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

  return (
    <div className="miniMapWrap">
      <div className="miniMapTop">
        <span className="mapMono">COVID-19 PBMC · {leadSpace.points.toLocaleString('en-US')} records</span>
        <span className="miniMapReadout" aria-live="polite">{hit ?? 'Hover the map'}</span>
      </div>
      <canvas ref={canvasRef} className="miniMapCanvas" aria-label="Interactive preview of the COVID-19 PBMC map" />
    </div>
  );
}

const MODELS = [
  { name: 'OpenAI', note: 'Frontier models for teams that want managed capacity.' },
  { name: 'vLLM', note: 'Open models served on infrastructure you control.' },
  { name: 'Private', note: 'Runs inside your own environment and network.' },
];

const FILES = ['PDF', 'CSV', 'XLSX', 'PNG', 'MP4', 'WAV', 'PDB', 'SMI', 'JSON', 'TIF'];

export default function PlatformMosaic() {
  const [model, setModel] = useState(0);
  const current = MODELS[model];

  return (
    <div className="mosaic">
      <article className="card cardSpaces" data-reveal>
        <div className="cardHead">
          <span className="cardIcon iconBlue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="6" cy="7" r="2" /><circle cx="12" cy="5" r="2" /><circle cx="18" cy="8" r="2" /><circle cx="8" cy="13" r="2" /><circle cx="14" cy="12" r="2" /><circle cx="19" cy="15" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="12" cy="18" r="2" /><circle cx="17" cy="20" r="2" /></svg>
          </span>
          <div>
            <h3 className="cardTitle">Spaces</h3>
            <p className="cardText">Map and inspect complex, multi-source data.</p>
          </div>
        </div>
        <MiniMap />
      </article>

      <article className="card cardComposer" data-reveal style={{ '--d': '80ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconLime" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 6h14v9H9l-4 3V6Z" /><path d="M9 10h6M9 12.6h4" /></svg>
          </span>
          <div>
            <h3 className="cardTitle">Composer</h3>
            <p className="cardText">Agents grounded in map context.</p>
          </div>
        </div>
        <div className="chatMock" aria-hidden="true">
          <div className="chatBubble user">Which clusters grew in 2024?</div>
          <div className="chatBubble agent">
            <span className="chatDots"><i /><i /><i /></span>
            <span className="chatAgentBody">
              <span className="shimmer w80" />
              <span className="shimmer w60" />
              <span className="shimmer w70" />
            </span>
          </div>
          <div className="chatFoot"><i /> Reads the map, cites clusters</div>
        </div>
      </article>

      <article className="card cardMulti" data-reveal style={{ '--d': '120ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconNavy" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="4" y="4" width="11" height="11" rx="2" /><rect x="9" y="9" width="11" height="11" rx="2" /></svg>
          </span>
          <div>
            <h3 className="cardTitle">Multimodal</h3>
            <p className="cardText">Text, PDFs, tables, media, molecules, and biological data.</p>
          </div>
        </div>
        <div className="fileField" aria-hidden="true">
          {FILES.map((f, i) => (
            <span className={`fileChip fc${i % 6}${i === 0 ? ' is-hot' : ''}`} key={f}>{f}</span>
          ))}
        </div>
      </article>

      <article className="card cardFlow" data-reveal style={{ '--d': '160ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconMint" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.4" /><circle cx="18" cy="8" r="2.4" /><circle cx="9" cy="18" r="2.4" /><circle cx="19" cy="18" r="2.4" /><path d="M8 7l8 1M7 8l2 8M11 17l6-8M11 18h6" /></svg>
          </span>
          <div>
            <h3 className="cardTitle">Workflows</h3>
            <p className="cardText">Reusable, node-based data workflows.</p>
          </div>
        </div>
        <div className="flowVisual" aria-hidden="true">
          <svg viewBox="0 0 320 110" className="flowSvg">
            <path className="flowEdge" d="M62 28 C 108 28, 108 78, 150 78" />
            <path className="flowEdge delay" d="M62 80 C 110 80, 108 30, 150 30" />
            <path className="flowEdge delay2" d="M206 54 C 238 54, 244 30, 268 30" />
            <rect className="flowNode" x="14" y="16" width="48" height="24" rx="7" />
            <rect className="flowNode accent" x="150" y="42" width="56" height="24" rx="7" />
            <rect className="flowNode" x="268" y="18" width="42" height="24" rx="7" />
            <circle className="flowPulse" cx="178" cy="54" r="4" />
            <text x="38" y="31" textAnchor="middle">Ingest</text>
            <text x="178" y="57" textAnchor="middle">Map</text>
            <text x="289" y="33" textAnchor="middle">Ask</text>
          </svg>
        </div>
      </article>

      <article className="card cardModels" data-reveal style={{ '--d': '200ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconBlue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>
          </span>
          <div>
            <h3 className="cardTitle">Models &amp; services</h3>
            <p className="cardText">Choose managed, open, or private models for each Space.</p>
          </div>
        </div>
        <div className="modelSwitch" role="group" aria-label="Model service choices">
          {MODELS.map((m, i) => (
            <button
              key={m.name}
              type="button"
              className={i === model ? 'is-on' : ''}
              aria-pressed={i === model}
              onClick={() => setModel(i)}
            >
              {m.name}
            </button>
          ))}
        </div>
        <p className="modelNote"><i aria-hidden="true" />{current.name} — {current.note}</p>
      </article>

      <article className="card cardDev" data-reveal style={{ '--d': '240ms' } as React.CSSProperties}>
        <div className="cardHead">
          <span className="cardIcon iconLime" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M5 7l5 5-5 5M12 17h7" /></svg>
          </span>
          <div>
            <h3 className="cardTitle">Developer tools</h3>
            <p className="cardText">MCP server, CLI, SDK, notebooks, and APIs.</p>
          </div>
        </div>
        <div className="codeMock" aria-hidden="true">
          <div className="codeLine"><span className="c-dim">$</span> mantis spaces list</div>
          <div className="codeLine c-indent">COVID-19 PBMC <span className="c-blue">59,572 records</span></div>
          <div className="codeLine c-indent">Kinase inhibitors <span className="c-blue">26,970 records</span></div>
          <div className="codeLine"><span className="c-dim">$</span> mantis ask &quot;Where do T cells sit?&quot;</div>
          <div className="codeLine c-indent c-ok">✓ 4 clusters located · evidence linked<span className="codeCaret" /></div>
        </div>
      </article>

      <article className="card cardDark" data-reveal style={{ '--d': '280ms' } as React.CSSProperties}>
        <p className="cardDarkEyebrow">Bring your own data</p>
        <h3 className="cardDarkTitle">See it on your corpus.</h3>
        <p className="cardDarkText">Bring one team, one dataset, or one question. We will map it with you and show you the evidence.</p>
        <a className="btn btnLight btnSmall" href="#contact">Talk to us <span className="btnArrow" aria-hidden="true">›</span></a>
      </article>
    </div>
  );
}
