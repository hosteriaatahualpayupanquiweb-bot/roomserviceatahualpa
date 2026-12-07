import { useState } from 'react';
import {
  BedDouble, Banknote, Clock, CheckCircle2, XCircle, ChefHat,
  Truck, Receipt, Columns3, LayoutList, ArrowRight,
} from 'lucide-react';
import { useCambiarEstadoPedido, useEstadias, useHuespedes, usePedidos } from '../../data/consultas';
import { money } from '../../lib/utils';
import { findOrderGuestWhatsapp, whatsappUrl } from '../../lib/whatsapp';
import { WhatsAppIcon } from '../../guest/components';
import { AvisoError, Button, Card, Cargando, Input, Modal, cn } from '../../shared/ui';
import type { Order, OrderStatus } from '../../shared/types';

const STATUS_META: Record<OrderStatus, {
  label: string; cls: string; bar: string; next?: OrderStatus; nextLabel?: string; icon: typeof Clock;
}> = {
  pendiente:   { label: 'Pendiente',  cls: 'bg-brand-sun/30 text-brand-deep',             bar: 'bg-brand-sun',        next: 'aceptado',  nextLabel: 'Aceptar',   icon: Clock },
  aceptado:    { label: 'Aceptado',   cls: 'bg-brand-terracotta/15 text-brand-terracotta', bar: 'bg-brand-terracotta', next: 'entregado', nextLabel: 'Entregado', icon: ChefHat },
  preparacion: { label: 'Aceptado',   cls: 'bg-brand-terracotta/15 text-brand-terracotta', bar: 'bg-brand-terracotta', next: 'entregado', nextLabel: 'Entregado', icon: ChefHat },
  camino:      { label: 'Aceptado',   cls: 'bg-brand-terracotta/15 text-brand-terracotta', bar: 'bg-brand-terracotta', next: 'entregado', nextLabel: 'Entregado', icon: Truck },
  entregado:   { label: 'Entregado',  cls: 'bg-brand-leaf/15 text-brand-leaf',            bar: 'bg-brand-leaf',       icon: CheckCircle2 },
  cancelado:   { label: 'Cancelado',  cls: 'bg-brand-red/15 text-brand-red',              bar: 'bg-brand-red',        icon: XCircle },
};

const KANBAN_COLS: OrderStatus[] = ['pendiente', 'aceptado', 'entregado', 'cancelado'];
const ALL_STATUSES: OrderStatus[] = KANBAN_COLS;

