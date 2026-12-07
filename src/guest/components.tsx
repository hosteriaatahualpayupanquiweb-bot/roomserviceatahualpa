import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ShoppingBag, ArrowLeft, Plus, Minus, Check } from 'lucide-react';
import { useCart, useLang, useToast } from '../lib/store';
import { useCatalogo } from '../data/consultas';
import { t } from '../lib/i18n';
import { lineTotal, money, assetUrl } from '../lib/utils';
import type { Lang } from '../shared/types';
import { cn } from '../shared/ui';

/* ───────────────────────── Brand ───────────────────────── */

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  const c = light ? '#FFFDF9' : '#1C1512';
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <svg width="38" height="24" viewBox="0 0 38 24" fill="none" aria-hidden>
        {/* sol */}
        <circle cx="30" cy="6" r="3.2" fill="#D9A441" />
        <path d="M30 1.5 V0 M34.5 6 H36 M27.2 2.7 L26 1.5 M32.8 2.7 L34 1.5" stroke="#D9A441" strokeWidth="1" strokeLinecap="round" />
        {/* montañas (yunga) */}
        <path d="M1 19 L7 10 L12 15 L17 7 L23 14 L28 9 L37 19" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        {/* hostería / base */}
        <path d="M8 19.5 V22.5 H20 V19.5" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11 22.5 V17.5 L14 15 L17 17.5 V22.5" stroke="#D9A441" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="leading-none">
        <div className="eyebrow !text-[9px] !tracking-[.24em]" style={{ color: light ? 'rgba(255,253,249,.7)' : '#7A6E66' }}>Hostería</div>
        <div className="font-serif text-[15px] font-medium tracking-tight mt-0.5" style={{ color: c }}>Atahualpa Yupanqui</div>
      </div>
    </div>
  );
}

export function LangSwitch({ light = false }: { light?: boolean }) {
  const { lang, setLang } = useLang();
  const langs: Lang[] = ['es', 'en', 'pt'];
  return (
    <div className={cn('flex items-center rounded-full p-0.5 text-[11px] font-semibold tracking-wider backdrop-blur-md',
      light ? 'bg-white/12 ring-1 ring-white/20' : 'bg-ink/5 ring-1 ring-ink/10')}>
      {langs.map(l => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
          className={cn('relative px-2.5 py-1 rounded-full uppercase transition-colors',
            lang === l ? (light ? 'text-ink' : 'text-surface') : (light ? 'text-white/75' : 'text-ink/60'))}>
          {lang === l && <motion.span layoutId={`lang-pill-${light}`} className={cn('absolute inset-0 rounded-full', light ? 'bg-surface' : 'bg-ink')} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── Primitives ───────────────────────── */

export function Img({ src, alt, className, imgClassName, eager }: { src?: string; alt: string; className?: string; imgClassName?: string; eager?: boolean }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={cn('relative overflow-hidden bg-paper-2', className)}>
      {!loaded && <div className="absolute inset-0 skeleton" />}
      {src && (
        <img src={assetUrl(src)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setLoaded(true)}
          className={cn('h-full w-full object-cover transition-[opacity,transform] duration-700', loaded ? 'opacity-100' : 'opacity-0 scale-[1.02]', imgClassName)} />
      )}
    </div>
  );
}

export function TopBar({ title, back = true, right, transparent }: { title?: ReactNode; back?: boolean; right?: ReactNode; transparent?: boolean }) {
  const navigate = useNavigate();
  const { lang } = useLang();
  return (
    <header className={cn('sticky top-0 z-30 flex h-14 items-center gap-3 px-4',
      transparent ? '' : 'bg-surface/88 backdrop-blur-xl border-b border-line/70')}>
      {back && (
        <button onClick={() => (history.length > 1 ? navigate(-1) : navigate('/'))} aria-label={t('back', lang)}
          className="grid h-9 w-9 place-items-center rounded-full bg-ink/[.04] ring-1 ring-ink/10 transition hover:bg-ink/10 active:scale-95">
          <ArrowLeft size={17} strokeWidth={1.8} />
        </button>
      )}
      <div className="min-w-0 flex-1 truncate font-serif text-[17px]">{title}</div>
      {right}
    </header>
  );
}

export function Stepper({ value, onChange, min = 0, size = 'md' }: { value: number; onChange: (n: number) => void; min?: number; size?: 'sm' | 'md' }) {
  const s = size === 'sm' ? 'h-8 w-8' : 'h-11 w-11';
  return (
    <div className="flex items-center rounded-full bg-paper ring-1 ring-line">
      <button aria-label="−" onClick={() => onChange(Math.max(min, value - 1))} className={cn(s, 'grid place-items-center rounded-full transition active:scale-90 disabled:opacity-30')} disabled={value <= min}>
        <Minus size={size === 'sm' ? 14 : 16} strokeWidth={2} />
      </button>
      <div className={cn('tnum text-center font-semibold overflow-hidden', size === 'sm' ? 'w-5 text-sm' : 'w-7')}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={value} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: .18 }} className="inline-block">{value}</motion.span>
        </AnimatePresence>
      </div>
      <button aria-label="+" onClick={() => onChange(value + 1)} className={cn(s, 'grid place-items-center rounded-full transition active:scale-90')}>
        <Plus size={size === 'sm' ? 14 : 16} strokeWidth={2} />
      </button>
    </div>
  );
}

export function SectionTitle({ eyebrow, title, action, className }: { eyebrow?: string; title: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <div className="eyebrow text-brand-terracotta mb-1.5">{eyebrow}</div>}
        <h2 className="font-serif text-[26px] leading-[1.05] font-normal text-balance">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function PriceLine({ label, value, strong, muted }: { label: ReactNode; value: ReactNode; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cn('flex items-baseline gap-2', strong ? 'text-[17px] font-semibold' : 'text-sm', muted && 'text-muted')}>
      <span className={strong ? 'font-serif text-lg font-medium' : ''}>{label}</span>
      <span className="leaders" />
      <span className="tnum">{value}</span>
    </div>
  );
}

export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.43 9.44-9.43a9.38 9.38 0 0 1 9.43 9.44c0 5.2-4.23 9.43-9.44 9.43m8.03-17.47A11.3 11.3 0 0 0 12.05.7C5.8.7.7 5.79.7 12.04c0 2 .52 3.95 1.52 5.67L.6 23.6l6.03-1.58a11.33 11.33 0 0 0 5.42 1.38h.01c6.25 0 11.34-5.09 11.35-11.34a11.27 11.27 0 0 0-3.33-8.03" />
    </svg>
  );
}

