import { isSupabaseEnabled } from '../../lib/supabase';
import { SupabaseRepository } from './supabaseRepository';
import { ALL_KEYS, readLocal, writeLocal } from './local';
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

export class LocalStorageRepository implements Repository {
  getRooms() { return readLocal<Room[]>('rooms', []); }
  saveRooms(v: Room[]) { writeLocal('rooms', v); }
  getGuests() { return readLocal<Guest[]>('guests', []); }
  saveGuests(v: Guest[]) { writeLocal('guests', v); }
  getStays() { return readLocal<Stay[]>('stays', []); }
  saveStays(v: Stay[]) { writeLocal('stays', v); }
  getCategories() { return readLocal<Category[]>('categories', []); }
  saveCategories(v: Category[]) { writeLocal('categories', v); }
  getProducts() { return readLocal<Product[]>('products', []); }
  saveProducts(v: Product[]) { writeLocal('products', v); }
  getOrders() { return readLocal<Order[]>('orders', []); }
  saveOrders(v: Order[]) { writeLocal('orders', v); }
  getEvents() { return readLocal<HotelEvent[]>('events', []); }
  saveEvents(v: HotelEvent[]) { writeLocal('events', v); }
  getSettings() { return readLocal<Settings>('settings', {} as Settings); }
  saveSettings(v: Settings) { writeLocal('settings', v); }

  reset() { ALL_KEYS.forEach(k => localStorage.removeItem(`haya_${k}`)); }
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

/** Supabase when VITE_SUPABASE_* are defined at build time; localStorage otherwise (e.g. dev sin .env). */
export const repo: Repository = isSupabaseEnabled ? new SupabaseRepository() : new LocalStorageRepository();
