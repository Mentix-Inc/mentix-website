import { useEffect, useRef } from 'react';
import { leadSpace, showcaseSpaces, totalMappedRecords } from '../data/showcase';

const MANTIS_URL = 'https://mantis.csail.mit.edu/';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);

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

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function liftColor(hex: string, lift: number): [number, number, number] {
  const [r, g, b] = hexToRgb(hex);
  return [r + (255 - r) * lift, g + (255 - g) * lift, b + (255 - b) * lift];
}

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  const lead = leadSpace;
  const secondary = showcaseSpaces[1] ?? lead;

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const buildCloud = (space: typeof lead, stride: number) => {
      const palette = space.preview.palette.map((c) => liftColor(c, 0.22));
      const points = space.preview.points.filter((_, i) => i % stride === 0);
      return points.map((p, i) => {
        const c = p[2] % palette.length;
        const depth = ((p[2] * 0.37 + i * 0.13) % 1) - 0.5;
        return { nx: p[0] - 0.5, ny: p[1] - 0.5, nz: depth * 0.36 + c * 0.018, color: palette[c] };
      });
    };

    const primary = buildCloud(lead, 1);
    const ghost = buildCloud(secondary, 3);

    const rand = mulberry32(20261220);
    const stars = Array.from({ length: 130 }, () => ({
      x: rand(),
      y: rand(),
      r: 0.4 + rand() * 1.1,
      a: 0.12 + rand() * 0.45,
      phase: rand() * Math.PI * 2,
    }));

    const drift = primary.slice(0, 180).map((_, i) => ({
      color: primary[i * 7 % primary.length].color,
      x: rand(),
      y: rand(),
      speed: 0.004 + rand() * 0.012,
      r: 0.9 + rand() * 1.5,
      phase: rand() * Math.PI * 2,
    }));

    let width = 0;
    let height = 0;
    let dpr = 1;
    let visible = true;
    let raf = 0;
    let start = 0;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, active: false };

    const draw = (now: number) => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;

      const t = now - start;
      const intro = reduced ? 1 : easeOut(clamp01(t / 1700));
      const time = reduced ? 12000 : now;

      // Deep base.
      const base = ctx.createLinearGradient(0, 0, 0, height);
      base.addColorStop(0, '#060b1d');
      base.addColorStop(0.55, '#071023');
      base.addColorStop(1, '#04060f');
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, width, height);

      // Slow aurora bodies.
      ctx.globalCompositeOperation = 'lighter';
      const blobs = [
        { x: 0.2 + Math.sin(time * 0.00006) * 0.05, y: 0.24 + Math.cos(time * 0.00005) * 0.04, r: 0.62, c: '44,150,190', a: 0.3 },
        { x: 0.82 + Math.cos(time * 0.00005) * 0.05, y: 0.62 + Math.sin(time * 0.00007) * 0.05, r: 0.7, c: '24,62,250', a: 0.34 },
        { x: 0.56 + Math.sin(time * 0.00004 + 1) * 0.06, y: 0.9, r: 0.5, c: '167,217,77', a: 0.1 },
      ];
      for (const b of blobs) {
        const g = ctx.createRadialGradient(
          b.x * width, b.y * height, 0,
          b.x * width, b.y * height, b.r * Math.max(width, height),
        );
        g.addColorStop(0, `rgba(${b.c},${b.a * intro})`);
        g.addColorStop(1, `rgba(${b.c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.globalCompositeOperation = 'source-over';

      // Stars.
      for (const s of stars) {
        const tw = 0.65 + 0.35 * Math.sin(time * 0.0011 + s.phase);
        ctx.globalAlpha = s.a * tw * intro;
        ctx.fillStyle = '#dfe8ff';
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Perspective camera.
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      const px = pointer.active ? pointer.x - 0.5 : 0;
      const py = pointer.active ? pointer.y - 0.5 : 0;
      const scrollY = window.scrollY || 0;
      const scrollP = clamp01(scrollY / Math.max(1, height * 0.95));

      const cx = width * 0.5;
      const cy = height * 0.52 + scrollY * 0.16;
      const span = Math.max(width * 0.98, height * 1.08) * 1.08;

      const yaw = (reduced ? 0.4 : time * 0.000038) + px * 0.32;
      const pitch = 0.92 + (reduced ? 0 : Math.sin(time * 0.00004) * 0.06) + py * 0.2 + scrollP * 0.18;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const camZ = 3.3;
      const zoom = 1.02 + (reduced ? 0 : Math.sin(time * 0.00012) * 0.015);

      // Orbital rings for depth.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.14);
      ctx.strokeStyle = 'rgba(160,190,255,0.11)';
      ctx.lineWidth = 1;
      for (const ring of [0.42, 0.56]) {
        ctx.beginPath();
        ctx.ellipse(0, 0, span * ring, span * ring * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      const projectAndDraw = (
        cloud: typeof primary,
        alphaMul: number,
        radiusMul: number,
        seedOffset: number,
      ) => {
        for (let i = 0; i < cloud.length; i++) {
          const p = cloud[i];
          const d = 1 - intro;
          // Assemble scatter offset (deterministic).
          const a1 = Math.sin(i * 12.9898 + seedOffset) * 43758.5453;
          const r1 = a1 - Math.floor(a1);
          const a2 = Math.sin(i * 78.233 + seedOffset) * 12543.123;
          const r2 = a2 - Math.floor(a2);
          let x = p.nx * span;
          let y = p.ny * span;
          let z = p.nz * span;
          if (d > 0.001) {
            x += (r1 - 0.5) * span * 0.9 * d;
            y += (r2 - 0.5) * span * 0.9 * d;
            z += (r1 - r2) * span * 0.5 * d;
          }
          // Yaw rotation.
          const x1 = x * cosY - z * sinY;
          const z1 = x * sinY + z * cosY;
          // Pitch rotation.
          const y1 = y * cosP - z1 * sinP;
          const z2 = y * sinP + z1 * cosP;

          const persp = camZ / (camZ + z2 / span * 1.4);
          const sx = cx + x1 * persp * zoom;
          const sy = cy + y1 * persp * zoom;
          if (sx < -12 || sx > width + 12 || sy < -12 || sy > height + 12) continue;

          const depthFade = clamp01(0.5 + (persp - 0.7) * 1.2);
          let alpha = alphaMul * (0.34 + 0.5 * depthFade) * intro;
          let radius = radiusMul * (0.9 + depthFade * 1.05) * persp;

          if (pointer.active) {
            const dx = sx - pointer.x * width;
            const dy = sy - pointer.y * height;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const lens = Math.min(width, height) * 0.17;
            if (dist < lens) {
              const k = 1 - dist / lens;
              alpha = Math.min(0.95, alpha + k * 0.42 * alphaMul);
              radius += k * 1.5 * radiusMul;
            }
          }
          if (alpha <= 0.01) continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = `rgb(${p.color[0] | 0},${p.color[1] | 0},${p.color[2] | 0})`;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      projectAndDraw(ghost, 0.34 * (1 - scrollP * 0.6), 0.85, 3.7);
      projectAndDraw(primary, 1 * (1 - scrollP * 0.55), 1, 0);

      // Floating embers.
      for (const e of drift) {
        const x = ((e.x + time * 0.000012 * e.speed * 18) % 1.08) - 0.04;
        const y = ((e.y + Math.sin(time * 0.00018 + e.phase) * 0.012 + 1) % 1);
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0005 + e.phase));
        ctx.globalAlpha = 0.26 * pulse * intro;
        ctx.fillStyle = `rgb(${e.color[0] | 0},${e.color[1] | 0},${e.color[2] | 0})`;
        ctx.beginPath();
        ctx.arc(x * width, y * height - scrollY * 0.24, e.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bottom vignette for legibility of hero foot.
      ctx.globalAlpha = 1;
      const vig = ctx.createLinearGradient(0, height * 0.72, 0, height);
      vig.addColorStop(0, 'rgba(4,6,15,0)');
      vig.addColorStop(1, 'rgba(4,6,15,0.55)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, height * 0.7, width, height * 0.3);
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
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      draw(reduced ? performance.now() : performance.now());
    };

    const ro = new ResizeObserver(resize);
    ro.observe(hero);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && !reduced && !raf && !document.hidden) {
          raf = requestAnimationFrame(loop);
        }
      },
      { threshold: 0.02 },
    );
    io.observe(canvas);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointer.y = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointer.tx = pointer.x;
      pointer.ty = pointer.y;
      pointer.active = true;
      if (reduced) draw(performance.now());
    };
    const onLeave = () => {
      pointer.active = false;
      pointer.tx = 0.5;
      pointer.ty = 0.5;
      if (reduced) draw(performance.now());
    };
    const onVisibility = () => {
      if (!document.hidden && visible && !reduced && !raf) {
        raf = requestAnimationFrame(loop);
      }
    };

    hero.addEventListener('pointermove', onMove);
    hero.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);

    if ('fonts' in document) {
      (document as Document & { fonts: FontFaceSet }).fonts.ready.then(() => draw(performance.now()));
    }
    start = performance.now();
    resize();
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [lead, secondary]);

  return (
    <section className="hero" id="top" ref={heroRef} aria-labelledby="hero-title">
      <canvas ref={canvasRef} className="heroCanvas" aria-hidden="true" />
      <div className="heroShade" aria-hidden="true" />

      <div className="heroRails" aria-hidden="true">
        <span className="heroRailLabel left">MENTIX / 001</span>
        <span className="heroRailLabel right">CAMBRIDGE, MA · 2026</span>
      </div>

      <div className="heroGlass">
        <p className="heroEyebrow">
          <span className="heroEyebrowDot" aria-hidden="true" />
          Representation intelligence · Mentix Inc.
        </p>
        <h1 id="hero-title" className="heroTitle">
          Every organization knows more than it can <span className="heroAccent">see.</span>
        </h1>
        <p className="heroSub">
          Mentix builds representation intelligence. We turn documents, data, and media into
          shared maps where people and AI reason together — every conclusion tied to its evidence.
        </p>
        <div className="heroActions">
          <a className="btn btnHeroPrimary" href="#platform">
            Explore the platform <span className="btnArrow" aria-hidden="true">›</span>
          </a>
          <a className="btn btnHeroGhost" href="#contact">
            Talk to us <span className="btnArrow" aria-hidden="true">›</span>
          </a>
        </div>
      </div>

      <div className="heroFoot">
        <div className="heroChip heroChipLeft">
          <span className="chipDots" aria-hidden="true"><i /><i /><i /></span>
          <span>
            <strong>Now mapping · {lead.name}</strong>
            <small>{lead.points.toLocaleString('en-US')} records · {totalMappedRecords.toLocaleString('en-US')} in previews</small>
          </span>
        </div>
        <a className="heroScroll" href="#thesis" aria-label="Scroll to the thesis">
          <span>Scroll</span>
          <span className="heroScrollArrow" aria-hidden="true">↓</span>
        </a>
        <div className="heroChip heroChipRight">
          <span>
            <strong>Licensed from the Kellis Lab at MIT CSAIL</strong>
            <small>
              <a href={MANTIS_URL} target="_blank" rel="noopener noreferrer">Open Mantis ↗</a>
            </small>
          </span>
        </div>
      </div>
    </section>
  );
}