/* ───────────────────────── Cart bar & toast ───────────────────────── */

export function useCartTotals() {
  const cart = useCart();
  const products = useCatalogo().data?.productos ?? [];
  let count = 0, total = 0;
  for (const i of cart.items) {
    const p = products.find(x => x.id === i.productId); if (!p) continue;
    count += i.qty; total += lineTotal(i, p).subtotal;
  }
  return { count, total, products };
}

export function CartBar({ bottomOffset = 'bottom-0' }: { bottomOffset?: string }) {
  const { lang } = useLang();
  const pulse = useCart(s => s.pulse);
  const cart = useCart();
  const { count, total, products } = useCartTotals();
  const [bump, setBump] = useState(false);
  useEffect(() => { if (!pulse) return; setBump(true); const id = setTimeout(() => setBump(false), 450); return () => clearTimeout(id); }, [pulse]);

  const lastItem = cart.items[cart.items.length - 1];
  const lastProduct = lastItem ? products.find(p => p.id === lastItem.productId) : null;
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          className={cn('pointer-events-none fixed inset-x-0 z-40 mx-auto max-w-[440px] px-4 pb-2', bottomOffset)}>
          <Link to="/cart" className={cn('pointer-events-auto flex items-center gap-3 rounded-2xl bg-brand-deep px-4 py-2.5 text-surface shadow-[0_14px_34px_-10px_rgba(107,30,26,.65)] transition active:scale-[.985]', bump && 'bump')}>
            <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-white/15 overflow-hidden">
              {lastProduct?.urlImagen ? <img src={assetUrl(lastProduct.urlImagen)} alt="" className="h-full w-full object-cover" /> : <ShoppingBag size={17} strokeWidth={1.8} />}
              <motion.span key={count} initial={{ scale: .4 }} animate={{ scale: 1 }} className="tnum absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-sun px-1 text-[10px] font-bold text-ink">{count}</motion.span>
            </span>
            <span className="flex-1 text-[14.5px] font-semibold">{t('viewOrder', lang)}</span>
            <span className="tnum text-[15px] font-bold">{money(total)}</span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const { message, id } = useToast();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] mx-auto flex max-w-[440px] justify-center px-4">
      <AnimatePresence>
        {message && (
          <motion.div key={id} initial={{ y: -30, opacity: 0, scale: .96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="flex items-center gap-2.5 rounded-full bg-ink py-2 pl-2 pr-4 text-sm font-medium text-surface shadow-xl">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-leaf"><Check size={14} strokeWidth={2.6} /></span>
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
