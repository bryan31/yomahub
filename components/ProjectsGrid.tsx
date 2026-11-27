import React, { useEffect, useRef, useState } from 'react';
import ProjectCard from './ProjectCard';
import { GOTO_PROJECT } from './Ecosystem';
import { PROJECTS } from '../constants';
import { useFrame, useLayout, clamp, damp, prefersReducedMotion } from '../lib/motion';
import { hexToTriple } from '../lib/color';

const TITLE = '生态全景'.split('');

/*
 * The project stream.
 *
 * Wide screens: the section is as tall as the track is long, its content is pinned,
 * and vertical scrolling slides the track sideways – one project after another comes past.
 * Narrow / short screens and reduced motion: the same panels simply stack.
 *
 * Either way each panel gets --d / --ad (its distance from the viewport centre) every frame;
 * the CSS in index.css turns those two numbers into all of the panel's motion.
 */
const ProjectsGrid: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const panelRefs = useRef<(HTMLElement | null)[]>([]);

  const [stream, setStream] = useState(false);
  const [active, setActive] = useState(-1);
  const [pinned, setPinned] = useState(false);
  const [seen, setSeen] = useState(false);

  const geo = useRef({
    ready: false,
    stream: false,
    top: 0,
    height: 0,
    scrollLen: 0,
    viewW: 1, // width of the pinned viewport (excludes a classic scrollbar)
    centers: [] as number[], // panel centres: x within the track (stream) or y on the page (stack)
    x: 0,
    last: [] as number[],
    active: -1,
    pinned: false,
    seen: false,
  });

  const measure = () => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const g = geo.current;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const wantStream = vw >= 960 && vh >= 620 && !prefersReducedMotion();
    if (wantStream !== g.stream) {
      // Switch layout first; the effect below measures again once the new classes are in the DOM.
      g.stream = wantStream;
      g.ready = false;
      setStream(wantStream);
      return;
    }

    g.viewW = section.clientWidth || vw;
    if (g.stream) {
      g.scrollLen = Math.max(0, track.scrollWidth - g.viewW);
      section.style.height = `${vh + g.scrollLen}px`;
      g.centers = panelRefs.current.map((el) => (el ? el.offsetLeft + el.offsetWidth / 2 : 0));
    } else {
      section.style.height = '';
      track.style.transform = '';
      g.scrollLen = 0;
      g.centers = panelRefs.current.map((el) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        return r.top + r.height / 2 + window.scrollY;
      });
    }
    g.top = section.getBoundingClientRect().top + window.scrollY;
    g.height = section.offsetHeight;
    g.ready = true;
  };

  useLayout(measure);
  useEffect(measure, [stream]);

  useFrame((f) => {
    const g = geo.current;
    const track = trackRef.current;
    if (!g.ready || !track) return;

    const rel = f.scrollY - g.top;
    const near = rel > -f.vh * 1.2 && rel < g.height + f.vh * 0.2;
    let nextPinned = false;
    let nextActive = -1;

    if (g.stream) {
      const target = clamp(rel, 0, g.scrollLen);
      g.x = Math.abs(target - g.x) < 0.05 ? target : damp(g.x, target, 0.16, f.dt);
      nextPinned = rel >= -f.vh * 0.45 && rel <= g.scrollLen + f.vh * 0.4;
    }

    if (near) {
      if (g.stream) track.style.transform = `translate3d(${(-g.x).toFixed(2)}px,0,0)`;

      let best = Infinity;
      for (let i = 0; i < panelRefs.current.length; i++) {
        const el = panelRefs.current[i];
        if (!el) continue;
        const raw = g.stream
          ? (g.centers[i] - g.x - g.viewW / 2) / g.viewW
          : (g.centers[i] - f.scrollY - f.vh / 2) / f.vh;
        const d = clamp(raw, -1.4, 1.4);
        if (Math.abs(d - (g.last[i] ?? 9)) > 0.0008) {
          g.last[i] = d;
          el.style.setProperty('--d', d.toFixed(4));
          el.style.setProperty('--ad', Math.abs(d).toFixed(4));
        }
        if (Math.abs(raw) < best) {
          best = Math.abs(raw);
          nextActive = i;
        }
      }
      if (g.stream) {
        // Still on the title until the first project is clearly on its way to the centre.
        if (!nextPinned || (nextActive === 0 && best > 0.32)) nextActive = -1;
      } else if (best > 0.6) {
        nextActive = -1;
      }

      if (g.stream && fillRef.current) {
        fillRef.current.style.transform = `scaleX(${g.scrollLen ? (g.x / g.scrollLen).toFixed(4) : 0})`;
      }
    }

    if (nextActive !== g.active) {
      g.active = nextActive;
      setActive(nextActive);
    }
    if (nextPinned !== g.pinned) {
      g.pinned = nextPinned;
      setPinned(nextPinned);
    }
    if (!g.seen && rel > -f.vh * 0.55) {
      g.seen = true;
      setSeen(true);
    }
  });

  // The page's ambient glow takes the colour of whichever project is on stage.
  useEffect(() => {
    const backdrop = document.getElementById('backdrop');
    if (!backdrop) return;
    if (active >= 0) backdrop.style.setProperty('--tint', PROJECTS[active].theme.accent);
    else backdrop.style.removeProperty('--tint');
    backdrop.classList.toggle('is-focus', active >= 0);
  }, [active]);

  const jump = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const g = geo.current;
    if (g.stream) {
      window.scrollTo({ top: g.top + clamp(g.centers[index] - g.viewW / 2, 0, g.scrollLen), behavior });
    } else {
      panelRefs.current[index]?.scrollIntoView({ behavior, block: 'center' });
    }
  };

  // The orbiting projects in the hero send visitors here.
  useEffect(() => {
    const onGoto = (e: Event) => {
      const index = PROJECTS.findIndex((p) => p.id === (e as CustomEvent<string>).detail);
      if (index >= 0) jump(index);
    };
    window.addEventListener(GOTO_PROJECT, onGoto);
    return () => window.removeEventListener(GOTO_PROJECT, onGoto);
  }, []);

  // Keyboard focus landing on a panel that is off to the side brings that panel to the centre.
  const onFocus = (e: React.FocusEvent) => {
    if (!geo.current.stream) return;
    if (!(e.target as Element).matches(':focus-visible')) return; // pointer clicks keep the stream where it is
    const index = panelRefs.current.findIndex((el) => el?.contains(e.target as Node));
    if (index >= 0 && Math.abs(geo.current.last[index] ?? 0) > 0.2) jump(index, 'auto');
  };

  const railAccent =
    active >= 0 ? ({ '--accent': hexToTriple(PROJECTS[active].theme.accent) } as React.CSSProperties) : undefined;

  return (
    <section
      ref={sectionRef}
      id="projects"
      className={`stream ${stream ? 'is-stream' : 'is-stack'} ${pinned ? 'is-pinned' : ''} ${seen ? 'is-seen' : ''}`}
    >
      <div className="stream-sticky">
        <div ref={trackRef} className="stream-track" onFocus={onFocus}>
          <header className="stream-title">
            <h2 className="stream-title-main" aria-label="生态全景">
              {TITLE.map((ch, i) => (
                <span key={i} className="ch" aria-hidden="true" style={{ '--i': i } as React.CSSProperties}>
                  <span>{ch}</span>
                </span>
              ))}
            </h2>
            <p className="stream-title-sub">{PROJECTS.length} 个开源项目</p>
          </header>

          {PROJECTS.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              active={active === index}
              panelRef={(el) => {
                panelRefs.current[index] = el;
              }}
            />
          ))}
        </div>

        <nav className="rail tinted" aria-label="项目导航" style={railAccent}>
          <div className="rail-line">
            <span ref={fillRef} className="rail-fill" />
          </div>
          <ul className="rail-list">
            {PROJECTS.map((project, index) => (
              <li key={project.id}>
                <button
                  type="button"
                  className={`rail-item ${active === index ? 'is-active' : ''}`}
                  onClick={() => jump(index)}
                  aria-current={active === index ? 'true' : undefined}
                  tabIndex={pinned ? 0 : -1}
                >
                  {project.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
};

export default ProjectsGrid;
