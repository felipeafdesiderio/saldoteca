import { useEffect, useRef, useState } from "react";

const DURATION_MS = 500;

/** Animates a number from its previous value to the new one. */
export function useAnimatedNumber(target: number): number {
  const [displayed, setDisplayed] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = prefersReducedMotion ? 1 : Math.min(Math.max((now - start) / DURATION_MS, 0), 1);
      current.current = Math.round(from + (target - from) * (1 - (1 - t) ** 3));
      setDisplayed(current.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return displayed;
}
