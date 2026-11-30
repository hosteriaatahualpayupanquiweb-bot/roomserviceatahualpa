import { useEffect, useState } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminCard, AdminBadge } from '../../admin/ui';

export function AdminDashboard() {
  const [rooms, setRooms] = useState(repo.getRooms());
  const [products, setProducts] = useState(repo.getProducts());
  const [orders, setOrders] = useState(repo.getOrders());
  const [guests, setGuests] = useState(repo.getGuests());
  const [stays, setStays] = useState(repo.getStays());
  const [events, setEvents] = useState(repo.getEvents());

  useEffect(() => {
    (async () => {
      await repo.refresh();
      setRooms(repo.getRooms());
      setProducts(repo.getProducts());
      setOrders(repo.getOrders());
      setGuests(repo.getGuests());
      setStays(repo.getStays());
      setEvents(repo.getEvents());
    })();
  }, []);

  const occupied = rooms.filter(r => r.status === 'occupied').length;
  const free = rooms.filter(r => r.status === 'free').length;
  const cleaning = rooms.filter(r => r.status === 'cleaning').length;
  const maintenance = rooms.filter(r => r.status === 'maintenance' || r.status === 'out').length;
  const revenueToday = orders
    .filter(o => o.status !== 'cancelado' && new Date(o.createdAt).toDateString() === new Date().toDateString())
    .reduce((a, b) => a + b.total, 0);
  const revenueWeek = orders
    .filter(o => o.status !== 'cancelado' && new Date(o.createdAt) >= new Date(Date.now() - 7 * 86400000))
    .reduce((a, b) => a + b.total, 0);
  const pending = orders.filter(o => o.status === 'pendiente').length;
  const activeStays = stays.filter(s => s.status === 'active').length;

  const statusColor = (s: string) => s === 'free' ? 'bg-brand-leaf' : s === 'occupied' ? 'bg-brand-terracotta' : s === 'cleaning' ? 'bg-amber-100' : 'bg-muted/40';

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Resumen operativo en tiempo real</p>
        </div>
        <AdminBadge color="green">En vivo</AdminBadge>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">Habitaciones</div><div className="text-2xl font-bold text-slate-900 mt-1">{rooms.length}</div><div className="text-xs text-slate-500 mt-1">{occupied} ocupadas Ã‚Â· {free} libres</div></AdminCard>
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">OcupaciÃƒÂ³n</div><div className="text-2xl font-bold text-slate-900 mt-1">{rooms.length ? Math.round(occupied / rooms.length * 100) : 0}%</div><div className="text-xs text-slate-500 mt-1">{activeStays} estadÃƒÂ­as activas</div></AdminCard>
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">Ingresos hoy</div><div className="text-2xl font-bold text-slate-700 mt-1">${revenueToday.toLocaleString('es-AR')}</div><div className="text-xs text-slate-500 mt-1">Semana: ${revenueWeek.toLocaleString('es-AR')}</div></AdminCard>
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">Pedidos</div><div className="text-2xl font-bold text-slate-900 mt-1">{orders.length}</div><div className="text-xs text-slate-500 mt-1">{pending} pendientes</div></AdminCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <AdminCard className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-900">Estado de habitaciones</h2>
            <div className="flex gap-2 text-xs text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brand-leaf" />Libre</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brand-terracotta" />Ocupada</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-100" />Limpieza</span>
            </div>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
            {rooms.map(r => (
              <div key={r.id} title={`Hab. ${r.number} Ã‚Â· ${r.status}`} className={`aspect-square rounded-lg flex items-center justify-center text-xs font-bold text-white ${statusColor(r.status)}`}>
                {r.number}
              </div>
            ))}
          </div>
          <div className="mt-3 text-xs text-slate-500">{cleaning} en limpieza Ã‚Â· {maintenance} fuera de servicio</div>
        </AdminCard>

        <AdminCard className="p-4">
          <h2 className="font-semibold text-slate-900 mb-3">ÃƒÅ¡ltimos pedidos</h2>
          <div className="space-y-2">
            {orders.slice(0, 6).map(o => (
              <div key={o.id} className="flex items-center justify-between text-sm border-b border-brand-deep/5 pb-2 last:border-0">
                <div>
                  <div className="font-semibold text-slate-900">Hab. {o.roomNumber}</div>
                  <div className="text-xs text-slate-500">{o.guestName || 'Ã¢â‚¬â€'} Ã‚Â· {new Date(o.createdAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">${o.total.toLocaleString('es-AR')}</div>
                  <AdminBadge color={o.status === 'pendiente' ? 'sun' : o.status === 'entregado' ? 'leaf' : 'muted'}>{o.status}</AdminBadge>
                </div>
              </div>
            ))}
            {orders.length === 0 && <p className="text-xs text-slate-500">Sin pedidos aÃƒÂºn</p>}
          </div>
        </AdminCard>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">Productos</div><div className="text-2xl font-bold text-slate-900 mt-1">{products.length}</div><div className="text-xs text-slate-500 mt-1">{products.filter(p => p.available).length} disponibles</div></AdminCard>
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">HuÃƒÂ©spedes</div><div className="text-2xl font-bold text-slate-900 mt-1">{guests.length}</div><div className="text-xs text-slate-500 mt-1">{activeStays} estadÃƒÂ­as activas</div></AdminCard>
        <AdminCard className="p-4"><div className="text-xs text-slate-500 uppercase tracking-wide">Eventos activos</div><div className="text-2xl font-bold text-slate-900 mt-1">{events.filter(e => e.active).length}</div></AdminCard>
      </div>
    </div>
  );
}