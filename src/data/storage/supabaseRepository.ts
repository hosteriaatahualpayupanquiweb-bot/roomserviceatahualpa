import { supabase } from '../../lib/supabase';
import type {
  Room, Guest, Stay, Category, Product, Order, Settings, HotelEvent, Lang,
} from '../../shared/types';
import type { Repository } from './repository';
import { seedCategories, seedEvents, seedProducts, seedRooms, seedSettings } from '../mock/seed';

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
    whatsapp: g.whatsapp ?? '',
    email: g.email ?? undefined,
    language: (g.language as Lang) || 'es',
    notes: g.notes ?? undefined,
    createdAt: g.created_at,
  };
}
function fromGuest(g: Guest) {
  return {
    id: g.id,
    full_name: g.fullName,
    whatsapp: g.whatsapp,
    email: g.email ?? null,
    language: g.language,
    notes: g.notes ?? null,
    created_at: g.createdAt,
  };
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

function toOrder(o: any): Order {
  return {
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
  };
}

export class SupabaseRepository implements Repository {
  private rooms: Room[] = [];
  private guests: Guest[] = [];
  private stays: Stay[] = [];
  private categories: Category[] = [];
  private products: Product[] = [];
  private orders: Order[] = [];
  private events: HotelEvent[] = [];
  private settings: Settings = {} as Settings;
  private channel: any = null;

  async init() {
    try {
      const sb = S();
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

      if (!rR.error && rR.data) this.rooms = rR.data.map(toRoom);
      if (!rG.error && rG.data) this.guests = rG.data.map(toGuest);
      if (!rS.error && rS.data) this.stays = rS.data.map(toStay);
      if (!rC.error && rC.data) this.categories = rC.data.map(toCategory);
      if (!rP.error && rP.data) this.products = rP.data.map(toProduct);
      if (!rE.error && rE.data) this.events = rE.data.map(toEvent);
      if (!rSet.error && rSet.data?.data) this.settings = rSet.data.data as Settings;
      if (!rO.error && rO.data) this.orders = rO.data.map(toOrder);

      // seed if empty and no remote query error occurred
      if (this.rooms.length === 0 && !rR.error) { this.rooms = seedRooms; await this.saveRooms(this.rooms); }
      if (this.categories.length === 0 && !rC.error) { this.categories = seedCategories; await this.saveCategories(this.categories); }
      if (this.products.length === 0 && !rP.error) { this.products = seedProducts; await this.saveProducts(this.products); }
      if (this.events.length === 0 && !rE.error) { this.events = seedEvents; await this.saveEvents(this.events); }
      if ((!this.settings || !this.settings.whatsappNumber) && !rSet.error) { this.settings = seedSettings; await this.saveSettings(this.settings); }

      // Realtime subscription for multi-device live sync
      this.subscribeRealtime();
    } catch (err) {
      console.error('Error initializing Supabase repository:', err);
      if (this.rooms.length === 0) this.rooms = seedRooms;
      if (this.categories.length === 0) this.categories = seedCategories;
      if (this.products.length === 0) this.products = seedProducts;
      if (this.events.length === 0) this.events = seedEvents;
      if (!this.settings || !this.settings.whatsappNumber) this.settings = seedSettings;
    }
  }

  private subscribeRealtime() {
    if (this.channel) return;
    try {
      const sb = S();
      this.channel = sb
        .channel('rs_realtime_changes')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rs_orders' }, async () => {
          const { data } = await sb.from('rs_orders').select('*').order('created_at', { ascending: false });
          if (data) this.orders = data.map(toOrder);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rs_rooms' }, async () => {
          const { data } = await sb.from('rs_rooms').select('*');
          if (data) this.rooms = data.map(toRoom);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rs_categories' }, async () => {
          const { data } = await sb.from('rs_categories').select('*');
          if (data) this.categories = data.map(toCategory);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rs_products' }, async () => {
          const { data } = await sb.from('rs_products').select('*');
          if (data) this.products = data.map(toProduct);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rs_events' }, async () => {
          const { data } = await sb.from('rs_events').select('*');
          if (data) this.events = data.map(toEvent);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rs_settings' }, async () => {
          const { data } = await sb.from('rs_settings').select('*').eq('id', 1).maybeSingle();
          if (data?.data) this.settings = data.data as Settings;
        })
        .subscribe();
    } catch (e) {
      console.warn('Could not subscribe to Supabase realtime:', e);
    }
  }

  getRooms() { return this.rooms; }
  saveRooms(v: Room[]) {
    const prevIds = new Set(this.rooms.map(r => r.id));
    const nextIds = new Set(v.map(r => r.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.rooms = v;
    if (toDelete.length > 0) {
      S().from('rs_rooms').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
      S().from('rs_rooms').upsert(v.map(fromRoom)).then(() => {});
    }
  }
  getGuests() { return this.guests; }
  saveGuests(v: Guest[]) {
    const prevIds = new Set(this.guests.map(g => g.id));
    const nextIds = new Set(v.map(g => g.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.guests = v;
    if (toDelete.length > 0) {
      S().from('rs_guests').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
      S().from('rs_guests').upsert(v.map(fromGuest)).then(() => {});
    }
  }
  getStays() { return this.stays; }
  saveStays(v: Stay[]) {
    const prevIds = new Set(this.stays.map(s => s.id));
    const nextIds = new Set(v.map(s => s.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.stays = v;
    if (toDelete.length > 0) {
      S().from('rs_stays').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
      S().from('rs_stays').upsert(v.map(fromStay)).then(() => {});
    }
  }
  getCategories() { return this.categories; }
  saveCategories(v: Category[]) {
    const prevIds = new Set(this.categories.map(c => c.id));
    const nextIds = new Set(v.map(c => c.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.categories = v;
    if (toDelete.length > 0) {
      S().from('rs_categories').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
      S().from('rs_categories').upsert(v.map(fromCategory)).then(() => {});
    }
  }
  getProducts() { return this.products; }
  saveProducts(v: Product[]) {
    const prevIds = new Set(this.products.map(p => p.id));
    const nextIds = new Set(v.map(p => p.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.products = v;
    if (toDelete.length > 0) {
      S().from('rs_products').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
      S().from('rs_products').upsert(v.map(fromProduct)).then(() => {});
    }
  }
  getOrders() { return this.orders; }
  saveOrders(v: Order[]) {
    const prevIds = new Set(this.orders.map(o => o.id));
    const nextIds = new Set(v.map(o => o.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.orders = v;
    if (toDelete.length > 0) {
      S().from('rs_orders').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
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
      S().from('rs_orders').upsert(rows).then(() => {});
    }
  }
  getEvents() { return this.events; }
  saveEvents(v: HotelEvent[]) {
    const prevIds = new Set(this.events.map(e => e.id));
    const nextIds = new Set(v.map(e => e.id));
    const toDelete = [...prevIds].filter(id => !nextIds.has(id));
    this.events = v;
    if (toDelete.length > 0) {
      S().from('rs_events').delete().in('id', toDelete).then(() => {});
    }
    if (v.length > 0) {
      S().from('rs_events').upsert(v.map(fromEvent)).then(() => {});
    }
  }
  getSettings() { return this.settings; }
  saveSettings(v: Settings) {
    this.settings = v;
    S().from('rs_settings').upsert({ id: 1, data: v }).then(() => {});
  }
  reset() {
    this.rooms = []; this.guests = []; this.stays = []; this.categories = [];
    this.products = []; this.orders = []; this.events = []; this.settings = {} as Settings;
    if (this.channel) {
      try { this.channel.unsubscribe(); } catch {}
      this.channel = null;
    }
  }
  exportAll() {
    return JSON.stringify({
      rooms: this.rooms, guests: this.guests, stays: this.stays,
      categories: this.categories, products: this.products,
      orders: this.orders, events: this.events, settings: this.settings,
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