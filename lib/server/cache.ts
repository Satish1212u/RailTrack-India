interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  createdAt: number;
}

const MAX_CACHE_ENTRIES = 500;
const store = new Map<string, CacheEntry<unknown>>();

export function buildRailwayCacheKey(parts: {
  provider: string;
  operation: string;
  trainNumber?: string;
  journeyDate?: string;
  extra?: string;
}): string {
  return [
    parts.provider,
    parts.operation,
    parts.trainNumber || "-",
    parts.journeyDate || "default",
    parts.extra || "",
  ].join(":");
}

export function getCachedValue<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setCachedValue<T>(key: string, value: T, ttlMs: number): void {
  if (ttlMs <= 0) return;
  if (store.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey) store.delete(oldestKey);
  }
  const now = Date.now();
  store.set(key, {
    value,
    createdAt: now,
    expiresAt: now + ttlMs,
  });
}

export function clearRailwayCache(): void {
  store.clear();
}
