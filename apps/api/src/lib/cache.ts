// Tiny in-memory cache for cheap-to-stale public reads (time slots). The server still re-checks capacity when an order is placed.
const store = new Map<string, { at: number; value: unknown }>();

export async function memo<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  store.set(key, { at: Date.now(), value });
  if (store.size > 200) store.delete(store.keys().next().value as string);
  return value;
}
export const clearCache = () => store.clear();
