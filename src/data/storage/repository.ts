import type { Room, Guest, Stay, Category, Product, Order, Settings, HotelEvent } from '../../shared/types';

export interface Repository {
  getRooms(): Room[];
  saveRooms(rooms: Room[]): void;
  getGuests(): Guest[];
  saveGuests(guests: Guest[]): void;
  getStays(): Stay[];
  saveStays(stays: Stay[]): void;
  getCategories(): Category[];
  saveCategories(cats: Category[]): void;
  getProducts(): Product[];
  saveProducts(prods: Product[]): void;
  getOrders(): Order[];
  saveOrders(orders: Order[]): void;
  getEvents(): HotelEvent[];
  saveEvents(events: HotelEvent[]): void;
  getSettings(): Settings;
  saveSettings(s: Settings): void;
  reset(): void;
  exportAll(): string;
  importAll(json: string): void;
}

const KEY = (k: string) => `haya_${k}`;
const ALL = ['rooms', 'guests', 'stays', 'categories', 'products', 'orders', 'events', 'settings', 'version'];

export class LocalStorageRepository implements Repository {
  private read<T>(k: string, fallback: T): T {
    try { const v = localStorage.getItem(KEY(k)); return v ? JSON.parse(v) as T : fallback; }
    catch { return fallback; }
  }
  private write(k: string, v: unknown) { localStorage.setItem(KEY(k), JSON.stringify(v)); }

  getRooms() { return this.read<Room[]>('rooms', []); }
  saveRooms(v: Room[]) { this.write('rooms', v); }
  getGuests() { return this.read<Guest[]>('guests', []); }
  saveGuests(v: Guest[]) { this.write('guests', v); }
  getStays() { return this.read<Stay[]>('stays', []); }
  saveStays(v: Stay[]) { this.write('stays', v); }
  getCategories() { return this.read<Category[]>('categories', []); }
  saveCategories(v: Category[]) { this.write('categories', v); }
  getProducts() { return this.read<Product[]>('products', []); }
  saveProducts(v: Product[]) { this.write('products', v); }
  getOrders() { return this.read<Order[]>('orders', []); }
  saveOrders(v: Order[]) { this.write('orders', v); }
  getEvents() { return this.read<HotelEvent[]>('events', []); }
  saveEvents(v: HotelEvent[]) { this.write('events', v); }
  getSettings() { return this.read<Settings>('settings', {} as Settings); }
  saveSettings(v: Settings) { this.write('settings', v); }

  reset() { ALL.forEach(k => localStorage.removeItem(KEY(k))); }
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
}

import { isSupabaseEnabled } from '../../lib/supabase';
import { SupabaseRepository } from './supabaseRepository';

export const repo: Repository = isSupabaseEnabled
  ? new SupabaseRepository()
  : new LocalStorageRepository();
