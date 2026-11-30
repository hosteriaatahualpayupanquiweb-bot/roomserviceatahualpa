import { supabase } from '../../lib/supabase';
import type {
  Room, Guest, Stay, Category, Product, Order, Settings, HotelEvent, Lang,
} from '../../shared/types';
import type { Repository } from './repository';
import { seedCategories, seedEvents, seedProducts, seedRooms, seedSettings, seedGuests, seedStays } from '../mock/seed';

const S = () => supabase!;

function toRoom(r: any): Room {
  return {
    id: r.id,
    number: r.number,
    floor: r.floor ?? undefined,
    type: r.type,
    capacity: r.capacity,
    qrToken: r.qr_token,
    active: r.active,
    status: r.status,
    notes: r.notes ?? undefined,
  };
}
function fromRoom(r: Room) {
  return {
    id: r.id,
    number: r.number,
    floor: r.floor ?? null,
    type: r.type,
    capacity: r.capacity,
    qr_token: r.qrToken,
    active: r.active,
    status: r.status,
    notes: r.notes ?? null,
  };
}

function toGuest(g: any): Guest {
  return {
    id: g.id,
    fullName: g.full_name,
    dni: g.dni ?? undefined,
    whatsapp: g.whatsapp ?? '',
    email: g.email ?? undefined,
    language: (g.language as Lang) || 'es',
    notes: g.notes ?? undefined,
    createdAt: g.created_at,
  };
}
function fromGuest(g: Guest, includeDni = true) {
  const row: any = {
    id: g.id,
    full_name: g.fullName,
    whatsapp: g.whatsapp,
    email: g.email ?? null,
    language: g.language,
    notes: g.notes ?? null,
    created_at: g.createdAt,
  };
  if (includeDni) row.dni = g.dni ?? null;
  return row;
}

function toStay(s: any): Stay {
  return {
    id: s.id,
    roomId: s.room_id,
    guestId: s.guest_id,
    checkIn: s.check_in,
    checkOut: s.check_out ?? undefined,
    status: s.status,
    notes: s.notes ?? undefined,
  };
}
function fromStay(s: Stay) {
  return {
    id: s.id,
    room_id: s.roomId,
    guest_id: s.guestId,
    check_in: s.checkIn,
    check_out: s.checkOut ?? null,
    status: s.status,
    notes: s.notes ?? null,
  };
}

function toCategory(c: any): Category {
  return {
    id: c.id,
    name: c.name,
    description: c.description ?? undefined,
    image: c.image ?? undefined,
    sort: c.sort ?? 0,
    availableFrom: c.available_from ?? undefined,
    availableTo: c.available_to ?? undefined,
    active: c.active ?? true,
    icon: c.icon ?? undefined,
  };
}
function fromCategory(c: Category) {
  return {
    id: c.id,
    name: c.name,
    description: c.description ?? null,
    image: c.image ?? null,
    sort: c.sort,
    available_from: c.availableFrom ?? null,
    available_to: c.availableTo ?? null,
    active: c.active,
    icon: c.icon ?? null,
  };
}

