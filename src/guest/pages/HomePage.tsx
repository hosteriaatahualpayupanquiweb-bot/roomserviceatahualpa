import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X, Plus, Minus, Leaf, Clock, ChevronRight, DoorOpen } from 'lucide-react';
import { useAjustes, useCatalogo, useHabitaciones } from '../../data/consultas';
import { obtenerHabitacionVisitante } from '../../data/servicios';
import { useCart, useLang, useToast, itemKey } from '../../lib/store';
import { t } from '../../lib/i18n';
import { haptic, isOpen, money, useNow, assetUrl } from '../../lib/utils';
import { Img, LangSwitch, Logo } from '../components';
import { AvisoError, Cargando, cn } from '../../shared/ui';
import type { Product } from '../../shared/types';

type Status = 'loading' | 'ok' | 'invalid' | 'noroom' | 'error';

export function HomePage() {
  const { room } = useParams();
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const now = useNow();

  const catalogo = useCatalogo();
  const ajustes = useAjustes();
  const habitaciones = useHabitaciones();

  const cargando = catalogo.isPending || ajustes.isPending;
  const conError = catalogo.isError || ajustes.isError;

  const [status, setStatus] = useState<Status>(() => (room ? 'loading' : (cart.roomNumber ? 'ok' : 'noroom')));
  const [q, setQ] = useState('');
  const [roomPicker, setRoomPicker] = useState(false);

  const categorias = useMemo(
    () => [...(catalogo.data?.categorias ?? [])].filter(c => c.active).sort((a, b) => a.sort - b.sort),
    [catalogo.data],
  );
  const productos = useMemo(
    () => [...(catalogo.data?.productos ?? [])].sort((a, b) => a.sort - b.sort),
    [catalogo.data],
  );
  const settings = ajustes.data;
  const rooms = habitaciones.data ?? [];

  const [activeCat, setActiveCat] = useState('');
  useEffect(() => { if (!activeCat && categorias[0]) setActiveCat(categorias[0].id); }, [categorias, activeCat]);
  const tabsRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);

  // Validación del link /r/:numero: RPC que trae la habitación y su estadía activa.
  useEffect(() => {
    if (!room) { setStatus(cart.roomNumber ? 'ok' : 'noroom'); return; }
    let vivo = true;
    setStatus('loading');
    obtenerHabitacionVisitante(room)
      .then(h => {
        if (!vivo) return;
        if (!h || !h.activa || h.estado === 'fuera') { setStatus('invalid'); return; }
        const estancia = h.estancia ?? undefined;
        if (estancia?.huesped_idioma && ['es', 'en', 'pt'].includes(estancia.huesped_idioma)) {
          useLang.getState().setLang(estancia.huesped_idioma as 'es' | 'en' | 'pt');
        }
        cart.setRoom(h.id, h.numero, estancia?.id, estancia?.huesped_nombre ?? '');
        setStatus('ok');
      })
      .catch(() => { if (vivo) setStatus('error'); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  const destacados = useMemo(() => productos.filter(p => p.available && p.featured), [productos]);

  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const searching = q.trim().length > 0;
  const searchResults = useMemo(() => {
    if (!searching) return [];
    const nq = norm(q);
    return productos.filter(p => norm(p.name[lang] + ' ' + p.description[lang]).includes(nq));
  }, [productos, q, lang, searching]);

  // Scroll-spy para las píldoras de categoría
  useEffect(() => {
    if (searching) return;
    const io = new IntersectionObserver(entries => {
      if (lock.current) return;
      const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActiveCat(vis.target.id);
    }, { rootMargin: '-148px 0px -65% 0px' });
    categorias.forEach(c => { const el = document.getElementById(c.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [categorias, searching]);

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

  const open = isOpen(settings?.roomServiceFrom, settings?.roomServiceTo, now);

  const selectDemoRoom = async (rNum: string) => {
    const r = rooms.find(x => x.number === rNum);
    if (!r) return;
    haptic();
    try {
      const h = await obtenerHabitacionVisitante(rNum);
      const estancia = h?.estancia ?? undefined;
      if (estancia?.huesped_idioma && ['es', 'en', 'pt'].includes(estancia.huesped_idioma)) {
        useLang.getState().setLang(estancia.huesped_idioma as 'es' | 'en' | 'pt');
      }
      cart.setRoom(h?.id ?? r.id, h?.numero ?? r.number, estancia?.id, estancia?.huesped_nombre ?? '');
    } catch {
      cart.setRoom(r.id, r.number);
    }
    setStatus('ok');
    setRoomPicker(false);
    toast.show(`${t('room', lang)} ${r.number}`);
  };

  if (cargando) return <div className="bg-surface"><Cargando /></div>;
  if (conError) {
    return (
      <div className="bg-surface p-4">
        <AvisoError error={catalogo.error ?? ajustes.error} onRetry={() => { void catalogo.refetch(); void ajustes.refetch(); }} />
      </div>
    );
  }

  /* ───── Splash de bienvenida y selección obligatoria de habitación ───── */
  if (status === 'noroom' && !cart.roomNumber) {
    return (
      <div className="relative min-h-dvh flex flex-col justify-between overflow-hidden bg-night text-white">
        <img src={assetUrl('/img/hero/ok.jpg')} alt="Hostería Atahualpa Yupanqui" className="absolute inset-0 h-full w-full object-cover animate-ken" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(21,16,14,.78)_0%,rgba(21,16,14,.35)_38%,rgba(21,16,14,.94)_82%,#15100E_100%)]" />

        <div className="relative z-10">
          <div className="motif-border motif-thin" />
          <div className="flex items-center justify-between px-5 pt-4">
            <Logo light />
            <LangSwitch light />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .55, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 px-5 pb-7 pt-10 space-y-5"
        >
          <div>
            <div className="eyebrow text-brand-sun">Perdido en las Cerrazones · Tafí Viejo</div>
            <h1 className="mt-2 font-serif text-[34px] leading-[1.04] font-light text-balance">
              {lang === 'en'
                ? <>Welcome to <em className="italic text-brand-sun font-normal">Room Service</em></>
                : lang === 'pt'
                  ? <>Bem-vindo ao <em className="italic text-brand-sun font-normal">Room Service</em></>
                  : <>Bienvenido a <em className="italic text-brand-sun font-normal">Room Service</em></>}
            </h1>
            <p className="mt-2 text-[14px] text-white/80 leading-relaxed">
              {lang === 'en'
                ? 'Hostería Atahualpa Yupanqui. Select your room to open the menu and place your order.'
                : lang === 'pt'
                  ? 'Hostería Atahualpa Yupanqui. Selecione seu quarto para abrir o cardápio e fazer seu pedido.'
                  : 'Hostería Atahualpa Yupanqui. Elegí tu habitación para abrir la carta y hacer tu pedido.'}
            </p>
          </div>

          <div className="rounded-3xl bg-surface/95 p-4 text-ink shadow-2xl backdrop-blur-xl ring-1 ring-white/20">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-deep">
                <DoorOpen size={14} />
                {lang === 'en' ? 'Step 1 · Select your room' : lang === 'pt' ? 'Passo 1 · Escolha seu quarto' : 'Paso 1 · Elegí tu habitación'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-[#3C8D40] animate-pulse-dot' : 'bg-muted/50'}`} />
                {open ? t('kitchenOpen', lang) : t('kitchenClosed', lang)}
              </span>
            </div>

            {rooms.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted">{t('cargando', lang)}</p>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {rooms.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => void selectDemoRoom(r.number)}
                    className="tnum h-11 rounded-xl bg-paper text-sm font-bold text-ink ring-1 ring-line transition hover:bg-brand-deep hover:text-white hover:ring-brand-deep active:scale-95"
                  >
                    {r.number}
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="bg-surface">
      {/* ───── Header pegajoso tipo delivery ───── */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-xl border-b border-line/80">
        <div className="motif-border motif-thin" />

        {/* Marca + Habitación + Idioma */}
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

        {/* Buscador */}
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

        {/* Píldoras de categoría */}
        {!searching && (
          <div ref={tabsRef} className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pb-2.5">
            {categorias.map(c => {
              const isAct = activeCat === c.id;
              return (
                <button key={c.id} data-cat={c.id} onClick={() => jumpTo(c.id)}
                  className={cn('relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold transition',
                    isAct ? 'bg-brand-deep text-surface shadow-sm' : 'bg-paper text-ink-soft hover:bg-paper-2')}>
                  {c.urlImagen && <img src={assetUrl(c.urlImagen)} alt="" className="h-4 w-4 rounded-full object-cover" />}
                  <span>{c.name[lang]}</span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {status === 'loading' && (
        <div className="py-10 text-center text-sm text-muted animate-pulse">{t('cargando', lang)}</div>
      )}
      {status === 'error' && (
        <div className="mx-4 mt-3 rounded-xl bg-brand-red/10 px-3.5 py-2.5 text-xs font-medium text-brand-red ring-1 ring-brand-red/20">
          {t('errorCarga', lang)} · <button className="underline" onClick={() => { setStatus('loading'); obtenerHabitacionVisitante(room ?? '').then(() => setStatus('ok')).catch(() => setStatus('error')); }}>{t('reintentar', lang)}</button>
        </div>
      )}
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
          {/* ───── 1. Favoritos de la casa (tira de pedido rápido) ───── */}
          {destacados.length > 0 && (
            <section className="pt-4">
              <div className="flex items-baseline justify-between px-4 mb-2.5">
                <div>
                  <span className="eyebrow !text-[10px] text-brand-terracotta">Room Service · Perdido en las Cerrazones</span>
                  <h2 className="font-serif text-[21px] font-medium leading-tight">{t('houseFavourites', lang)}</h2>
                </div>
                <button onClick={() => categorias[0] && jumpTo(categorias[0].id)} className="inline-flex items-center gap-0.5 text-[12.5px] font-semibold text-brand-deep">
                  {t('viewMenu', lang)} <ChevronRight size={14} />
                </button>
              </div>
              <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 scroll-px-4">
                {destacados.map(p => (
                  <FeaturedCard key={p.id} p={p} />
                ))}
              </div>
            </section>
          )}

          {/* ───── 2. Carta completa por secciones ───── */}
          <div className="px-4 pt-2">
            {categorias.map(c => {
              const items = productos.filter(p => p.categoryId === c.id);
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

          <p className="px-4 pt-8 pb-4 text-center text-[11.5px] leading-relaxed text-muted">{settings?.legalText?.[lang]}</p>
        </>
      )}

      {/* Selector de habitación (hoja inferior) */}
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
                {rooms.filter(r => r.active).map(r => (
                  <button key={r.id} onClick={() => selectDemoRoom(r.number)}
                    className={cn('h-11 rounded-xl font-semibold text-sm ring-1 transition active:scale-95',
                      cart.roomNumber === r.number ? 'bg-brand-deep text-surface ring-brand-deep' : 'bg-paper text-ink ring-line hover:bg-paper-2')}>
                    {r.number}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => { cart.setRoom(null, null); setStatus('noroom'); setRoomPicker(false); }}
                className="mt-4 w-full rounded-xl bg-paper py-2.5 text-xs font-semibold text-muted ring-1 ring-line hover:text-ink transition"
              >
                {lang === 'en' ? 'Back to welcome screen' : lang === 'pt' ? 'Voltar para a tela inicial' : 'Volver a la pantalla de bienvenida'}
              </button>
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
  const plainKey = itemKey(p.id);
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
    cart.updateQty(plainItem.key, plainItem.qty - 1);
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
  const plainKey = itemKey(p.id);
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
    cart.updateQty(plainItem.key, plainItem.qty - 1);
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
