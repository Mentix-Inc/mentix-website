import { useEffect, useState } from 'react';

const MANTIS_URL = 'https://mantis.csail.mit.edu/';

const LINKS = [
  { href: '#demos', label: 'Solutions', id: 'demos' },
  { href: '#platform', label: 'Platform', id: 'platform' },
  { href: '#spaces', label: 'Live previews', id: 'spaces' },
  { href: '#mantis', label: 'Mantis', id: 'mantis' },
  { href: '#services', label: 'Services', id: 'services' },
  { href: '#partners', label: 'Partners', id: 'partners' },
  { href: '#research', label: 'Origin', id: 'research' },
];

const DOTS = [
  { href: '#top', label: 'Top', id: 'top' },
  { href: '#demos', label: 'Solutions', id: 'demos' },
  { href: '#platform', label: 'Platform', id: 'platform' },
  { href: '#spaces', label: 'Live previews', id: 'spaces' },
  { href: '#map', label: 'The map', id: 'map' },
  { href: '#mantis', label: 'Mantis', id: 'mantis' },
  { href: '#method', label: 'The method', id: 'method' },
  { href: '#thesis', label: 'Why it works', id: 'thesis' },
  { href: '#engage', label: 'How we work', id: 'engage' },
  { href: '#services', label: 'Services', id: 'services' },
  { href: '#scope', label: 'Scope a project', id: 'scope' },
  { href: '#stack', label: 'Stack builder', id: 'stack' },
  { href: '#partners', label: 'Partners', id: 'partners' },
  { href: '#research', label: 'Origin', id: 'research' },
  { href: '#contact', label: 'Contact', id: 'contact' },
];

type Theme = 'light' | 'dark';

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.6v2.6M12 18.8v2.6M2.6 12h2.6M18.8 12h2.6M5.2 5.2l1.8 1.8M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20.4 14.8A8.6 8.6 0 0 1 9.2 3.6a8.6 8.6 0 1 0 11.2 11.2Z" />
    </svg>
  );
}

export default function SiteHeader() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const [dotActive, setDotActive] = useState('top');
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === 'dark' ? 'dark' : 'light');
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('mentix-theme', next);
    } catch {
      // Storage can be blocked; the toggle still works for this page view.
    }
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#060a18' : '#f4f6fb';
  };

  useEffect(() => {
    const onScroll = () => {
      setSolid((window.scrollY || document.documentElement.scrollTop) > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = DOTS.map((l) => l.id);
    const sections = ids.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (!sections.length) return;
    const known = new Set(LINKS.map((l) => l.id));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setDotActive(entry.target.id);
            setActive(known.has(entry.target.id) ? entry.target.id : '');
          }
        }
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open);
    return () => document.documentElement.classList.remove('menu-open');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <header className={`mh${solid ? ' is-solid' : ''}${open ? ' is-open' : ''}`}>
        <div className="mhBar">
          <a className="mhBrand" href="#top" aria-label="Mentix — home" onClick={() => setOpen(false)}>
            <img className="mhMark mhMarkPaper" src="/brand/mantis-mark-light.png" alt="" width={30} height={30} />
            <img className="mhMark mhMarkInk" src="/brand/mantis-mark.png" alt="" width={30} height={30} />
            <span className="mhWord">Mentix</span>
          </a>

          <nav className="mhNav" aria-label="Primary">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className={`mhLink${active === l.id ? ' is-active' : ''}`}
                aria-current={active === l.id ? 'location' : undefined}
              >
                {l.label}
              </a>
            ))}
          </nav>

          <div className="mhActions">
            <button
              type="button"
              className="mhTheme"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <a className="mhCta" href="#contact">
              Talk to us <span aria-hidden="true">↗</span>
            </a>
            <button
              type="button"
              className="mhMenuBtn"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((v) => !v)}
            >
              <span className={`mhMenuLines${open ? ' is-x' : ''}`} aria-hidden="true">
                <i />
                <i />
              </span>
            </button>
          </div>
        </div>
      </header>

      <nav className="mhDots" aria-label="Section progress">
        {DOTS.map((d) => (
          <a
            key={d.href}
            href={d.href}
            className={`mhDot${dotActive === d.id ? ' is-active' : ''}`}
            aria-label={d.label}
            title={d.label}
            aria-current={dotActive === d.id ? 'location' : undefined}
          />
        ))}
      </nav>

      <div id="mobile-menu" className={`mhMobile${open ? ' is-open' : ''}`} aria-hidden={!open}>
        <div className="mhMobileInner">
          <nav className="mhMobileNav" aria-label="Mobile">
            {LINKS.map((l, i) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                <span className="mhMobileNum">0{i + 1}</span>
                {l.label}
                <span className="mhMobileArrow" aria-hidden="true">↗</span>
              </a>
            ))}
          </nav>
          <div className="mhMobileFoot">
            <p className="mhMobileNote">
              Mantis is our licensed technology, developed at the Kellis Lab at MIT CSAIL. Mentix Inc. is an
              independent company.
            </p>
            <div className="mhMobileActions">
              <a className="mxBtn mxBtn--cobalt" href={MANTIS_URL} target="_blank" rel="noopener noreferrer">
                Open Mantis <span aria-hidden="true">↗</span>
              </a>
              <a className="mxBtn mxBtn--ghost" href="#contact" onClick={() => setOpen(false)}>
                Talk to us <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
