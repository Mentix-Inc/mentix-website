import { useEffect, useRef, useState } from 'react';

const STEPS = [
  {
    name: 'Ingest',
    label: 'Connect',
    title: 'Mantis connects the material you already have.',
    text: 'Mantis brings documents, PDFs, tables, media, repositories, and datasets into one place and keeps the source attached to every record.',
    points: [
      'Google Workspace and Microsoft 365',
      'PDFs, images, audio, video, CSV, XLSX, H5AD',
      'GitHub, Hugging Face, web and academic search',
    ],
    ripple: [0.24, 0.68],
  },
  {
    name: 'Embed',
    label: 'Represent',
    title: 'Mantis gives every record a place in one shared Space.',
    text: 'Each source becomes a vector in one representation. Choose managed OpenAI models or serve open models privately with vLLM, Space by Space.',
    points: [
      'OpenAI chat and embeddings',
      'Private vLLM embeddings and instruct services',
      'Model selection for every Space',
    ],
    ripple: [0.42, 0.32],
  },
  {
    name: 'Map',
    label: 'See',
    title: 'Mantis makes the structure visible.',
    text: 'Clustering and layout turn thousands of dimensions into geography. Similar records gather, outliers stand apart, and every cluster gets a name.',
    points: [
      'Automatic clusters with readable names',
      'Bags, trees, floors, lasso and path exploration',
      'Every point is a real record, never a mockup',
    ],
    ripple: [0.69, 0.6],
  },
  {
    name: 'Compose',
    label: 'Ask',
    title: 'Composer and MantisGPT read the same map your team sees.',
    text: 'They search the map, highlight clusters, compare groups, and answer with citations, so people see the evidence behind every response.',
    points: [
      'Map-grounded answers with evidence links',
      'Narration, summarisation and group comparison',
      'Human-in-the-loop selection and reusable tools',
    ],
    ripple: [0.52, 0.46],
  },
  {
    name: 'Act',
    label: 'Scale',
    title: 'Teams carry the work into workflows.',
    text: 'Teams take mapped evidence into node-based workflows, scheduled runs, shared journeys, and their own products through MCP, the CLI, SDK, and API.',
    points: [
      'Visual workflows and scheduled runs',
      'Shared journeys, vignettes and reusable panels',
      'MCP server, CLI, SDK and developer API',
    ],
    ripple: [0.8, 0.34],
  },
];

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerStrength;
uniform vec2 uRipple;
uniform float uRippleT;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = r * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float heightAt(vec2 uv, float t) {
  float asp = uRes.x / uRes.y;
  vec2 p = uv * vec2(asp, 1.0) * 1.5 + vec2(t * 0.016, 0.0);
  vec2 q = vec2(
    fbm(p * 1.12 + vec2(0.0, t * 0.07)),
    fbm(p * 1.12 + vec2(5.2, -t * 0.055))
  );
  vec2 r = vec2(
    fbm(p * 1.32 + 2.5 * q + vec2(1.7, 9.2) + t * 0.032),
    fbm(p * 1.32 + 2.5 * q + vec2(8.3, 2.8) - t * 0.028)
  );
  float h = fbm(p * 1.2 + 1.8 * r + vec2(4.1, 1.3));
  h += 0.2 * sin((p.x * 1.35 + r.x * 2.3) * 3.0 + t * 0.38 + r.y * 2.0);

  vec2 puv = vec2(uv.x * asp, uv.y);
  vec2 pp = vec2(uPointer.x * asp, uPointer.y);
  float d = length(puv - pp);
  h += sin(d * 30.0 - t * 3.4) * exp(-d * 3.4) * 0.085 * uPointerStrength;

  vec2 rp = vec2(uRipple.x * asp, uRipple.y);
  float d2 = length(puv - rp);
  float age = uRippleT;
  float pulse = sin(d2 * 34.0 - age * 5.2) * exp(-d2 * 2.9) * exp(-age * 0.85) * smoothstep(0.0, 0.35, age);
  h += pulse * 0.26;
  return h;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes.xy;
  vec2 e = vec2(1.6 / uRes.x, 1.6 / uRes.y);
  float h = heightAt(uv, uTime);
  float hx = heightAt(uv + vec2(e.x, 0.0), uTime);
  float hy = heightAt(uv + vec2(0.0, e.y), uTime);
  vec2 grad = vec2(hx - h, hy - h) / e * 0.0115;
  float slope = length(grad);
  float ridge = smoothstep(0.05, 0.6, slope);
  float caustic = pow(smoothstep(0.3, 0.84, h), 2.0) * 0.75 + pow(ridge, 1.55) * 1.4;

  // Flowing caustic filaments: sharp liquid light across the swell.
  float asp = uRes.x / uRes.y;
  vec2 p = uv * vec2(asp, 1.0) * 1.5 + vec2(uTime * 0.016, 0.0);
  float fil = pow(1.0 - abs(sin((p.x * 1.8 + p.y * 1.1 + h * 3.1) * 3.2 + uTime * 0.36 + hx * 2.0)), 6.5);
  fil *= smoothstep(0.2, 0.62, h);

  vec3 deep = vec3(0.02, 0.035, 0.08);
  vec3 cobalt = vec3(0.094, 0.243, 0.98);
  vec3 cyan = vec3(0.5, 0.76, 1.0);
  vec3 ice = vec3(0.56, 0.7, 1.0);
  vec3 mint = vec3(0.498, 0.624, 0.961);

  float mixA = smoothstep(0.28, 0.84, h + grad.x * 0.7);
  vec3 base = mix(cobalt, cyan, mixA);
  base = mix(base, ice, smoothstep(0.55, 0.9, h - grad.y * 0.6) * 0.45);
  vec3 col = deep;
  col += base * caustic * 1.2;
  col += mix(ice, cyan, smoothstep(0.25, 0.8, hx)) * fil * 0.85;
  col += mix(mint, cobalt, 0.35) * pow(clamp(slope * 0.85, 0.0, 1.0), 2.4) * 0.38;

  float spec = pow(clamp(ridge * 1.5, 0.0, 1.0), 3.5);
  col += mix(mint, vec3(0.95, 0.98, 1.0), 0.6) * spec * 0.7;

  float side = smoothstep(0.0, 0.6, uv.x);
  col *= 0.52 + 0.48 * side;
  col *= 0.76 + 0.24 * smoothstep(0.0, 0.5, uv.y);

  vec2 vg = uv - 0.5;
  col *= 1.0 - dot(vg, vg) * 0.55;
  col += (hash(gl_FragCoord.xy * 0.7) - 0.5) * 0.012;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export default function LiquidBand() {
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glRef = useRef<{
    pointer: { x: number; y: number; tx: number; ty: number; strength: number; target: number };
    ripple: { x: number; y: number; t: number; trigger: boolean };
  } | null>(null);
  const hoveredRef = useRef(false);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => setVisible(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.12 },
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !visible || hovered) return;
    const timer = window.setInterval(() => {
      if (!hoveredRef.current) setActive((v) => (v + 1) % STEPS.length);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [visible, hovered, active]);

  useEffect(() => {
    const state = glRef.current;
    if (!state) return;
    const step = STEPS[active];
    state.ripple.x = step.ripple[0];
    state.ripple.y = step.ripple[1];
    state.ripple.t = 0;
    state.ripple.trigger = true;
  }, [active]);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      canvas.style.display = 'none';
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      canvas.style.display = 'none';
      return;
    }
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.style.display = 'none';
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(program, 'uRes'),
      time: gl.getUniformLocation(program, 'uTime'),
      pointer: gl.getUniformLocation(program, 'uPointer'),
      strength: gl.getUniformLocation(program, 'uPointerStrength'),
      ripple: gl.getUniformLocation(program, 'uRipple'),
      rippleT: gl.getUniformLocation(program, 'uRippleT'),
    };

    const internal = {
      pointer: { x: 0.66, y: 0.48, tx: 0.66, ty: 0.48, strength: 0.4, target: 0.4 },
      ripple: { x: 0.5, y: 0.5, t: 0, trigger: false },
    };
    glRef.current = internal;

    let raf = 0;
    let running = false;
    let time = 2.4;
    let last = performance.now();
    let width = 1;
    let height = 1;
    let visibleNow = false;

    const resize = () => {
      const rect = section.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const scale = width < 720 ? 0.56 : 0.62;
      canvas.width = Math.max(320, Math.round(width * scale));
      canvas.height = Math.max(240, Math.round(height * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      if (reduced) draw(true);
    };

    const draw = (still = false) => {
      const dt = still ? 0 : Math.min(0.05, (performance.now() - last) / 1000);
      last = performance.now();
      if (!still) time += dt;

      const p = internal.pointer;
      p.x += (p.tx - p.x) * (still ? 1 : 0.045);
      p.y += (p.ty - p.y) * (still ? 1 : 0.045);
      p.target += (0.4 - p.target) * 0.02;
      p.strength += (p.target - p.strength) * (still ? 1 : 0.05);

      if (!still && p.target < 0.5 && !reduced) {
        // Idle current so the field moves even before the pointer visits.
        const targetX = 0.64 + Math.sin(time * 0.17) * 0.17;
        const targetY = 0.46 + Math.cos(time * 0.13) * 0.15;
        p.tx += (targetX - p.tx) * 0.015;
        p.ty += (targetY - p.ty) * 0.015;
      }

      if (!still) internal.ripple.t += dt;

      gl.uniform1f(u.time, time);
      gl.uniform2f(u.pointer, p.x, p.y);
      gl.uniform1f(u.strength, p.strength);
      gl.uniform2f(u.ripple, internal.ripple.x, internal.ripple.y);
      gl.uniform1f(u.rippleT, reduced ? 0.6 : internal.ripple.t + 0.2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = () => {
      raf = 0;
      if (!running) return;
      draw();
      raf = requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (reduced || running || !visibleNow || document.hidden) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stopLoop = () => {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = section.getBoundingClientRect();
      internal.pointer.tx = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      internal.pointer.ty = Math.min(1, Math.max(0, 1 - (e.clientY - rect.top) / rect.height));
      internal.pointer.target = 1;
      if (reduced) draw(true);
    };
    const onPointerLeave = () => {
      internal.pointer.target = 0.4;
    };
    const onVisibility = () => {
      if (!document.hidden) startLoop();
      else stopLoop();
    };

    const ro = new ResizeObserver(() => resize());
    ro.observe(section);

    const io = new IntersectionObserver(
      (entries) => {
        visibleNow = Boolean(entries[0]?.isIntersecting);
        if (visibleNow) {
          if (reduced) draw(true);
          else startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(section);

    section.addEventListener('pointermove', onPointerMove);
    section.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);

    resize();
    draw(true);

    return () => {
      stopLoop();
      ro.disconnect();
      io.disconnect();
      section.removeEventListener('pointermove', onPointerMove);
      section.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      glRef.current = null;
    };
  }, []);

  const step = STEPS[active];

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    setActive((v) => (v + delta + STEPS.length) % STEPS.length);
  };

  return (
    <section className="lb" id="method" ref={sectionRef} aria-labelledby="method-title">
      <canvas ref={canvasRef} className="lbCanvas" aria-hidden="true" />
      <div className="lbShade" aria-hidden="true" />
      <div className="lbGrain" aria-hidden="true" />

      <div className="wrap lbInner">
        <div className="lbCopy">
          <p className="kEyebrow kEyebrow--light" data-reveal>
            The method
          </p>
          <h2 className="lbTitle" id="method-title" data-reveal style={{ '--d': '80ms' } as React.CSSProperties}>
            Mantis turns raw material into a map
            <br />
            that people and AI <span className="lbAccent">use together.</span>
          </h2>
          <p className="lbLead" data-reveal style={{ '--d': '140ms' } as React.CSSProperties}>
            Every source becomes a point, every point belongs to a place, and every answer points
            back to the record it came from.
          </p>

          <div
            className="lbSteps"
            role="tablist"
            aria-label="How Mantis works"
            aria-orientation="vertical"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onKeyDown={onKeyDown}
          >
            {STEPS.map((s, i) => (
              <button
                key={s.name}
                type="button"
                role="tab"
                id={`method-tab-${s.name}`}
                aria-selected={i === active}
                aria-controls="method-panel"
                tabIndex={i === active ? 0 : -1}
                className={`lbStep${i === active ? ' is-active' : ''}`}
                onClick={() => setActive(i)}
              >
                <span className="lbStepNum">0{i + 1}</span>
                <span className="lbStepName">{s.name}</span>
                <span className="lbStepLabel">{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="lbPanel" id="method-panel" role="tabpanel" aria-labelledby={`method-tab-${step.name}`}>
          <span className="lbGhostNum" aria-hidden="true">
            0{active + 1}
          </span>
          <div className="lbPanelBody" key={step.name} aria-live="polite">
            <p className="lbPanelLabel">
              Step 0{active + 1} / 05 — {step.name}
            </p>
            <h3 className="lbPanelTitle">{step.title}</h3>
            <p className="lbPanelText">{step.text}</p>
            <ul className="lbPoints">
              {step.points.map((pt) => (
                <li key={pt}>
                  <i aria-hidden="true" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="wrapWide lbFoot" aria-hidden="true">
        <span>Move your pointer through the field</span>
        <span className="lbFootDots">
          {STEPS.map((s, i) => (
            <i key={s.name} className={i === active ? 'is-on' : ''} />
          ))}
        </span>
        <span>Live liquid surface · WebGL</span>
      </div>
    </section>
  );
}
