interface CacheEntry<T> {
  payload: T;
  expiresAt: number;
}

// Process-level in-memory TTL cache (zero external database required).
const memoryCache = new Map<string, CacheEntry<unknown>>();

export async function getCachedValue<T>(key: string): Promise<T | null> {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem && mem.expiresAt > now) {
    return mem.payload as T;
  }
  if (mem && mem.expiresAt <= now) {
    memoryCache.delete(key);
  }
  return null;
}

export async function setCachedValue<T>(key: string, payload: T, ttlSeconds: number): Promise<void> {
  const expiresAt = Date.now() + ttlSeconds * 1000;
  memoryCache.set(key, { payload, expiresAt });

  if (memoryCache.size > 300) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey) memoryCache.delete(firstKey);
  }
}
