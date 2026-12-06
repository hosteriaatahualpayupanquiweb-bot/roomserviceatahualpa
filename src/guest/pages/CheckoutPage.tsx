import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DoorOpen, Clock, Banknote, BedDouble } from 'lucide-react';
import { repo } from '../../data/storage/repository';
import { useCart, useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { buildWhatsappMessage, whatsappUrl } from '../../lib/whatsapp';
import { haptic, lineTotal, money, serviceFeeFor } from '../../lib/utils';
import { PriceLine, TopBar, WhatsAppIcon } from '../components';
import type { Order, PaymentMethod } from '../../shared/types';
import { cn } from '../../shared/ui';

export function CheckoutPage() {
  const { lang } = useLang();
  const cart = useCart();
  const navigate = useNavigate();
  const settings = repo.getSettings();
  const products = repo.getProducts();
  const rooms = repo.getRooms().filter(r => r.active);

  const [roomNumber, setRoomNumber] = useState(cart.roomNumber || rooms[0]?.number || '1');
  const [guestName, setGuestName] = useState(cart.guestName || '');
  const [when, setWhen] = useState<'asap' | 'schedule'>('asap');
  const [desiredTime, setDesiredTime] = useState('');
  const [payment, setPayment] = useState<PaymentMethod>('cargo_habitacion');
  const [notes, setNotes] = useState('');

  const detailed = cart.items
    .map(i => {
      const p = products.find(x => x.id === i.productId);
      if (!p) return null;
      const { unit, subtotal } = lineTotal(i, p);
      return {
        i, p, unit, subtotal,
        mods: i.modifiers.map(m => {
          const mod = p.modifiers.find(x => x.id === m.modifierId);
          return { name: mod?.name[lang] || '', priceDelta: mod?.priceDelta || 0, qty: m.qty };
        }).filter(m => m.name),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = detailed.reduce((a, b) => a + b.subtotal, 0);
  const serviceFee = serviceFeeFor(subtotal, settings);
  const tip = 0;
  const total = subtotal + serviceFee;

  if (detailed.length === 0) {
    return (
      <div className="min-h-dvh bg-surface">
        <TopBar title={t('checkout', lang)} />
        <div className="p-8 text-center">
          <p className="text-muted">{t('emptyCart', lang)}</p>
          <button onClick={() => navigate('/')} className="mt-4 text-sm font-semibold text-brand-deep underline">{t('viewMenu', lang)}</button>
        </div>
      </div>
    );
  }

  const submit = () => {
    const r = rooms.find(x => x.number === roomNumber) || rooms[0];
    const order: Order = {
      id: 'ord_' + Date.now(),
      roomId: cart.roomId || r?.id || 'room_1',
      roomNumber: roomNumber,
      stayId: cart.stayId || undefined,
      guestName: guestName.trim() || undefined,
      items: detailed.map(d => ({
        productId: d.p.id,
        name: d.p.name[lang],
        qty: d.i.qty,
        unitPrice: d.unit,
        modifiers: d.mods,
        note: d.i.note,
        subtotal: d.subtotal,
      })),
      subtotal,
      serviceFee,
      tip,
      total,
      paymentMethod: payment,
      notes: notes.trim() || undefined,
      desiredTime: when === 'schedule' && desiredTime ? desiredTime : undefined,
      status: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    const orders = repo.getOrders();
    orders.unshift(order);
    repo.saveOrders(orders);
    if (!cart.roomNumber && r) cart.setRoom(r.id, r.number);

    haptic(20);
    const msg = buildWhatsappMessage(order, lang);
    window.open(whatsappUrl(settings.whatsappNumber, msg), '_blank');
    cart.clear();
    navigate(`/confirm/${order.id}`);
  };

  const payOpts: { id: PaymentMethod; label: string; icon: typeof Banknote }[] = [
    { id: 'cargo_habitacion', label: t('chargeRoom', lang), icon: BedDouble },
    { id: 'efectivo', label: t('cash', lang), icon: Banknote },
  ];

  return (
    <div className="min-h-dvh bg-surface pb-32">
      <TopBar title={t('checkout', lang)} />

      <div className="px-4 pt-4 space-y-5">
        {/* Room & Guest */}
        <section className="rounded-2xl bg-paper/60 p-4 ring-1 ring-line space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-ink">
              <DoorOpen size={16} className="text-brand-deep" /> {t('roomNumber', lang)}
            </label>
            {cart.roomNumber ? (
              <span className="rounded-full bg-brand-deep px-3 py-1 text-xs font-bold text-surface">Hab. {roomNumber}</span>
            ) : (
              <select value={roomNumber} onChange={e => setRoomNumber(e.target.value)}
                className="rounded-xl bg-surface px-3 py-1.5 text-sm font-semibold ring-1 ring-line outline-none">
                {rooms.map(r => <option key={r.id} value={r.number}>Hab. {r.number}</option>)}
              </select>
            )}
          </div>

          <div>
            <label className="eyebrow text-muted block mb-1.5">{t('guestName', lang)}</label>
            <input value={guestName} onChange={e => setGuestName(e.target.value)}
              placeholder={lang === 'en' ? 'Optional' : lang === 'pt' ? 'Opcional' : 'Opcional'}
              className="w-full rounded-xl bg-surface px-3.5 py-2.5 text-sm ring-1 ring-line outline-none focus:ring-brand-deep/40" />
          </div>
        </section>

        {/* Delivery Time */}
        <section className="space-y-2">
          <h2 className="eyebrow text-muted">{t('delivery', lang)}</h2>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setWhen('asap')}
              className={cn('flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold ring-1 transition',
                when === 'asap' ? 'bg-brand-deep text-surface ring-brand-deep' : 'bg-paper/60 text-ink ring-line')}>
              <Clock size={15} /> {t('asap', lang)}
            </button>
            <button onClick={() => setWhen('schedule')}
              className={cn('flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold ring-1 transition',
                when === 'schedule' ? 'bg-brand-deep text-surface ring-brand-deep' : 'bg-paper/60 text-ink ring-line')}>
              {t('schedule', lang)}
            </button>
          </div>
          {when === 'schedule' && (
            <input type="time" value={desiredTime} onChange={e => setDesiredTime(e.target.value)}
              className="w-full rounded-xl bg-paper/60 px-3.5 py-2.5 text-sm ring-1 ring-line outline-none focus:ring-brand-deep/40" />
          )}
        </section>

        {/* Payment Method */}
        <section className="space-y-2">
          <h2 className="eyebrow text-muted">{t('paymentMethod', lang)}</h2>
          <div className="grid grid-cols-2 gap-2">
            {payOpts.map(opt => {
              const Icon = opt.icon;
              const active = payment === opt.id;
              return (
                <button key={opt.id} onClick={() => { setPayment(opt.id); haptic(); }}
                  className={cn('flex items-center gap-2.5 rounded-2xl px-3.5 py-3 text-left text-[13.5px] font-semibold ring-1 transition',
                    active ? 'bg-brand-deep text-surface ring-brand-deep' : 'bg-paper/60 text-ink ring-line hover:bg-paper')}>
                  <Icon size={16} className="shrink-0" />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Notes */}
        <section className="space-y-2">
          <label className="eyebrow text-muted block">{t('addNotes', lang)}</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
            placeholder={lang === 'en' ? 'Cutlery, allergies, ring the bell…' : 'Cubiertos, servilletas, tocar timbre…'}
            className="w-full rounded-2xl bg-paper/60 px-4 py-3 text-sm ring-1 ring-line outline-none placeholder:text-muted/70 focus:ring-brand-deep/40" />
        </section>

        {/* Summary */}
        <section className="rounded-2xl bg-paper p-4 ring-1 ring-line space-y-2">
          <PriceLine label={t('subtotal', lang)} value={money(subtotal)} muted />
          {serviceFee > 0 && <PriceLine label="Servicio" value={money(serviceFee)} muted />}
          <div className="pt-2 border-t border-line">
            <PriceLine label={t('total', lang)} value={money(total)} strong />
          </div>
          <p className="pt-1 text-[11.5px] text-muted">{t('sendingTo', lang)}</p>
        </section>
      </div>

      {/* Sticky WhatsApp Submit */}
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-xl safe-bottom">
        <button onClick={submit}
          className="flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#1F6F43] px-5 text-[15px] font-semibold text-white shadow-lg transition active:scale-[.98]">
          <WhatsAppIcon size={19} />
          <span>{t('sendWhatsapp', lang)} · {money(total)}</span>
        </button>
      </div>
    </div>
  );
}
