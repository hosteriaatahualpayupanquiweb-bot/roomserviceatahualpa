import { useNavigate, Link } from 'react-router-dom';
import { Trash2, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useAjustes, useCatalogo } from '../../data/consultas';
import { useCart, useLang, useToast } from '../../lib/store';
import { t } from '../../lib/i18n';
import { haptic, lineTotal, money, serviceFeeFor } from '../../lib/utils';
import { Img, PriceLine, Stepper, TopBar } from '../components';
import { AvisoError, Cargando } from '../../shared/ui';

export function CartPage() {
  const { lang } = useLang();
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const catalogo = useCatalogo();
  const ajustes = useAjustes();

  if (catalogo.isPending || ajustes.isPending) return <Cargando />;
  if (catalogo.isError || ajustes.isError || !catalogo.data || !ajustes.data) {
    return <AvisoError error={catalogo.error ?? ajustes.error} onRetry={() => { void catalogo.refetch(); void ajustes.refetch(); }} />;
  }

  const products = catalogo.data.productos;
  const settings = ajustes.data;

  const detailed = cart.items
    .map(i => {
      const p = products.find(x => x.id === i.productId);
      if (!p) return null;
      const { unit, subtotal } = lineTotal(i, p);
      return { ...i, product: p, unit, subtotal };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailed.reduce((a, b) => a + b.subtotal, 0);
  const serviceFee = serviceFeeFor(subtotal, settings);
  const total = subtotal + serviceFee;

  // Venta sugestiva de bebidas: disponibles y aún no en el carrito
  const inCartIds = new Set(cart.items.map(i => i.productId));
  const drinkUpsells = products.filter(p => p.available && p.categoryId === 'cat_beb' && !inCartIds.has(p.id)).slice(0, 4);

  if (detailed.length === 0) {
    return (
      <div className="min-h-dvh bg-surface flex flex-col">
        <TopBar title={t('yourOrder', lang)} />
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-paper text-brand-deep ring-1 ring-line">
            <ShoppingBag size={26} strokeWidth={1.6} />
          </div>
          <h2 className="mt-4 font-serif text-2xl">{t('emptyCart', lang)}</h2>
          <p className="mt-2 max-w-[28ch] text-sm text-muted">{t('emptyCartHint', lang)}</p>
          <button onClick={() => navigate('/')}
            className="mt-6 rounded-full bg-brand-deep px-6 py-3 text-sm font-semibold text-surface transition active:scale-95">
            {t('viewMenu', lang)}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-surface pb-32">
      <TopBar title={t('yourOrder', lang)}
        right={
          <button onClick={() => { cart.clear(); haptic(); }} className="text-xs font-semibold text-brand-red">
            {lang === 'en' ? 'Clear' : lang === 'pt' ? 'Limpar' : 'Vaciar'}
          </button>
        } />

      <div className="px-4 pt-4 space-y-5">
        {/* Items */}
        <div className="divide-y divide-line rounded-2xl bg-paper/50 px-4 ring-1 ring-line">
          {detailed.map(i => (
            <div key={i.key} className="flex gap-3 py-4">
              <Img src={i.product.urlImagen} alt={i.product.name[lang]} className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <Link to={`/product/${i.product.id}`} className="font-semibold text-[15px] leading-snug text-ink hover:underline">
                    {i.product.name[lang]}
                  </Link>
                  <button onClick={() => { cart.remove(i.key); haptic(); }} aria-label={t('delete', lang)} className="text-muted hover:text-brand-red p-1">
                    <Trash2 size={15} />
                  </button>
                </div>
                {i.modifiers.length > 0 && (
                  <p className="mt-0.5 text-[12px] text-muted">
                    {i.modifiers.map(m => i.product.modifiers.find(x => x.id === m.modifierId)?.name[lang]).filter(Boolean).join(', ')}
                  </p>
                )}
                {i.note && <p className="mt-0.5 text-[12px] italic text-ink-soft">“{i.note}”</p>}

                <div className="mt-2.5 flex items-center justify-between">
                  <Stepper size="sm" value={i.qty} onChange={n => { cart.updateQty(i.key, n); haptic(); }} />
                  <span className="tnum text-[15px] font-bold text-brand-deep">{money(i.subtotal)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Drink Upsell */}
        {drinkUpsells.length > 0 && (
          <section>
            <h3 className="eyebrow text-muted mb-2.5">{t('somethingToDrink', lang)}</h3>
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {drinkUpsells.map(d => (
                <button key={d.id} onClick={() => { cart.add(d.id); haptic(); toast.show(t('added', lang)); }}
                  className="flex w-[150px] shrink-0 items-center gap-2.5 rounded-2xl bg-paper p-2 text-left ring-1 ring-line transition active:scale-95">
                  <Img src={d.urlImagen} alt={d.name[lang]} className="h-11 w-11 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-semibold">{d.name[lang]}</div>
                    <div className="tnum text-[12px] font-bold text-brand-deep">{money(d.price)}</div>
                  </div>
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-surface text-brand-deep ring-1 ring-line">
                    <Plus size={13} strokeWidth={2.5} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Totals */}
        <div className="rounded-2xl bg-paper p-4 ring-1 ring-line space-y-2.5">
          <PriceLine label={t('subtotal', lang)} value={money(subtotal)} muted />
          {serviceFee > 0 && <PriceLine label="Servicio" value={money(serviceFee)} muted />}
          <div className="pt-1 border-t border-line">
            <PriceLine label={t('total', lang)} value={money(total)} strong />
          </div>
        </div>

        <button onClick={() => navigate('/')} className="block w-full py-2 text-center text-sm font-semibold text-brand-deep underline underline-offset-4">
          {t('continueShopping', lang)}
        </button>
      </div>

      {/* Sticky Checkout CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-xl safe-bottom">
        <button onClick={() => navigate('/checkout')}
          className="flex h-12 w-full items-center justify-between rounded-2xl bg-brand-deep px-5 text-[15px] font-semibold text-surface shadow-lg transition active:scale-[.98]">
          <span>{t('checkout', lang)}</span>
          <span className="flex items-center gap-2 tnum font-bold">{money(total)} <ArrowRight size={17} /></span>
        </button>
      </div>
    </div>
  );
}
