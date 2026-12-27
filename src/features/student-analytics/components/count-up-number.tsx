"use client";

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "../hooks/use-prefers-reduced-motion";

interface CountUpNumberProps {
  value: number;
  durationMs?: number;
  className?: string;
}

export function CountUpNumber({
  value,
  durationMs = 700,
  className,
}: CountUpNumberProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const safeTarget = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const [displayValue, setDisplayValue] = useState(() =>
    prefersReducedMotion ? safeTarget : 0,
  );

  useEffect(() => {
    if (prefersReducedMotion || safeTarget === 0 || durationMs <= 0) {
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * safeTarget));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [durationMs, prefersReducedMotion, safeTarget]);

  const renderedValue =
    prefersReducedMotion || safeTarget === 0 ? safeTarget : displayValue;

  return (
    <span className={className} data-value={safeTarget}>
      {renderedValue.toLocaleString("en-US")}
    </span>
  );
}
