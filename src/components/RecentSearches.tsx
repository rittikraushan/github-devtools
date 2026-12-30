"use client";

import { useEffect, useState } from "react";
import { Clock, X } from "lucide-react";
import {
  clearRecentSearches,
  getRecentSearches,
  RECENT_SEARCHES_EVENT,
  removeRecentSearch,
} from "@/lib/recent-searches";

interface RecentSearchesProps {
  onSelect: (username: string) => void;
  fallbackSamples?: readonly string[];
}

export function RecentSearches({ onSelect, fallbackSamples }: RecentSearchesProps) {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setItems(getRecentSearches());
    sync();
    window.addEventListener(RECENT_SEARCHES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_SEARCHES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (items.length === 0) {
    if (!fallbackSamples || fallbackSamples.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-500 pt-1">
        <span>Try:</span>
        {fallbackSamples.map((u) => (
          <button
            key={u}
            type="button"
            onClick={() => onSelect(u)}
            className="px-2.5 py-1 border border-neutral-200 rounded hover:border-green-600 hover:text-green-700 cursor-pointer"
          >
            @{u}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-500 pt-1">
      <span className="inline-flex items-center gap-1">
        <Clock className="w-3 h-3 text-neutral-400" />
        Recent:
      </span>
      {items.map((u) => (
        <span
          key={u}
          className="inline-flex items-center rounded border border-neutral-200 bg-neutral-50 hover:border-black transition-colors"
        >
          <button
            type="button"
            onClick={() => onSelect(u)}
            className="pl-2.5 pr-1 py-1 text-neutral-700 hover:text-black cursor-pointer"
          >
            @{u}
          </button>
          <button
            type="button"
            onClick={() => removeRecentSearch(u)}
            aria-label={`Remove ${u} from recent searches`}
            className="pr-2 pl-0.5 py-1 text-neutral-400 hover:text-black cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={() => clearRecentSearches()}
        className="text-[11px] text-neutral-400 hover:text-black underline underline-offset-2 cursor-pointer ml-1"
      >
        Clear
      </button>
    </div>
  );
}
