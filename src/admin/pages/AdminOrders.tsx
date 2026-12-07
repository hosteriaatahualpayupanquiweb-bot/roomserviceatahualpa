import { useState } from 'react';
import { BedDouble, Banknote, Clock, CheckCircle2, XCircle, ChefHat, Truck, Receipt } from 'lucide-react';
import { useCambiarEstadoPedido, usePedidos } from '../../data/consultas';
import { money } from '../../lib/utils';
import { AvisoError, Button, Card, Cargando, Input, Modal, cn } from '../../shared/ui';
import type { Order, OrderStatus } from '../../shared/types';

const STATUS_META: Record<OrderStatus, { label: string; cls: string; bar: string }> = {
  pendiente:   { label: 'Pendiente',   cls: 'bg-brand-sun/30 text-brand-deep',             bar: 'bg-brand-sun' },
  aceptado:    { label: 'Aceptado',    cls: 'bg-brand-terracotta/15 text-brand-terracotta', bar: 'bg-brand-terracotta' },
  preparacion: { label: 'En cocina',   cls: 'bg-amber-100 text-amber-800',                  bar: 'bg-amber-500' },
  camino:      { label: 'En camino',   cls: 'bg-sky-100 text-sky-800',                      bar: 'bg-sky-500' },
  entregado:   { label: 'Entregado',   cls: 'bg-brand-leaf/15 text-brand-leaf',            bar: 'bg-brand-leaf' },
  cancelado:   { label: 'Cancelado',   cls: 'bg-brand-red/15 text-brand-red',              bar: 'bg-brand-red' },
};

const statuses: OrderStatus[] = ['pendiente', 'aceptado', 'preparacion', 'camino', 'entregado', 'cancelado'];

export function AdminOrders() {
  const pedidos = usePedidos();
  const cambiar = useCambiarEstadoPedido();
  const orders = pedidos.data ?? [];
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [cancelOrder, setCancelOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const updateStatus = (order: Order, status: OrderStatus, extra?: { motivoCancelacion?: string }) => {
    cambiar.mutate({ id: order.id, cambio: {
      estado: status,
      aceptadoEn: (status === 'aceptado' || status === 'preparacion') ? (order.acceptedAt ?? new Date().toISOString()) : undefined,
      entregadoEn: status === 'entregado' ? new Date().toISOString() : undefined,
      motivoCancelacion: extra?.motivoCancelacion,
    } });
  };

  const confirmCancel = () => {
    if (!cancelOrder) return;
    updateStatus(cancelOrder, 'cancelado', { motivoCancelacion: cancelReason.trim() });
    setCancelOrder(null);
    setCancelReason('');
  };

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  if (pedidos.isPending) return <Cargando />;
  if (pedidos.isError) return <AvisoError error={pedidos.error} onRetry={() => void pedidos.refetch()} />;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 eyebrow text-brand-terracotta">
            <span className="h-2 w-2 rounded-full bg-[#3C8D40] animate-pulse-dot" /> Tiempo real
          </div>
          <h1 className="font-serif text-3xl text-ink">Pedidos Room Service</h1>
        </div>
      </div>

      {/* Filtros por estado */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button onClick={() => setFilter('all')}
          className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
            filter === 'all' ? 'bg-brand-deep text-white shadow-xs' : 'bg-white text-ink-soft ring-1 ring-line hover:bg-paper')}>
          Todos <span className="tnum opacity-75 ml-1">({orders.length})</span>
        </button>
        {statuses.map(s => {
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
            return (
              <Card key={o.id} className="overflow-hidden flex flex-col justify-between transition hover:shadow-md">
                <div>
                  <div className={cn('h-1.5 w-full', meta.bar)} />
                  <div className="p-5 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-brand-deep px-2.5 py-1 text-xs font-bold text-white">Hab. {o.roomNumber}</span>
                          <span className="font-serif text-lg text-ink">{o.guestName || 'Huésped'}</span>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-muted">
                          <span className="inline-flex items-center gap-1"><Clock size={12} /> {new Date(o.createdAt).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                          <span className="inline-flex items-center gap-1">
                            {o.paymentMethod === 'cargo_habitacion' ? <BedDouble size={12} /> : <Banknote size={12} />}
                            {o.paymentMethod === 'cargo_habitacion' ? 'Cargo a habitación' : 'Efectivo'}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold', meta.cls)}>{meta.label}</span>
                        <div className="tnum mt-1.5 font-serif text-xl font-medium text-brand-deep">{money(o.total)}</div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-paper/65 p-3.5 ring-1 ring-line divide-y divide-dashed divide-ink/15">
                      {o.items.map((it, i) => (
                        <div key={i} className="py-1.5 first:pt-0 last:pb-0 text-sm flex justify-between gap-2">
                          <div>
                            <span className="font-medium text-ink"><strong className="tnum text-brand-deep">{it.qty}×</strong> {it.name}</span>
                            {it.modifiers?.length > 0 && <div className="text-xs text-muted pl-5">{it.modifiers.map(m => m.name).join(', ')}</div>}
                            {it.note && <div className="text-xs italic text-ink-soft pl-5">“{it.note}”</div>}
                          </div>
                          <span className="tnum text-xs font-semibold text-muted shrink-0">{money(it.subtotal)}</span>
                        </div>
                      ))}
                    </div>

                    {o.notes && <div className="rounded-xl bg-brand-sun/15 px-3 py-2 text-xs text-ink-soft"><strong>Nota:</strong> {o.notes}</div>}
                    {o.cancelReason && <div className="rounded-xl bg-brand-red/10 px-3 py-2 text-xs text-brand-red"><strong>Cancelado:</strong> {o.cancelReason}</div>}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-line bg-paper/40 px-5 py-3 flex-wrap">
                  <div className="flex gap-2 flex-wrap">
                    {o.status === 'pendiente' && (
                      <Button variant="secondary" className="!px-3.5 !py-1.5 !text-xs" onClick={() => updateStatus(o, 'aceptado')}>
                        <CheckCircle2 size={14} /> Aceptar
                      </Button>
                    )}
                    {o.status === 'aceptado' && (
                      <Button variant="secondary" className="!px-3.5 !py-1.5 !text-xs" onClick={() => updateStatus(o, 'preparacion')}>
                        <ChefHat size={14} /> En cocina
                      </Button>
                    )}
                    {o.status === 'preparacion' && (
                      <Button variant="secondary" className="!px-3.5 !py-1.5 !text-xs" onClick={() => updateStatus(o, 'camino')}>
                        <Truck size={14} /> En camino
                      </Button>
                    )}
                    {o.status === 'camino' && (
                      <Button className="!px-3.5 !py-1.5 !text-xs" onClick={() => updateStatus(o, 'entregado')}>
                        <CheckCircle2 size={14} /> Marcar entregado
                      </Button>
                    )}
                  </div>
                  {o.status !== 'entregado' && o.status !== 'cancelado' && (
                    <Button variant="danger" className="!px-3 !py-1.5 !text-xs" onClick={() => { setCancelOrder(o); setCancelReason(''); }}>
                      <XCircle size={13} /> Cancelar
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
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
