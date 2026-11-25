import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { repo } from '../../data/storage/repository';
import { useCart } from '../../lib/store';
import { useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { Button, Card, Badge } from '../../shared/ui';

export function ProductSheet() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang } = useLang();
  const cart = useCart();
  const product = repo.getProducts().find(p => p.id === id);
  const [qty, setQty] = useState(1);
  const [mods, setMods] = useState<Record<string, number>>({});
  const [note, setNote] = useState('');

  if (!product) return <div className="p-6 text-center">{t('noData', lang)}</div>;

  const toggleMod = (m: any) => {
    setMods(prev => {
      const cur = prev[m.id] || 0;
      if (m.type === 'remove') return { ...prev, [m.id]: cur ? 0 : 1 };
      return { ...prev, [m.id]: cur > 0 ? 0 : 1 };
    });
  };

  const modList = product.modifiers.map(m => ({ ...m, selected: (mods[m.id] || 0) > 0, selQty: mods[m.id] || 0 }));
  const modPrice = modList.reduce((a, m) => a + (m.selected ? m.priceDelta : 0), 0);
  const unitPrice = product.price + modPrice;

  const add = () => {
    const modifiers = modList.filter(m => m.selected).map(m => ({ modifierId: m.id, qty: 1 }));
    cart.add(product.id, modifiers, note || undefined, qty);
    navigate('/menu');
  };

  return (
    <div className="p-4 space-y-4">
      <button onClick={() => navigate(-1)} className="text-brand-deep text-sm">← Volver</button>
      <Card className="overflow-hidden">
        <div className="w-full h-48 bg-card">
          {product.photo ? <img src={product.photo} alt={product.name[lang]} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-5xl">🍽️</div>}
        </div>
        <div className="p-4">
          <h2 className="font-serif text-xl text-brand-deep">{product.name[lang]}</h2>
          <p className="text-sm text-muted mt-1">{product.description[lang]}</p>
          <div className="flex gap-1 mt-2 flex-wrap">
            {product.tags.map(tag => <Badge key={tag} color={tag === 'vegano' ? 'leaf' : 'muted'}>{tag.replace('_',' ')}</Badge>)}
          </div>
          {product.allergens.length > 0 && (
            <p className="text-xs text-brand-red mt-2">{t('allergens', lang)}: {product.allergens.join(', ')}</p>
          )}
          <div className="mt-3 font-bold text-2xl text-brand-terracotta">${unitPrice.toLocaleString('es-AR')} <span className="text-sm text-muted font-normal">/ {product.unit[lang]}</span></div>
        </div>
      </Card>

      {product.modifiers.length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold text-brand-deep mb-2">{t('modifiers', lang)}</h3>
          <div className="space-y-2">
            {product.modifiers.map(m => {
              const sel = (mods[m.id] || 0) > 0;
              return (
                <button key={m.id} onClick={() => toggleMod(m)}
                  className={`w-full flex justify-between items-center px-3 py-2 rounded-xl border ${sel ? 'border-brand-terracotta bg-brand-terracotta/10' : 'border-brand-deep/20'}`}>
                  <span className="text-sm">{m.name[lang]} {m.type === 'extra' && m.priceDelta > 0 ? `(+${m.priceDelta.toLocaleString('es-AR')})` : ''}</span>
                  <span className="text-xs">{sel ? '✓' : ''}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}

      <Card className="p-4 space-y-3">
        <div>
          <label className="text-sm font-semibold text-brand-deep">{t('itemNotes', lang)}</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} className="w-full rounded-xl border border-brand-deep/20 px-3 py-2 text-sm mt-1" rows={2} />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => setQty(q => Math.max(1, q-1))} className="w-8 h-8 rounded-full bg-card">-</button>
            <span className="font-bold w-8 text-center">{qty}</span>
            <button onClick={() => setQty(q => q+1)} className="w-8 h-8 rounded-full bg-card">+</button>
          </div>
          <Button onClick={add}>{t('addToCart', lang)} · ${(unitPrice*qty).toLocaleString('es-AR')}</Button>
        </div>
      </Card>
    </div>
  );
}