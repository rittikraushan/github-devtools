"use client";

import { useRef, useState } from "react";

interface MagneticButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  strength?: number;
  innerStrength?: number;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  "aria-label"?: string;
  title?: string;
}

export function MagneticButton({
  children,
  onClick,
  className = "",
  strength = 0.35,
  innerStrength = 0.22,
  type = "button",
  disabled = false,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0, ix: 0, iy: 0 });
  const [hovering, setHovering] = useState(false);

  function handleMouseMove(e: React.MouseEvent<HTMLButtonElement>) {
    if (disabled) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({
      x: dx * strength,
      y: dy * strength,
      ix: dx * innerStrength,
      iy: dy * innerStrength,
    });
  }

  function handleMouseEnter() {
    setHovering(true);
  }

  function handleMouseLeave() {
    setHovering(false);
    setOffset({ x: 0, y: 0, ix: 0, iy: 0 });
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{
        transform: `translate(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px)`,
        transition: hovering
          ? "transform 90ms ease-out, background-color 150ms ease, border-color 150ms ease, color 150ms ease"
          : "transform 380ms cubic-bezier(0.22, 1, 0.36, 1), background-color 150ms ease, border-color 150ms ease, color 150ms ease",
      }}
      {...rest}
    >
      <span
        className="inline-flex items-center gap-1.5 pointer-events-none"
        style={{
          transform: `translate(${offset.ix.toFixed(2)}px, ${offset.iy.toFixed(2)}px)`,
          transition: hovering
            ? "transform 90ms ease-out"
            : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </span>
    </button>
  );
}
