import { useEffect, useRef, useState } from 'react';

type Tone = 'paper' | 'ice' | 'sky' | 'mist' | 'blue' | 'graphite' | 'soft';

type BlockDef = {
  id: string;
  label: string;
  meta: string;
  tone: Tone;
  w: number;
  h: number;
};

const BLOCKS: BlockDef[] = [
  { id: 'docs', label: 'Documents', meta: 'Policies · briefs · contracts', tone: 'paper', w: 178, h: 92 },
  { id: 'data', label: 'Data', meta: 'Tables · signals · records', tone: 'ice', w: 150, h: 92 },
  { id: 'media', label: 'Media', meta: 'Images · audio · video', tone: 'sky', w: 160, h: 92 },
  { id: 'models', label: 'Models', meta: 'Your choice of provider', tone: 'mist', w: 168, h: 92 },
  { id: 'agents', label: 'Agents', meta: 'Ask inside the map', tone: 'blue', w: 150, h: 92 },
  { id: 'flows', label: 'Workflows', meta: 'Repeatable team moves', tone: 'soft', w: 164, h: 92 },
  { id: 'evidence', label: 'Evidence', meta: 'Every claim traced', tone: 'ice', w: 156, h: 92 },
  { id: 'people', label: 'People', meta: 'One shared view', tone: 'graphite', w: 146, h: 92 },
];

type Body = BlockDef & {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  omega: number;
  held: boolean;
};

const GRAVITY = 2100;
const RESTITUTION = 0.16;

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function BlockIcon({ id }: { id: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (id) {
    case 'docs':
      return (
        <svg {...common}>
          <path d="M7 3.5h7l4 4v13H7z" />
          <path d="M14 3.5v4h4M10 12h5M10 15.5h4" />
        </svg>
      );
    case 'data':
      return (
        <svg {...common}>
          <path d="M5 20V10M10 20V4M15 20v-7M20 20V8" />
        </svg>
      );
    case 'media':
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="14" rx="2" />
          <circle cx="9" cy="10" r="1.6" />
          <path d="m5 17 4.5-4 3 2.5L16 12l3.5 4" />
        </svg>
      );
    case 'models':
      return (
        <svg {...common}>
          <path d="m12 3 8 4.5-8 4.5-8-4.5z" />
          <path d="m4 12 8 4.5 8-4.5M4 16.5 12 21l8-4.5" />
        </svg>
      );
    case 'agents':
      return (
        <svg {...common}>
          <path d="M12 3.5 13.9 9l5.6 2-5.6 2L12 18.5 10.1 13 4.5 11l5.6-2z" />
          <path d="M19 3.5v3M17.5 5h3" />
        </svg>
      );
    case 'flows':
      return (
        <svg {...common}>
          <rect x="3.5" y="4" width="6" height="6" rx="1.5" />
          <rect x="14.5" y="14" width="6" height="6" rx="1.5" />
          <path d="M9.5 7h3a2 2 0 0 1 2 2v5M14.5 12l-2 2 2 2" />
        </svg>
      );
    case 'evidence':
      return (
        <svg {...common}>
          <path d="M12 3.5 19 6v6c0 4-3 6.5-7 8.5-4-2-7-4.5-7-8.5V6z" />
          <path d="m8.8 11.7 2.3 2.3 4.2-4.4" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="9" cy="8.5" r="3" />
          <path d="M3.5 19c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5" />
          <circle cx="17" cy="9.5" r="2.3" />
          <path d="M16 14.2c2.4-.2 4.1 1.2 4.5 3.8" />
        </svg>
      );
  }
}

