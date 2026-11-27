import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './motion';

/*
 * Light / dark theme. The theme is the `data-theme` attribute on <html>; index.css keys every
 * colour variable off it. index.html sets it before first paint (saved choice, else system setting).
 */
export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'yoma-theme';
const BROWSER_BAR: Record<Theme, string> = { dark: '#000000', light: '#F4F7F7' };

export function currentTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function apply(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR[theme]);
}

function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : null;
  } catch {
    return null;
  }
}

/**
 * Switch to `next` and remember it. Where the browser supports view transitions, the new theme
 * spreads out in a circle from (x, y) – the toggle button. `sync` updates React state inside
 * the same snapshot, so the button's icon changes together with the page.
 */
export function switchTheme(next: Theme, x: number, y: number, sync: () => void) {
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* private mode: the choice just won't persist */
  }
  const commit = () => {
    apply(next);
    flushSync(sync);
  };

  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || prefersReducedMotion()) {
    commit();
    return;
  }

  doc
    .startViewTransition(commit)
    .ready.then(() => {
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => undefined);
}

/** Until the visitor picks a theme themself, keep following the system setting. */
export function followSystemTheme(onChange: (theme: Theme) => void): () => void {
  const query = window.matchMedia('(prefers-color-scheme: light)');
  const listener = () => {
    if (savedTheme()) return;
    const theme: Theme = query.matches ? 'light' : 'dark';
    apply(theme);
    onChange(theme);
  };
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
}
