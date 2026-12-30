"use client";

import { useEffect, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
  durationMs = 1500,
  className = "",
}: AnimatedNumberProps) {
  const target = Number.isFinite(value) ? value : 0;
  // Start lower than actual so the scroll-up motion into the real number is clearly visible
  const startValue =
    target > 100 ? Math.max(0, Math.floor(target * 0.2)) : target > 0 ? 0 : target;

  const [display, setDisplay] = useState(startValue);
  const [offsetY, setOffsetY] = useState(20);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || durationMs <= 0 || target === startValue) {
      setDisplay(target);
      setOffsetY(0);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      // Smooth ease-out roll
      const eased = 1 - Math.pow(1 - p, 2.4);
      const next = Math.round(startValue + (target - startValue) * eased);
      setDisplay(next);

      const y = (1 - eased) * 18;
      setOffsetY(p >= 0.96 ? 0 : y);

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
        setOffsetY(0);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, startValue, durationMs]);

  return (
    <span className={`inline-block overflow-hidden align-bottom ${className}`}>
      <span
        className="inline-block tabular-nums will-change-transform"
        style={{
          transform: `translateY(${offsetY.toFixed(2)}px)`,
        }}
      >
        {prefix}
        {display.toLocaleString()}
        {suffix}
      </span>
    </span>
  );
}
