import { isSupabaseEnabled, supabase } from '../../lib/supabase';
import { COLLECTIONS, ALL_KEYS, keyName, readLocal, writeLocal } from './local';
import type { Repository } from './repository';
import type { Category, Guest, HotelEvent, Order, Product, Room, Settings, Stay } from '../../shared/types';

/** Single table storing each collection as a JSON document: (key text pk, data jsonb, updated_at). */
const TABLE = 'app_collections';

/** stringify with sorted object keys, so echoes from Postgres jsonb don't look like remote changes. */
function norm(v: unknown): string {
  return JSON.stringify(v, (_k, x) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.keys(x).sort().map(k => [k, (x as Record<string, unknown>)[k]]))
      : x,
  );
}

/**
 * Repository backed by Supabase, synchronously mirrored in localStorage so all
 * existing call sites keep working. Writes are pushed to the DB in the background
 * (debounced), and remote changes arrive via Realtime plus a periodic pull.
 */
export class SupabaseRepository implements Repository {
  private dirty = new Set<string>();
  private remoteKeys = new Set<string>();
  private timer: number | undefined;
  private retries = 0;

  /** True when the DB already stores a row for this collection. */
  hasRemoteKey(k: string) { return this.remoteKeys.has(k); }

  constructor() {
    if (!isSupabaseEnabled) return;
    this.subscribeRealtime();
    window.setInterval(() => { void this.pull(); }, 15000);
    window.addEventListener('beforeunload', () => { void this.flushNow(); });
  }

  // ---------- synchronous facade (localStorage mirror) ----------

  getRooms() { return readLocal<Room[]>('rooms', []); }
  saveRooms(v: Room[]) { this.commit('rooms', v); }
  getGuests() { return readLocal<Guest[]>('guests', []); }
  saveGuests(v: Guest[]) { this.commit('guests', v); }
  getStays() { return readLocal<Stay[]>('stays', []); }
  saveStays(v: Stay[]) { this.commit('stays', v); }
  getCategories() { return readLocal<Category[]>('categories', []); }
  saveCategories(v: Category[]) { this.commit('categories', v); }
  getProducts() { return readLocal<Product[]>('products', []); }
  saveProducts(v: Product[]) { this.commit('products', v); }
  getOrders() { return readLocal<Order[]>('orders', []); }
  saveOrders(v: Order[]) { this.commit('orders', v); }
  getEvents() { return readLocal<HotelEvent[]>('events', []); }
  saveEvents(v: HotelEvent[]) { this.commit('events', v); }
  getSettings() { return readLocal<Settings>('settings', {} as Settings); }
  saveSettings(v: Settings) { this.commit('settings', v); }

  reset() {
    ALL_KEYS.forEach(k => localStorage.removeItem(keyName(k)));
    if (supabase) void supabase.from(TABLE).delete().in('key', [...COLLECTIONS]);
  }

  exportAll() {
    return JSON.stringify({
      rooms: this.getRooms(), guests: this.getGuests(), stays: this.getStays(),
      categories: this.getCategories(), products: this.getProducts(),
      orders: this.getOrders(), events: this.getEvents(), settings: this.getSettings(),
    }, null, 2);
  }

  importAll(json: string) {
    const d = JSON.parse(json);
    if (d.rooms) this.saveRooms(d.rooms);
    if (d.guests) this.saveGuests(d.guests);
    if (d.stays) this.saveStays(d.stays);
    if (d.categories) this.saveCategories(d.categories);
    if (d.products) this.saveProducts(d.products);
    if (d.orders) this.saveOrders(d.orders);
    if (d.events) this.saveEvents(d.events);
    if (d.settings) this.saveSettings(d.settings);
  }

  // ---------- async sync with Supabase ----------

  /** Write to the local mirror and schedule the upload to the DB. */
  private commit(k: string, v: unknown) {
    writeLocal(k, v);
    if (!supabase) return;
    this.dirty.add(k);
    if (this.timer === undefined) this.timer = window.setTimeout(() => { void this.flushNow(); }, 300);
  }

  /** Push all pending collections immediately. */
  async flushNow() {
    if (this.timer !== undefined) { clearTimeout(this.timer); this.timer = undefined; }
    if (!supabase || this.dirty.size === 0) return;
    const keys = [...this.dirty]; this.dirty.clear();
    const rows = keys
      .map(k => ({ key: k, data: readLocal(k, undefined), updated_at: new Date().toISOString() }))
      .filter(r => r.data !== undefined);
    if (rows.length === 0) return;
    const { error } = await supabase.from(TABLE).upsert(rows, { onConflict: 'key' });
    if (error) {
      console.warn('[supabase] fallo al sincronizar:', error.message);
      if (this.retries < 5) { keys.forEach(k => this.dirty.add(k)); this.retries++; this.timer = window.setTimeout(() => { void this.flushNow(); }, 5000); }
      else console.error('[supabase] datos sin sincronizar (se reintenta al proximo guardado).');
    } else this.retries = 0;
  }

  /** Refresh the local mirror from the DB (used at boot and as polling fallback). */
  async pull() {
    if (!supabase) return;
    const { data, error } = await supabase.from(TABLE).select('key,data');
    if (error) { console.warn('[supabase] no se pudo leer la BD:', error.message); return; }
    if (!data || data.length === 0) {
      // DB vacia: subir todo lo local para inicializarla.
      this.remoteKeys = new Set();
      for (const k of COLLECTIONS) if (localStorage.getItem(keyName(k)) !== null) this.dirty.add(k);
      await this.flushNow();
      return;
    }
    const remoteKeys = new Set(data.map(r => r.key as string));
    this.remoteKeys = remoteKeys;
    for (const row of data) {
      if (this.dirty.has(row.key as string)) continue; // no pisar escrituras locales aun no subidas
      const prev = readLocal(row.key as string, undefined);
      const changed = prev === undefined || norm(prev) !== norm(row.data);
      writeLocal(row.key as string, row.data);
      if (changed) window.dispatchEvent(new CustomEvent('haya:remote', { detail: row.key }));
    }
    // Claves locales que faltan en la BD se suben.
    for (const k of COLLECTIONS) if (!remoteKeys.has(k) && localStorage.getItem(keyName(k)) !== null) this.commit(k, readLocal(k, undefined));
    await this.flushNow();
  }

  private subscribeRealtime() {
    if (!supabase) return;
    supabase
      .channel('haya_collections')
      .on('postgres_changes', { event: '*', schema: 'public', table: TABLE }, payload => {
        const next = payload.new as { key?: string; data?: unknown } | null;
        if (!next?.key || next.data === undefined) return;
        if (!COLLECTIONS.includes(next.key as typeof COLLECTIONS[number])) return;
        const current = readLocal(next.key, undefined);
        if (current !== undefined && norm(current) === norm(next.data)) return; // eco de escritura propia
        if (this.dirty.has(next.key)) return;
        writeLocal(next.key, next.data);
        window.dispatchEvent(new CustomEvent('haya:remote', { detail: next.key }));
      })
      .subscribe();
  }
}
