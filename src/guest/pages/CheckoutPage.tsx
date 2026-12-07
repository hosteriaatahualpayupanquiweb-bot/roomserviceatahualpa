import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { DoorOpen, Banknote, BedDouble, CheckCircle2, Lock } from 'lucide-react';
import { useAjustes, useCatalogo, useHabitaciones } from '../../data/consultas';
import { registrarPedido } from '../../data/servicios';
import { useCart, useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { buildWhatsappMessage, whatsappUrl } from '../../lib/whatsapp';
import { haptic, lineTotal, money, serviceFeeFor } from '../../lib/utils';
import { PriceLine, TopBar, WhatsAppIcon } from '../components';
import { AvisoError, Cargando, cn } from '../../shared/ui';
import type { Order, PaymentMethod } from '../../shared/types';

export function CheckoutPage() {
  const { lang } = useLang();
  const cart = useCart();
  const navigate = useNavigate();
  const catalogo = useCatalogo();
  const ajustes = useAjustes();
  const habitaciones = useHabitaciones();
  const settings = ajustes.data;
  const products = catalogo.data?.productos ?? [];
  const rooms = (habitaciones.data ?? []).filter(r => r.active);

  const [roomNumber, setRoomNumber] = useState(cart.roomNumber || '');
  const [guestName, setGuestName] = useState(cart.guestName || '');
  const [payment, setPayment] = useState<PaymentMethod>('cargo_habitacion');
  const [notes, setNotes] = useState('');

  const hasRoom = roomNumber.trim().length > 0;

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
  const serviceFee = settings ? serviceFeeFor(subtotal, settings) : 0;
  const total = subtotal + serviceFee;

  const envio = useMutation({
    mutationFn: () => {
      const r = rooms.find(x => x.number === roomNumber);
      return registrarPedido({
        habitacionId: cart.roomId || r?.id,
        numero: roomNumber,
        estanciaId: cart.stayId || undefined,
        nombreHuesped: guestName.trim() || undefined,
        metodoPago: payment,
        notas: notes.trim() || undefined,
        subtotal,
        cargoServicio: serviceFee,
        propina: 0,
        total,
        items: detailed.map(d => ({
          producto_id: d.p.id,
          nombre: d.p.name[lang],
          cantidad: d.i.qty,
          precio_unitario: d.unit,
          subtotal: d.subtotal,
          nota: d.i.note,
          modificadores: d.mods.map(m => ({ name: m.name, priceDelta: m.priceDelta, qty: m.qty })),
        })),
      });
    },
    onSuccess: ({ id, token }) => {
      const order: Order = {
        id, token,
        roomId: cart.roomId || '', roomNumber, stayId: cart.stayId || undefined,
        guestName: guestName.trim() || undefined,
        items: detailed.map(d => ({
          productId: d.p.id, name: d.p.name[lang], qty: d.i.qty, unitPrice: d.unit,
          modifiers: d.mods, note: d.i.note, subtotal: d.subtotal,
        })),
        subtotal, serviceFee, tip: 0, total,
        paymentMethod: payment, notes: notes.trim() || undefined,
        status: 'pendiente', createdAt: new Date().toISOString(),
      };
      haptic(20);
      if (settings) {
        const msg = buildWhatsappMessage(order, lang);
        window.open(whatsappUrl(settings.whatsappNumber, msg), '_blank');
      }
      cart.clear();
      navigate(`/confirm/${token}`);
    },
  });

  if (catalogo.isPending || ajustes.isPending || habitaciones.isPending) return <Cargando />;
  if (catalogo.isError || ajustes.isError || habitaciones.isError || !settings) {
    return <AvisoError error={catalogo.error ?? ajustes.error ?? habitaciones.error}
      onRetry={() => { void catalogo.refetch(); void ajustes.refetch(); void habitaciones.refetch(); }} />;
  }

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

  const selectRoom = (num: string) => {
    setRoomNumber(num);
    haptic();
  };

  const submit = () => {
    if (!hasRoom || envio.isPending) return;
    envio.mutate();
  };

  const payOpts: { id: PaymentMethod; label: string; icon: typeof Banknote }[] = [
    { id: 'cargo_habitacion', label: t('chargeRoom', lang), icon: BedDouble },
    { id: 'efectivo', label: t('cash', lang), icon: Banknote },
  ];

  const orderBtnLabel = lang === 'en' ? 'Place my order' : lang === 'pt' ? 'Fazer meu pedido' : 'Ordenar mi pedido';

  return (
    <div className="min-h-dvh bg-surface pb-32">
      <TopBar title={t('checkout', lang)} />

      {envio.isError && (
        <div className="mx-4 mt-3 rounded-xl bg-brand-red/10 px-3.5 py-2.5 text-xs font-medium text-brand-red ring-1 ring-brand-red/20">
          No se pudo enviar el pedido. Revisá la conexión y volvé a intentar.
        </div>
      )}

      <div className="px-4 pt-4 space-y-5">
        {/* 1. Selección de habitación (obligatoria antes de continuar) */}
        <section className={cn(
          'rounded-2xl p-4 transition-all',
          hasRoom
            ? 'bg-brand-deep text-surface shadow-md'
            : 'bg-brand-sun/20 ring-2 ring-brand-terracotta shadow-sm'
        )}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className={cn('grid h-9 w-9 place-items-center rounded-xl',
                hasRoom ? 'bg-white/15 text-brand-sun' : 'bg-brand-terracotta text-white')}>
                <DoorOpen size={18} />
              </span>
              <div>
                <div className={cn('eyebrow !text-[10px]', hasRoom ? 'text-white/75' : 'text-brand-deep')}>
                  {lang === 'en' ? 'Step 1 · Required' : lang === 'pt' ? 'Passo 1 · Obrigatório' : 'Paso 1 · Obligatorio'}
                </div>
                <h2 className="font-serif text-[19px] leading-tight">
                  {hasRoom
                    ? `${t('room', lang)} ${roomNumber}`
                    : (lang === 'en' ? 'Select your room' : lang === 'pt' ? 'Selecione seu quarto' : 'Seleccioná tu habitación')}
                </h2>
              </div>
            </div>
            {hasRoom && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-brand-sun">
                <CheckCircle2 size={13} /> OK
              </span>
            )}
          </div>

          {!cart.roomNumber && (
            <div className="mt-3.5 grid grid-cols-5 gap-2">
              {rooms.map(r => {
                const selected = roomNumber === r.number;
                return (
                  <button key={r.id} type="button" onClick={() => selectRoom(r.number)}
                    className={cn('tnum h-10 rounded-xl text-sm font-bold transition active:scale-95',
                      selected
                        ? 'bg-brand-sun text-ink shadow-sm ring-2 ring-white'
                        : hasRoom
                          ? 'bg-white/12 text-white hover:bg-white/20'
                          : 'bg-surface text-ink ring-1 ring-brand-terracotta/30 hover:bg-paper')}>
                    {r.number}
                  </button>
                );
              })}
            </div>
          )}

          {!hasRoom && (
            <p className="mt-3 flex items-center gap-1.5 text-[12px] font-medium text-brand-deep">
              <Lock size={13} className="shrink-0" />
              {lang === 'en'
                ? 'Choose your room number to unlock the rest of the order.'
                : lang === 'pt'
                  ? 'Escolha o número do quarto para continuar.'
                  : 'Elegí tu habitación para habilitar los demás datos del pedido.'}
            </p>
          )}
        </section>

        {/* Resto del formulario — bloqueado hasta elegir habitación */}
        <div className={cn('space-y-5 transition-opacity duration-300', !hasRoom && 'pointer-events-none opacity-40 select-none')}>
          {/* 2. Nombre */}
          <section className="space-y-1.5">
            <label className="eyebrow text-muted block">{t('guestName', lang)}</label>
            <input value={guestName} onChange={e => setGuestName(e.target.value)} disabled={!hasRoom}
              placeholder={lang === 'en' ? 'Who is ordering?' : lang === 'pt' ? 'Quem está pedindo?' : '¿A nombre de quién?'}
              className="w-full rounded-2xl bg-paper/70 px-4 py-3 text-[15px] ring-1 ring-line outline-none placeholder:text-muted/70 focus:ring-brand-deep/40" />
          </section>

          {/* 3. Método de pago */}
          <section className="space-y-2">
            <h2 className="eyebrow text-muted">{t('paymentMethod', lang)}</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {payOpts.map(opt => {
                const Icon = opt.icon;
                const active = payment === opt.id;
                return (
                  <button key={opt.id} type="button" disabled={!hasRoom} onClick={() => { setPayment(opt.id); haptic(); }}
                    className={cn('flex items-center gap-2.5 rounded-2xl px-3.5 py-3.5 text-left text-[13.5px] font-semibold ring-1 transition',
                      active ? 'bg-brand-deep text-surface ring-brand-deep shadow-sm' : 'bg-paper/60 text-ink ring-line hover:bg-paper')}>
                    <Icon size={17} className="shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Notas del pedido */}
          <section className="space-y-1.5">
            <label className="eyebrow text-muted block">{t('addNotes', lang)}</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} disabled={!hasRoom}
              placeholder={lang === 'en' ? 'Cutlery, allergies, ring the bell…' : 'Cubiertos, servilletas, tocar timbre…'}
              className="w-full rounded-2xl bg-paper/70 px-4 py-3 text-sm ring-1 ring-line outline-none placeholder:text-muted/70 focus:ring-brand-deep/40" />
          </section>

          {/* 5. Resumen tipo ticket */}
          <section className="relative overflow-hidden rounded-2xl bg-[#FFFCF7] p-5 ring-1 ring-line shadow-[0_10px_30px_-14px_rgba(28,21,18,.22)]">
            <div className="border-b border-dashed border-ink/20 pb-3 text-center">
              <div className="eyebrow !text-[10px] text-brand-terracotta">Perdido en las Cerrazones</div>
              <div className="font-serif text-[18px] text-ink mt-0.5">
                {lang === 'en' ? 'Order Ticket' : lang === 'pt' ? 'Resumo do Pedido' : 'Ticket de Pedido'}
              </div>
              <div className="mt-1 text-[12px] text-muted">
                {hasRoom ? `${t('room', lang)} ${roomNumber}` : '—'}
                {guestName.trim() ? ` · ${guestName.trim()}` : ''}
                {` · ${payment === 'cargo_habitacion' ? t('chargeRoom', lang) : t('cash', lang)}`}
              </div>
            </div>

            <div className="divide-y divide-dashed divide-ink/15 py-2">
              {detailed.map(d => (
                <div key={d.i.key} className="py-2.5 text-[13.5px]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-ink">
                      <strong className="tnum font-bold text-brand-deep">{d.i.qty}×</strong> {d.p.name[lang]}
                    </span>
                    <span className="tnum shrink-0 font-semibold text-ink">{money(d.subtotal)}</span>
                  </div>
                  {d.mods.length > 0 && (
                    <div className="mt-0.5 pl-5 text-[11.5px] text-muted">
                      {d.mods.map(m => m.name).join(', ')}
                    </div>
                  )}
                  {d.i.note && (
                    <div className="mt-0.5 pl-5 text-[11.5px] italic text-ink-soft">“{d.i.note}”</div>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-ink/25 pt-3 space-y-1.5">
              <PriceLine label={t('subtotal', lang)} value={money(subtotal)} muted />
              {serviceFee > 0 && <PriceLine label="Servicio" value={money(serviceFee)} muted />}
              <div className="pt-1.5 border-t border-ink/15">
                <PriceLine label={t('total', lang)} value={money(total)} strong />
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* 6. Botón final: ordenar mi pedido con logo de WhatsApp */}
      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-xl safe-bottom">
        <button type="button" onClick={submit} disabled={!hasRoom || envio.isPending}
          className={cn(
            'flex h-13 w-full items-center justify-center gap-2.5 rounded-2xl px-5 text-[15.5px] font-bold text-white shadow-lg transition',
            hasRoom
              ? 'bg-[#1F6F43] hover:bg-[#195C37] active:scale-[.98]'
              : 'bg-muted/40 text-white/80 cursor-not-allowed shadow-none'
          )}>
          <WhatsAppIcon size={20} />
          <span>{envio.isPending ? 'Enviando…' : `${orderBtnLabel} · ${money(total)}`}</span>
        </button>
      </div>
    </div>
  );
}
