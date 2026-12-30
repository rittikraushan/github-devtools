"use client";

import { RefreshCw } from "lucide-react";
import { useCooldown } from "@/lib/use-cooldown";

interface RefreshButtonProps {
  onRefresh: () => void;
  refreshing?: boolean;
  cooldownMs?: number;
}

export function RefreshButton({
  onRefresh,
  refreshing = false,
  cooldownMs = 5000,
}: RefreshButtonProps) {
  const { coolingDown, secondsLeft, trigger } = useCooldown(cooldownMs);
  const disabled = refreshing || coolingDown;

  return (
    <button
      type="button"
      onClick={() => trigger(onRefresh)}
      disabled={disabled}
      title={
        refreshing
          ? "Refreshing..."
          : coolingDown
          ? `Wait ${secondsLeft}s before refreshing again`
          : "Refresh live data"
      }
      aria-label="Refresh live data"
      className="shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 bg-white text-neutral-700 hover:border-black hover:text-black transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
    >
      {coolingDown && !refreshing ? (
        <span className="text-[11px] tabular-nums">{secondsLeft}s</span>
      ) : (
        <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
      )}
    </button>
  );
}