function toProduct(p: any): Product {
  return {
    id: p.id,
    categoryId: p.category_id,
    name: p.name,
    description: p.description ?? { es: '', en: '', pt: '' },
    price: Number(p.price),
    unit: p.unit,
    photo: p.photo ?? undefined,
    tags: p.tags ?? [],
    allergens: p.allergens ?? [],
    modifiers: p.modifiers ?? [],
    available: p.available ?? true,
    featured: p.featured ?? false,
    prepMinutes: p.prep_minutes ?? undefined,
    sort: p.sort ?? 0,
    createdAt: p.created_at,
    updatedAt: p.updated_at,
  };
}
function fromProduct(p: Product) {
  return {
    id: p.id,
    category_id: p.categoryId,
    name: p.name,
    description: p.description,
    price: p.price,
    unit: p.unit,
    photo: p.photo ?? null,
    tags: p.tags,
    allergens: p.allergens,
    modifiers: p.modifiers,
    available: p.available,
    featured: p.featured ?? false,
    prep_minutes: p.prepMinutes ?? null,
    sort: p.sort,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function toEvent(e: any): HotelEvent {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    location: e.location,
    kind: e.kind,
    image: e.image ?? undefined,
    date: e.date ?? undefined,
    weekdays: e.weekdays ?? undefined,
    start: e.start,
    end: e.end ?? undefined,
    price: e.price ?? undefined,
    featured: e.featured ?? false,
    active: e.active ?? true,
    sort: e.sort ?? 0,
  };
}
function fromEvent(e: HotelEvent) {
  return {
    id: e.id,
    title: e.title,
    description: e.description,
    location: e.location,
    kind: e.kind,
    image: e.image ?? null,
    date: e.date ?? null,
    weekdays: e.weekdays ?? null,
    start: e.start,
    end: e.end ?? null,
    price: e.price ?? null,
    featured: e.featured ?? false,
    active: e.active,
    sort: e.sort,
  };
}

export class SupabaseRepository implements Repository {
  private supportsDni = true;
  private rooms: Room[] = [];
  private guests: Guest[] = [];
  private stays: Stay[] = [];
  private categories: Category[] = [];
  private products: Product[] = [];
  private orders: Order[] = [];
  private events: HotelEvent[] = [];
  private settings: Settings = {} as Settings;

  async init() {
    await this.refresh();
  }

  async refresh() {
    const sb = S();
    const probe = await sb.from('rs_guests').select('dni').limit(1);
    this.supportsDni = !probe.error;
    const [rR, rG, rS, rC, rP, rE, rSet, rO] = await Promise.all([
      sb.from('rs_rooms').select('*'),
      sb.from('rs_guests').select('*'),
      sb.from('rs_stays').select('*'),
      sb.from('rs_categories').select('*'),
      sb.from('rs_products').select('*'),
      sb.from('rs_events').select('*'),
      sb.from('rs_settings').select('*').eq('id', 1).maybeSingle(),
      sb.from('rs_orders').select('*').order('created_at', { ascending: false }),
    ]);
    if (rR.error) throw rR.error;
    if (rG.error) throw rG.error;
    if (rS.error) throw rS.error;
    if (rC.error) throw rC.error;
    if (rP.error) throw rP.error;
    if (rE.error) throw rE.error;
    if (rSet.error) throw rSet.error;
    if (rO.error) throw rO.error;

    this.rooms = (rR.data ?? []).map(toRoom);
    this.guests = (rG.data ?? []).map(toGuest);
    this.stays = (rS.data ?? []).map(toStay);
    this.categories = (rC.data ?? []).map(toCategory);
    this.products = (rP.data ?? []).map(toProduct);
    this.events = (rE.data ?? []).map(toEvent);
    this.settings = (rSet.data?.data as Settings) ?? ({} as Settings);
    this.orders = (rO.data ?? []).map((o: any) => ({
      id: o.id,
      roomId: o.room_id,
      roomNumber: o.room_number,
      stayId: o.stay_id ?? undefined,
      guestName: o.guest_name ?? undefined,
      items: o.items ?? [],
      subtotal: Number(o.subtotal),
      serviceFee: Number(o.service_fee),
      tip: Number(o.tip),
      total: Number(o.total),
      paymentMethod: o.payment_method,
      notes: o.notes ?? undefined,
      desiredTime: o.desired_time ?? undefined,
      status: o.status,
      createdAt: o.created_at,
      acceptedAt: o.accepted_at ?? undefined,
      deliveredAt: o.delivered_at ?? undefined,
      cancelReason: o.cancel_reason ?? undefined,
    }));

    try {
      // ensure 25 rooms exist (add missing ones without overwriting existing)
      if (this.rooms.length < seedRooms.length) {
        const existing = new Set(this.rooms.map(r => r.id));
        const missing = seedRooms.filter(r => !existing.has(r.id));
        if (missing.length) {
          const { error } = await S().from('rs_rooms').upsert(missing.map(fromRoom));
          if (!error) this.rooms = [...this.rooms, ...missing];
        }
      }
      // seed if empty
      if (this.rooms.length === 0) { this.rooms = seedRooms; await this.saveRooms(this.rooms); }
      if (this.guests.length === 0) { this.guests = seedGuests; await this.saveGuests(this.guests); }
      if (this.stays.length === 0) { this.stays = seedStays; await this.saveStays(this.stays); }
      if (this.categories.length === 0) { this.categories = seedCategories; await this.saveCategories(this.categories); }
      if (this.products.length === 0) { this.products = seedProducts; await this.saveProducts(this.products); }
      if (this.events.length === 0) { this.events = seedEvents; await this.saveEvents(this.events); }
      if (!this.settings || !this.settings.whatsappNumber) { this.settings = seedSettings; await this.saveSettings(this.settings); }
    } catch (e) {
      console.error('Supabase seed failed', e);
    }
  }

  getRooms() { return this.rooms; }
  async saveRooms(v: Room[]) {
    this.rooms = v;
    const { error } = await S().from('rs_rooms').upsert(v.map(fromRoom));
    if (error) { console.error('saveRooms', error); throw error; }
  }
  async deleteRoom(id: string) {
    const { error } = await S().from('rs_rooms').delete().eq('id', id);
    if (error) { console.error('deleteRoom', error); throw error; }
    this.rooms = this.rooms.filter(r => r.id !== id);
  }
  getGuests() { return this.guests; }
  async saveGuests(v: Guest[]) {
    this.guests = v;
    const { error } = await S().from('rs_guests').upsert(v.map(g => fromGuest(g, this.supportsDni)));
    if (error) { console.error('saveGuests', error); throw error; }
  }
  async deleteGuest(id: string) {
    const { error } = await S().from('rs_guests').delete().eq('id', id);
    if (error) { console.error('deleteGuest', error); throw error; }
    this.guests = this.guests.filter(g => g.id !== id);
  }
  getStays() { return this.stays; }
  async saveStays(v: Stay[]) {
    this.stays = v;
    const { error } = await S().from('rs_stays').upsert(v.map(fromStay));
    if (error) { console.error('saveStays', error); throw error; }
  }
  async deleteStay(id: string) {
    const { error } = await S().from('rs_stays').delete().eq('id', id);
    if (error) { console.error('deleteStay', error); throw error; }
    this.stays = this.stays.filter(s => s.id !== id);
  }
  getCategories() { return this.categories; }
  async saveCategories(v: Category[]) {
    this.categories = v;
    const { error } = await S().from('rs_categories').upsert(v.map(fromCategory));
    if (error) { console.error('saveCategories', error); throw error; }
  }
  async deleteCategory(id: string) {
    const { error } = await S().from('rs_categories').delete().eq('id', id);
    if (error) { console.error('deleteCategory', error); throw error; }
    this.categories = this.categories.filter(c => c.id !== id);
  }
  getProducts() { return this.products; }
  async saveProducts(v: Product[]) {
    this.products = v;
    const { error } = await S().from('rs_products').upsert(v.map(fromProduct));
    if (error) { console.error('saveProducts', error); throw error; }
  }
  async deleteProduct(id: string) {
    const { error } = await S().from('rs_products').delete().eq('id', id);
    if (error) { console.error('deleteProduct', error); throw error; }
    this.products = this.products.filter(p => p.id !== id);
  }
  getOrders() { return this.orders; }
  async saveOrders(v: Order[]) {
    this.orders = v;
    const rows = v.map(o => ({
      id: o.id,
      room_id: o.roomId,
      room_number: o.roomNumber,
      stay_id: o.stayId ?? null,
      guest_name: o.guestName ?? null,
      items: o.items,
      subtotal: o.subtotal,
      service_fee: o.serviceFee,
      tip: o.tip,
      total: o.total,
      payment_method: o.paymentMethod,
      notes: o.notes ?? null,
      desired_time: o.desiredTime ?? null,
      status: o.status,
      created_at: o.createdAt,
      accepted_at: o.acceptedAt ?? null,
      delivered_at: o.deliveredAt ?? null,
      cancel_reason: o.cancelReason ?? null,
    }));
    const { error } = await S().from('rs_orders').upsert(rows);
    if (error) { console.error('saveOrders', error); throw error; }
  }
  getEvents() { return this.events; }
  async saveEvents(v: HotelEvent[]) {
    this.events = v;
    const { error } = await S().from('rs_events').upsert(v.map(fromEvent));
    if (error) { console.error('saveEvents', error); throw error; }
  }
  async deleteEvent(id: string) {
    const { error } = await S().from('rs_events').delete().eq('id', id);
    if (error) { console.error('deleteEvent', error); throw error; }
    this.events = this.events.filter(e => e.id !== id);
  }
  getSettings() { return this.settings; }
  async saveSettings(v: Settings) {
    this.settings = v;
    const { error } = await S().from('rs_settings').upsert({ id: 1, data: v });
    if (error) { console.error('saveSettings', error); throw error; }
  }
  async reset() {
    const sb = S();
    await Promise.all([
      sb.from('rs_rooms').delete().neq('id', ''),
      sb.from('rs_guests').delete().neq('id', ''),
      sb.from('rs_stays').delete().neq('id', ''),
      sb.from('rs_categories').delete().neq('id', ''),
      sb.from('rs_products').delete().neq('id', ''),
      sb.from('rs_events').delete().neq('id', ''),
      sb.from('rs_orders').delete().neq('id', ''),
      sb.from('rs_settings').delete().eq('id', 1),
    ]);
    this.rooms = []; this.guests = []; this.stays = []; this.categories = [];
    this.products = []; this.orders = []; this.events = []; this.settings = {} as Settings;
    await this.refresh();
  }
  exportAll() {
    return JSON.stringify({
      rooms: this.rooms, guests: this.guests, stays: this.stays,
      categories: this.categories, products: this.products,
      orders: this.orders, events: this.events, settings: this.settings,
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