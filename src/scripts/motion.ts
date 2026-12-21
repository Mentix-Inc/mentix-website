import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Smooth scrolling. CSS scroll-margin-top on targets keeps sections clear of the fixed header. */
if (!reduced) {
  const lenis = new Lenis({
    autoRaf: true,
    lerp: 0.11,
    anchors: true,
  });
  (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
}

/* Reveal elements as they enter the viewport. */
const revealEls = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
if (reduced || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  );
  revealEls.forEach((el) => io.observe(el));
}

/* Word-by-word highlight tied to scroll progress. */
const wordsBlock = document.querySelector<HTMLElement>('[data-words]');
if (wordsBlock) {
  const words = Array.from(wordsBlock.querySelectorAll<HTMLElement>('.w'));
  if (reduced || !('IntersectionObserver' in window)) {
    words.forEach((w) => w.classList.add('on'));
  } else {
    wordsBlock.classList.add('is-ready');
    let ticking = false;
    const update = () => {
      ticking = false;
      const rect = wordsBlock.getBoundingClientRect();
      const vh = window.innerHeight;
      const startY = vh * 0.82;
      const endY = vh * 0.34;
      const raw = (startY - rect.top) / Math.max(1, rect.height + (startY - endY));
      const p = Math.min(1, Math.max(0, raw));
      const active = Math.round(p * words.length);
      for (let i = 0; i < words.length; i++) {
        words[i].classList.toggle('on', i < active);
      }
      if (p >= 1) words.forEach((w) => w.classList.add('on'));
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }
}

/* Count-up stats. */
const counters = Array.from(document.querySelectorAll<HTMLElement>('[data-count]'));
if (counters.length) {
  const format = (el: HTMLElement, value: number) => {
    el.textContent = Math.round(value).toLocaleString('en-US');
  };
  if (reduced || !('IntersectionObserver' in window)) {
    counters.forEach((el) => format(el, Number(el.dataset.count) || 0));
  } else {
    const animate = (el: HTMLElement) => {
      const target = Number(el.dataset.count) || 0;
      const t0 = performance.now();
      const dur = 1500;
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        format(el, target * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            animate(entry.target as HTMLElement);
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.5 },
    );
    counters.forEach((el) => {
      format(el, 0);
      io.observe(el);
    });
  }
}

/* Research trace SVG: draw lines in when the figure enters view. */
const trace = document.querySelector<SVGSVGElement>('[data-trace]');
if (trace) {
  if (reduced || !('IntersectionObserver' in window)) {
    trace.classList.add('is-drawn');
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          trace.classList.add('is-drawn');
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(trace);
  }
}

/* Subtle pointer tilt on cards that opt in. */
const tilts = Array.from(document.querySelectorAll<HTMLElement>('[data-tilt]'));
if (tilts.length && !reduced && window.matchMedia('(hover: hover)').matches) {
  for (const card of tilts) {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--tilt-x', `${(-y * 2.4).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${(x * 2.8).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  }
}
