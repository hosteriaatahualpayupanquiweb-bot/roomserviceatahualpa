/** Low-level localStorage helpers shared by the local and Supabase repositories. */

export const COLLECTIONS = ['rooms', 'guests', 'stays', 'categories', 'products', 'orders', 'events', 'settings'] as const;
export const ALL_KEYS = [...COLLECTIONS, 'version'];

export const keyName = (k: string) => `haya_${k}`;

export function readLocal<T>(k: string, fallback: T): T {
  try { const v = localStorage.getItem(keyName(k)); return v ? JSON.parse(v) as T : fallback; }
  catch { return fallback; }
}

export function writeLocal(k: string, v: unknown) { localStorage.setItem(keyName(k), JSON.stringify(v)); }
