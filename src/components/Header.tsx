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

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState(0);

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
