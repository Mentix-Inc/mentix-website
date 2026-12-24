import { useEffect, useMemo, useRef } from 'react';
import type { PreviewLabel, ShowcaseSpace } from '../../data/types';

export interface PointMapCanvasProps {
  space: ShowcaseSpace;
  /** Cluster indices to keep bright; every other cluster dims. */
  focus?: number[] | null;
  /** Dark ground for the hero stage, paper ground for the Mantis workbench. */
  mode?: 'paper' | 'dark';
  className?: string;
  /** Accessible name of the canvas. */
  label?: string;
  /** Called when a cluster label or point is clicked. */
  onPickCluster?: (index: number) => void;
  /** Called when the hovered cluster label changes. */
  onHoverCluster?: (index: number | null) => void;
}

const FONT_SANS = '"Hanken Grotesk", Arial, sans-serif';
const FONT_MONO = 'MantisMono, ui-monospace, monospace';

function clusterOfLabel(points: ShowcaseSpace['preview']['points'], lb: PreviewLabel): number {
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

/**
 * A live, interactive Mantis map for the public preview payloads.
 *
 * Draws the sampled points by cluster, labels the named clusters, dims
 * everything outside `focus`, and reacts to the pointer with a small lens.
 * Clicking a label or a point reports its cluster. Honours reduced motion.
 */
export default function PointMapCanvas({
  space,
  focus = null,
  mode = 'paper',
  className,
  label,
  onPickCluster,
  onHoverCluster,
}: PointMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const focusRef = useRef<number[] | null>(focus);
  const pickRef = useRef(onPickCluster);
  const hoverRef = useRef(onHoverCluster);
  const redrawRef = useRef<() => void>(() => {});

  useEffect(() => {
    focusRef.current = focus;
    redrawRef.current();
  }, [focus]);

  useEffect(() => {
    pickRef.current = onPickCluster;
    hoverRef.current = onHoverCluster;
  }, [onPickCluster, onHoverCluster]);

  const model = useMemo(() => {
    const pts = space.preview.points;
    const order = pts.map((_, i) => i).sort((a, b) => pts[a][2] - pts[b][2]);
    const labelClusters = space.preview.labels.map((lb) => clusterOfLabel(pts, lb));
    return { order, labelClusters };
  }, [space]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pts = space.preview.points;
    const palette = space.preview.palette;
    const labels = space.preview.labels;
    const { order, labelClusters } = model;
    const dark = mode === 'dark';

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let raf = 0;
    let bornAt = performance.now();
    let hoverLabel = -1;
    const pointer = { x: -9999, y: -9999, active: false };
    const para = { x: 0, y: 0 };
    let labelPos: ({ x: number; y: number } | undefined)[] = [];

    const geometry = (now: number) => {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const span = Math.min(width, height) * 0.9;
      const angle = reduced ? 0 : Math.sin(now * 0.00005) * 0.022;
      const scale = 1 + (reduced ? 0 : Math.sin(now * 0.00025) * 0.01);
      return {
        cx,
        cy,
        span,
        cosA: Math.cos(angle),
        sinA: Math.sin(angle),
        scale,
        ox: para.x * 7,
        oy: para.y * 5,
      };
    };

    const project = (x: number, y: number, g: ReturnType<typeof geometry>) => {
      const dx = (x - 0.5) * g.span;
      const dy = (y - 0.5) * g.span;
      return [
        g.cx + (dx * g.cosA - dy * g.sinA) * g.scale + g.ox,
        g.cy + (dx * g.sinA + dy * g.cosA) * g.scale + g.oy,
      ] as const;
    };

    const draw = (now: number) => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Ground: paper dot grid for the workbench, quiet star grid for the hero.
      if (!dark) {
        ctx.fillStyle = '#fbfaf7';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = 'rgba(31,31,29,0.075)';
        const gap = 28;
        for (let x = gap; x < width; x += gap) {
          for (let y = gap; y < height; y += gap) {
            ctx.beginPath();
            ctx.arc(x, y, 0.75, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = 'rgba(143,176,255,0.09)';
        const gap = 30;
        for (let x = gap; x < width; x += gap) {
          for (let y = gap; y < height; y += gap) {
            ctx.beginPath();
            ctx.arc(x, y, 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const g = geometry(now);
      const f = focusRef.current;
      const focusSet = new Set(f ?? []);
      const hasFocus = focusSet.size > 0;
      const arrive = reduced ? 1 : Math.min(1, Math.max(0, (now - bornAt) / 640));
      const ease = 1 - Math.pow(1 - arrive, 3);
      const lensR = Math.min(width, height) * 0.2;
      const baseR = (dark ? 1.7 : 1.65) * (width < 560 ? 0.86 : 1);

      // On the dark hero ground, a soft halo pass lifts the map off the stage.
      if (dark) {
        ctx.globalAlpha = 1;
        for (const idx of order) {
          const p = pts[idx];
          const c = p[2];
          if (hasFocus && !focusSet.has(c)) continue;
          ctx.fillStyle = palette[c % palette.length];
          let [sx, sy] = project(p[0], p[1], g);
          if (arrive < 1) {
            sx = g.cx + (sx - g.cx) * (0.86 + 0.14 * ease);
            sy = g.cy + (sy - g.cy) * (0.86 + 0.14 * ease);
          }
          ctx.globalAlpha = 0.12 * ease;
          ctx.beginPath();
          ctx.arc(sx, sy, baseR * 4.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      let lastCluster = -1;
      for (const idx of order) {
        const p = pts[idx];
        const c = p[2];
        if (c !== lastCluster) {
          lastCluster = c;
          ctx.fillStyle = palette[c % palette.length];
        }
        let [sx, sy] = project(p[0], p[1], g);
        if (arrive < 1) {
          sx = g.cx + (sx - g.cx) * (0.86 + 0.14 * ease);
          sy = g.cy + (sy - g.cy) * (0.86 + 0.14 * ease);
        }
        let alpha = (dark ? 0.93 : 0.8) * ease;
        let r = baseR;
        if (hasFocus) {
          if (focusSet.has(c)) {
            alpha = Math.min(1, alpha + 0.2);
            r *= 1.45;
          } else {
            alpha *= dark ? 0.16 : 0.13;
          }
        }
        if (hoverLabel >= 0 && labelClusters[hoverLabel] === c) {
          alpha = Math.min(1, alpha + 0.18);
          r *= 1.3;
        }
        if (pointer.active && alpha > 0.05) {
          const pdx = sx - pointer.x;
          const pdy = sy - pointer.y;
          const pd = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pd < lensR) {
            const k = 1 - pd / lensR;
            alpha = Math.min(1, alpha + k * 0.25);
            r += k * (width < 560 ? 0.6 : 1.1);
          }
        }
        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Cluster labels: the hovered or focused names come forward.
      labelPos = [];
      const compact = width < 560;
      const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const labelOrder = labels
        .map((_, i) => i)
        .sort((a, b) => {
          const score = (i: number) =>
            i === hoverLabel ? 2 : hasFocus && focusSet.has(labelClusters[i]) ? 1 : 0;
          return score(a) - score(b);
        });

      const font = (size: number, weight = 600) => `${weight} ${size}px ${FONT_SANS}`;
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';

      for (const i of labelOrder) {
        const lb = labels[i];
        const [lx, ly] = project(lb.x, lb.y, g);
        labelPos[i] = { x: lx, y: ly };
        if (lx < 16 || lx > width - 20 || ly < 26 || ly > height - 26) continue;

        const isHover = i === hoverLabel;
        const isFocus = hasFocus && focusSet.has(labelClusters[i]);
        const isDim = hasFocus && !isFocus && !isHover;
        const size = isHover || isFocus ? (compact ? 11 : 12) : compact ? 9.5 : 10.5;
        ctx.font = font(size);
        const textW = ctx.measureText(lb.label).width;
        const pad = isHover || isFocus ? 8 : 0;
        const bx1 = lx - 4;
        const by1 = ly - size - 3;
        const bx2 = lx + textW + pad * 2 + 8;
        const by2 = ly + size + 3;
        if (!isHover && boxes.some((b) => bx1 < b.x2 && bx2 > b.x1 && by1 < b.y2 && by2 > b.y1)) continue;
        if (!isHover) boxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });

        ctx.globalAlpha = isDim ? 0.32 : 1;

        if (isHover || isFocus) {
          if (dark) {
            roundRect(ctx, lx - 3, ly - size - 5, textW + pad * 2 + 8, size * 2 + 10, 7);
            ctx.fillStyle = 'rgba(7,14,40,0.92)';
            ctx.fill();
            ctx.strokeStyle = isHover ? '#8fb0ff' : 'rgba(143,176,255,0.55)';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.fillStyle = '#f4f7ff';
            ctx.fillText(lb.label, lx + pad + 1, ly);
          } else {
            roundRect(ctx, lx - 3, ly - size - 5, textW + pad * 2 + 8, size * 2 + 10, 7);
            ctx.fillStyle = 'rgba(255,255,255,0.97)';
            ctx.fill();
            ctx.strokeStyle = '#2f6fde';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = '#111827';
            ctx.fillText(lb.label, lx + pad + 1, ly);
          }
        } else if (dark) {
          ctx.lineWidth = Math.max(3, size * 0.34);
          ctx.strokeStyle = 'rgba(5,11,30,0.88)';
          ctx.strokeText(lb.label, lx + 2, ly);
          ctx.fillStyle = '#e9efff';
          ctx.fillText(lb.label, lx + 2, ly);
        } else {
          ctx.lineWidth = Math.max(3, size * 0.32);
          ctx.strokeStyle = 'rgba(251,250,247,0.95)';
          ctx.strokeText(lb.label, lx + 2, ly);
          ctx.fillStyle = '#111827';
          ctx.fillText(lb.label, lx + 2, ly);
        }
      }
      ctx.globalAlpha = 1;

      // Corner readout in the map, Mantis-style.
      ctx.font = font(9.5, 400);
      ctx.fillStyle = dark ? 'rgba(214,225,255,0.58)' : 'rgba(17,24,39,0.5)';
      const mono = `400 ${compact ? 8.5 : 9.5}px ${FONT_MONO}`;
      ctx.font = mono;
      const count = hasFocus ? `${focusSet.size} cluster${focusSet.size > 1 ? 's' : ''} in focus` : `${labels.length} named clusters`;
      ctx.fillText(count.toUpperCase(), 16, height - 16);
      ctx.textAlign = 'right';
      ctx.fillText('MANTIS · PUBLIC PREVIEW', width - 16, height - 16);
      ctx.textAlign = 'left';
    };

    const loop = (now: number) => {
      const targetX = pointer.active ? (pointer.x / Math.max(1, width) - 0.5) * 2 : 0;
      const targetY = pointer.active ? (pointer.y / Math.max(1, height) - 0.5) * 2 : 0;
      para.x += (targetX - para.x) * 0.06;
      para.y += (targetY - para.y) * 0.06;
      draw(now);
      if (!reduced && visible && !document.hidden) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    redrawRef.current = () => draw(performance.now());

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw(performance.now());
    };

    const nearestLabel = (x: number, y: number, max: number) => {
      let best = -1;
      let bestD = max;
      for (let i = 0; i < labelPos.length; i++) {
        const p = labelPos[i];
        if (!p) continue;
        const dx = p.x - x;
        const dy = p.y - y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    };

    const nearestPointCluster = (x: number, y: number, max: number) => {
      const g = geometry(performance.now());
      let best = -1;
      let bestD = max;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const [sx, sy] = project(p[0], p[1], g);
        const dx = sx - x;
        const dy = sy - y;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = p[2];
        }
      }
      return best;
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      if (e.pointerType !== 'touch') pointer.active = true;
      const near = nearestLabel(pointer.x, pointer.y, 26);
      if (near !== hoverLabel) {
        hoverLabel = near;
        hoverRef.current?.(near >= 0 ? labelClusters[near] : null);
        canvas.style.cursor = near >= 0 ? 'pointer' : 'default';
      }
      if (reduced) draw(performance.now());
    };

    const onLeave = () => {
      pointer.active = false;
      if (hoverLabel !== -1) {
        hoverLabel = -1;
        hoverRef.current?.(null);
      }
      canvas.style.cursor = 'default';
      if (reduced) draw(performance.now());
    };

    const onClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const near = nearestLabel(x, y, 30);
      if (near >= 0) {
        pickRef.current?.(labelClusters[near]);
        return;
      }
      const cluster = nearestPointCluster(x, y, 18 * 18);
      if (cluster >= 0) pickRef.current?.(cluster);
    };

    const onVisibility = () => {
      if (!document.hidden && visible && !reduced && !raf) raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !reduced && !raf && !document.hidden) raf = requestAnimationFrame(loop);
      },
      { threshold: 0.04 },
    );
    io.observe(canvas);

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', onVisibility);

    if ('fonts' in document) {
      (document as Document & { fonts: FontFaceSet }).fonts.ready.then(() => draw(performance.now()));
    }
    bornAt = performance.now();
    resize();
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [space, mode, model]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      role="img"
      aria-label={label ?? `Map of ${space.name} with clusters named ${space.preview.labels.map((l) => l.label).join(', ')}`}
    />
  );
}
