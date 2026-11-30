import type { Room, Guest, Stay, Category, Product, Order, Settings, HotelEvent } from '../../shared/types';

export interface Repository {
  getRooms(): Room[];
  saveRooms(rooms: Room[]): Promise<void>;
  deleteRoom(id: string): Promise<void>;
  getGuests(): Guest[];
  saveGuests(guests: Guest[]): Promise<void>;
  deleteGuest(id: string): Promise<void>;
  getStays(): Stay[];
  saveStays(stays: Stay[]): Promise<void>;
  deleteStay(id: string): Promise<void>;
  getCategories(): Category[];
  saveCategories(cats: Category[]): Promise<void>;
  deleteCategory(id: string): Promise<void>;
  getProducts(): Product[];
  saveProducts(prods: Product[]): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  getOrders(): Order[];
  saveOrders(orders: Order[]): Promise<void>;
  getEvents(): HotelEvent[];
  saveEvents(events: HotelEvent[]): Promise<void>;
  deleteEvent(id: string): Promise<void>;
  getSettings(): Settings;
  saveSettings(s: Settings): Promise<void>;
  refresh(): Promise<void>;
  reset(): Promise<void>;
  exportAll(): string;
  importAll(json: string): Promise<void>;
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
  async saveRooms(v: Room[]) { this.write('rooms', v); }
  async deleteRoom(id: string) { this.write('rooms', this.getRooms().filter(r => r.id !== id)); }
  getGuests() { return this.read<Guest[]>('guests', []); }
  async saveGuests(v: Guest[]) { this.write('guests', v); }
  async deleteGuest(id: string) { this.write('guests', this.getGuests().filter(g => g.id !== id)); }
  getStays() { return this.read<Stay[]>('stays', []); }
  async saveStays(v: Stay[]) { this.write('stays', v); }
  async deleteStay(id: string) { this.write('stays', this.getStays().filter(s => s.id !== id)); }
  getCategories() { return this.read<Category[]>('categories', []); }
  async saveCategories(v: Category[]) { this.write('categories', v); }
  async deleteCategory(id: string) { this.write('categories', this.getCategories().filter(c => c.id !== id)); }
  getProducts() { return this.read<Product[]>('products', []); }
  async saveProducts(v: Product[]) { this.write('products', v); }
  async deleteProduct(id: string) { this.write('products', this.getProducts().filter(p => p.id !== id)); }
  getOrders() { return this.read<Order[]>('orders', []); }
  async saveOrders(v: Order[]) { this.write('orders', v); }
  getEvents() { return this.read<HotelEvent[]>('events', []); }
  async saveEvents(v: HotelEvent[]) { this.write('events', v); }
  async deleteEvent(id: string) { this.write('events', this.getEvents().filter(e => e.id !== id)); }
  getSettings() { return this.read<Settings>('settings', {} as Settings); }
  async saveSettings(v: Settings) { this.write('settings', v); }
  async refresh() { /* localStorage ya es la fuente local */ }

  async reset() { ALL.forEach(k => localStorage.removeItem(KEY(k))); }
  exportAll() {
    return JSON.stringify({
      rooms: this.getRooms(), guests: this.getGuests(), stays: this.getStays(),
      categories: this.getCategories(), products: this.getProducts(),
      orders: this.getOrders(), events: this.getEvents(), settings: this.getSettings(),
    }, null, 2);
  }
  async importAll(json: string) {
    const d = JSON.parse(json);
    if (d.rooms) await this.saveRooms(d.rooms);
    if (d.guests) await this.saveGuests(d.guests);
    if (d.stays) await this.saveStays(d.stays);
    if (d.categories) await this.saveCategories(d.categories);
    if (d.products) await this.saveProducts(d.products);
    if (d.orders) await this.saveOrders(d.orders);
    if (d.events) await this.saveEvents(d.events);
    if (d.settings) await this.saveSettings(d.settings);
  }
}

import { isSupabaseEnabled } from '../../lib/supabase';
import { SupabaseRepository } from './supabaseRepository';

export const repo: Repository = isSupabaseEnabled
  ? new SupabaseRepository()
  : new LocalStorageRepository();
