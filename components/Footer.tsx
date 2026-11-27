import React, { useRef } from 'react';
import { ArrowUp } from 'lucide-react';
import { useFrame, useLayout, clamp, smoothstep, prefersReducedMotion } from '../lib/motion';

const LINKS = [
  { label: 'Gitee', href: 'https://gitee.com/bryan31' },
  { label: 'GitHub', href: 'https://github.com/bryan31' },
  { label: 'Dromara 社区', href: 'https://gitee.com/dromara' },
];

// The closing wordmark opens from the narrowest to the widest cut of the typeface as the footer scrolls in.
const NARROW = 50;
const WIDE = 150;
const MEASURE_SIZE = 200;

const Footer: React.FC = () => {
  const rootRef = useRef<HTMLElement>(null);
  const wordRef = useRef<HTMLParagraphElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const geo = useRef({ top: 0, height: 1, width: -1 });

  useLayout(() => {
    const root = rootRef.current;
    const word = wordRef.current;
    const measure = measureRef.current;
    if (!root || !word || !measure) return;
    // Size the word so that its widest cut spans the footer exactly.
    const natural = measure.getBoundingClientRect().width || 1;
    word.style.fontSize = `${((MEASURE_SIZE * word.clientWidth) / natural).toFixed(1)}px`;
    const rect = root.getBoundingClientRect();
    geo.current.top = rect.top + window.scrollY;
    geo.current.height = rect.height || 1;
  });

  useFrame((f) => {
    const g = geo.current;
    const inner = innerRef.current;
    if (!inner) return;
    const shown = clamp((f.scrollY + f.vh - g.top) / g.height, 0, 1);
    const width = prefersReducedMotion() ? WIDE : NARROW + (WIDE - NARROW) * smoothstep(0.15, 1, shown);
    if (Math.abs(width - g.width) < 0.1) return;
    g.width = width;
    inner.style.fontVariationSettings = `"wdth" ${width.toFixed(1)}, "wght" 900`;
  });

  return (
    <footer ref={rootRef} className="footer relative z-10 px-5 pt-24 md:px-10 md:pt-36">
      <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
        <ul className="footer-links">
          {LINKS.map((link) => (
            <li key={link.label}>
              <a href={link.href} target="_blank" rel="noreferrer" className="footer-link">
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="footer-legal md:text-right">
          <button
            type="button"
            className="to-top mb-3 inline-flex items-center gap-2 text-yoma-ink/80"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            回到顶部
            <ArrowUp size={15} strokeWidth={2.4} aria-hidden="true" />
          </button>
          <p>&copy; {new Date().getFullYear()} Yomahub. All rights reserved.</p>
          <p>
            <a href="http://beian.miit.gov.cn" target="_blank" rel="noopener noreferrer">
              备案号：沪ICP备18012955号-1
            </a>
          </p>
        </div>
      </div>

      <p ref={wordRef} className="footer-word font-display" aria-hidden="true">
        <span ref={measureRef} className="footer-word-measure">
          Yomahub
        </span>
        <span ref={innerRef} className="footer-word-inner">
          Yomahub
        </span>
      </p>
    </footer>
  );
};

export default Footer;
