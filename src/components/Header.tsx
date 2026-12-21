import { useEffect, useState } from 'react';
import MentixLogo from './MentixLogo';

const MANTIS_URL = 'https://mantis.csail.mit.edu/';

const LINKS = [
  { href: '#thesis', label: 'Thesis', index: '01' },
  { href: '#showcase', label: 'Showcase', index: '02' },
  { href: '#platform', label: 'Platform', index: '03' },
  { href: '#mantis', label: 'Mantis', index: '04' },
  { href: '#research', label: 'Research', index: '05' },
];

type Theme = 'light' | 'dark';

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M20 14.6A8.4 8.4 0 0 1 9.4 4a8.4 8.4 0 1 0 10.6 10.6Z" />
    </svg>
  );
}

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    const initial: Theme = current === 'dark' ? 'dark' : 'light';
    setTheme(initial);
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
    const hero = document.getElementById('top');
    const onScroll = () => {
      const heroHeight = hero ? hero.offsetHeight : window.innerHeight;
      const y = window.scrollY || document.documentElement.scrollTop;
      setSolid(y > heroHeight - 96);
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, y / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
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
      <header className={`siteHeader${solid ? ' is-solid' : ''}${open ? ' is-open' : ''}`}>
        <div className="headerBar">
          <a className="headerBrand" href="#top" aria-label="Mentix home" onClick={() => setOpen(false)}>
            <MentixLogo tone={solid || open ? 'ink' : 'paper'} />
          </a>

          <nav className="headerNav" aria-label="Primary">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} className="headerLink">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="headerActions">
            <button
              type="button"
              className="themeBtn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
            <a className="headerPill headerPillLight" href={MANTIS_URL} target="_blank" rel="noopener noreferrer">
              Open Mantis <span aria-hidden="true">›</span>
            </a>
            <a className="headerPill headerPillAccent" href="#contact">
              Talk to us <span aria-hidden="true">›</span>
            </a>
            <button
              type="button"
              className="menuBtn"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((v) => !v)}
            >
              <span className={`menuLines${open ? ' is-x' : ''}`} aria-hidden="true"><i /><i /></span>
            </button>
          </div>
        </div>
        <div className="scrollProgress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      </header>

      <div id="mobile-menu" className={`mobileMenu${open ? ' is-open' : ''}`} aria-hidden={!open}>
        <div className="mobileMenuInner">
          <nav className="mobileNav" aria-label="Mobile">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                <span className="mobileNavIndex">{l.index}</span>
                {l.label}
              </a>
            ))}
            <a href="#contact" onClick={() => setOpen(false)}>
              <span className="mobileNavIndex">06</span>
              Contact
            </a>
          </nav>
          <div className="mobileMenuFoot">
            <p>Representation intelligence for the enterprise.</p>
            <div className="mobileMenuActions">
              <a className="btn btnPrimary" href={MANTIS_URL} target="_blank" rel="noopener noreferrer">
                Open Mantis <span aria-hidden="true">›</span>
              </a>
              <a className="btn btnOutline" href="#contact" onClick={() => setOpen(false)}>
                Talk to us <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
