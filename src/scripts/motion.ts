import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Smooth scrolling. CSS scroll-margin-top on targets keeps sections clear of the fixed header. */
if (!reduced) {
  const lenis = new Lenis({
    autoRaf: true,
    lerp: 0.1,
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
    { threshold: 0.08, rootMargin: '0px 0px -5% 0px' },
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
      const startY = vh * 0.84;
      const endY = vh * 0.3;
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
      const dur = 1600;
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
      { threshold: 0.45 },
    );
    counters.forEach((el) => {
      format(el, 0);
      io.observe(el);
    });
  }
}

/* Scroll-linked media parallax. */
const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
if (parallaxEls.length) {
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    for (const el of parallaxEls) {
      const rect = el.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      const p = Math.max(-1, Math.min(1, (center - vh / 2) / (vh / 2 + rect.height / 2)));
      el.style.setProperty('--py', p.toFixed(4));
    }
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

/* Magnetic hover for primary actions and orb pins. */
const magnets = Array.from(document.querySelectorAll<HTMLElement>('[data-magnetic]'));
if (magnets.length && !reduced && window.matchMedia('(hover: hover)').matches) {
  for (const el of magnets) {
    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      el.style.setProperty('--mx', `${(x * 10).toFixed(2)}px`);
      el.style.setProperty('--my', `${(y * 8).toFixed(2)}px`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--mx', '0px');
      el.style.setProperty('--my', '0px');
    });
  }
}

/* Subtle pointer tilt on visual frames that opt in. */
const tilts = Array.from(document.querySelectorAll<HTMLElement>('[data-tilt]'));
if (tilts.length && !reduced && window.matchMedia('(hover: hover)').matches) {
  for (const card of tilts) {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--tilt-x', `${(-y * 1.6).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${(x * 1.8).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  }
}
