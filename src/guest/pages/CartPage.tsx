import { useNavigate } from 'react-router-dom';
import { repo } from '../../data/storage/repository';
import { useCart } from '../../lib/store';
import { useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { Button, Card } from '../../shared/ui';

export function CartPage() {
  const { lang } = useLang();
  const cart = useCart();
  const navigate = useNavigate();
  const products = repo.getProducts();
  const settings = repo.getSettings();

  const detailed = cart.items.map(i => {
    const p = products.find(x => x.id === i.productId)!;
    const modPrice = i.modifiers.reduce((a, m) => {
      const mod = p.modifiers.find(x => x.id === m.modifierId);
      return a + (mod ? mod.priceDelta * m.qty : 0);
    }, 0);
    const unit = p.price + modPrice;
    return { ...i, product: p, unit, subtotal: unit * i.qty };
  });
  const subtotal = detailed.reduce((a, b) => a + b.subtotal, 0);
  const serviceFee = settings.serviceFeePercent ? Math.round(subtotal * settings.serviceFeePercent / 100) : settings.serviceFee;
  const total = subtotal + serviceFee;

  if (cart.items.length === 0) return (
    <div className="p-8 text-center space-y-4">
      <div className="text-6xl">🛒</div>
      <h2 className="font-serif text-xl text-brand-deep">{t('emptyCart', lang)}</h2>
      <p className="text-sm text-muted">Agregá platos del menú para comenzar tu pedido.</p>
      <Button onClick={() => navigate('/menu')}>Ver menú</Button>
    </div>
  );

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/menu')} className="text-brand-deep text-sm">← Volver al menú</button>
        <button onClick={() => { if (confirm('¿Vaciar el carrito?')) cart.clear(); }} className="text-brand-red text-sm">Vaciar</button>
      </div>
      <h2 className="font-serif text-xl text-brand-deep">{t('cart', lang)}</h2>
      {detailed.map((i) => (
        <Card key={i.key} className="p-3">
          <div className="flex gap-3">
            <div className="w-16 h-16 rounded-xl bg-card overflow-hidden shrink-0">
              {i.product.photo ? <img src={i.product.photo} alt={i.product.name[lang]} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-2xl">🍽️</div>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-start gap-2">
                <div className="font-semibold text-brand-deep truncate">{i.product.name[lang]}</div>
                <button onClick={() => cart.remove(i.key)} className="text-brand-red text-lg leading-none" aria-label="Eliminar">✕</button>
              </div>
              <div className="text-xs text-muted">${i.unit.toLocaleString('es-AR')} c/u</div>
              {i.modifiers.length > 0 && <div className="text-xs text-muted mt-0.5">{i.modifiers.map(m => { const mod = i.product.modifiers.find(x=>x.id===m.modifierId); return mod?.name[lang]; }).join(', ')}</div>}
              {i.note && <div className="text-xs italic text-muted mt-0.5">"{i.note}"</div>}
              <div className="flex items-center justify-between mt-2">
                <div className="flex items-center gap-2">
                  <button onClick={() => cart.updateQty(i.key, i.qty - 1)} className="w-8 h-8 rounded-full bg-card text-brand-deep font-bold">−</button>
                  <span className="font-bold w-6 text-center">{i.qty}</span>
                  <button onClick={() => cart.updateQty(i.key, i.qty + 1)} className="w-8 h-8 rounded-full bg-card text-brand-deep font-bold">+</button>
                </div>
                <div className="font-bold text-brand-terracotta">${i.subtotal.toLocaleString('es-AR')}</div>
              </div>
            </div>
          </div>
        </Card>
      ))}
      <Card className="p-4 space-y-2">
        <div className="flex justify-between text-sm"><span>{t('subtotal', lang)}</span><span>${subtotal.toLocaleString('es-AR')}</span></div>
        {serviceFee > 0 && <div className="flex justify-between text-sm"><span>Cargo servicio</span><span>${serviceFee.toLocaleString('es-AR')}</span></div>}
        <div className="flex justify-between font-bold text-lg text-brand-deep border-t pt-2"><span>{t('total', lang)}</span><span>${total.toLocaleString('es-AR')}</span></div>
      </Card>
      <Button className="w-full" onClick={() => navigate('/checkout')}>{t('checkout', lang)}</Button>
    </div>
  );
}