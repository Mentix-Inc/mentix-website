import { useEffect, useRef } from 'react';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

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

function gauss(rand: () => number) {
  const u = Math.max(1e-6, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

const VERT = `
precision highp float;
attribute vec3 aHome;
attribute vec3 aScatter;
attribute vec3 aColor;
attribute vec3 aRand;

uniform mat4 uProj;
uniform float uYaw;
uniform float uPitch;
uniform float uCamZ;
uniform float uTime;
uniform float uAssemble;
uniform float uExplode;
uniform vec2 uShift;
uniform vec2 uPointer;
uniform float uPointerOn;
uniform float uAspect;
uniform float uSize;
uniform float uDpr;

varying vec3 vColor;
varying float vAlpha;
varying float vHot;

mat2 rot(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  float d = aRand.x;

  // Assemble from a wide cloud into the map organism.
  float a = smoothstep(d * 0.42, 1.0, uAssemble * 1.32);
  a = clamp(a, 0.0, 1.0);

  // Explode outward when the page scrolls.
  float e = smoothstep(0.0, 1.0, clamp(uExplode * 1.38 - d * 0.38, 0.0, 1.0));

  vec3 pos = mix(aScatter, aHome, a);

  // Swirl while breaking apart.
  float sw = e * (0.9 + aRand.y * 1.4);
  pos.xz = rot(sw * 1.1) * pos.xz;
  pos.xy = rot(sw * 0.38) * pos.xy;
  pos = mix(pos, aScatter, e);

  // Quiet organic drift.
  float t = uTime * (0.28 + aRand.y * 0.34);
  pos += vec3(
    sin(t + aRand.y * 6.283),
    cos(t * 0.83 + aRand.x * 6.283),
    sin(t * 0.62 + pos.x * 1.4)
  ) * 0.022 * (0.4 + a);
  pos *= 1.0 + 0.026 * sin(uTime * 0.32 + aRand.y * 4.0);

  // Gentle rotation around the cloud.
  pos.xz = rot(uYaw) * pos.xz;
  pos.yz = rot(uPitch) * pos.yz;

  vec3 viewPos = vec3(pos.x, pos.y, pos.z - uCamZ);
  vec4 clip = uProj * vec4(viewPos, 1.0);

  if (clip.w < 0.08) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  clip.xy += uShift * clip.w;

  // Pointer lens: screen-space repulsion and swirl.
  vec2 ndc = clip.xy / clip.w;
  vec2 aspPtr = vec2(uPointer.x * uAspect, uPointer.y);
  vec2 aspNdc = vec2(ndc.x * uAspect, ndc.y);
  vec2 dv = aspNdc - aspPtr;
  float dist = length(dv);
  float infl = exp(-dist * dist / 0.045) * uPointerOn;
  float ring = exp(-pow(dist - 0.25, 2.0) / 0.008) * uPointerOn * 0.45;
  vec2 dir = normalize(dv + vec2(0.0001));
  vec2 tang = vec2(-dir.y, dir.x);
  vec2 off = (-dir * 0.075 + tang * 0.08) * infl + (-dir * 0.018 + tang * 0.028) * ring;
  off.x /= uAspect;
  ndc += off;
  ndc += uShift * 0.0;
  clip.xy = ndc * clip.w;

  gl_Position = clip;

  float twinkle = 0.84 + 0.16 * sin(uTime * 1.6 + aRand.y * 31.0 + aRand.x * 11.0);
  float baseSize = uSize * aRand.z * uDpr * (6.2 / max(0.65, clip.w)) * (uCamZ / 3.3);
  gl_PointSize = clamp(baseSize * (0.9 + infl * 1.5 + ring * 0.6) * twinkle, 1.0, 38.0);

  vColor = aColor * (1.02 + 0.32 * aRand.y);
  vAlpha = (0.38 + 0.62 * a) * (0.66 + 0.34 * aRand.z) * (1.0 - 0.12 * e);
  vHot = clamp(infl + ring * 0.7, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
varying float vHot;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float core = smoothstep(0.5, 0.02, r);
  float halo = exp(-r * r * 10.0) * 0.58;
  float a = (core * core * 0.94 + halo) * vAlpha;
  vec3 col = vColor * (1.12 + vHot * 0.8) + vec3(1.0, 0.97, 0.9) * pow(core, 5.0) * 0.55;
  gl_FragColor = vec4(col, a);
}
`;

function buildGeometry(total: number) {
  const rand = mulberry32(20261221);
  const home = new Float32Array(total * 3);
  const scatter = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const rands = new Float32Array(total * 3);

  const clusters = [
    { x: -0.56, y: 0.1, z: 0.02, rx: 0.42, ry: 0.24, rz: 0.16, rot: 0.35, n: 5200, c1: [0.094, 0.243, 0.98], c2: [0.5, 0.72, 1.0], lobes: 3 },
    { x: 0.34, y: 0.36, z: -0.12, rx: 0.32, ry: 0.25, rz: 0.14, rot: -0.7, n: 3400, c1: [0.498, 0.624, 0.961], c2: [0.72, 0.85, 1.0], lobes: 3 },
    { x: 0.62, y: -0.18, z: 0.16, rx: 0.26, ry: 0.16, rz: 0.11, rot: 0.2, n: 2500, c1: [0.2, 0.42, 1.0], c2: [0.55, 0.8, 1.0], lobes: 2 },
    { x: -0.18, y: -0.36, z: -0.12, rx: 0.3, ry: 0.17, rz: 0.1, rot: -0.3, n: 2300, c1: [0.12, 0.32, 0.9], c2: [0.45, 0.68, 1.0], lobes: 2 },
    { x: 0.04, y: 0.56, z: 0.14, rx: 0.2, ry: 0.12, rz: 0.08, rot: 0.9, n: 1400, c1: [0.5, 0.86, 1.0], c2: [0.094, 0.243, 0.98], lobes: 2 },
    { x: -0.82, y: -0.28, z: -0.14, rx: 0.18, ry: 0.13, rz: 0.08, rot: 0.6, n: 1100, c1: [0.56, 0.76, 1.0], c2: [0.36, 0.58, 1.0], lobes: 2 },
    { x: 0.86, y: 0.4, z: 0.06, rx: 0.16, ry: 0.12, rz: 0.08, rot: -0.4, n: 900, c1: [0.86, 0.94, 1.0], c2: [0.72, 0.86, 1.0], lobes: 2 },
    { x: -0.2, y: 0.08, z: 0.2, rx: 0.34, ry: 0.27, rz: 0.12, rot: 0.1, n: 2800, c1: [0.16, 0.36, 0.98], c2: [0.56, 0.7, 1.0], lobes: 3 },
  ];

  let i = 0;
  for (const c of clusters) {
    const lobeCenters = Array.from({ length: c.lobes }, (_, k) => {
      const ang = (k / c.lobes) * Math.PI * 2 + rand() * 1.4;
      const rad = c.lobes === 1 ? 0 : 0.28 + rand() * 0.32;
      return {
        x: c.x + Math.cos(ang) * c.rx * rad,
        y: c.y + Math.sin(ang) * c.ry * rad,
        z: c.z + (rand() - 0.5) * c.rz * 1.3,
        rx: c.rx * (0.36 + rand() * 0.2),
        ry: c.ry * (0.36 + rand() * 0.2),
      };
    });
    for (let k = 0; k < c.n && i < total; k++, i++) {
      const lobe = lobeCenters[Math.floor(rand() * lobeCenters.length)];
      const halo = rand() < 0.085;
      const spread = halo ? 1.65 : 1;
      const g1 = clamp(gauss(rand), -2.35, 2.35) * spread;
      const g2 = clamp(gauss(rand), -2.35, 2.35) * spread;
      let px = g1 * lobe.rx * 0.5;
      let py = g2 * lobe.ry * 0.5;
      const cosR = Math.cos(c.rot);
      const sinR = Math.sin(c.rot);
      const rx = px * cosR - py * sinR;
      const ry = px * sinR + py * cosR;
      const x = lobe.x + rx;
      const y = lobe.y + ry + Math.sin(x * 2.1 + c.rot) * 0.05;
      const z = lobe.z + clamp(gauss(rand), -2, 2) * c.rz * 0.45 + Math.sin(y * 2.4) * 0.03;

      home[i * 3] = x;
      home[i * 3 + 1] = y;
      home[i * 3 + 2] = z;

      const t = clamp(0.5 + 0.5 * Math.sin(x * 3.1 + y * 2.3 + rand() * 2.2), 0, 1);
      const shade = 0.72 + 0.4 * clamp((z + c.rz) / (c.rz * 2), 0, 1);
      colors[i * 3] = (c.c1[0] + (c.c2[0] - c.c1[0]) * t) * shade;
      colors[i * 3 + 1] = (c.c1[1] + (c.c2[1] - c.c1[1]) * t) * shade;
      colors[i * 3 + 2] = (c.c1[2] + (c.c2[2] - c.c1[2]) * t) * shade;

      const spark = rand() < 0.055;
      rands[i * 3] = rand();
      rands[i * 3 + 1] = rand();
      rands[i * 3 + 2] = spark ? 1.9 + rand() * 0.7 : 0.5 + rand() * 0.62;
    }
  }

  // Far star dust.
  while (i < total) {
    const theta = rand() * Math.PI * 2;
    const zc = rand() * 2 - 1;
    const r = Math.sqrt(1 - zc * zc);
    const rad = 1.35 + Math.pow(rand(), 0.7) * 2.6;
    home[i * 3] = Math.cos(theta) * r * rad;
    home[i * 3 + 1] = Math.sin(theta) * r * rad * 0.72;
    home[i * 3 + 2] = zc * rad * 0.6;

    const cool = rand();
    colors[i * 3] = 0.52 + cool * 0.28;
    colors[i * 3 + 1] = 0.62 + cool * 0.22;
    colors[i * 3 + 2] = 0.85 + cool * 0.15;

    rands[i * 3] = rand();
    rands[i * 3 + 1] = rand();
    rands[i * 3 + 2] = 0.32 + rand() * 0.55;
    i++;
  }

  // Scatter targets for the explosion and the opening assembly.
  for (let k = 0; k < total; k++) {
    const theta = rand() * Math.PI * 2;
    const zc = rand() * 2 - 1;
    const rr = Math.sqrt(1 - zc * zc);
    const rad = 0.85 + Math.pow(rand(), 0.7) * 2.15;
    scatter[k * 3] = Math.cos(theta) * rr * rad * 1.12 + (rand() - 0.5) * 0.35;
    scatter[k * 3 + 1] = Math.sin(theta) * rr * rad * 0.86 + (rand() - 0.5) * 0.35;
    scatter[k * 3 + 2] = zc * rad * (0.45 + rand() * 0.25);
  }

  return { home, scatter, colors, rands };
}

export default function CosmosHero() {
  const wrapRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const tagsRef = useRef<HTMLDivElement | null>(null);
  const footRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const sticky = stickyRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !sticky || !canvas) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });

    let raf = 0;
    let visible = true;
    let disposed = false;
    let removeGlListeners: (() => void) | null = null;

    const TOTAL = 22000;
    const copyEl = copyRef.current;
    const tagsEl = tagsRef.current;
    const footEl = footRef.current;
    const revealEl = revealRef.current;

    const applyCopy = (p: number) => {
      if (!copyEl) return;
      const fade = clamp(1 - p * 2.7, 0, 1);
      const shift = -p * 84;
      copyEl.style.opacity = String(fade);
      copyEl.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      copyEl.style.filter = p > 0.45 ? `blur(${((p - 0.45) * 14).toFixed(1)}px)` : 'none';
      if (tagsEl) {
        tagsEl.style.opacity = String(clamp(1 - p * 3.4, 0, 1));
      }
      if (footEl) {
        footEl.style.opacity = String(clamp(1 - p * 3.1, 0, 1));
        footEl.style.transform = `translate3d(0, ${(p * 30).toFixed(1)}px, 0)`;
      }
      if (revealEl) {
        const rv = reduced ? 0 : Math.max(0, Math.sin(clamp((p - 0.24) / 0.44, 0, 1) * Math.PI));
        revealEl.style.opacity = String(rv * 0.96);
        revealEl.style.transform = `translate3d(0, ${((1 - rv) * 28).toFixed(1)}px, 0) scale(${(0.97 + rv * 0.03).toFixed(3)})`;
      }
    };

    if (!gl) {
      canvas.style.display = 'none';
      applyCopy(0);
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
      applyCopy(0);
      return;
    }
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.style.display = 'none';
      applyCopy(0);
      return;
    }
    gl.useProgram(program);

    const geom = buildGeometry(TOTAL);
    const setupAttr = (name: string, data: Float32Array, size: number) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      return buf;
    };
    const buffers = [
      setupAttr('aHome', geom.home, 3),
      setupAttr('aScatter', geom.scatter, 3),
      setupAttr('aColor', geom.colors, 3),
      setupAttr('aRand', geom.rands, 3),
    ];

    const loc = {
      proj: gl.getUniformLocation(program, 'uProj'),
      yaw: gl.getUniformLocation(program, 'uYaw'),
      pitch: gl.getUniformLocation(program, 'uPitch'),
      camZ: gl.getUniformLocation(program, 'uCamZ'),
      time: gl.getUniformLocation(program, 'uTime'),
      assemble: gl.getUniformLocation(program, 'uAssemble'),
      explode: gl.getUniformLocation(program, 'uExplode'),
      shift: gl.getUniformLocation(program, 'uShift'),
      pointer: gl.getUniformLocation(program, 'uPointer'),
      pointerOn: gl.getUniformLocation(program, 'uPointerOn'),
      aspect: gl.getUniformLocation(program, 'uAspect'),
      size: gl.getUniformLocation(program, 'uSize'),
      dpr: gl.getUniformLocation(program, 'uDpr'),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    let width = 1;
    let height = 1;
    let dpr = 1;
    let aspect = 1;
    let time = 0;
    let last = performance.now();
    let start = last;

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, target: 0 };
    const scroll = { p: 0, yaw: 0 };

    const resize = () => {
      const rect = sticky.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, width < 720 ? 1.5 : 1.75);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      aspect = width / height;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniformMatrix4fv(loc.proj, false, perspective((42 * Math.PI) / 180, aspect, 0.1, 40));
      gl.uniform1f(loc.aspect, aspect);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.size, width < 720 ? 1.85 : 1.55);
      if (reduced) drawFrame(performance.now(), true);
    };

    const readScroll = () => {
      const rect = wrap.getBoundingClientRect();
      const total = Math.max(1, wrap.offsetHeight - window.innerHeight);
      scroll.p = clamp(-rect.top / total, 0, 1);
    };

    const drawFrame = (now: number, still = false) => {
      const dt = still ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!still) time += dt;

      const elapsed = now - start;
      const assemble = reduced ? 1 : easeOutCubic(clamp(elapsed / 2600, 0, 1));
      const p = scroll.p;
      const explode = reduced ? 0 : smoothstep(0.08, 0.95, p);

      pointer.x += (pointer.tx - pointer.x) * (still ? 1 : 0.075);
      pointer.y += (pointer.ty - pointer.y) * (still ? 1 : 0.075);
      pointer.on += (pointer.target - pointer.on) * (still ? 1 : 0.07);

      const tsec = reduced ? 0 : time;
      const yaw = tsec * 0.05 + scroll.yaw + p * 1.3 + pointer.x * 0.09;
      const pitch = -0.2 + Math.sin(tsec * 0.12) * 0.045 + p * 0.22 + pointer.y * 0.07;
      const camZ = 3.3 + explode * 1.15 + (assemble < 1 ? (1 - assemble) * 0.6 : 0);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniformMatrix4fv(loc.proj, false, perspective((42 * Math.PI) / 180, aspect, 0.1, 40));
      gl.uniform1f(loc.yaw, yaw);
      gl.uniform1f(loc.pitch, pitch);
      gl.uniform1f(loc.camZ, camZ);
      gl.uniform1f(loc.time, tsec);
      gl.uniform1f(loc.assemble, assemble);
      gl.uniform1f(loc.explode, explode);
      gl.uniform1f(loc.pointerOn, pointer.on);
      gl.uniform2f(loc.pointer, pointer.x, pointer.y);
      gl.uniform1f(loc.aspect, aspect);
      gl.uniform1f(loc.dpr, dpr);
      gl.uniform1f(loc.size, width < 720 ? 1.85 : 1.55);

      const shiftX = width < 720 ? 0.04 : 0.33 - explode * 0.12;
      const shiftY = width < 720 ? 0.4 : 0.04;
      gl.uniform2f(loc.shift, shiftX, shiftY);

      const count = width < 720 ? 13000 : TOTAL;
      gl.drawArrays(gl.POINTS, 0, count);
      applyCopy(p);
    };

    const loop = (now: number) => {
      raf = 0;
      if (disposed) return;
      readScroll();
      drawFrame(now);
      if (!reduced && visible && !document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    };

    const kick = () => {
      if (!raf && !reduced && visible && !document.hidden && !disposed) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onScroll = () => {
      if (reduced) {
        readScroll();
        drawFrame(performance.now(), true);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = sticky.getBoundingClientRect();
      pointer.tx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.ty = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      pointer.target = 1;
    };
    const onPointerLeave = () => {
      pointer.target = 0;
      pointer.tx = 0;
      pointer.ty = 0;
    };
    const onVisibility = () => {
      if (!document.hidden) kick();
    };
    const onResize = () => {
      resize();
      if (!reduced) {
        readScroll();
        drawFrame(performance.now(), true);
      }
    };

    resize();
    readScroll();
    applyCopy(scroll.p);
    if (reduced) {
      drawFrame(performance.now(), true);
    } else {
      raf = requestAnimationFrame(loop);
    }

    const ro = new ResizeObserver(onResize);
    ro.observe(sticky);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible) kick();
      },
      { threshold: 0.01 },
    );
    io.observe(wrap);

    wrap.addEventListener('pointermove', onPointerMove);
    wrap.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    if ('fonts' in document) {
      (document as Document & { fonts: FontFaceSet }).fonts.ready.then(() => {
        if (!disposed && !reduced) {
          start = performance.now();
          kick();
        }
      });
    }

    removeGlListeners = () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener('pointermove', onPointerMove);
      wrap.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };

    return () => {
      disposed = true;
      removeGlListeners?.();
    };
  }, []);

  return (
    <section className="hx" id="top" ref={wrapRef} aria-labelledby="hero-title">
      <div className="hxSticky" ref={stickyRef}>
        <div className="hxAuras" aria-hidden="true">
          <span className="hxAura hxAura--blue" />
          <span className="hxAura hxAura--lime" />
          <span className="hxAura hxAura--amber" />
        </div>
        <div className="hxMark" aria-hidden="true">
          MENTIX
        </div>
        <canvas ref={canvasRef} className="hxCanvas" aria-hidden="true" />
        <div className="hxGrain" aria-hidden="true" />
        <div className="hxVignette" aria-hidden="true" />
        <div className="hxRails" aria-hidden="true">
          <span className="hxRail hxRail--l">MENTIX / 001</span>
          <span className="hxRail hxRail--r">CAMBRIDGE, MA · 2026</span>
        </div>

        <div className="hxUi">
          <div className="wrap hxCopy" ref={copyRef}>
            <p className="hxEyebrow heroIn" style={{ '--d': '80ms' } as React.CSSProperties}>
              <span className="hxPulse" aria-hidden="true" />
              Representation intelligence · Mentix Inc.
            </p>
            <h1 id="hero-title" className="hxTitle">
              <span className="hxLine heroIn" style={{ '--d': '180ms' } as React.CSSProperties}>
                Every organization
              </span>
              <span className="hxLine heroIn" style={{ '--d': '280ms' } as React.CSSProperties}>
                knows more than
              </span>
              <span className="hxLine heroIn" style={{ '--d': '380ms' } as React.CSSProperties}>
                it can <span className="hxAccent">see.</span>
              </span>
            </h1>
            <p className="hxSub heroIn" style={{ '--d': '520ms' } as React.CSSProperties}>
              Mentix builds representation intelligence. We turn documents, data, and media into
              shared maps where people and AI reason together — every conclusion tied to its
              evidence.
            </p>
            <div className="hxActions heroIn" style={{ '--d': '620ms' } as React.CSSProperties}>
              <a className="mxBtn mxBtn--ivory" href="#platform">
                Explore the platform <span aria-hidden="true">↗</span>
              </a>
              <a className="mxBtn mxBtn--glass" href="#contact">
                Talk to us <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>

          <div className="hxTags" ref={tagsRef} aria-hidden="true">
            <span className="hxTag" style={{ left: '66%', top: '14%' }}>
              <i style={{ background: '#8fe3ff' }} />
              COVID-19 PBMC <b>59,572</b>
            </span>
            <span className="hxTag" style={{ left: '82%', top: '27%' }}>
              <i style={{ background: '#8fb0ff' }} />
              SEA-AD <b>156,313</b>
            </span>
            <span className="hxTag" style={{ left: '64%', top: '45%' }}>
              <i style={{ background: '#7f9ff5' }} />
              Kinase inhibitors <b>26,970</b>
            </span>
            <span className="hxTag" style={{ left: '80%', top: '60%' }}>
              <i style={{ background: '#dbe6ff' }} />
              S&amp;P 500 <b>14,207</b>
            </span>
          </div>
        </div>

        <div className="hxReveal" ref={revealRef} aria-hidden="true">
          <p>
            When knowledge becomes a map,
            <br />
            people stop searching and <span className="hxRevealAccent">start seeing.</span>
          </p>
        </div>

        <div className="hxFoot" ref={footRef}>
          <div className="hxLive">
            <span className="hxLiveDot" aria-hidden="true" />
            <span>
              Now mapping <b>COVID-19 PBMC</b>
            </span>
            <span className="hxLiveMeta">59,572 records · open map</span>
          </div>
          <a className="hxScroll" href="#thesis">
            <span>Scroll to explore</span>
            <i aria-hidden="true">↓</i>
          </a>
          <p className="hxMit">
            Mantis is our licensed technology, developed at the Kellis Lab at MIT CSAIL. Mentix Inc.
            is an independent company.
          </p>
        </div>
      </div>
    </section>
  );
}
