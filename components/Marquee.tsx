import React, { useEffect, useRef } from 'react';
import { useFrame, clamp, prefersReducedMotion } from '../lib/motion';

interface MarqueeProps {
  children: React.ReactNode;
  /** Idle speed in px per frame. */
  speed?: number;
  reverse?: boolean;
  className?: string;
}

/** An endless strip of content. Scrolling the page speeds it up, reverses it and leans it over. */
const Marquee: React.FC<MarqueeProps> = ({ children, speed = 1.2, reverse = false, className = '' }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const state = useRef({ x: 0, width: 0, visible: true });

  useEffect(() => {
    const copy = copyRef.current;
    const root = rootRef.current;
    if (!copy || !root) return;
    const measure = new ResizeObserver(() => {
      state.current.width = copy.offsetWidth;
    });
    measure.observe(copy);
    const watch = new IntersectionObserver(([entry]) => {
      state.current.visible = entry.isIntersecting;
    });
    watch.observe(root);
    // The repeats stay clickable but leave the tab order: one stop per link is enough.
    root.querySelectorAll<HTMLElement>('[aria-hidden="true"] a, [aria-hidden="true"] button').forEach((el) => {
      el.tabIndex = -1;
    });
    return () => {
      measure.disconnect();
      watch.disconnect();
    };
  }, []);

  useFrame((f) => {
    const s = state.current;
    const track = trackRef.current;
    if (!track || !s.width || !s.visible || prefersReducedMotion()) return;
    const dir = reverse ? -1 : 1;
    s.x += (speed + f.velocity * 0.55) * dir * f.dt;
    s.x = ((s.x % s.width) + s.width) % s.width;
    const lean = clamp(-f.velocity * 0.35 * dir, -14, 14);
    track.style.transform = `translate3d(${(-s.x).toFixed(1)}px,0,0) skewX(${lean.toFixed(2)}deg)`;
  });

  return (
    <div ref={rootRef} className={`marquee ${className}`}>
      <div ref={trackRef} className="marquee-track">
        <div ref={copyRef} className="marquee-copy">
          {children}
        </div>
        <div className="marquee-copy" aria-hidden="true">
          {children}
        </div>
        <div className="marquee-copy" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Marquee;