function PreviewVisual({ id }: { id: string }) {
  switch (id) {
    case 'docs':
      return (
        <div className="pv pvDocs">
          <div className="pvSheet">
            <span className="pvSheetLabel">POLICY / 04</span>
            <i className="pvInk pvInk--title" />
            <i className="pvInk" />
            <i className="pvInk pvInk--short" />
            <span className="pvHighlight">Section 4.2 · Leave policy</span>
            <i className="pvInk" />
            <i className="pvInk pvInk--short" />
          </div>
          <span className="pvBadge">HR handbook.pdf · p. 14</span>
        </div>
      );
    case 'data':
      return (
        <div className="pv pvData">
          <div className="pvDataHead">
            <span>Revenue · Q3</span>
            <b>12,480 rows</b>
          </div>
          <div className="pvChart">
            {[38, 62, 46, 82, 68, 94].map((h, k) => (
              <i key={k} style={{ height: `${h}%` }} />
            ))}
          </div>
          <div className="pvDataFoot">
            <i /> clustered by region
          </div>
        </div>
      );
    case 'media':
      return (
        <div className="pv pvMedia">
          <img src="/media/meadow.jpg" alt="" />
          <span className="pvMediaTag">Image · meadow.jpg</span>
          <div className="pvWave" aria-hidden="true">
            {[28, 54, 36, 78, 44, 88, 60, 34, 72, 50, 92, 42, 66, 30, 74, 48, 58, 38].map((h, k) => (
              <i key={k} style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
      );
    case 'models':
      return (
        <div className="pv pvModels">
          <div className="pvModelGrid">
            <span className="is-on">OpenAI</span>
            <span>Anthropic</span>
            <span>Google</span>
            <span className="is-on">Local</span>
          </div>
          <div className="pvModelRoute">
            Task route <b>→</b> fast model <b>·</b> private data
          </div>
        </div>
      );
    case 'agents':
      return (
        <div className="pv pvAgents">
          <span className="pvBubble pvBubble--user">Which trials match our criteria?</span>
          <span className="pvBubble pvBubble--bot">
            <b>3 trials match.</b> Linked to 7 sources and 2 protocols.
          </span>
          <img className="pvAgentShot" src="/media/agent-inspector.jpg" alt="" />
        </div>
      );
    case 'flows':
      return (
        <div className="pv pvFlows">
          <div className="pvFlowRow">
            <span className="is-done">Intake</span>
            <b>→</b>
            <span className="is-done">Review</span>
            <b>→</b>
            <span>Approve</span>
          </div>
          <div className="pvFlowTrack">
            <i />
          </div>
          <div className="pvDataFoot">
            <i /> runs on every new submission
          </div>
        </div>
      );
    case 'evidence':
      return (
        <div className="pv pvEvidence">
          <div className="pvQuote">
            <span>“Eligibility requires baseline HbA1c &lt; 8.5%…”</span>
            <b>Grant protocol · p. 4</b>
          </div>
          <div className="pvCites">
            <span>03 sources</span>
            <span>page 14</span>
            <span>verified</span>
          </div>
        </div>
      );
    default:
      return (
        <div className="pv pvPeople">
          <div className="pvAvatars">
            <i>AK</i>
            <i>MB</i>
            <i>JT</i>
            <i>+21</i>
          </div>
          <div className="pvPeopleRow">
            <span className="pvMiniDot" /> Shared view · 24 teammates
          </div>
          <div className="pvPeopleRow">
            <span className="pvMiniDot" /> Same map · same evidence
          </div>
        </div>
      );
  }
}

export default function ModularBuilder() {
  const boardRef = useRef<HTMLDivElement>(null);
  const bodiesRef = useRef<Body[]>([]);
  const nodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const rafRef = useRef(0);
  const startedRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const hovered = BLOCKS.find((b) => b.id === hoverId) ?? null;

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;

    const size = () => ({
      w: board.clientWidth,
      h: board.clientHeight,
    });

    let dropSalt = 0;
    const rand = (i: number, salt: number) => {
      const v = Math.sin((i + 1) * 12.9898 + (salt + dropSalt) * 78.233) * 43758.5453;
      return v - Math.floor(v);
    };

    const scatter = (settle = false) => {
      dropSalt = Math.random() * 1000 + 1;
      const { w, h } = size();
      const n = BLOCKS.length;
      const zones = Array.from({ length: n }, (_, k) => k % 3);
      for (let k = zones.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [zones[k], zones[j]] = [zones[j], zones[k]];
      }
      const zoneCenters = [0.15, 0.5, 0.85];
      bodiesRef.current = BLOCKS.map((b, i) => {
        const r1 = rand(i, 1);
        const r2 = rand(i, 2);
        const r3 = rand(i, 3);
        const r4 = rand(i, 4);
        if (settle) {
          const col = i % 4;
          const row = Math.floor(i / 4);
          return {
            ...b,
            x: clamp(12 + col * (Math.max(w - 24 - b.w, 40) / 3) + (r1 - 0.5) * 26, 8, w - b.w - 8),
            y: h - 20 - (row + 1) * (b.h + 8) - col * 3 - r2 * 6,
            vx: 0,
            vy: 0,
            rot: 0,
            omega: 0,
            held: false,
          };
        }
        const room = Math.max(w - b.w - 12, 20);
        const zone = zoneCenters[zones[i]];
        const x = clamp(6 + (zone + (r2 - 0.5) * 0.42) * room, 6, w - b.w - 6);
        return {
          ...b,
          x,
          y: -b.h - 24 - i * 42 - r1 * 300,
          vx: (r3 - 0.5) * 120,
          vy: 0,
          rot: (r4 - 0.5) * 0.52,
          omega: (r3 - 0.5) * 1.7,
          held: false,
        };
      });
      setCount(bodiesRef.current.length);
      for (const b of bodiesRef.current) {
        const node = nodesRef.current.get(b.id);
        if (node) {
          node.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}rad)`;
          node.classList.remove('is-dragging');
        }
      }
    };

    scatter();
    board.classList.remove('is-solved', 'has-played');

    let last = performance.now();
    let acc = 0;
    let drawLinks: () => void = () => {};

    const step = (dt: number) => {
      const { w, h } = size();
      const bodies = bodiesRef.current;

      for (const b of bodies) {
        if (b.held) {
          b.vy = 0;
          b.vx *= 0.7;
        } else {
          b.vy += GRAVITY * dt;
          b.vx *= 0.994;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.rot += b.omega * dt;
          b.omega *= 0.98;
        }

        // Walls
        if (b.x < 6) {
          b.x = 6;
          if (b.vx < 0) b.vx *= -0.35;
        } else if (b.x + b.w > w - 6) {
          b.x = w - 6 - b.w;
          if (b.vx > 0) b.vx *= -0.35;
        }

        // Floor
        if (b.y + b.h > h - 8) {
          b.y = h - 8 - b.h;
          if (b.vy > 0) {
            b.vy = Math.abs(b.vy) > 90 ? -b.vy * RESTITUTION : 0;
          }
          b.vx *= 0.88;
          b.omega *= 0.86;
          if (Math.abs(b.rot) < 0.012 && !b.held) b.rot *= 0.8;
        }
      }

      // Pair collisions: axis-aligned boxes, resolve along the smaller overlap.
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i];
            const b = bodies[j];
            const dx = a.x + a.w / 2 - (b.x + b.w / 2);
            const dy = a.y + a.h / 2 - (b.y + b.h / 2);
            const ox = (a.w + b.w) / 2 - Math.abs(dx);
            const oy = (a.h + b.h) / 2 - Math.abs(dy);
            if (ox <= 0 || oy <= 0) continue;

            if (ox < oy) {
              const dir = dx === 0 ? (i % 2 ? 1 : -1) : Math.sign(dx);
              const push = ox * 0.52;
              if (!a.held && !b.held) {
                a.x += dir * push;
                b.x -= dir * push;
                const avg = (a.vx + b.vx) * 0.5;
                a.vx = avg + (a.vx - avg) * 0.55;
                b.vx = avg + (b.vx - avg) * 0.55;
              } else if (a.held) {
                b.x -= dir * ox;
                b.vx = clamp(dir * 80, -220, 220);
              } else {
                a.x += dir * ox;
                a.vx = clamp(-dir * 80, -220, 220);
              }
              a.omega *= 0.82;
              b.omega *= 0.82;
            } else {
              const dir = dy === 0 ? -1 : Math.sign(dy);
              const push = oy * 0.54;
              if (!a.held && !b.held) {
                a.y += dir * push;
                b.y -= dir * push;
                if (Math.abs(dir) > 0) {
                  const rel = a.vy - b.vy;
                  if (rel < 0) {
                    const imp = rel * 0.42;
                    a.vy -= imp;
                    b.vy += imp;
                  }
                  a.vx *= 0.94;
                  b.vx *= 0.94;
                }
              } else if (a.held) {
                b.y -= dir * oy;
                if (b.vy < 0) b.vy = 0;
                b.vx *= 0.82;
              } else {
                a.y += dir * oy;
                if (a.vy < 0) a.vy = 0;
                a.vx *= 0.82;
              }
              a.omega *= 0.86;
              b.omega *= 0.86;
              if (a.y + a.h > h - 8) a.rot *= 0.7;
              if (b.y + b.h > h - 8) b.rot *= 0.7;
            }
          }
        }
      }
    };

    const render = () => {
      for (const b of bodiesRef.current) {
        const node = nodesRef.current.get(b.id);
        if (!node) continue;
        node.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) rotate(${b.rot}rad)`;
      }
      drawLinks();
    };

    const tick = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      acc += delta;
      const fixed = 1 / 120;
      let guard = 0;
      while (acc >= fixed && guard < 10) {
        step(fixed);
        acc -= fixed;
        guard += 1;
      }
      render();
      rafRef.current = requestAnimationFrame(tick);
    };

    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      last = performance.now();
      rafRef.current = requestAnimationFrame(tick);
    };

    let io: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            start();
            io?.disconnect();
          }
        },
        { threshold: 0.25 },
      );
      io.observe(board);
    } else {
      start();
    }

    const ro = new ResizeObserver(() => {
      const { w, h } = size();
      for (const b of bodiesRef.current) {
        b.x = clamp(b.x, 6, Math.max(6, w - b.w - 6));
        b.y = Math.min(b.y, Math.max(0, h - 8 - b.h));
      }
      render();
    });
    ro.observe(board);

    // Live connections between nearby blocks.
    const svg = svgRef.current;
    const NS = 'http://www.w3.org/2000/svg';
    if (svg) {
      svg.innerHTML = '';
    }
    const pairEls: { el: SVGLineElement; i: number; j: number }[] = [];
    if (svg) {
      for (let i = 0; i < BLOCKS.length; i++) {
        for (let j = i + 1; j < BLOCKS.length; j++) {
          const el = document.createElementNS(NS, 'line');
          el.setAttribute('class', 'modLink modLink--pair');
          el.style.opacity = '0';
          svg.appendChild(el);
          pairEls.push({ el: el as SVGLineElement, i, j });
        }
      }
    }
    const linksNode = board.closest('.modWrap')?.querySelector<HTMLElement>('[data-mod-links]') ?? null;
    const pairSmooth = new Array(pairEls.length).fill(0) as number[];
    let lastLinks = -1;

    drawLinks = () => {
      const { w } = size();
      const bodies = bodiesRef.current;
      if (!bodies.length) return;
      const nearLimit = clamp(w * 0.36, 260, 430);
      let active = 0;

      for (let p = 0; p < pairEls.length; p++) {
        const pair = pairEls[p];
        const a = bodies[pair.i];
        const b = bodies[pair.j];
        const ax = a.x + a.w / 2;
        const ay = a.y + a.h / 2;
        const bx = b.x + b.w / 2;
        const by = b.y + b.h / 2;
        const dist = Math.hypot(ax - bx, ay - by);
        const target = dist < nearLimit ? 0.44 + 0.44 * (1 - dist / nearLimit) : 0;
        pairSmooth[p] += (target - pairSmooth[p]) * 0.12;
        if (pairSmooth[p] > 0.02) {
          pair.el.setAttribute('x1', String(ax));
          pair.el.setAttribute('y1', String(ay));
          pair.el.setAttribute('x2', String(bx));
          pair.el.setAttribute('y2', String(by));
          pair.el.style.opacity = pairSmooth[p].toFixed(3);
          active += 1;
        } else {
          pair.el.style.opacity = '0';
        }
      }

      if (linksNode && active !== lastLinks) {
        linksNode.textContent = active === 0 ? 'No links yet' : `${active} live links`;
        lastLinks = active;
      }
    };

    // Keep the hover preview beside the pointer, inside the board.
    const movePreview = (e: PointerEvent) => {
      const preview = previewRef.current;
      if (!preview) return;
      const r = board.getBoundingClientRect();
      const pw = preview.offsetWidth || 264;
      const ph = preview.offsetHeight || 232;
      let x = e.clientX - r.left + 18;
      let y = e.clientY - r.top - ph * 0.5;
      if (x + pw > r.width - 10) x = e.clientX - r.left - pw - 18;
      if (x < 10) x = 10;
      if (y < 54) y = 54;
      if (y + ph > r.height - 10) y = r.height - ph - 10;
      preview.style.left = `${x}px`;
      preview.style.top = `${y}px`;
    };
    const onBoardMove = (e: PointerEvent) => {
      if (board.classList.contains('is-grabbing')) {
        setHoverId(null);
        return;
      }
      movePreview(e);
      const target = (e.target as HTMLElement).closest?.<HTMLElement>('[data-block]');
      setHoverId(target?.dataset.block ?? null);
    };
    const onBoardLeave = () => {
      if (!board.classList.contains('is-grabbing')) setHoverId(null);
    };
    board.addEventListener('pointermove', onBoardMove);
    board.addEventListener('pointerleave', onBoardLeave);

    const pointers = new Map<number, { id: string; ox: number; oy: number; lx: number; ly: number; lt: number }>();

    const local = (e: PointerEvent) => {
      const r = board.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onDown = (e: PointerEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('[data-block]');
      if (!target) return;
      const id = target.dataset.block as string;
      const body = bodiesRef.current.find((b) => b.id === id);
      if (!body) return;
      e.preventDefault();
      setHoverId(null);
      try {
        board.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture is best-effort; window listeners still end the drag.
      }
      target.classList.add('is-dragging');
      board.classList.add('is-grabbing', 'has-played');
      body.held = true;
      body.vx = 0;
      body.vy = 0;
      body.omega = 0;
      const p = local(e);
      pointers.set(e.pointerId, { id, ox: p.x - body.x, oy: p.y - body.y, lx: p.x, ly: p.y, lt: performance.now() });
    };

    const onMove = (e: PointerEvent) => {
      const state = pointers.get(e.pointerId);
      if (!state) return;
      const body = bodiesRef.current.find((b) => b.id === state.id);
      if (!body) return;
      const { w, h } = size();
      const p = local(e);
      const now = performance.now();
      const dt = Math.max((now - state.lt) / 1000, 0.008);
      body.vx = clamp((p.x - state.lx) / dt, -1800, 1800);
      body.vy = clamp((p.y - state.ly) / dt, -1800, 1800);
      state.lx = p.x;
      state.ly = p.y;
      state.lt = now;
      body.x = clamp(p.x - state.ox, 6, Math.max(6, w - body.w - 6));
      body.y = clamp(p.y - state.oy, -body.h * 0.4, Math.max(0, h - 8 - body.h));
      body.rot *= 0.9;
      render();
    };

    const onUp = (e: PointerEvent) => {
      const state = pointers.get(e.pointerId);
      if (!state) return;
      pointers.delete(e.pointerId);
      const body = bodiesRef.current.find((b) => b.id === state.id);
      const node = nodesRef.current.get(state.id);
      node?.classList.remove('is-dragging');
      if (!board.hasPointerCapture(e.pointerId)) {
        // pointer already gone
      } else {
        board.releasePointerCapture(e.pointerId);
      }
      board.classList.remove('is-grabbing');
      if (!body) return;
      body.held = false;
      body.vx = clamp(body.vx * 0.85, -1700, 1700);
      body.vy = clamp(body.vy * 0.8, -1400, 1400);
      body.omega = clamp(body.vx / 2400, -2.4, 2.4);
    };

    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
    board.addEventListener('lostpointercapture', onUp);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // Reset button
    const reset = board.parentElement?.querySelector<HTMLButtonElement>('[data-reset]');
    const onReset = () => {
      scatter();
      last = performance.now();
      acc = 0;
      if (!startedRef.current) start();
      render();
    };
    reset?.addEventListener('click', onReset);

    return () => {
      cancelAnimationFrame(rafRef.current);
      io?.disconnect();
      ro.disconnect();
      board.removeEventListener('pointerdown', onDown);
      board.removeEventListener('pointermove', onMove);
      board.removeEventListener('pointerup', onUp);
      board.removeEventListener('pointercancel', onUp);
      board.removeEventListener('lostpointercapture', onUp);
      board.removeEventListener('pointermove', onBoardMove);
      board.removeEventListener('pointerleave', onBoardLeave);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      reset?.removeEventListener('click', onReset);
    };
  }, []);

  return (
    <div className="modWrap" data-reveal>
      <div className="modHud">
        <div className="modHudLeft">
          <span className="modLive" aria-hidden="true" />
          <span>Live stack</span>
          <span className="modHudDot" aria-hidden="true" />
          <span>{count || 8} modules</span>
          <span className="modHudDot" aria-hidden="true" />
          <span data-mod-links>No links yet</span>
          <span className="modHudDot" aria-hidden="true" />
          <span className="modHudHint">Hover a block to see it at work</span>
        </div>
        <button type="button" className="modReset" data-reset>
          <span aria-hidden="true">↺</span> Drop again
        </button>
      </div>

      <div className="modBoard" ref={boardRef} aria-label="Interactive block board: drag the pieces of a company stack and drop them">
        <div className="modBoardTag modBoardTag--tl" aria-hidden="true">
          MENTIX / MODULAR WORKBENCH
        </div>
        <div className="modBoardTag modBoardTag--br" aria-hidden="true">
          DRAG · DROP · CONNECT
        </div>
        <div className="modFloor" aria-hidden="true" />
        <img className="modWatermark" src="/brand/mantis-mark-light.png" alt="" width={280} height={280} aria-hidden="true" />
        <svg className="modLinks" ref={svgRef} aria-hidden="true" />
        {BLOCKS.map((b, i) => (
          <div
            key={b.id}
            ref={(node) => {
              if (node) nodesRef.current.set(b.id, node);
              else nodesRef.current.delete(b.id);
            }}
            className={`modBlock modBlock--${b.tone}`}
            data-block={b.id}
            role="button"
            tabIndex={0}
            aria-label={`${b.label} block. Drag and drop to move it.`}
            style={{ width: b.w, height: b.h }}
            onFocus={() => setHoverId(b.id)}
            onBlur={() => setHoverId(null)}
          >
            <div className="modBlockTop">
              <span className="modBlockId">
                <BlockIcon id={b.id} />
                <span className="modBlockNum">0{i + 1}</span>
              </span>
              <span className="modBlockGrip" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className="modBlockName">{b.label}</div>
            <div className="modBlockMeta">{b.meta}</div>
          </div>
        ))}
        <div className={`modPreview${hovered ? ' is-on' : ''}`} ref={previewRef} aria-hidden="true">
          {hovered && (
            <div className="modPreviewIn" key={hovered.id}>
              <div className="modPreviewTop">
                <span className="modPreviewKicker">
                  <BlockIcon id={hovered.id} /> Example · {hovered.label}
                </span>
                <span>0{BLOCKS.findIndex((b) => b.id === hovered.id) + 1}</span>
              </div>
              <div className="modPreviewVisual">
                <PreviewVisual id={hovered.id} />
              </div>
              <div className="modPreviewTitleRow">
                <span className="modPreviewTitle">{hovered.label}</span>
                <span className="modPreviewIcon">
                  <BlockIcon id={hovered.id} />
                </span>
              </div>
              <div className="modPreviewCaption">{hovered.meta} — one piece of the map.</div>
            </div>
          )}
        </div>

        <div className="modHint" aria-hidden="true">
          <span>01</span> Hover a block · drag and drop to build.
        </div>
      </div>

      <div className="modFoot">
        <p>
          <b>Pieces in. One map out.</b> Mentix connects the modules, then builds the agents and
          workflows your team needs on top. One shared system, deployed your way.
        </p>
        <div className="modFlow" aria-hidden="true">
          <span>
            <i>01</i> Pick your pieces
          </span>
          <span className="modFlowArrow">→</span>
          <span>
            <i>02</i> Connect the map
          </span>
          <span className="modFlowArrow">→</span>
          <span>
            <i>03</i> Put it to work
          </span>
        </div>
      </div>
    </div>
  );
}
