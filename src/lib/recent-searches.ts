const STORAGE_KEY = "gd_recent_searches_v1";
const MAX_RECENT = 5;
export const RECENT_SEARCHES_EVENT = "gd:recent-searches-updated";

export function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

function saveRecentSearches(items: string[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_RECENT)));
    window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function addRecentSearch(username: string): void {
  const clean = username.trim().replace(/^@/, "");
  if (!clean) return;
  const current = getRecentSearches();
  const next = [
    clean,
    ...current.filter((u) => u.toLowerCase() !== clean.toLowerCase()),
  ].slice(0, MAX_RECENT);
  saveRecentSearches(next);
}

export function removeRecentSearch(username: string): void {
  const target = username.trim().replace(/^@/, "").toLowerCase();
  const next = getRecentSearches().filter((u) => u.toLowerCase() !== target);
  saveRecentSearches(next);
}

export function clearRecentSearches(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(RECENT_SEARCHES_EVENT));
  } catch {
    // ignore storage errors
  }
}
