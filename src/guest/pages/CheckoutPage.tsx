import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { repo } from '../../data/storage/repository';
import { useCart } from '../../lib/store';
import { useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { buildWhatsappMessage, whatsappUrl } from '../../lib/whatsapp';
import { Button, Card, Input, Textarea, Select } from '../../shared/ui';

export function CheckoutPage() {
  const { lang } = useLang();
  const cart = useCart();
  const navigate = useNavigate();
  const settings = repo.getSettings();
  const products = repo.getProducts();

  const [guestName, setGuestName] = useState(cart.guestName || '');
  const [notes, setNotes] = useState('');
  const [desiredTime, setDesiredTime] = useState('');
  const [payment, setPayment] = useState<'efectivo' | 'tarjeta' | 'cargo_habitacion' | 'mercadopago'>('efectivo');
  const [tipPct, setTipPct] = useState(0);

  const detailed = cart.items.map(i => {
    const p = products.find(x => x.id === i.productId)!;
    const modPrice = i.modifiers.reduce((a, m) => {
      const mod = p.modifiers.find(x => x.id === m.modifierId);
      return a + (mod ? mod.priceDelta * m.qty : 0);
    }, 0);
    const unit = p.price + modPrice;
    return { i, p, unit, subtotal: unit * i.qty, mods: i.modifiers.map(m => {
      const mod = p.modifiers.find(x => x.id === m.modifierId)!;
      return { name: mod.name[lang], priceDelta: mod.priceDelta, qty: m.qty };
    }) };
  });
  const subtotal = detailed.reduce((a, b) => a + b.subtotal, 0);
  const serviceFee = settings.serviceFeePercent ? Math.round(subtotal * settings.serviceFeePercent / 100) : settings.serviceFee;
  const tip = Math.round(subtotal * tipPct / 100);
  const total = subtotal + serviceFee + tip;

  const submit = () => {
    const roomId = cart.roomId || 'demo';
    const roomNumber = cart.roomNumber || 'Demo';
    const order = {
      id: 'ord_' + Date.now(),
      roomId,
      roomNumber,
      stayId: cart.stayId || undefined,
      guestName: guestName || undefined,
      items: detailed.map(d => ({
        productId: d.p.id,
        name: d.p.name[lang],
        qty: d.i.qty,
        unitPrice: d.unit,
        modifiers: d.mods,
        note: d.i.note,
        subtotal: d.subtotal,
      })),
      subtotal, serviceFee, tip, total,
      paymentMethod: payment,
      notes: notes || undefined,
      desiredTime: desiredTime || undefined,
      status: 'pendiente' as any,
      createdAt: new Date().toISOString(),
    };
    const orders = repo.getOrders();
    orders.unshift(order as any);
    repo.saveOrders(orders);
    const msg = buildWhatsappMessage(order as any, lang);
    const url = whatsappUrl(settings.whatsappNumber, msg);
    window.open(url, '_blank');
    cart.clear();
    navigate(`/confirm/${order.id}`);
  };

  return (
    <div className="p-4 space-y-3">
      <button onClick={() => navigate('/cart')} className="text-brand-deep text-sm">← Volver al carrito</button>
      {!cart.roomId && <div className="bg-brand-sun/30 text-brand-deep text-sm rounded-xl p-3">Modo demo: escaneá el QR de tu habitación para asociar el pedido.</div>}
      <h2 className="font-serif text-xl text-brand-deep">{t('checkout', lang)}</h2>
      <Card className="p-4 space-y-3">
        <div>
          <label className="text-sm font-semibold text-brand-deep">{lang === 'en' ? 'Guest name' : lang === 'pt' ? 'Nome' : 'Nombre'}</label>
          <Input value={guestName} onChange={(e: any) => setGuestName(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-semibold text-brand-deep">{t('desiredTime', lang)}</label>
          <Input type="time" value={desiredTime} onChange={(e: any) => setDesiredTime(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-semibold text-brand-deep">{t('paymentMethod', lang)}</label>
          <Select value={payment} onChange={(e: any) => setPayment(e.target.value)}>
            <option value="efectivo">{t('cash', lang)}</option>
            <option value="tarjeta">{t('card', lang)}</option>
            <option value="cargo_habitacion">{t('chargeRoom', lang)}</option>
            <option value="mercadopago">{t('mercadopago', lang)}</option>
          </Select>
        </div>
        <div>
          <label className="text-sm font-semibold text-brand-deep">{t('tip', lang)}</label>
          <div className="flex gap-2 mt-1">
            {settings.tipOptions.map(pct => (
              <button key={pct} onClick={() => setTipPct(pct)} className={`px-3 py-1.5 rounded-full text-sm ${tipPct === pct ? 'bg-brand-deep text-white' : 'bg-card text-brand-deep'}`}>
                {pct}%
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-semibold text-brand-deep">{t('addNotes', lang)}</label>
          <Textarea value={notes} onChange={(e: any) => setNotes(e.target.value)} rows={3} />
        </div>
      </Card>
      <Card className="p-4 space-y-2">
        <div className="flex justify-between text-sm"><span>{t('subtotal', lang)}</span><span>${subtotal.toLocaleString('es-AR')}</span></div>
        {serviceFee > 0 && <div className="flex justify-between text-sm"><span>Cargo servicio</span><span>${serviceFee.toLocaleString('es-AR')}</span></div>}
        {tip > 0 && <div className="flex justify-between text-sm"><span>{t('tip', lang)} ({tipPct}%)</span><span>${tip.toLocaleString('es-AR')}</span></div>}
        <div className="flex justify-between font-bold text-lg text-brand-deep border-t pt-2"><span>{t('total', lang)}</span><span>${total.toLocaleString('es-AR')}</span></div>
      </Card>
      <Button className="w-full" onClick={submit}>{t('sendWhatsapp', lang)}</Button>
    </div>
  );
}