"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, X } from "lucide-react";
import { useCooldown } from "@/lib/use-cooldown";
import { extractGitHubUsername } from "@/lib/parse-github";
import {
  clearRecentSearches,
  getRecentSearches,
  RECENT_SEARCHES_EVENT,
  removeRecentSearch,
} from "@/lib/recent-searches";

export function SearchExpand() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { coolingDown, trigger } = useCooldown(1500);

  useEffect(() => {
    const sync = () => setRecent(getRecentSearches());
    sync();
    window.addEventListener(RECENT_SEARCHES_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(RECENT_SEARCHES_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (open) {
      const id = setTimeout(() => inputRef.current?.focus(), 160);
      return () => clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [open]);

  function navigateToUser(user: string) {
    const targetBase = pathname === "/repo-tools" ? "/overview" : pathname;
    trigger(() => {
      router.push(`${targetBase}?user=${encodeURIComponent(user)}`);
      setValue("");
      setOpen(false);
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = extractGitHubUsername(value);
    if (!clean) return;
    navigateToUser(clean);
  }

  const filteredRecent = value.trim()
    ? recent.filter((u) => u.toLowerCase().includes(value.trim().replace(/^@/, "").toLowerCase()))
    : recent;

  return (
    <div ref={wrapRef} className="relative flex items-center">
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-center overflow-hidden rounded-full border bg-white h-9 ${
          open
            ? "w-60 sm:w-64 border-black"
            : "w-9 border-neutral-200 hover:border-black hover:bg-neutral-50"
        }`}
        style={{
          transition:
            "width 360ms cubic-bezier(0.22, 1, 0.36, 1), border-color 180ms ease, background-color 180ms ease",
        }}
      >
        {/* Dead-centered search icon trigger when collapsed; shifts smoothly left when open */}
        <button
          type="button"
          onClick={() => {
            if (!open) setOpen(true);
            else inputRef.current?.focus();
          }}
          className={`inline-flex items-center justify-center shrink-0 text-neutral-700 hover:text-black cursor-pointer ${
            open ? "w-8 h-full pl-1" : "w-full h-full"
          }`}
          title="Search another GitHub user"
          aria-label="Search GitHub username"
        >
          <Search className="w-[15px] h-[15px]" strokeWidth={2} />
        </button>

        {/* Expandable input + crisp circular submit + close */}
        {open && (
          <div className="flex items-center flex-1 min-w-0 pr-1 gap-1">
            <input
              ref={inputRef}
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="username or github.com/..."
              className="flex-1 min-w-0 text-xs bg-transparent focus:outline-none text-black placeholder:text-neutral-400"
            />
            <button
              type="submit"
              disabled={coolingDown || !value.trim()}
              className="shrink-0 w-7 h-7 rounded-full bg-green-600 text-white inline-flex items-center justify-center hover:bg-green-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
              aria-label="Search user"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="shrink-0 w-6 h-6 rounded-full text-neutral-400 hover:text-black hover:bg-neutral-100 inline-flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Close search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </form>

      {open && filteredRecent.length > 0 && (
        <div className="absolute right-0 top-11 z-40 w-60 sm:w-64 rounded-lg border border-neutral-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-neutral-100 text-[10px] uppercase tracking-wider text-neutral-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Recent
            </span>
            <button
              type="button"
              onClick={() => clearRecentSearches()}
              className="normal-case tracking-normal text-[10px] text-neutral-400 hover:text-black underline underline-offset-2 cursor-pointer"
            >
              Clear
            </button>
          </div>
          <ul className="py-1">
            {filteredRecent.map((u) => (
              <li
                key={u}
                className="flex items-center justify-between px-2 py-0.5 hover:bg-neutral-50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => navigateToUser(u)}
                  className="flex-1 text-left px-1 py-1 text-xs text-neutral-800 hover:text-black cursor-pointer truncate"
                >
                  @{u}
                </button>
                <button
                  type="button"
                  onClick={() => removeRecentSearch(u)}
                  aria-label={`Remove ${u} from recent searches`}
                  className="p-1 text-neutral-400 hover:text-black cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
