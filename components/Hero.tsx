import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { useFrame, clamp, damp, smoothstep, prefersReducedMotion } from '../lib/motion';
import Ecosystem from './Ecosystem';
import Scramble from './Scramble';
import Magnetic from './Magnetic';

const WORD = 'Yomahub'.split('');
// Resting cut of the variable wordmark: width and weight axes of Anybody.
const REST_WIDTH = 118;
const REST_WEIGHT = 760;
const MEASURE_SIZE = 200;

const Hero: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const wordRef = useRef<HTMLHeadingElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const measureRef = useRef<HTMLSpanElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // 0: nothing shown, 1: orbit and wordmark coming in, 2: copy in and wordmark reacting to the pointer.
  const [step, setStep] = useState(0);

  const sim = useRef({
    width: WORD.map(() => 50),
    weight: WORD.map(() => 200),
    rise: WORD.map(() => 115),
    targetWidth: WORD.map(() => 50),
    targetWeight: WORD.map(() => 200),
    targetRise: WORD.map(() => 115),
    centers: WORD.map(() => 0),
    wordY: 0,
    live: false,
    reduced: false,
    heroHeight: 1,
  });

  useEffect(() => {
    const s = sim.current;
    const reduced = prefersReducedMotion();
    s.reduced = reduced;
    const timers: number[] = [];
    let cancelled = false;

    const layout = () => {
      const section = sectionRef.current;
      const word = wordRef.current;
      const measure = measureRef.current;
      if (!section || !word || !measure) return;

      // Fit the wordmark to the full width of its container (capped on short, wide windows).
      const available = word.clientWidth;
      const natural = measure.getBoundingClientRect().width || 1;
      const size = Math.min((MEASURE_SIZE * available) / natural, window.innerHeight * 0.3);
      word.style.fontSize = `${size.toFixed(1)}px`;

      const ratio = size / MEASURE_SIZE;
      const wordRect = word.getBoundingClientRect();
      const measureRect = measure.getBoundingClientRect();
      const left = wordRect.left + (available - natural * ratio) / 2;
      Array.from(measure.children).forEach((child, i) => {
        const r = (child as HTMLElement).getBoundingClientRect();
        s.centers[i] = left + (r.left - measureRect.left + r.width / 2) * ratio;
      });
      s.wordY = wordRect.top + wordRect.height / 2 + window.scrollY;
      s.heroHeight = section.offsetHeight || 1;
    };

    const begin = () => {
      if (cancelled) return;
      layout();
      if (reduced) {
        // No entrance and no reactive type: put the wordmark straight into its resting cut.
        letterRefs.current.forEach((el) => {
          if (!el) return;
          el.style.transform = 'none';
          el.style.fontVariationSettings = `"wdth" ${REST_WIDTH}, "wght" ${REST_WEIGHT}`;
        });
        setStep(2);
        return;
      }
      setStep(1);
      // Each letter shoots up ultra-wide and heavy, then snaps back to the resting cut.
      WORD.forEach((_, i) => {
        const at = 350 + i * 75;
        timers.push(
          window.setTimeout(() => {
            s.targetRise[i] = 0;
            s.targetWidth[i] = 150;
            s.targetWeight[i] = 900;
          }, at),
          window.setTimeout(() => {
            s.targetWidth[i] = REST_WIDTH;
            s.targetWeight[i] = REST_WEIGHT;
          }, at + 400),
        );
      });
      timers.push(
        window.setTimeout(() => {
          s.live = true;
          setStep(2);
        }, 350 + WORD.length * 75 + 450),
      );
    };

    // Wait for the display face (briefly) so the wordmark never flashes in a fallback font.
    const fontReady = document.fonts ? document.fonts.load('800 80px Anybody').catch(() => undefined) : Promise.resolve();
    const timeout = new Promise((resolve) => timers.push(window.setTimeout(resolve, 1500)));
    Promise.race([fontReady, timeout]).then(begin);

    const onResize = () => layout();
    window.addEventListener('resize', onResize, { passive: true });
    document.fonts?.ready.then(() => !cancelled && layout());

    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', onResize);
    };
  }, []);

  useFrame((f) => {
    const s = sim.current;
    const p = clamp(f.scrollY / s.heroHeight, 0, 1);
    if (p >= 1 || s.reduced) return;
    const inner = innerRef.current;
    if (!inner) return;

    if (s.live) {
      // The letters under the pointer swell while the rest give way, so the line keeps its length.
      const near = f.pointerActive && p < 0.5;
      const speed = Math.min(Math.abs(f.velocity), 30);
      let mean = 0;
      const pulls = WORD.map((_, i) => {
        if (!near) return 0;
        const dx = (f.pointerX - s.centers[i]) / (f.vw * 0.13);
        const dy = (f.pointerY - (s.wordY - f.scrollY)) / (f.vh * 0.4);
        const pullAt = Math.exp(-dx * dx - dy * dy);
        mean += pullAt / WORD.length;
        return pullAt;
      });
      WORD.forEach((_, i) => {
        s.targetWidth[i] = clamp(REST_WIDTH + (pulls[i] - mean) * 78 + p * 24 + speed * 0.9, 50, 150);
        s.targetWeight[i] = clamp(REST_WEIGHT + (pulls[i] - mean) * 320, 100, 900);
      });
    }

    for (let i = 0; i < WORD.length; i++) {
      const el = letterRefs.current[i];
      if (!el) continue;
      const width = damp(s.width[i], s.targetWidth[i], 0.16, f.dt);
      const weight = damp(s.weight[i], s.targetWeight[i], 0.16, f.dt);
      const rise = damp(s.rise[i], s.targetRise[i], 0.13, f.dt);
      if (Math.abs(width - s.width[i]) > 0.02 || Math.abs(weight - s.weight[i]) > 0.2) {
        el.style.fontVariationSettings = `"wdth" ${width.toFixed(1)}, "wght" ${weight.toFixed(0)}`;
      }
      if (Math.abs(rise - s.rise[i]) > 0.02) {
        el.style.transform = `translate3d(0,${rise.toFixed(2)}%,0)`;
      }
      s.width[i] = width;
      s.weight[i] = weight;
      s.rise[i] = rise;
    }

    const lean = clamp(-f.velocity * 0.35, -14, 14);
    inner.style.transform = `translate3d(0,${(p * f.vh * 0.2).toFixed(1)}px,0) skewX(${lean.toFixed(2)}deg)`;
    inner.style.opacity = (1 - smoothstep(0.45, 0.95, p)).toFixed(3);
  });

  const toProjects = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative z-10 flex h-[100svh] min-h-[620px] flex-col overflow-hidden px-5 pb-5 pt-24 md:px-10 md:pb-7"
    >
      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* The orbiting projects fill this stage; on wide screens the copy sits in its bottom corners. */}
        <div className="relative min-h-0 flex-1">
          <Ecosystem shown={step >= 1} />
        </div>

        <div
          className={`hero-copy pointer-events-none relative z-10 mt-6 flex flex-col gap-6 md:absolute md:inset-x-0 md:bottom-0 md:mt-0 md:flex-row md:items-end md:justify-between ${
            step >= 2 ? 'is-in' : ''
          }`}
        >
          <p className="hero-tagline font-display max-w-[10em] text-[clamp(1.4rem,2.5vw,2.4rem)] leading-[1.12] text-yoma-mute">
            <Scramble
              text="Where performance meets elegance."
              highlight={['performance', 'elegance']}
              highlightClass="text-yoma-accent"
              play={step >= 2}
            />
          </p>

          <div className="hero-aside pointer-events-auto flex flex-col items-start gap-5 md:items-end">
            <p className="text-lg tracking-[0.08em] text-yoma-ink/80 md:text-xl">极致性能，为架构而生</p>
            <Magnetic>
              <a href="#projects" onClick={toProjects} className="cta">
                探索项目
                <ArrowDown size={18} strokeWidth={2.5} className="cta-arrow" aria-hidden="true" />
              </a>
            </Magnetic>
          </div>
        </div>
      </div>

      <h1 ref={wordRef} className="wordmark font-display mt-5 md:mt-7" aria-label="Yomahub">
        <span ref={measureRef} className="wordmark-measure" aria-hidden="true">
          {WORD.map((ch, i) => (
            <span key={i}>{ch}</span>
          ))}
        </span>
        <span ref={innerRef} className="wordmark-inner" aria-hidden="true" style={{ visibility: step ? 'visible' : 'hidden' }}>
          {WORD.map((ch, i) => (
            <span
              key={i}
              ref={(el) => {
                letterRefs.current[i] = el;
              }}
              className="wordmark-letter"
              style={{ transform: 'translate3d(0,115%,0)', fontVariationSettings: '"wdth" 50, "wght" 200' }}
            >
              {ch}
            </span>
          ))}
        </span>
      </h1>
    </section>
  );
};

export default Hero;
