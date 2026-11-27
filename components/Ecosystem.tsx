import React, { useRef } from 'react';
import { PROJECTS } from '../constants';
import { useFrame, useLayout, clamp, damp, smoothstep, prefersReducedMotion } from '../lib/motion';
import { hexToTriple } from '../lib/color';

/*
 * The hero's one moving object: the Yomahub mark with the projects in orbit around it.
 * Three thin orbits seen at an angle, two projects on each. The whole system leans a little
 * toward the pointer, slows down while a project is hovered so it can be clicked, and each
 * project jumps to its panel further down the page.
 */

/** Fired on window with the project id as `detail`; ProjectsGrid scrolls to that project. */
export const GOTO_PROJECT = 'yoma:goto-project';

const ORBIT_SHARE = [0.5, 0.75, 1]; // orbit radius as a share of the outermost one
const PERIOD = [36, 52, 72]; // seconds per revolution, inner orbits are quicker
const ROLL = -0.19; // resting roll of the orbital plane, in radians

/*
 * Share the projects out over the orbits, whatever their number: every orbit gets the same
 * count, any left over go to the outer orbits (which have the room), and the projects on one
 * orbit sit evenly spaced around it. Each orbit starts at a different angle.
 */
const PLANETS = (() => {
  const orbits = ORBIT_SHARE.length;
  const base = Math.floor(PROJECTS.length / orbits);
  const extra = PROJECTS.length % orbits;
  const capacity = ORBIT_SHARE.map((_, o) => base + (o >= orbits - extra ? 1 : 0));
  const used = capacity.map(() => 0);
  return PROJECTS.map((project, i) => {
    let orbit = i % orbits;
    while (used[orbit] >= capacity[orbit]) orbit = (orbit + 1) % orbits;
    const slot = used[orbit]++;
    return { project, orbit, phase: 0.5 + orbit * 1.15 + (slot * Math.PI * 2) / capacity[orbit] };
  });
})();

interface EcosystemProps {
  /** Flips to true when the hero's entrance starts. */
  shown: boolean;
}

