import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Clock, AlertTriangle, Leaf } from 'lucide-react';
import { useCatalogo } from '../../data/consultas';
import { useCart, useLang, useToast } from '../../lib/store';
import { t } from '../../lib/i18n';
import { haptic, money } from '../../lib/utils';
import { Img, Stepper } from '../components';
import { AvisoError, Cargando, cn } from '../../shared/ui';

export function ProductSheet() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const catalogo = useCatalogo();
  const product = (catalogo.data?.productos ?? []).find(p => p.id === id);

  const [qty, setQty] = useState(1);
  const [mods, setMods] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState('');

  if (catalogo.isPending) return <Cargando />;
  if (catalogo.isError) return <AvisoError error={catalogo.error} onRetry={() => void catalogo.refetch()} />;

  if (!product) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted">{t('noData', lang)}</p>
        <button onClick={() => navigate('/')} className="mt-4 text-sm font-semibold text-brand-deep underline">{t('backHome', lang)}</button>
      </div>
    );
  }

  const toggle = (mid: string) => {
    haptic();
    setMods(prev => ({ ...prev, [mid]: !prev[mid] }));
  };

  const selectedMods = product.modifiers.filter(m => mods[m.id]);
  const modPrice = selectedMods.reduce((a, m) => a + m.priceDelta, 0);
  const unitPrice = product.price + modPrice;

  const removeMods = product.modifiers.filter(m => m.type === 'quitar');
  const extraMods = product.modifiers.filter(m => m.type === 'extra');

  const addToCart = () => {
    cart.add(
      product.id,
      selectedMods.map(m => ({ modifierId: m.id, qty: 1 })),
      note.trim() || undefined,
      qty,
    );
    haptic(15);
    toast.show(t('added', lang));
    navigate(-1);
  };

  return (
    <div className="min-h-dvh bg-surface pb-28">
      {/* Foto hero */}
      <div className="relative aspect-[4/3] w-full bg-paper-2">
        <Img src={product.urlImagen} alt={product.name[lang]} eager className="h-full w-full" />
        <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 to-transparent" />
        <button onClick={() => navigate(-1)} aria-label={t('back', lang)}
          className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-surface/90 text-ink shadow-md backdrop-blur transition active:scale-90">
          <ArrowLeft size={18} strokeWidth={2} />
        </button>
      </div>

      <div className="px-5 pt-5 space-y-6">
        {/* Título y metadatos */}
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {product.tags.includes('recomendado') && (
              <span className="rounded-full bg-brand-sun/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-deep">
                {t('recommended', lang)}
              </span>
            )}
            {product.tags.includes('vegano') && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-leaf/12 px-2.5 py-0.5 text-[11px] font-semibold text-brand-leaf">
                <Leaf size={12} /> {t('vegan', lang)}
              </span>
            )}
            {product.prepMinutes && (
              <span className="inline-flex items-center gap-1 text-[12px] text-muted">
                <Clock size={12} /> ~{product.prepMinutes} min
              </span>
            )}
          </div>

          <h1 className="font-serif text-[28px] leading-[1.08] font-medium text-ink">{product.name[lang]}</h1>
          <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">{product.description[lang]}</p>

          <div className="mt-3 flex items-baseline gap-2">
            <span className="tnum text-[22px] font-bold text-brand-deep">{money(unitPrice)}</span>
            <span className="text-[13px] text-muted">/ {product.unit[lang]}</span>
          </div>

          {product.allergens.length > 0 && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-brand-red/8 px-3 py-2 text-[12px] text-brand-red ring-1 ring-brand-red/15">
              <AlertTriangle size={14} className="shrink-0" />
              <span><strong>{t('allergens', lang)}:</strong> {product.allergens.join(', ')}</span>
            </div>
          )}
        </div>

        {/* Modificadores */}
        {removeMods.length > 0 && (
          <section className="space-y-2">
            <h2 className="eyebrow text-muted">{t('remove_', lang)}</h2>
            <div className="divide-y divide-line rounded-2xl bg-paper/60 px-4 ring-1 ring-line">
              {removeMods.map(m => {
                const on = !!mods[m.id];
                return (
                  <button key={m.id} onClick={() => toggle(m.id)} className="flex w-full items-center justify-between py-3.5 text-left">
                    <span className="text-[14.5px] font-medium">{m.name[lang]}</span>
                    <span className={cn('grid h-5 w-5 place-items-center rounded-md border transition',
                      on ? 'border-brand-deep bg-brand-deep text-surface' : 'border-ink/25 bg-surface')}>
                      {on && <Check size={13} strokeWidth={2.8} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {extraMods.length > 0 && (
          <section className="space-y-2">
            <h2 className="eyebrow text-muted">{t('extras', lang)}</h2>
            <div className="divide-y divide-line rounded-2xl bg-paper/60 px-4 ring-1 ring-line">
              {extraMods.map(m => {
                const on = !!mods[m.id];
                return (
                  <button key={m.id} onClick={() => toggle(m.id)} className="flex w-full items-center justify-between py-3.5 text-left">
                    <div>
                      <span className="text-[14.5px] font-medium">{m.name[lang]}</span>
                      {m.priceDelta > 0 && <span className="tnum ml-2 text-[13px] font-semibold text-brand-terracotta">+{money(m.priceDelta)}</span>}
                    </div>
                    <span className={cn('grid h-5 w-5 place-items-center rounded-md border transition',
                      on ? 'border-brand-deep bg-brand-deep text-surface' : 'border-ink/25 bg-surface')}>
                      {on && <Check size={13} strokeWidth={2.8} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Nota para cocina */}
        <section className="space-y-2">
          <label className="eyebrow text-muted block">{t('howYouLikeIt', lang)}</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={t('notePlaceholder', lang)}
            className="w-full rounded-2xl bg-paper/60 px-4 py-3 text-[14px] ring-1 ring-line outline-none placeholder:text-muted/70 focus:ring-brand-deep/40" />
        </section>
      </div>

      {/* CTA inferior */}
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-xl safe-bottom">
        <div className="flex items-center gap-3">
          <Stepper value={qty} onChange={setQty} min={1} />
          <button onClick={addToCart}
            className="flex h-12 flex-1 items-center justify-between rounded-2xl bg-brand-deep px-5 text-[15px] font-semibold text-surface shadow-lg transition active:scale-[.98]">
            <span>{t('addToCart', lang)}</span>
            <span className="tnum font-bold">{money(unitPrice * qty)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
