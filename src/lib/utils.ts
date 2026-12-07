import { useEffect, useRef, useState } from 'react';
import type { CartItem, HotelEvent, Lang, Product, Settings } from '../shared/types';

export const money = (n: number) => '$\u202F' + Math.round(n).toLocaleString('es-AR');

export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + (m || 0); };
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

/** Handles ranges that cross midnight (e.g. 07:00 → 01:00). */
export function isOpen(from?: string, to?: string, d = new Date()) {
  if (!from || !to) return true;
  const n = nowMin(d), a = toMin(from), b = toMin(to);
  return a <= b ? n >= a && n <= b : n >= a || n <= b;
}

export function greeting(lang: Lang, d = new Date()) {
  const h = d.getHours();
  const k = h < 5 ? 'night' : h < 12 ? 'morning' : h < 20 ? 'afternoon' : 'night';
  const g = {
    morning: { es: 'Buen día', en: 'Good morning', pt: 'Bom dia' },
    afternoon: { es: 'Buenas tardes', en: 'Good afternoon', pt: 'Boa tarde' },
    night: { es: 'Buenas noches', en: 'Good evening', pt: 'Boa noite' },
  } as const;
  return g[k][lang];
}

export function eventsForDay(events: HotelEvent[], d = new Date()) {
  const iso = d.toLocaleDateString('sv-SE'); // YYYY-MM-DD local
  const wd = d.getDay();
  return events
    .filter(e => e.active && (e.date ? e.date === iso : !e.weekdays?.length || e.weekdays.includes(wd)))
    .sort((a, b) => toMin(a.start) - toMin(b.start));
}

export type EventPhase = { state: 'live' | 'soon' | 'later' | 'done'; minutes: number };
export function eventPhase(e: HotelEvent, d = new Date()): EventPhase {
  const n = nowMin(d), s = toMin(e.start);
  let end = e.end ? toMin(e.end) : s + 60;
  if (end < s) end += 24 * 60;
  if (n >= s && n <= end) return { state: 'live', minutes: end - n };
  if (n > end) return { state: 'done', minutes: n - end };
  const diff = s - n;
  return { state: diff <= 90 ? 'soon' : 'later', minutes: diff };
}

export function relTime(min: number, lang: Lang) {
  const h = Math.floor(min / 60), m = min % 60;
  const v = h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`;
  return lang === 'en' ? `in ${v}` : lang === 'pt' ? `em ${v}` : `en ${v}`;
}

export function lineTotal(item: CartItem, p: Product) {
  const mods = item.modifiers.reduce((a, m) => a + (p.modifiers.find(x => x.id === m.modifierId)?.priceDelta || 0) * m.qty, 0);
  const unit = p.price + mods;
  return { unit, subtotal: unit * item.qty };
}

export function serviceFeeFor(subtotal: number, s: Settings) {
  return s.serviceFeePercent ? Math.round(subtotal * s.serviceFeePercent / 100) : (s.serviceFee || 0);
}

/** Re-render every `ms` so time-based UI (open/closed, live events) stays fresh. */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

/** Adds `.is-in` to `.reveal` children when scrolled into view. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current; if (!root) return;
    const els = root.querySelectorAll('.reveal');
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  });
  return ref;
}

export const haptic = (ms = 10) => { try { navigator.vibrate?.(ms); } catch { /* noop */ } };

/** Prepends Vite's BASE_URL to root-relative public paths (for GitHub Pages subpaths). */
export function assetUrl(src?: string): string | undefined {
  if (!src) return src;
  if (src.startsWith('/') && !src.startsWith('//')) {
    const base = import.meta.env.BASE_URL || '/';
    return base.replace(/\/$/, '') + src;
  }
  return src;
}
