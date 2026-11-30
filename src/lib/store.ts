import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { repo } from '../data/storage/repository';
import type { CartItem, Lang } from '../shared/types';

type CartState = {
  items: CartItem[];
  roomNumber: string | null;
  roomId: string | null;
  stayId: string | null;
  guestName: string;
  /** Timestamp of the last add — used to trigger micro-animations. */
  pulse: number;
  add: (productId: string, modifiers?: CartItem['modifiers'], note?: string, qty?: number) => void;
  updateQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setRoom: (roomId: string | null, roomNumber: string | null, stayId?: string, guestName?: string) => void;
};

export const itemKey = (productId: string, modifiers: CartItem['modifiers'] = [], note?: string) =>
  [productId, modifiers.map(m => `${m.modifierId}x${m.qty}`).sort().join(','), (note || '').trim()].join('|');

export const useCart = create<CartState>()(persist((set) => ({
  items: [], roomNumber: null, roomId: null, stayId: null, guestName: '', pulse: 0,
  add: (productId, modifiers = [], note, qty = 1) => set(s => {
    const key = itemKey(productId, modifiers, note);
    const exists = s.items.some(i => i.key === key);
    const items = exists
      ? s.items.map(i => i.key === key ? { ...i, qty: i.qty + qty } : i)
      : [...s.items, { key, productId, qty, modifiers, note: note?.trim() || undefined }];
    return { items, pulse: Date.now() };
  }),
  updateQty: (key, qty) => set(s => ({
    items: qty <= 0 ? s.items.filter(i => i.key !== key) : s.items.map(i => i.key === key ? { ...i, qty } : i),
  })),
  remove: (key) => set(s => ({ items: s.items.filter(i => i.key !== key) })),
  clear: () => set({ items: [] }),
  setRoom: (roomId, roomNumber, stayId, guestName) => set({ roomId, roomNumber, stayId: stayId || null, guestName: guestName || '' }),
}), {
  name: 'haya_cart',
  version: 2,
  migrate: () => ({ items: [], roomNumber: null, roomId: null, stayId: null, guestName: '', pulse: 0 }) as any,
}));

type LangState = { lang: Lang; setLang: (l: Lang) => void };
export const useLang = create<LangState>()(persist((set) => ({
  lang: 'es', setLang: (lang) => { document.documentElement.lang = lang; set({ lang }); },
}), { name: 'haya_lang' }));

type AuthState = { isAdmin: boolean; login: (pw: string) => boolean; logout: () => void };
export const useAuth = create<AuthState>()(persist((set) => ({
  isAdmin: false,
  login: (pw) => {
    const ok = pw === repo.getSettings().adminPassword;
    if (ok) set({ isAdmin: true });
    return ok;
  },
  logout: () => set({ isAdmin: false }),
}), { name: 'haya_auth' }));

type ToastState = { message: string | null; id: number; show: (m: string) => void };
export const useToast = create<ToastState>()((set) => ({
  message: null, id: 0,
  show: (message) => {
    const id = Date.now();
    set({ message, id });
    setTimeout(() => set(s => (s.id === id ? { message: null } : s)), 2200);
  },
}));