export function AdminOrders() {
  const pedidos = usePedidos();
  const estadias = useEstadias();
  const huespedes = useHuespedes();
  const cambiar = useCambiarEstadoPedido();
  const orders = pedidos.data ?? [];
  const stays = estadias.data ?? [];
  const guests = huespedes.data ?? [];

  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropCol, setDropCol] = useState<OrderStatus | null>(null);
  const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const updateStatus = (order: Order, status: OrderStatus, extra?: { motivoCancelacion?: string }) => {
    if (order.status === status) return;
    cambiar.mutate({
      id: order.id,
      cambio: {
        estado: status,
        aceptadoEn: (status === 'aceptado' || status === 'preparacion') ? (order.acceptedAt ?? new Date().toISOString()) : undefined,
        entregadoEn: status === 'entregado' ? new Date().toISOString() : undefined,
        motivoCancelacion: extra?.motivoCancelacion,
      },
    });
  };

  const confirmCancel = () => {
    if (!cancelOrder) return;
    updateStatus(cancelOrder, 'cancelado', { motivoCancelacion: cancelReason.trim() });
    setCancelOrder(null);
    setCancelReason('');
  };

  const onDropColumn = (status: OrderStatus) => {
    setDropCol(null);
    if (!dragId) return;
    const ord = orders.find(o => o.id === dragId);
    setDragId(null);
    if (!ord || ord.status === status) return;
    if (status === 'cancelado') {
      setCancelOrder(ord);
      setCancelReason('');
      return;
    }
    updateStatus(ord, status);
  };

  if (pedidos.isPending) return <Cargando />;
  if (pedidos.isError) return <AvisoError error={pedidos.error} onRetry={() => void pedidos.refetch()} />;

  const cols = KANBAN_COLS;
  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  return (
    <div className="space-y-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 eyebrow text-brand-terracotta">
            <span className="h-2 w-2 rounded-full bg-[#3C8D40] animate-pulse-dot" /> Tiempo real · Arrastrá o avanzá con un clic
          </div>
          <h1 className="font-serif text-3xl text-ink">Pedidos Room Service</h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-line">
            <button onClick={() => setView('kanban')}
              className={cn('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                view === 'kanban' ? 'bg-brand-deep text-white shadow-xs' : 'text-muted hover:text-ink')}>
              <Columns3 size={14} /> Kanban
            </button>
            <button onClick={() => setView('list')}
              className={cn('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                view === 'list' ? 'bg-brand-deep text-white shadow-xs' : 'text-muted hover:text-ink')}>
              <LayoutList size={14} /> Lista
            </button>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      {view === 'kanban' ? (
        <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
          {cols.map(status => {
            const meta = STATUS_META[status];
            const Icon = meta.icon;
            const colOrders = orders.filter(o =>
              status === 'aceptado'
                ? (o.status === 'aceptado' || o.status === 'preparacion' || o.status === 'camino')
                : o.status === status
            );
            const colTotal = colOrders.reduce((a, b) => a + b.total, 0);
            const isOver = dropCol === status;

            return (
              <div
                key={status}
                onDragOver={e => { e.preventDefault(); if (dropCol !== status) setDropCol(status); }}
                onDragLeave={() => setDropCol(null)}
                onDrop={() => onDropColumn(status)}
                className={cn(
                  'w-[295px] shrink-0 rounded-2xl bg-paper/75 ring-1 transition flex flex-col max-h-[calc(100vh-210px)]',
                  isOver ? 'ring-2 ring-brand-deep bg-brand-deep/[.04]' : 'ring-line'
                )}
              >
                {/* Column Header */}
                <div className={cn('h-1.5 w-full rounded-t-2xl', meta.bar)} />
                <div className="flex items-center justify-between px-3.5 py-3 border-b border-line bg-white/80">
                  <div className="flex items-center gap-2">
                    <Icon size={15} className="text-brand-deep" />
                    <span className="font-serif text-base font-medium text-ink">{meta.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {colTotal > 0 && <span className="tnum text-[11px] font-semibold text-muted">{money(colTotal)}</span>}
                    <span className={cn('tnum rounded-full px-2 py-0.5 text-[11px] font-bold', meta.cls)}>
                      {colOrders.length}
                    </span>
                  </div>
                </div>

                {/* Column Cards */}
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {colOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-muted">
                      Sin pedidos
                    </div>
                  ) : (
                    colOrders.map(o => {
                      const wa = findOrderGuestWhatsapp(o, stays, guests);
                      const waText = `Hola ${o.guestName || 'huésped'}, te escribimos de Room Service (Hostería Atahualpa Yupanqui) por tu pedido de la Habitación ${o.roomNumber}.`;
                      return (
                      <div
                        key={o.id}
                        draggable
                        onDragStart={() => setDragId(o.id)}
                        onDragEnd={() => { setDragId(null); setDropCol(null); }}
                        className={cn(
                          'cursor-grab active:cursor-grabbing rounded-xl bg-white p-3.5 ring-1 ring-line shadow-xs transition hover:shadow-md space-y-2.5',
                          dragId === o.id && 'opacity-45'
                        )}
                      >
                        {/* Top: Room + Guest + Total */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-md bg-brand-deep px-2 py-0.5 text-[11px] font-bold text-white">Hab. {o.roomNumber}</span>
                              <span className="text-xs font-semibold text-ink truncate">{o.guestName || 'Huésped'}</span>
                            </div>
                            <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                              <span className="inline-flex items-center gap-1">
                                <Clock size={10} /> {new Date(o.createdAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                {o.paymentMethod === 'cargo_habitacion' ? <BedDouble size={10} /> : <Banknote size={10} />}
                                {o.paymentMethod === 'cargo_habitacion' ? 'Cargo hab.' : 'Efectivo'}
                              </span>
                            </div>
                          </div>
                          <div className="tnum font-serif text-base font-semibold text-brand-deep shrink-0">{money(o.total)}</div>
                        </div>

                        {/* Items */}
                        <ul className="rounded-lg bg-paper/60 px-2.5 py-2 text-xs space-y-1 ring-1 ring-line/60">
                          {o.items.map((it, idx) => (
                            <li key={idx} className="leading-snug">
                              <span className="tnum font-bold text-brand-deep">{it.qty}×</span>{' '}
                              <span className="text-ink font-medium">{it.name}</span>
                              {it.note && <span className="block text-[11px] italic text-muted pl-4">“{it.note}”</span>}
                            </li>
                          ))}
                        </ul>

                        {o.notes && (
                          <div className="rounded-lg bg-brand-sun/18 px-2.5 py-1.5 text-[11px] text-ink-soft">
                            <strong>Nota:</strong> {o.notes}
                          </div>
                        )}
                        {o.cancelReason && (
                          <div className="rounded-lg bg-brand-red/10 px-2.5 py-1.5 text-[11px] text-brand-red">
                            <strong>Cancelado:</strong> {o.cancelReason}
                          </div>
                        )}

                        {/* Actions */}
                        {(meta.next || wa || (o.status !== 'entregado' && o.status !== 'cancelado')) && (
                          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-line">
                            {meta.next ? (
                              <button
                                onClick={() => updateStatus(o, meta.next!)}
                                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-brand-deep px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-terracotta transition"
                              >
                                {meta.nextLabel} <ArrowRight size={12} />
                              </button>
                            ) : <span className="flex-1" />}
                            {wa && (
                              <a
                                href={whatsappUrl(wa, waText)}
                                target="_blank"
                                rel="noreferrer"
                                title={`WhatsApp a ${o.guestName || 'huésped'} (${wa})`}
                                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#1F6F43]/12 text-[#1F6F43] hover:bg-[#1F6F43] hover:text-white transition"
                              >
                                <WhatsAppIcon size={13} />
                              </a>
                            )}
                            {o.status !== 'entregado' && o.status !== 'cancelado' && (
                              <button
                                onClick={() => { setCancelOrder(o); setCancelReason(''); }}
                                title="Cancelar pedido"
                                className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white transition"
                              >
                                <XCircle size={13} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View fallback */
        <>
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button onClick={() => setFilter('all')}
              className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                filter === 'all' ? 'bg-brand-deep text-white shadow-xs' : 'bg-white text-ink-soft ring-1 ring-line hover:bg-paper')}>
              Todos <span className="tnum opacity-75 ml-1">({orders.length})</span>
            </button>
            {ALL_STATUSES.map(s => {
              const count = orders.filter(o => o.status === s).length;
              return (
                <button key={s} onClick={() => setFilter(s)}
                  className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                    filter === s ? 'bg-brand-deep text-white shadow-xs' : 'bg-white text-ink-soft ring-1 ring-line hover:bg-paper')}>
                  {STATUS_META[s].label} <span className="tnum opacity-75 ml-1">({count})</span>
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <Card className="p-12 text-center">
              <Receipt size={30} className="mx-auto text-muted/60 mb-2" />
              <p className="text-sm text-muted">No hay pedidos en este estado.</p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filtered.map(o => {
                const meta = STATUS_META[o.status];
                const wa = findOrderGuestWhatsapp(o, stays, guests);
                const waText = `Hola ${o.guestName || 'huésped'}, te escribimos de Room Service (Hostería Atahualpa Yupanqui) por tu pedido de la Habitación ${o.roomNumber}.`;
                return (
                  <Card key={o.id} className="overflow-hidden flex flex-col justify-between">
                    <div>
                      <div className={cn('h-1.5 w-full', meta.bar)} />
                      <div className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-brand-deep px-2.5 py-1 text-xs font-bold text-white">Hab. {o.roomNumber}</span>
                              <span className="font-serif text-lg text-ink">{o.guestName || 'Huésped'}</span>
                            </div>
                            <div className="mt-1 text-xs text-muted">
                              {new Date(o.createdAt).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold', meta.cls)}>{meta.label}</span>
                            <div className="tnum mt-1 font-serif text-xl font-medium text-brand-deep">{money(o.total)}</div>
                          </div>
                        </div>
                        <ul className="text-sm space-y-1">
                          {o.items.map((it, i) => <li key={i}><strong className="tnum text-brand-deep">{it.qty}×</strong> {it.name}</li>)}
                        </ul>
                      </div>
                    </div>
                    {(meta.next || wa) && (
                      <div className="flex justify-between gap-2 border-t border-line bg-paper/40 px-5 py-3">
                        <div className="flex gap-2">
                          {meta.next && (
                            <Button variant="secondary" className="!px-3.5 !py-1.5 !text-xs" onClick={() => updateStatus(o, meta.next!)}>
                              {meta.nextLabel} <ArrowRight size={13} />
                            </Button>
                          )}
                          {wa && (
                            <a
                              href={whatsappUrl(wa, waText)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F6F43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#195C37] transition"
                            >
                              <WhatsAppIcon size={13} /> WhatsApp
                            </a>
                          )}
                        </div>
                        {meta.next && (
                          <Button variant="danger" className="!px-3 !py-1.5 !text-xs" onClick={() => { setCancelOrder(o); setCancelReason(''); }}>
                            <XCircle size={13} /> Cancelar
                          </Button>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal open={!!cancelOrder} onClose={() => setCancelOrder(null)} subtitle="Confirmación" title={cancelOrder ? `Cancelar pedido · Hab. ${cancelOrder.roomNumber}` : 'Cancelar pedido'}>
        <div className="space-y-4">
          <p className="text-sm text-muted">Indicá brevemente el motivo de la cancelación (opcional):</p>
          <Input placeholder="Ej: Sin stock, solicitado por el huésped…" value={cancelReason} onChange={(e: any) => setCancelReason(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <Button variant="ghost" onClick={() => setCancelOrder(null)}>Volver</Button>
            <Button variant="danger" onClick={confirmCancel}>Confirmar cancelación</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
