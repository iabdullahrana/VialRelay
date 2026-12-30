import { useEffect, useState } from 'react';

/**
 * Counts a numeric value up smoothly from 0 once on mount using ease-out cubic.
 * Respects `prefers-reduced-motion`.
 */
export function CountUpNumber({ value = 0, duration = 780, prefix = '', suffix = '', format }) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || numericTarget === 0) {
      setDisplay(numericTarget);
      return undefined;
    }

    let frameId;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(numericTarget * eased));
      if (t < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [numericTarget, duration]);

  const formatted = format ? format(display) : display.toLocaleString('en-US');
  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}
