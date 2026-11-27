import React, { useRef } from 'react';

interface MagneticProps {
  children: React.ReactNode;
  /** Share of the pointer's offset the element follows. */
  strength?: number;
  className?: string;
}

/** Wraps a control so it leans toward the pointer and springs back when the pointer leaves. */
const Magnetic: React.FC<MagneticProps> = ({ children, strength = 0.35, className = '' }) => {
  const ref = useRef<HTMLSpanElement>(null);

  const onMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mag-x', `${((e.clientX - (r.left + r.width / 2)) * strength).toFixed(1)}px`);
    el.style.setProperty('--mag-y', `${((e.clientY - (r.top + r.height / 2)) * strength).toFixed(1)}px`);
    el.classList.add('is-pulled');
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--mag-x', '0px');
    el.style.setProperty('--mag-y', '0px');
    el.classList.remove('is-pulled');
  };

  return (
    <span ref={ref} className={`magnetic ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </span>
  );
};

export default Magnetic;
