import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X, Plus, Minus, Leaf, Clock, ChevronRight, DoorOpen } from 'lucide-react';
import { repo } from '../../data/storage/repository';
import { useRemoteRefresh } from '../../lib/remote';
import { itemKey, useCart, useLang, useToast } from '../../lib/store';
import { t } from '../../lib/i18n';
import { eventPhase, eventsForDay, haptic, isOpen, money, useNow, useReveal } from '../../lib/utils';
import { Img, LangSwitch, Logo } from '../components';
import { DayProgramme, EventsBanner } from '../events';
import type { Product } from '../../shared/types';
import { cn } from '../../shared/ui';

type Status = 'loading' | 'ok' | 'invalid' | 'noroom';

export function HomePage() {
  const { room } = useParams();
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const now = useNow();
  const revealRef = useReveal<HTMLDivElement>();

  const [status, setStatus] = useState<Status>('loading');
  const [q, setQ] = useState('');
  const [roomPicker, setRoomPicker] = useState(false);

  const sync = useRemoteRefresh(['categories', 'products', 'settings', 'rooms', 'stays', 'guests', 'events']);
  const categories = useMemo(() => repo.getCategories().filter(c => c.active).sort((a, b) => a.sort - b.sort), [sync]);
  const products = useMemo(() => repo.getProducts().sort((a, b) => a.sort - b.sort), [sync]);
  const settings = repo.getSettings();
  const rooms = useMemo(() => repo.getRooms().filter(r => r.active), [sync]);

  const [activeCat, setActiveCat] = useState(categories[0]?.id || '');
  const tabsRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);

  useEffect(() => {
    if (!room) { setStatus(cart.roomNumber ? 'ok' : 'noroom'); return; }
    const r = repo.getRooms().find(x => x.number === room);
    if (!r || !r.active) { setStatus('invalid'); return; }
    const stay = repo.getStays().find(s => s.roomId === r.id && s.status === 'active');
    let gName = '';
    if (stay) {
      const g = repo.getGuests().find(x => x.id === stay.guestId);
      if (g) { gName = g.fullName; if (g.language) useLang.getState().setLang(g.language); }
    }
    cart.setRoom(r.id, r.number, stay?.id, gName);
    setStatus('ok');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, sync]);

  // Today's events for banner + chronological schedule
  const todayEvents = eventsForDay(repo.getEvents(), now);
  const bannerEvents = useMemo(() => {
    const upcoming = todayEvents.filter(e => eventPhase(e, now).state !== 'done');
    const list = upcoming.length ? upcoming : todayEvents;
    return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  }, [todayEvents.length, Math.floor(now.getTime() / 60000)]); // eslint-disable-line react-hooks/exhaustive-deps

  const featured = useMemo(() => products.filter(p => p.available && p.featured), [products]);

  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const searching = q.trim().length > 0;
  const searchResults = useMemo(() => {
    if (!searching) return [];
    const nq = norm(q);
    return products.filter(p => norm(p.name[lang] + ' ' + p.description[lang]).includes(nq));
  }, [products, q, lang, searching]);

  // Scroll-spy for category pills
  useEffect(() => {
    if (searching) return;
    const io = new IntersectionObserver(entries => {
      if (lock.current) return;
      const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActiveCat(vis.target.id);
    }, { rootMargin: '-148px 0px -65% 0px' });
    categories.forEach(c => { const el = document.getElementById(c.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [categories, searching]);

  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-cat="${activeCat}"]`);
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeCat]);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id); if (!el) return;
    lock.current = true; setActiveCat(id);
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 144, behavior: 'smooth' });
    setTimeout(() => { lock.current = false; }, 650);
  };

  const open = isOpen(settings.roomServiceFrom, settings.roomServiceTo, now);

  const selectDemoRoom = (rNum: string) => {
    const r = rooms.find(x => x.number === rNum);
    if (!r) return;
    cart.setRoom(r.id, r.number);
    setStatus('ok');
    setRoomPicker(false);
    haptic();
    toast.show(`${t('room', lang)} ${r.number}`);
  };

  return (
    <div ref={revealRef} className="bg-surface">
      {/* ───── Sticky Delivery Header (PedidosYa-style) ───── */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-xl border-b border-line/80">
        <div className="motif-border motif-thin" />

        {/* Brand + Room + Lang */}
        <div className="flex items-center justify-between gap-2 px-4 pt-2.5 pb-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Logo className="scale-[0.86] origin-left" />
            </div>
            <div className="mt-1 flex items-center gap-2 text-[12px]">
              <button onClick={() => setRoomPicker(true)}
                className="inline-flex items-center gap-1 rounded-full bg-brand-deep/8 px-2.5 py-0.5 font-semibold text-brand-deep transition active:scale-95">
                <DoorOpen size={12} strokeWidth={2.2} />
                {cart.roomNumber ? `${t('room', lang)} ${cart.roomNumber}` : (lang === 'en' ? 'Select room' : lang === 'pt' ? 'Escolher quarto' : 'Elegir habitación')}
              </button>
              <span className="inline-flex items-center gap-1.5 text-muted">
                <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-[#3C8D40] animate-pulse-dot' : 'bg-muted/50'}`} />
                {open ? '20–40 min' : t('kitchenClosed', lang)}
              </span>
            </div>
          </div>
          <LangSwitch />
        </div>

        {/* Search input */}
        <div className="px-4 pb-2.5">
          <div className="flex h-10 items-center gap-2 rounded-xl bg-paper px-3.5 ring-1 ring-line focus-within:ring-brand-deep/40">
            <Search size={16} className="shrink-0 text-muted" />
            <input value={q} onChange={e => setQ(e.target.value)}
              placeholder={lang === 'en' ? 'Search empanadas, burgers, drinks…' : lang === 'pt' ? 'Buscar empanadas, lanches, bebidas…' : 'Buscar empanadas, lomos, bebidas…'}
              className="h-full flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted/80" />
            {searching && (
              <button onClick={() => setQ('')} aria-label={t('cancel', lang)} className="text-muted hover:text-ink">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Sticky Category Pills */}
        {!searching && (
          <div ref={tabsRef} className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2.5">
            {categories.map(c => {
              const isAct = activeCat === c.id;
              return (
                <button key={c.id} data-cat={c.id} onClick={() => jumpTo(c.id)}
                  className={cn('relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition',
                    isAct ? 'bg-brand-deep text-surface shadow-sm' : 'bg-paper text-ink-soft hover:bg-paper-2')}>
                  {c.urlImagen && <img src={c.urlImagen} alt="" className="h-4 w-4 rounded-full object-cover" />}
                  <span>{c.name[lang]}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {status === 'invalid' && (
        <div className="mx-4 mt-3 rounded-xl bg-brand-red/10 px-3.5 py-2.5 text-xs font-medium text-brand-red ring-1 ring-brand-red/20">
          {t('roomUnavailable', lang)}. {t('bookAtReception', lang)}.
        </div>
      )}

      {searching ? (
        <div className="px-4 pt-4">
          <div className="eyebrow text-muted mb-2">{searchResults.length} {lang === 'en' ? 'results' : 'resultados'}</div>
          {searchResults.length === 0 && <p className="py-16 text-center text-sm text-muted">{t('noResults', lang)}</p>}
          <div className="divide-y divide-line">
            {searchResults.map(p => <DishRow key={p.id} p={p} />)}
          </div>
        </div>
      ) : (
        <>
          {/* ───── 1. Immediate Room Service Quick-Order Strip ───── */}
          {featured.length > 0 && (
            <section className="pt-4">
              <div className="flex items-baseline justify-between px-4 mb-2.5">
                <div>
                  <span className="eyebrow !text-[10px] text-brand-terracotta">Room Service · Perdido en las Cerrazones</span>
                  <h2 className="font-serif text-[21px] font-medium leading-tight">{t('houseFavourites', lang)}</h2>
                </div>
                <button onClick={() => categories[0] && jumpTo(categories[0].id)} className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-brand-deep">
                  {t('viewMenu', lang)} <ChevronRight size={14} />
                </button>
              </div>
              <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 scroll-px-4">
                {featured.map(p => (
                  <FeaturedCard key={p.id} p={p} />
                ))}
              </div>
            </section>
          )}

          {/* ───── 2. Hoy en la hostería (Banner + Grilla cronológica) ───── */}
          {todayEvents.length > 0 && (
            <section className="px-4 pt-6 space-y-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="eyebrow !text-[10px] text-brand-terracotta">
                    {now.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'pt' ? 'pt-BR' : 'es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </span>
                  <h2 className="font-serif text-[24px] font-normal leading-tight">{t('todayAtHotel', lang)}</h2>
                </div>
                <Link to="/events" className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-brand-deep">
                  {t('seeAll', lang)} <ChevronRight size={14} />
                </Link>
              </div>

              <EventsBanner events={bannerEvents} now={now} lang={lang} />

              <div className="rounded-[22px] bg-paper px-4 py-1 ring-1 ring-line/70">
                <DayProgramme events={todayEvents.slice(0, 4)} now={now} lang={lang} />
              </div>
            </section>
          )}

          {/* ───── 3. Full Menu Sections (Inline Ordering) ───── */}
          <div className="px-4 pt-2">
            {categories.map(c => {
              const items = products.filter(p => p.categoryId === c.id);
              if (!items.length) return null;
              const catOpen = isOpen(c.availableFrom, c.availableTo, now);
              return (
                <section key={c.id} id={c.id} className="scroll-mt-[146px] pt-6">
                  <div className="flex items-baseline justify-between gap-2 pb-1">
                    <div>
                      <h2 className="font-serif text-[22px] font-medium leading-tight">{c.name[lang]}</h2>
                      {c.description && <p className="text-[12.5px] text-muted">{c.description[lang]}</p>}
                    </div>
                    {!catOpen && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-paper px-2.5 py-0.5 text-[11px] text-ink-soft ring-1 ring-line">
                        <Clock size={11} /> {c.availableFrom}–{c.availableTo}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-line">
                    {items.map(p => <DishRow key={p.id} p={p} />)}
                  </div>
                </section>
              );
            })}
          </div>

          <p className="px-4 pt-8 pb-4 text-center text-[11.5px] leading-relaxed text-muted">{settings.legalText?.[lang]}</p>
        </>
      )}

      {/* Room Picker Bottom Sheet (for demo / changing room) */}
      <AnimatePresence>
        {roomPicker && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs" onClick={() => setRoomPicker(false)}>
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={e => e.stopPropagation()}
              className="w-full max-w-[440px] rounded-t-3xl bg-surface p-5 pb-8 shadow-2xl">
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif text-xl">{lang === 'en' ? 'Which room are you in?' : lang === 'pt' ? 'Qual é o seu quarto?' : '¿En qué habitación estás?'}</h3>
                <button onClick={() => setRoomPicker(false)} className="grid h-8 w-8 place-items-center rounded-full bg-paper"><X size={16} /></button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {rooms.map(r => (
                  <button key={r.id} onClick={() => selectDemoRoom(r.number)}
                    className={cn('h-11 rounded-xl font-semibold text-sm ring-1 transition active:scale-95',
                      cart.roomNumber === r.number ? 'bg-brand-deep text-surface ring-brand-deep' : 'bg-paper text-ink ring-line hover:bg-paper-2')}>
                    {r.number}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FeaturedCard({ p }: { p: Product }) {
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const plainKey = itemKey(p.id, [], undefined);
  const plainItem = cart.items.find(i => i.key === plainKey);

  const inc = (e: React.MouseEvent) => {
    e.preventDefault();
    cart.add(p.id);
    haptic();
    if (!plainItem) toast.show(t('added', lang));
  };
  const dec = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!plainItem) return;
    cart.updateQty(plainKey, plainItem.qty - 1);
    haptic();
  };

  return (
    <Link to={`/product/${p.id}`} className="group w-[168px] shrink-0 snap-start rounded-2xl bg-paper/70 p-2 ring-1 ring-line/80 transition hover:bg-paper">
      <div className="relative">
        <Img src={p.urlImagen} alt={p.name[lang]} className="aspect-[4/3] rounded-xl" imgClassName="group-hover:scale-105" />
        {plainItem ? (
          <div onClick={e => e.preventDefault()} className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-full bg-brand-deep px-1.5 py-1 text-surface shadow-md">
            <button onClick={dec} aria-label="−" className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/15 active:scale-90"><Minus size={13} strokeWidth={2.4} /></button>
            <span className="tnum min-w-[14px] text-center text-[12px] font-bold">{plainItem.qty}</span>
            <button onClick={inc} aria-label="+" className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/15 active:scale-90"><Plus size={13} strokeWidth={2.4} /></button>
          </div>
        ) : (
          <button onClick={inc} aria-label={t('addToCart', lang)}
            className="absolute bottom-1.5 right-1.5 grid h-8 w-8 place-items-center rounded-full bg-surface text-brand-deep shadow-md ring-1 ring-ink/5 transition active:scale-90">
            <Plus size={17} strokeWidth={2.3} />
          </button>
        )}
      </div>
      <div className="mt-2 px-0.5">
        <div className="truncate text-[13.5px] font-semibold leading-tight text-ink">{p.name[lang]}</div>
        <div className="mt-1 flex items-center justify-between">
          <span className="tnum text-[13.5px] font-bold text-brand-deep">{money(p.price)}</span>
          {p.prepMinutes && <span className="text-[11px] text-muted">~{p.prepMinutes}m</span>}
        </div>
      </div>
    </Link>
  );
}

function DishRow({ p }: { p: Product }) {
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const plainKey = itemKey(p.id, [], undefined);
  const plainItem = cart.items.find(i => i.key === plainKey);
  const totalInCart = cart.items.filter(i => i.productId === p.id).reduce((a, b) => a + b.qty, 0);

  const inc = (e: React.MouseEvent) => {
    e.preventDefault(); if (!p.available) return;
    cart.add(p.id); haptic();
    if (!plainItem) toast.show(t('added', lang));
  };
  const dec = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!plainItem) return;
    cart.updateQty(plainKey, plainItem.qty - 1);
    haptic();
  };

  return (
    <Link to={`/product/${p.id}`} className={cn('group flex gap-3.5 py-3.5', !p.available && 'pointer-events-none opacity-50')}>
      <div className="min-w-0 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <h3 className="font-sans text-[15.5px] font-semibold leading-snug text-ink">{p.name[lang]}</h3>
            {p.tags.includes('recomendado') && <span className="rounded bg-brand-sun/25 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-deep">{t('recommended', lang)}</span>}
            {p.tags.includes('vegano') && <Leaf size={13} className="text-brand-leaf" aria-label="veggie" />}
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{p.description[lang]}</p>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="tnum text-[15px] font-bold text-ink">{money(p.price)}</span>
            <span className="text-[11.5px] text-muted">/ {p.unit[lang]}</span>
            {!p.available && <span className="text-[11.5px] font-semibold text-brand-red">· {t('outOfStock', lang)}</span>}
          </div>
        </div>
      </div>

      <div className="relative shrink-0 self-center">
        <Img src={p.urlImagen} alt={p.name[lang]} className="h-[96px] w-[96px] rounded-2xl ring-1 ring-ink/5" imgClassName="group-hover:scale-105" />
        {plainItem ? (
          <div onClick={e => e.preventDefault()}
            className="absolute -bottom-1.5 -right-1 flex items-center gap-1 rounded-full bg-brand-deep px-1.5 py-1 text-surface shadow-lg ring-2 ring-surface">
            <button onClick={dec} aria-label="−" className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/15 active:scale-90"><Minus size={13} strokeWidth={2.5} /></button>
            <span className="tnum min-w-[14px] text-center text-[12px] font-bold">{plainItem.qty}</span>
            <button onClick={inc} aria-label="+" className="grid h-6 w-6 place-items-center rounded-full hover:bg-white/15 active:scale-90"><Plus size={13} strokeWidth={2.5} /></button>
          </div>
        ) : (
          <button onClick={inc} aria-label={t('addToCart', lang)}
            className={cn('absolute -bottom-1.5 -right-1 grid h-8 min-w-8 place-items-center rounded-full px-1.5 shadow-lg ring-2 ring-surface transition active:scale-90',
              totalInCart > 0 ? 'bg-brand-deep text-surface' : 'bg-surface text-brand-deep')}>
            {totalInCart > 0 ? <span className="tnum text-[12px] font-bold">{totalInCart}</span> : <Plus size={17} strokeWidth={2.3} />}
          </button>
        )}
      </div>
    </Link>
  );
}
