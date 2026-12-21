import { useEffect, useMemo, useRef, useState } from 'react';
import { leadSpace } from '../data/showcase';
import type { PreviewPoint } from '../data/types';

const FONT_MONO = 'MantisMono, ui-monospace, monospace';
const FONT_SANS = '"Hanken Grotesk", Arial, sans-serif';

function labelCount(name: string): number {
  return leadSpace.preview.labels.find((l) => l.label === name)?.sampled_point_count ?? 0;
}

function labelCluster(name: string): number {
  const lb = leadSpace.preview.labels.find((l) => l.label === name);
  if (!lb) return -1;
  let best = 0;
  let bestD = Infinity;
  for (const pt of leadSpace.preview.points as PreviewPoint[]) {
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

interface DemoQuestion {
  q: string;
  targets: string[];
  answer: string;
}

const QUESTIONS: DemoQuestion[] = [
  {
    q: 'What cell types are in this space?',
    targets: ['Classical monocytes', 'CD8 T cells', 'B cells (IgG+)', 'NK cells'],
    answer:
      'This Space maps 59,572 blood immune cells from 20 samples. The preview labels major populations, including CD4 and CD8 T cells, NK cells, B cells, and both classical and non-classical monocytes.',
  },
  {
    q: 'Where do T cells sit on the map?',
    targets: ['CD4 T cells', 'CD8 T cells', 'CD4 effector-memory T', 'CD8 effector-memory T'],
    answer:
      'T cells form adjacent clusters in the upper-central part of the map. CD4 and CD8 populations resolve separately, with effector-memory T cells nested beside them.',
  },
  {
    q: 'Find the platelet cluster.',
    targets: ['Platelets'],
    answer: `Platelets form a compact, separate cluster on the right side of the map, sampled at ${labelCount('Platelets').toLocaleString('en-US')} points in this preview.`,
  },
  {
    q: 'Compare classical and non-classical monocytes.',
    targets: ['Classical monocytes', 'Non-classical monocytes'],
    answer: `Both monocyte populations form distinct, neighbouring clusters in the lower-central map, sampled at ${labelCount('Classical monocytes').toLocaleString('en-US')} and ${labelCount('Non-classical monocytes').toLocaleString('en-US')} points in this preview.`,
  },
];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function WorkspaceDemo() {
  const [qIndex, setQIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [typed, setTyped] = useState(() => QUESTIONS[0].answer.length);
  const [inView, setInView] = useState(true);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const question = QUESTIONS[qIndex];
  const answer = question.answer;
  const isDone = typed >= answer.length;

  const evidence = useMemo(
    () =>
      question.targets.map((name) => ({
        name,
        count: labelCount(name),
      })),
    [question],
  );

  // Pause when scrolled away.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries[0]?.isIntersecting ?? true),
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Typing + auto-advance.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const full = answer.length;
    if (reduced || paused || !inView) {
      setTyped(full);
      return;
    }
    setTyped(0);
    const start = performance.now();
    let advance = 0;
    const interval = window.setInterval(() => {
      const n = Math.min(full, Math.round(((performance.now() - start) / 1000) * 80));
      setTyped(n);
      if (n >= full) {
        window.clearInterval(interval);
        advance = window.setTimeout(() => setQIndex((v) => (v + 1) % QUESTIONS.length), 4600);
      }
    }, 45);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(advance);
    };
  }, [qIndex, paused, inView, answer]);

  // Map canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const space = leadSpace;
    const points = space.preview.points;
    const palette = space.preview.palette;
    const labels = space.preview.labels;
    const targets = new Set(question.targets.map((n) => labelCluster(n)));
    const firstTarget = question.targets[0];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let raf = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const draw = (now: number) => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      const bg = ctx.createRadialGradient(width * 0.5, height * 0.48, 0, width * 0.5, height * 0.48, Math.max(width, height) * 0.8);
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.7, '#f7f9fe');
      bg.addColorStop(1, '#eef2fa');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(10,20,64,0.07)';
      const gap = 26;
      for (let x = gap; x < width; x += gap) {
        for (let y = gap; y < height; y += gap) {
          ctx.beginPath();
          ctx.arc(x, y, 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = width * 0.5;
      const cy = height * 0.5;
      const spanX = Math.min(width * 0.82, height * 1.5);
      const spanY = height * 0.94;
      const angle = reduced ? 0 : Math.sin(now * 0.00006) * 0.018;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const project = (nx: number, ny: number) => {
        const dx = (nx - 0.5) * spanX;
        const dy = (ny - 0.5) * spanY;
        return [cx + dx * cosA - dy * sinA, cy + dx * sinA + dy * cosA] as const;
      };

      const baseR = width < 560 ? 1.2 : 1.55;
      const lensR = Math.min(width, height) * 0.22;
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
        const isTarget = targets.has(c);
        let alpha = isTarget ? 0.92 : 0.18;
        let r = isTarget ? baseR * 1.28 : baseR * 0.9;
        if (pointer.active) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < lensR) {
            const k = 1 - d / lensR;
            alpha = Math.min(1, alpha + k * 0.28);
            r += k * 1;
          }
        }
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Labels + rings.
      ctx.textBaseline = 'middle';
      const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
      const pulse = reduced ? 0 : 0.5 + 0.5 * Math.sin(now * 0.0032);
      const sorted = [...labels].sort((a, b) => Number(question.targets.includes(b.label)) - Number(question.targets.includes(a.label)));
      for (const lb of sorted) {
        const [lx, ly] = project(lb.x, lb.y);
        const isTarget = question.targets.includes(lb.label);
        const isFirst = lb.label === firstTarget;
        if (isTarget) {
          const ringR = 9 + pulse * 4;
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = '#183efa';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(lx, ly, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.18;
          ctx.fillStyle = '#183efa';
          ctx.beginPath();
          ctx.arc(lx, ly, ringR, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.9;
          ctx.fillStyle = '#183efa';
          ctx.beginPath();
          ctx.arc(lx, ly, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }

        if (lx < 20 || lx > width - 20 || ly < 26 || ly > height - 26) continue;

        if (isFirst) {
          ctx.font = `600 11.5px ${FONT_SANS}`;
          const tw = ctx.measureText(lb.label).width;
          const pillW = tw + 18;
          const pillH = 22;
          let px = lx + 16;
          let py = ly - pillH - 8;
          if (px + pillW > width - 12) px = lx - pillW - 16;
          if (py < 10) py = ly + 14;
          const bx1 = px - 4;
          const by1 = py - 4;
          const bx2 = px + pillW + 4;
          const by2 = py + pillH + 4;
          boxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });
          ctx.globalAlpha = 0.9;
          ctx.strokeStyle = '#183efa';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(lx + 5, ly - 5);
          ctx.lineTo(px, py + pillH);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#0a1440';
          roundRect(ctx, px, py, pillW, pillH, 6);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillText(lb.label, px + 9, py + pillH / 2 + 0.5);
          continue;
        }

        const size = 9.6;
        ctx.font = `${isTarget ? 600 : 500} ${size}px ${isTarget ? FONT_SANS : FONT_MONO}`;
        const tw = ctx.measureText(lb.label).width;
        const bx1 = lx + 2;
        const by1 = ly - size;
        const bx2 = lx + tw + 8;
        const by2 = ly + size + 3;
        if (boxes.some((b) => bx1 < b.x2 && bx2 > b.x1 && by1 < b.y2 && by2 > b.y1)) continue;
        boxes.push({ x1: bx1, y1: by1, x2: bx2, y2: by2 });
        ctx.globalAlpha = isTarget ? 1 : 0.5;
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText(lb.label, lx + 6, ly);
        ctx.fillStyle = isTarget ? '#0a1440' : 'rgba(10,20,64,0.78)';
        ctx.fillText(lb.label, lx + 6, ly);
      }
      ctx.globalAlpha = 1;

      // Inner hairline.
      ctx.strokeStyle = 'rgba(10,20,64,0.1)';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
    };

    const loop = (now: number) => {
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
      if (reduced) draw(performance.now());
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
  }, [question]);

  const step = (delta: number) => {
    setQIndex((v) => (v + delta + QUESTIONS.length) % QUESTIONS.length);
  };

  return (
    <div className="wsWindow" ref={rootRef} data-reveal>
      <div className="wsBar">
        <span className="winDots" aria-hidden="true"><i /><i /><i /></span>
        <span className="winTitle">mantis / {leadSpace.name}</span>
        <span className="wsTag">Illustrative demo</span>
      </div>

      <div className="wsBody">
        <aside className="wsSide">
          <p className="wsEyebrow">Questions</p>
          <div className="wsQuestions">
            {QUESTIONS.map((item, i) => (
              <button
                key={item.q}
                type="button"
                className={`wsQ${i === qIndex ? ' is-active' : ''}`}
                aria-pressed={i === qIndex}
                onClick={() => setQIndex(i)}
              >
                <span className="wsQIndex">{String(i + 1).padStart(2, '0')}</span>
                <span>{item.q}</span>
              </button>
            ))}
          </div>

          <div className="wsControls">
            <button type="button" onClick={() => step(-1)} aria-label="Previous question">‹</button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play demo' : 'Pause demo'}
              aria-pressed={paused}
            >
              {paused ? '▶' : 'Ⅱ'}
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next question">›</button>
            <span className="wsCount">{String(qIndex + 1).padStart(2, '0')} / {String(QUESTIONS.length).padStart(2, '0')}</span>
          </div>
          <div className="wsProgress" aria-hidden="true">
            <span style={{ width: `${Math.round((typed / answer.length) * 100)}%` }} />
          </div>
          <p className="wsNote">Real Space and preview data. Answers are illustrative.</p>
        </aside>

        <div className="wsMain">
          <div className="wsMap">
            <canvas ref={canvasRef} className="wsCanvas" aria-label={`Map of ${leadSpace.name} with highlighted clusters for the current question`} />
            <div className="wsMapTop">
              <span className="mapMono">Map · {leadSpace.name}</span>
              <span className="wsStatus">
                {isDone
                  ? `${evidence.length} cluster${evidence.length === 1 ? '' : 's'} located`
                  : 'Reading the map…'}
              </span>
            </div>
          </div>

          <div className="wsAnswer" aria-live="polite">
            <div className="wsAnswerHead">
              <span className="wsEyebrow">Answer</span>
              <span className="wsGrounded">Grounded in {evidence.length} cluster{evidence.length === 1 ? '' : 's'}</span>
            </div>
            <p className="wsAnswerText" key={qIndex}>
              {answer.slice(0, typed)}
              {!isDone && <span className="wsCaret" aria-hidden="true" />}
            </p>
            <div className="wsEvidence" key={`ev-${qIndex}`}>
              {isDone &&
                evidence.map((ev) => (
                  <span className="wsChip" key={ev.name}>
                    <i aria-hidden="true" />
                    {ev.name}
                    <em>{ev.count.toLocaleString('en-US')} pts</em>
                  </span>
                ))}
            </div>
            <p className="wsSource">
              Space · {leadSpace.name} · {leadSpace.source}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