const Ecosystem: React.FC<EcosystemProps> = ({ shown }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const systemRef = useRef<HTMLDivElement>(null);
  const ringGroupRef = useRef<SVGGElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const ringRefs = useRef<(SVGEllipseElement | null)[]>([]);
  const planetRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const sim = useRef({
    radius: 0, // outer orbit radius in px
    squash: 0.34, // vertical squash of the orbits: how steeply we look at the plane
    squashBase: 0.34,
    roll: ROLL,
    time: 0,
    rate: 1,
    hover: -1,
    px: 0,
    py: 0,
    reduced: false,
  });

  const draw = (scroll: number) => {
    const s = sim.current;
    const cos = Math.cos(s.roll);
    const sin = Math.sin(s.roll);

    PLANETS.forEach((planet, i) => {
      const el = planetRefs.current[i];
      if (!el) return;
      const r = s.radius * ORBIT_SHARE[planet.orbit];
      const angle = planet.phase + (Math.PI * 2 * s.time) / PERIOD[planet.orbit];
      const x0 = r * Math.cos(angle);
      const y0 = r * s.squash * Math.sin(angle);
      const near = (Math.sin(angle) + 1) / 2; // 0 = far side of the orbit, 1 = closest to us
      el.style.transform = `translate3d(${(x0 * cos - y0 * sin).toFixed(1)}px,${(x0 * sin + y0 * cos).toFixed(1)}px,0) scale(${(0.78 + near * 0.3).toFixed(3)})`;
      el.style.zIndex = near >= 0.5 ? '3' : '1'; // in front of or behind the mark
      el.style.opacity = (0.62 + near * 0.38).toFixed(2);
    });

    ORBIT_SHARE.forEach((share, i) => {
      const ring = ringRefs.current[i];
      if (!ring) return;
      ring.setAttribute('rx', (s.radius * share).toFixed(1));
      ring.setAttribute('ry', (s.radius * share * s.squash).toFixed(1));
    });
    ringGroupRef.current?.setAttribute('transform', `rotate(${((s.roll * 180) / Math.PI).toFixed(2)})`);

    if (tiltRef.current) {
      tiltRef.current.style.transform = `rotateX(${(-s.py * 18).toFixed(2)}deg) rotateY(${(s.px * 22).toFixed(2)}deg)`;
    }
    if (systemRef.current) {
      systemRef.current.style.transform = `scale(${(1 + scroll * 0.3).toFixed(3)})`;
      systemRef.current.style.opacity = (1 - smoothstep(0.35, 0.9, scroll)).toFixed(3);
    }
  };

  useLayout(() => {
    const root = rootRef.current;
    if (!root) return;
    const s = sim.current;
    s.reduced = prefersReducedMotion();
    const { width, height } = root.getBoundingClientRect();
    const disc = clamp(width * 0.07, 44, 76);
    const widest = Math.min(width / 2 - disc / 2 - 4, 620);
    // Tall, narrow stages get rounder orbits so the system still fills them.
    s.squashBase = clamp((height * 0.42) / widest, 0.3, 0.62);
    s.radius = Math.max(60, Math.min(widest, (height * 0.46 - disc / 2) / (s.squashBase + 0.17)));
    s.squash = s.squashBase;
    root.style.setProperty('--disc', `${disc.toFixed(0)}px`);
    root.style.setProperty('--core', `${clamp(s.radius * 0.3, 72, 150).toFixed(0)}px`);
    draw(clamp(window.scrollY / (window.innerHeight || 1), 0, 1));
  });

  useFrame((f) => {
    const s = sim.current;
    if (!s.radius || s.reduced) return;
    const scroll = clamp(f.scrollY / (f.vh || 1), 0, 1);
    if (scroll >= 1) return;

    s.rate = damp(s.rate, s.hover >= 0 ? 0.06 : 1, 0.1, f.dt);
    s.time += (f.dt / 60) * s.rate;
    const px = f.pointerActive ? f.pointerX / f.vw - 0.5 : 0;
    const py = f.pointerActive ? f.pointerY / f.vh - 0.5 : 0;
    s.px = damp(s.px, px, 0.07, f.dt);
    s.py = damp(s.py, py, 0.07, f.dt);
    s.squash = s.squashBase + s.py * 0.16;
    s.roll = ROLL + s.px * 0.2;
    draw(scroll);
  });

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent(GOTO_PROJECT, { detail: id }));
  };
  const hold = (index: number) => () => {
    sim.current.hover = index;
  };

  return (
    <div ref={rootRef} className={`eco ${shown ? 'is-in' : ''}`}>
      <div ref={systemRef} className="eco-system">
        <svg className="eco-rings" width="1" height="1" aria-hidden="true">
          <g ref={ringGroupRef}>
            {ORBIT_SHARE.map((_, i) => (
              <ellipse
                key={i}
                ref={(el) => {
                  ringRefs.current[i] = el;
                }}
                className="eco-ring"
                cx="0"
                cy="0"
                rx="0"
                ry="0"
              />
            ))}
          </g>
        </svg>

        <div className="eco-core" aria-hidden="true">
          <div ref={tiltRef} className="eco-core-tilt">
            <div className="eco-tile">
              <svg viewBox="-1 -1 42 44" fill="none">
                <path className="eco-y" d="M20 36.667V20M20 20L5 5M20 20L35 5" />
                {/* light running in through each arm and out through the stem */}
                <path className="eco-pulse" pathLength={100} d="M5 5L20 20V36.667" />
                <path className="eco-pulse eco-pulse-b" pathLength={100} d="M35 5L20 20V36.667" />
              </svg>
            </div>
          </div>
        </div>

        {PLANETS.map(({ project }, i) => {
          const Icon = project.icon;
          return (
            <a
              key={project.id}
              ref={(el) => {
                planetRefs.current[i] = el;
              }}
              href={`#project-${project.id}`}
              className="eco-planet tinted"
              style={{ '--accent': hexToTriple(project.theme.accent), '--i': i } as React.CSSProperties}
              onClick={go(project.id)}
              onPointerEnter={hold(i)}
              onPointerLeave={hold(-1)}
              onFocus={hold(i)}
              onBlur={hold(-1)}
              aria-label={`${project.name}：${project.description}`}
            >
              <span className="eco-disc">
                {project.logo ? <img src={project.logo} alt="" /> : Icon && <Icon strokeWidth={1.8} />}
              </span>
              <span className="eco-label" aria-hidden="true">
                {project.name}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
};

export default Ecosystem;
