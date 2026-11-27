import React, { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useFrame, useLayout } from '../lib/motion';
import ThemeToggle from './ThemeToggle';

const GITEE_PATH =
  'M11.984 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.016 0zm6.09 5.333c.328 0 .593.266.592.593v1.482a.594.594 0 0 1-.593.592H9.777c-.982 0-1.778.796-1.778 1.778v5.63c0 .327.266.592.593.592h5.63c.982 0 1.778-.796 1.778-1.778v-.296a.593.593 0 0 0-.592-.593h-4.15a.592.592 0 0 1-.592-.592v-1.482a.593.593 0 0 1 .593-.592h6.815c.327 0 .593.265.593.592v3.408a4 4 0 0 1-4 4H5.926a.593.593 0 0 1-.593-.593V9.778a4.444 4.444 0 0 1 4.445-4.444h8.296Z';
const GITHUB_PATH =
  'M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z';

const SECTIONS = [
  { id: 'hero', label: '首页' },
  { id: 'projects', label: '开源项目' },
];
const DROMARA = 'https://gitee.com/dromara';

const Navbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);
  const progressRef = useRef<HTMLSpanElement>(null);
  const maxScroll = useRef(0);

  useLayout(() => {
    maxScroll.current = document.documentElement.scrollHeight - window.innerHeight;
  });

  useEffect(() => {
    const id = window.setTimeout(() => setEntered(true), 1300);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Step aside while the reader scrolls down, come back as soon as they scroll up.
  useFrame((f) => {
    let next = hiddenRef.current;
    if (f.scrollY < 120 || f.velocity < -1.5) next = false;
    else if (f.velocity > 3) next = true;
    if (next !== hiddenRef.current) {
      hiddenRef.current = next;
      setHidden(next);
    }
    const bar = progressRef.current;
    if (bar) {
      const max = maxScroll.current;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, f.scrollY / max).toFixed(4) : 0})`;
    }
  });

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    if (id === 'hero') window.scrollTo({ top: 0, behavior: 'smooth' });
    else document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <span ref={progressRef} className="page-progress" aria-hidden="true" />

      <nav className={`nav ${entered ? 'is-in' : ''} ${hidden && !open ? 'is-hidden' : ''}`} aria-label="主导航">
        <div className="nav-bar">
          <a href="#hero" onClick={go('hero')} className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="" className="h-8 w-8" />
            <span className="text-[17px] font-semibold tracking-[0.06em] text-yoma-ink">优迈空间</span>
          </a>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-8 md:flex">
              {SECTIONS.map((s) => (
                <a key={s.id} href={`#${s.id}`} onClick={go(s.id)} className="nav-link">
                  {s.label}
                </a>
              ))}
              <a href={DROMARA} target="_blank" rel="noreferrer" className="nav-link">
                Dromara 社区
              </a>
              <span className="flex items-center gap-2">
                <a href="https://gitee.com/bryan31" target="_blank" rel="noreferrer" className="nav-icon" aria-label="Gitee" title="Gitee">
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
                    <path d={GITEE_PATH} />
                  </svg>
                </a>
                <a href="https://github.com/bryan31" target="_blank" rel="noreferrer" className="nav-icon" aria-label="GitHub" title="GitHub">
                  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
                    <path d={GITHUB_PATH} />
                  </svg>
                </a>
              </span>
            </div>

            {/* One toggle for every width: beside the links on desktop, beside the menu button on phones. */}
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setOpen(!open)}
              className="nav-icon nav-toggle"
              aria-label={open ? '关闭菜单' : '打开菜单'}
              aria-expanded={open}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      <div className={`menu md:hidden ${open ? 'is-open' : ''}`} aria-hidden={!open}>
        {SECTIONS.map((s, i) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={go(s.id)}
            className="menu-link"
            style={{ '--i': i } as React.CSSProperties}
            tabIndex={open ? 0 : -1}
          >
            {s.label}
          </a>
        ))}
        <a href={DROMARA} target="_blank" rel="noreferrer" className="menu-link" style={{ '--i': 2 } as React.CSSProperties} tabIndex={open ? 0 : -1}>
          Dromara 社区
        </a>
        <a href="https://gitee.com/bryan31" target="_blank" rel="noreferrer" className="menu-link" style={{ '--i': 3 } as React.CSSProperties} tabIndex={open ? 0 : -1}>
          Gitee
        </a>
        <a href="https://github.com/bryan31" target="_blank" rel="noreferrer" className="menu-link" style={{ '--i': 4 } as React.CSSProperties} tabIndex={open ? 0 : -1}>
          GitHub
        </a>
      </div>
    </>
  );
};

export default Navbar;
