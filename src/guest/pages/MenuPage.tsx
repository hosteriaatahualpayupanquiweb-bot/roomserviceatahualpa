import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search, X, Plus, Leaf, Clock, ShoppingBag } from 'lucide-react';
import { useAjustes, useCatalogo } from '../../data/consultas';
import { useCart, useLang, useToast } from '../../lib/store';
import { t } from '../../lib/i18n';
import { haptic, isOpen, money, useNow } from '../../lib/utils';
import { Img, TopBar, useCartTotals } from '../components';
import type { Product } from '../../shared/types';
import { cn } from '../../shared/ui';

export function MenuPage() {
  const { lang } = useLang();
  const { hash } = useLocation();
  const now = useNow();
  const catalogo = useCatalogo();
  const ajustes = useAjustes();
  const categories = useMemo(
    () => [...(catalogo.data?.categorias ?? [])].filter(c => c.active).sort((a, b) => a.sort - b.sort),
    [catalogo.data],
  );
  const products = useMemo(
    () => [...(catalogo.data?.productos ?? [])].sort((a, b) => a.sort - b.sort),
    [catalogo.data],
  );
  const { count: cartCount } = useCartTotals();
  const settings = ajustes.data;
  const [active, setActive] = useState(categories[0]?.id);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const lock = useRef(false);

  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const results = q.trim() ? products.filter(p => norm(p.name[lang] + ' ' + p.description[lang]).includes(norm(q))) : [];

  // Scroll-spy
  useEffect(() => {
    const io = new IntersectionObserver(entries => {
      if (lock.current) return;
      const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (vis) setActive(vis.target.id);
    }, { rootMargin: '-120px 0px -65% 0px' });
    categories.forEach(c => { const el = document.getElementById(c.id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [categories, searching]);

  // Keep active tab visible
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [active]);

  const jump = (id: string, smooth = true) => {
    const el = document.getElementById(id); if (!el) return;
    lock.current = true; setActive(id);
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 112, behavior: smooth ? 'smooth' : 'auto' });
    setTimeout(() => { lock.current = false; }, 700);
  };
  useEffect(() => { if (hash) setTimeout(() => jump(hash.slice(1), false), 60); }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = isOpen(settings?.roomServiceFrom, settings?.roomServiceTo, now);

  return (
    <div>
      <div className="sticky top-0 z-30 bg-surface/90 backdrop-blur-xl">
        <AnimatePresence mode="wait" initial={false}>
          {searching ? (
            <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-14 items-center gap-2 px-4">
              <div className="flex h-10 flex-1 items-center gap-2 rounded-full bg-paper px-4 ring-1 ring-line focus-within:ring-ink/30">
                <Search size={16} className="text-muted" />
                <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={t('searchMenu', lang)} className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/80" />
              </div>
              <button onClick={() => { setSearching(false); setQ(''); }} className="grid h-10 w-10 place-items-center rounded-full" aria-label={t('cancel', lang)}><X size={18} /></button>
            </motion.div>
          ) : (
            <motion.div key="t" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <TopBar transparent title={<span>{t('menu', lang)} <span className="text-muted">· Room service</span></span>}
                right={
                  <div className="flex items-center gap-1">
                    <Link to="/cart" className="relative grid h-9 w-9 place-items-center rounded-full bg-ink/[.04] ring-1 ring-ink/10">
                      <ShoppingBag size={16} strokeWidth={1.8} />
                      {cartCount > 0 && <span className="absolute -right-1 -top-1 grid h-[16px] min-w-[16px] place-items-center rounded-full bg-brand-sun px-1 text-[9px] font-bold text-ink">{cartCount}</span>}
                    </Link>
                    <button onClick={() => setSearching(true)} aria-label={t('search', lang)} className="grid h-9 w-9 place-items-center rounded-full bg-ink/[.04] ring-1 ring-ink/10"><Search size={16} strokeWidth={1.8} /></button>
                  </div>
                } />
            </motion.div>
          )}
        </AnimatePresence>
        {!searching && (
          <div ref={tabsRef} className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line/80 px-4">
            {categories.map(c => (
              <button key={c.id} data-cat={c.id} onClick={() => jump(c.id)}
                className={cn('relative shrink-0 px-3 pb-3 pt-1.5 text-[14px] font-medium transition-colors', active === c.id ? 'text-ink' : 'text-muted hover:text-ink')}>
                {c.name[lang]}
                {active === c.id && <motion.span layoutId="tab-underline" className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-ink" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
              </button>
            ))}
          </div>
        )}
      </div>

      {searching ? (
        <div className="px-5 pt-4">
          {q && results.length === 0 && <p className="py-16 text-center text-sm text-muted">{t('noResults', lang)}</p>}
          {results.map(p => <ProductRow key={p.id} p={p} />)}
        </div>
      ) : (
        <>
          <div className="px-5 pt-6">
            <h1 className="font-serif text-[38px] leading-none font-light tracking-tight">La carta</h1>
            <div className="mt-3 flex items-center gap-2 text-[13px] text-muted">
              <span className={`h-2 w-2 rounded-full ${open ? 'bg-[#4E9A53] animate-pulse-dot' : 'bg-muted/50'}`} />
              {open ? `${t('kitchenOpen', lang)} · ${t('until', lang)} ${settings?.roomServiceTo ?? '01:00'}` : t('closedNotice', lang)}
            </div>
          </div>
          {categories.map(c => {
            const items = products.filter(p => p.categoryId === c.id);
            if (!items.length) return null;
            const catOpen = isOpen(c.availableFrom, c.availableTo, now);
            return (
              <section key={c.id} id={c.id} className="scroll-mt-28 px-5 pt-10">
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <h2 className="font-serif text-[26px] font-normal">{c.name[lang]}</h2>
                  <span className="tnum text-[12px] text-muted">{items.length}</span>
                </div>
                {c.description && <p className="text-[13.5px] text-muted">{c.description[lang]}</p>}
                {!catOpen && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-[12px] text-ink-soft"><Clock size={12} /> {c.availableFrom} – {c.availableTo}</p>}
                <div className="mt-2">{items.map(p => <ProductRow key={p.id} p={p} />)}</div>
              </section>
            );
          })}
          <p className="px-5 pt-10 text-center text-[12px] leading-relaxed text-muted">{settings?.legalText?.[lang]}</p>
        </>
      )}
    </div>
  );
}

function ProductRow({ p }: { p: Product }) {
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const inCart = cart.items.filter(i => i.productId === p.id).reduce((a, b) => a + b.qty, 0);
  const add = (e: React.MouseEvent) => {
    e.preventDefault(); if (!p.available) return;
    cart.add(p.id); haptic(); toast.show(t('added', lang));
  };
  return (
    <Link to={`/product/${p.id}`} className={cn('group flex gap-4 border-b border-line py-5 last:border-0', !p.available && 'pointer-events-none opacity-50')}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="font-sans text-[16px] font-semibold leading-snug tracking-normal">{p.name[lang]}</h3>
          {p.tags.includes('recomendado') && <span className="eyebrow !text-[9.5px] text-brand-terracotta">{t('recommended', lang)}</span>}
          {p.tags.includes('vegano') && <Leaf size={13} className="text-brand-leaf" aria-label="veggie" />}
        </div>
        <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-muted">{p.description[lang]}</p>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="tnum text-[15px] font-semibold">{money(p.price)}</span>
          <span className="text-[12px] text-muted">/ {p.unit[lang]}</span>
          {!p.available && <span className="text-[12px] font-semibold text-brand-red">{t('outOfStock', lang)}</span>}
        </div>
      </div>
      <div className="relative shrink-0">
        <Img src={p.urlImagen} alt={p.name[lang]} className="h-[104px] w-[104px] rounded-2xl" imgClassName="group-hover:scale-105" />
        <button onClick={add} aria-label={t('addToCart', lang)}
          className={cn('absolute -bottom-2 -right-2 grid h-9 min-w-9 place-items-center rounded-full px-2 shadow-[0_6px_16px_-4px_rgba(28,21,18,.35)] ring-4 ring-surface transition active:scale-90',
            inCart ? 'bg-ink text-surface' : 'bg-surface text-ink')}>
          <AnimatePresence mode="popLayout" initial={false}>
            {inCart ? (
              <motion.span key={inCart} initial={{ scale: .3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="tnum text-[13px] font-bold">{inCart}</motion.span>
            ) : (
              <motion.span key="plus" initial={{ scale: .3 }} animate={{ scale: 1 }}><Plus size={17} strokeWidth={2.2} /></motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
    </Link>
  );
}
