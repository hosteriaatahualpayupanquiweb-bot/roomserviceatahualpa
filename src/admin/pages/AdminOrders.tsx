import { useState, useEffect, useRef } from 'react';
import { repo } from '../../data/storage/repository';
import { Button, Card, Select } from '../../shared/ui';
import type { Order, OrderStatus } from '../../shared/types';

const statuses: OrderStatus[] = ['pendiente','aceptado','preparacion','camino','entregado','cancelado'];

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const refreshing = useRef(false);
  const [error, setError] = useState<string | null>(null);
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

  const filtered = filter === 'all' ? orders : orders.filter(o => o.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <h1 className="font-serif text-2xl text-brand-deep">Pedidos</h1>
        <Select value={filter} onChange={(e: any) => setFilter(e.target.value)}>
          <option value="all">Todos</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {filtered.map(o => (
          <Card key={o.id} className="p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-semibold text-brand-deep">Hab. {o.roomNumber} · {o.guestName || '—'}</div>
                <div className="text-xs text-muted">{new Date(o.createdAt).toLocaleString('es-AR')} · ${o.total.toLocaleString('es-AR')} · {o.paymentMethod}</div>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-brand-sun text-brand-deep font-semibold">{o.status}</span>
            </div>
            <ul className="text-sm space-y-1">
              {o.items.map((it, i) => (
                <li key={i}>• {it.qty}× {it.name} {it.modifiers?.length ? `(${it.modifiers.map(m=>m.name).join(', ')})` : ''} {it.note ? `— "${it.note}"` : ''}</li>
              ))}
            </ul>
            {o.notes && <div className="text-xs italic text-muted">Notas: {o.notes}</div>}
            {o.desiredTime && <div className="text-xs text-muted">Entrega deseada: {o.desiredTime}</div>}
            <div className="flex gap-2 flex-wrap">
              {o.status === 'pendiente' && <Button variant="secondary" onClick={() => updateStatus(o.id, 'aceptado', { acceptedAt: new Date().toISOString() })}>Aceptar</Button>}
              {o.status === 'aceptado' && <Button variant="secondary" onClick={() => updateStatus(o.id, 'preparacion')}>En preparación</Button>}
              {o.status === 'preparacion' && <Button variant="secondary" onClick={() => updateStatus(o.id, 'camino')}>En camino</Button>}
              {o.status === 'camino' && <Button onClick={() => updateStatus(o.id, 'entregado', { deliveredAt: new Date().toISOString() })}>Entregado</Button>}
              {o.status !== 'entregado' && o.status !== 'cancelado' && <Button variant="danger" onClick={() => { const r = prompt('Motivo de cancelación'); updateStatus(o.id, 'cancelado', { cancelReason: r || '' }); }}>Cancelar</Button>}
            </div>
          </Card>
        ))}
        {filtered.length === 0 && <p className="text-center text-muted py-8">Sin pedidos</p>}
      </div>
    </div>
  );
}