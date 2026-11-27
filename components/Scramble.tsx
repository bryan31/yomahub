import React, { useEffect, useMemo, useRef } from 'react';
import { onFrame, prefersReducedMotion } from '../lib/motion';

interface ScrambleProps {
  text: string;
  /** Text stays hidden until this turns true. */
  play?: boolean;
  /** Change this number to run the decode again. */
  playKey?: number;
  /** Substrings that get `highlightClass`. */
  highlight?: string[];
  highlightClass?: string;
  className?: string;
  /** Delay between neighbouring characters, in ms. */
  stagger?: number;
}

const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGIT = '0123456789';

function randomLike(ch: string) {
  const pool = LOWER.includes(ch) ? LOWER : UPPER.includes(ch) ? UPPER : DIGIT.includes(ch) ? DIGIT : '';
  return pool ? pool[(Math.random() * pool.length) | 0] : ch;
}

/** Text that decodes into place: each character flickers through look-alikes before it settles. */
const Scramble: React.FC<ScrambleProps> = ({
  text,
  play = true,
  playKey = 0,
  highlight,
  highlightClass = 'text-yoma-accent',
  className,
  stagger = 24,
}) => {
  const rootRef = useRef<HTMLSpanElement>(null);
  const highlightKey = highlight ? highlight.join('|') : '';

  const chars = useMemo(() => {
    const marked = new Array<boolean>(text.length).fill(false);
    (highlightKey ? highlightKey.split('|') : []).forEach((word) => {
      let at = text.indexOf(word);
      while (at >= 0) {
        for (let i = at; i < at + word.length; i++) marked[i] = true;
        at = text.indexOf(word, at + word.length);
      }
    });
    return text.split('').map((ch, i) => ({ ch, marked: marked[i] }));
  }, [text, highlightKey]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const spans: HTMLSpanElement[] = Array.prototype.slice.call(root.querySelectorAll('[data-ch]'));
    const settleAll = () =>
      spans.forEach((span, i) => {
        span.textContent = chars[i].ch;
        span.style.opacity = '1';
      });

    if (!play) {
      spans.forEach((span) => (span.style.opacity = '0'));
      return;
    }
    if (prefersReducedMotion()) {
      settleAll();
      return;
    }

    const start = performance.now();
    const begin = chars.map((_, i) => i * stagger * 0.6);
    const settle = chars.map((_, i) => i * stagger + 200 + Math.random() * 240);
    let lastSwap = 0;
    const stop = onFrame(({ now }) => {
      const elapsed = now - start;
      const swap = now - lastSwap > 45;
      if (swap) lastSwap = now;
      let done = true;
      for (let i = 0; i < spans.length; i++) {
        const span = spans[i];
        if (elapsed >= settle[i]) {
          if (span.textContent !== chars[i].ch) span.textContent = chars[i].ch;
          span.style.opacity = '1';
        } else {
          done = false;
          if (elapsed >= begin[i]) {
            span.style.opacity = '1';
            if (swap) span.textContent = randomLike(chars[i].ch);
          } else {
            span.style.opacity = '0';
          }
        }
      }
      if (done) stop();
    });
    return () => {
      stop();
      settleAll();
    };
  }, [play, playKey, chars, stagger]);

  return (
    <span ref={rootRef} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((c, i) => (
          <span key={i} data-ch="" className={c.marked ? highlightClass : undefined} style={{ opacity: 0 }}>
            {c.ch}
          </span>
        ))}
      </span>
    </span>
  );
};

export default Scramble;
