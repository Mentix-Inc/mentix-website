import { useEffect, useRef } from 'react';

/*
 * Typographic terrain field, after the home.withmantis.com hero.
 * Loads a JSON grid (cols, rows, palette, chars, colorIdx) and draws the words
 * on a canvas: a soft reveal wave, a blurred glow pass, and a pointer spotlight.
 * The canvas is sized by CSS; this code only reads its clientWidth.
 */

type Grid = {
  cols: number;
  rows: number;
  palette: string[];
  chars: string[];
  colorIdx: number[];
};

type Cell = { char: string; col: number; color: string; revealAt: number; row: number };

type Props = {
  src: string;
  className?: string;
  /** Base opacity of the letters before the pointer spotlight. */
  dim?: number;
  /** Reveal duration in ms. */
  revealMs?: number;
  interactive?: boolean;
};

const CELL_ASPECT = 0.5; // row height / column width, same as the Mantis hero
const SPOT_RADIUS = 110;
const MAX_DPR_WIDE = 1.25;
const MAX_DPR_NARROW = 1.5;

function hash01(n: number) {
  let o = (n + 1) * 2654435761;
  o ^= o >>> 16;
  o = Math.imul(o, 2246822519);
  o ^= o >>> 13;
  return (o >>> 0) / 4294967296;
}

function buildCells(grid: Grid): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < grid.rows; y++) {
    const line = grid.chars[y] ?? '';
    for (let x = 0; x < grid.cols; x++) {
      const k = y * grid.cols + x;
      const ci = grid.colorIdx[k];
      const ch = line[x] ?? ' ';
      if (ci < 0 || ch === ' ') continue;
      cells.push({
        char: ch,
        col: x,
        row: y,
        color: grid.palette[ci] ?? '#dfe9ff',
        revealAt: (y / grid.rows) * 0.85 + hash01(k * 5) * 0.15,
      });
    }
  }
  return cells;
}

export default function TextField({
  src,
  className,
  dim = 0.62,
  revealMs = 1500,
  interactive = true,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d');
    if (!offCtx) return;

    const ac = new AbortController();
    const pointer = { inside: false, x: 0, y: 0 };
    let grid: Grid | null = null;
    let cells: Cell[] = [];
    let colW = 1;
    let rowH = 1;
    let fontPx = 1;
    let dpr = 1;
    let frame = 0;
    let lastDraw = 0;
    let startedAt = 0;
    let started = false;
    let inView = false;
    let done = reduced;
    let disposed = false;

    const draw = (now: number) => {
      frame = 0;
      if (disposed || !grid) return;
      if (now - lastDraw < 1000 / 30 && !done) {
        frame = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;

      const progress = reduced ? 1 : Math.min(1, (now - startedAt) / revealMs);
      const width = canvas.clientWidth;

      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      offCtx.clearRect(0, 0, width, rowH * grid.rows);
      offCtx.font = `${fontPx}px "MantisMono", "IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace`;
      offCtx.textBaseline = 'top';

      const base = Math.min(1, dim + (reduced ? 0.18 : 0));
      const r2 = SPOT_RADIUS * SPOT_RADIUS;
      for (const c of cells) {
        if (c.revealAt > progress) continue;
        const px = c.col * colW;
        const py = c.row * rowH;
        let alpha = base;
        if (interactive && !reduced && pointer.inside) {
          const dx = px - pointer.x;
          const dy = py - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) alpha = Math.min(1, alpha + 0.5 * (1 - Math.sqrt(d2) / SPOT_RADIUS));
        }
        offCtx.globalAlpha = alpha;
        offCtx.fillStyle = c.color;
        offCtx.fillText(c.char, px, py);
      }
      offCtx.globalAlpha = 1;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.filter = `blur(${Math.min(11, Math.max(5, colW * 0.55)) * dpr}px)`;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.62;
      ctx.drawImage(off, 0, 0);
      ctx.restore();
      ctx.drawImage(off, 0, 0);

      if (progress >= 1) {
        done = true;
      }
      if (!done) frame = requestAnimationFrame(draw);
    };

    const kick = () => {
      if (!frame && !done) frame = requestAnimationFrame(draw);
      else if (!frame && done && !reduced) frame = requestAnimationFrame(draw);
    };

    const layout = () => {
      if (!grid || canvas.clientWidth === 0) return;
      const width = canvas.clientWidth;
      dpr = Math.min(window.devicePixelRatio || 1, width > 1200 ? MAX_DPR_WIDE : MAX_DPR_NARROW);
      colW = width / grid.cols;
      rowH = colW / CELL_ASPECT;
      fontPx = rowH * 0.92;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(rowH * grid.rows * dpr);
      off.width = canvas.width;
      off.height = canvas.height;
      const cssH = `${rowH * grid.rows}px`;
      if (canvas.style.height !== cssH) canvas.style.height = cssH;
      if (!reduced) {
        const rect = canvas.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight && !started) {
          started = true;
          startedAt = performance.now();
        }
      }
      kick();
    };

    const load = () => {
      fetch(src, { signal: ac.signal })
        .then((r) => {
          if (!r.ok) throw new Error(`grid ${r.status}`);
          return r.json() as Promise<Grid>;
        })
        .then((g) => {
          if (disposed) return;
          grid = g;
          cells = buildCells(g);
          layout();
          ro.observe(canvas);
        })
        .catch(() => {
          /* Keep the plain painting if the grid cannot load. */
        });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactive || reduced) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.inside = true;
      kick();
    };
    const onPointerLeave = () => {
      pointer.inside = false;
      kick();
    };

    const ro = new ResizeObserver(layout);
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) {
          load();
          if (grid && !started && !reduced) {
            started = true;
            startedAt = performance.now();
            kick();
          }
        }
      },
      { rootMargin: '320px 0px', threshold: 0.01 },
    );
    io.observe(canvas);
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave);

    return () => {
      disposed = true;
      ac.abort();
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [src, dim, revealMs, interactive]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
