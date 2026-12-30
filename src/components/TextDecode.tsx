"use client";

import { useEffect, useState } from "react";

const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LOWER = "abcdefghijklmnopqrstuvwxyz";

function randomMatchingLetter(original: string): string {
  if (original >= "A" && original <= "Z") {
    return UPPER[Math.floor(Math.random() * UPPER.length)];
  }
  return LOWER[Math.floor(Math.random() * LOWER.length)];
}

interface TextDecodeProps {
  text: string;
  durationMs?: number;
  className?: string;
}

export function TextDecode({ text, durationMs = 1500, className = "" }: TextDecodeProps) {
  const [output, setOutput] = useState(text);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || durationMs <= 0) {
      setOutput(text);
      return;
    }

    // Collect indices of English letters only (preserves exact words, spaces, and punctuation)
    const charIndices: number[] = [];
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z")) {
        charIndices.push(i);
      }
    }
    const shuffled = [...charIndices];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const start = performance.now();
    let frameId = 0;
    let lastTick = 0;

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);

      // First 26% (~390ms): ALL letters scramble while preserving exact word lengths & case
      const resolveProgress = Math.max(0, (progress - 0.26) / 0.74);
      const lockedCount = Math.floor(resolveProgress * shuffled.length);
      const lockedSet = new Set(shuffled.slice(0, lockedCount));

      if (now - lastTick >= 40 || progress >= 1) {
        lastTick = now;
        let result = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          const isLetter = (ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z");
          if (!isLetter || lockedSet.has(i) || progress >= 1) {
            result += ch;
          } else {
            result += randomMatchingLetter(ch);
          }
        }
        setOutput(result);
      }

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      } else {
        setOutput(text);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameId);
  }, [text, durationMs]);

  return (
    <span className={className} aria-label={text}>
      {output}
    </span>
  );
}
