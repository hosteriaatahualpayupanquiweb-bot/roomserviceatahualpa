import { useState, useEffect, useRef } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminSelect, AdminBadge } from '../../admin/ui';
import type { Order, OrderStatus } from '../../shared/types';

const statuses: OrderStatus[] = ['pendiente','aceptado','preparacion','camino','entregado','cancelado'];

const statusColor = (s: OrderStatus) => ({
  pendiente: 'amber', aceptado: 'indigo', preparacion: 'indigo', camino: 'slate', entregado: 'green', cancelado: 'red',
} as any)[s] || 'slate';

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [error, setError] = useState<string | null>(null);
  const refreshing = useRef(false);

  const reload = async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    try {
      await repo.refresh();
      setOrders(repo.getOrders());
      setError(null);
    } catch (e: any) {
      console.error('AdminOrders refresh error', e);
      setError(e?.message || 'Error al cargar pedidos');
    } finally {
      refreshing.current = false;
    }
  };
  useEffect(() => {
    reload();
    const iv = setInterval(() => { reload(); }, 3000);
    return () => clearInterval(iv);
  }, []);

  const updateStatus = async (id: string, status: OrderStatus, extra?: any) => {
    const list = repo.getOrders().map(o => o.id === id ? { ...o, status, ...extra } : o);
    await repo.saveOrders(list);
    await repo.refresh();
    setOrders(repo.getOrders());
  };

  const filtered = (filter === 'all' ? orders : orders.filter(o => o.status === filter))
    .slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">Pedidos</h1>
          <p className="text-sm text-slate-500">{orders.length} en total Ã‚Â· {orders.filter(o => o.status === 'pendiente').length} pendientes Ã‚Â· actualizaciÃƒÂ³n cada 3s</p>
        </div>
        <AdminSelect value={filter} onChange={(e: any) => setFilter(e.target.value)} className="w-44">
          <option value="all">Todos</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </AdminSelect>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="space-y-3">
        {filtered.map(o => (
          <AdminCard key={o.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="font-semibold text-slate-900 text-lg">Hab. {o.roomNumber} Ã‚Â· {o.guestName || 'Ã¢â‚¬â€'}</div>
                <div className="text-xs text-slate-500">{new Date(o.createdAt).toLocaleString('es-AR')} Ã‚Â· {o.paymentMethod} Ã‚Â· ${o.total.toLocaleString('es-AR')}</div>
              </div>
              <AdminBadge color={statusColor(o.status)}>{o.status}</AdminBadge>
            </div>

            <ul className="text-sm space-y-1 bg-slate-50 rounded-xl p-3">
              {o.items.map((it, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span>Ã¢â‚¬Â¢ {it.qty}Ãƒâ€” {it.name} {it.modifiers?.length ? `(${it.modifiers.map(m => m.name).join(', ')})` : ''} {it.note ? `Ã¢â‚¬â€ "${it.note}"` : ''}</span>
                  <span className="text-slate-500">${it.subtotal.toLocaleString('es-AR')}</span>
                </li>
              ))}
            </ul>

            {(o.notes || o.desiredTime) && (
              <div className="text-xs text-slate-500 space-y-0.5">
                {o.notes && <div>Notas: {o.notes}</div>}
                {o.desiredTime && <div>Entrega deseada: {o.desiredTime}</div>}
              </div>
            )}

            <div className="flex gap-2 flex-wrap">
              {o.status === 'pendiente' && <AdminButton variant="secondary" onClick={() => updateStatus(o.id, 'aceptado', { acceptedAt: new Date().toISOString() })}>Aceptar</AdminButton>}
              {o.status === 'aceptado' && <AdminButton variant="secondary" onClick={() => updateStatus(o.id, 'preparacion')}>En preparaciÃƒÂ³n</AdminButton>}
              {o.status === 'preparacion' && <AdminButton variant="secondary" onClick={() => updateStatus(o.id, 'camino')}>En camino</AdminButton>}
              {o.status === 'camino' && <AdminButton onClick={() => updateStatus(o.id, 'entregado', { deliveredAt: new Date().toISOString() })}>Entregado</AdminButton>}
              {o.status !== 'entregado' && o.status !== 'cancelado' && (
                <AdminButton variant="danger" onClick={() => { const r = prompt('Motivo de cancelaciÃƒÂ³n'); updateStatus(o.id, 'cancelado', { cancelReason: r || '' }); }}>Cancelar</AdminButton>
              )}
            </div>
          </AdminCard>
        ))}
        {filtered.length === 0 && <p className="text-center text-slate-500 py-8">Sin pedidos</p>}
      </div>
    </div>
  );
}