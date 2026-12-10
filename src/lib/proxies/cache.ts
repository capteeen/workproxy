type Entry = { value: unknown; expires: number };

const globalCache = globalThis as unknown as { __workProxyCache?: Map<string, Entry> };
const store = (globalCache.__workProxyCache ??= new Map());

export function cacheGet<T>(key: string): T | undefined {
  const hit = store.get(key);
  if (!hit || hit.expires <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return hit.value as T;
}

export function cacheSet(key: string, value: unknown, ttlMs: number) {
  store.set(key, { value, expires: Date.now() + ttlMs });
}

export function catalogueTtl(): number {
  const seconds = Number(process.env.PROXY_CATALOGUE_TTL_SECONDS ?? "900");
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : 900) * 1000;
}
