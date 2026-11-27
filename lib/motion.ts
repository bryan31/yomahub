import { useEffect, useRef } from 'react';

/**
 * One shared requestAnimationFrame loop for the whole page.
 * Components subscribe with `useFrame` and write straight to the DOM,
 * so nothing re-renders through React while things are moving.
 */
export interface Frame {
  /** Timestamp of this frame in ms. */
  now: number;
  /** Frame length relative to 60fps (1 = 16.67ms), clamped. */
  dt: number;
  scrollY: number;
  /** Raw scroll distance covered since the previous frame, in px. */
  delta: number;
  /** Smoothed scroll speed in px per 60fps-frame; negative when scrolling up. */
  velocity: number;
  vw: number;
  vh: number;
  pointerX: number;
  pointerY: number;
  /** False for touch input and while the pointer is outside the window. */
  pointerActive: boolean;
}

type Listener = (frame: Frame) => void;

const frame: Frame = {
  now: 0,
  dt: 1,
  scrollY: 0,
  delta: 0,
  velocity: 0,
  vw: 0,
  vh: 0,
  pointerX: -9999,
  pointerY: -9999,
  pointerActive: false,
};

const listeners = new Set<Listener>();
let rafId = 0;
let last = 0;
let bound = false;

export const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (edge0: number, edge1: number, v: number) => {
  const t = clamp((v - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent easing toward a target. `rate` is the share covered per 60fps-frame. */
export const damp = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.pow(1 - rate, dt));

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function bind() {
  if (bound) return;
  bound = true;
  frame.vw = window.innerWidth;
  frame.vh = window.innerHeight;
  frame.scrollY = window.scrollY;
  window.addEventListener(
    'resize',
    () => {
      frame.vw = window.innerWidth;
      frame.vh = window.innerHeight;
    },
    { passive: true },
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      frame.pointerX = e.clientX;
      frame.pointerY = e.clientY;
      frame.pointerActive = e.pointerType !== 'touch';
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    frame.pointerActive = false;
  });
  window.addEventListener('blur', () => {
    frame.pointerActive = false;
  });
}

function tick(now: number) {
  const elapsed = last ? now - last : 16.667;
  last = now;
  frame.now = now;
  frame.dt = clamp(elapsed / 16.667, 0.25, 3);
  const y = window.scrollY;
  frame.delta = y - frame.scrollY;
  frame.scrollY = y;
  frame.velocity = damp(frame.velocity, frame.delta / frame.dt, 0.2, frame.dt);
  if (Math.abs(frame.velocity) < 0.01) frame.velocity = 0;
  listeners.forEach((listener) => listener(frame));
  rafId = requestAnimationFrame(tick);
}

export function onFrame(listener: Listener): () => void {
  bind();
  listeners.add(listener);
  if (!rafId) {
    last = 0;
    rafId = requestAnimationFrame(tick);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}

/**
 * Runs `measure` on mount and again whenever page geometry may have moved:
 * window resize, the page growing or shrinking, web fonts arriving.
 */
export function useLayout(measure: () => void) {
  const ref = useRef(measure);
  ref.current = measure;
  useEffect(() => {
    const run = () => ref.current();
    run();
    window.addEventListener('resize', run, { passive: true });
    const observer = new ResizeObserver(run);
    observer.observe(document.body);
    document.fonts?.ready.then(run);
    return () => {
      window.removeEventListener('resize', run);
      observer.disconnect();
    };
  }, []);
}

export function useFrame(listener: Listener) {
  const ref = useRef(listener);
  ref.current = listener;
  useEffect(() => onFrame((f) => ref.current(f)), []);
}
