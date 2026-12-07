import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts';
import {
  BedDouble, Receipt, DollarSign, Crown, Clock, CheckCircle2,
  ArrowUpRight, UtensilsCrossed, Users, Sparkles, Banknote,
} from 'lucide-react';
import { useCambiarEstadoPedido, useCatalogo, useEstadias, useHabitaciones, useHuespedes, usePedidos } from '../../data/consultas';
import { money, useNow } from '../../lib/utils';
import { findOrderGuestWhatsapp, whatsappUrl } from '../../lib/whatsapp';
import { WhatsAppIcon } from '../../guest/components';
import { AvisoError, Cargando } from '../../shared/ui';
import type { Order, OrderStatus } from '../../shared/types';
import { cn } from '../../shared/ui';

const STATUS_META: Record<OrderStatus, { label: string; cls: string; next?: OrderStatus; nextLabel?: string }> = {
  pendiente:   { label: 'Pendiente',   cls: 'bg-brand-sun/25 text-brand-deep',             next: 'aceptado',  nextLabel: 'Aceptar' },
  aceptado:    { label: 'Aceptado',    cls: 'bg-brand-terracotta/15 text-brand-terracotta', next: 'entregado', nextLabel: 'Entregar' },
  preparacion: { label: 'Aceptado',    cls: 'bg-brand-terracotta/15 text-brand-terracotta', next: 'entregado', nextLabel: 'Entregar' },
  camino:      { label: 'Aceptado',    cls: 'bg-brand-terracotta/15 text-brand-terracotta', next: 'entregado', nextLabel: 'Entregar' },
  entregado:   { label: 'Entregado',   cls: 'bg-brand-leaf/15 text-brand-leaf' },
  cancelado:   { label: 'Cancelado',   cls: 'bg-brand-red/15 text-brand-red' },
};

const ROOM_STYLE: Record<string, { label: string; badge: string; card: string }> = {
  ocupada:       { label: 'Ocupada',       badge: 'bg-brand-deep text-white',       card: 'bg-brand-deep/[.05] border-brand-deep/30' },
  libre:         { label: 'Libre',         badge: 'bg-brand-leaf/15 text-brand-leaf', card: 'bg-white border-line' },
  limpieza:      { label: 'Limpieza',      badge: 'bg-brand-sun/25 text-ink',        card: 'bg-brand-sun/10 border-brand-sun/40' },
  mantenimiento: { label: 'Mantenimiento', badge: 'bg-brand-red/15 text-brand-red',  card: 'bg-brand-red/5 border-brand-red/25' },
  fuera:         { label: 'Fuera serv.',   badge: 'bg-muted/20 text-muted',          card: 'bg-paper border-line opacity-60' },
};

export function AdminDashboard() {
  const now = useNow(4000);
  const [chartMode, setChartMode] = useState<'hours' | 'days'>('hours');

  const habitaciones = useHabitaciones();
  const huespedes = useHuespedes();
  const estadias = useEstadias();
  const catalogo = useCatalogo();
  const pedidos = usePedidos();

  const rooms = habitaciones.data ?? [];
  const guests = huespedes.data ?? [];
  const stays = estadias.data ?? [];
  const products = catalogo.data?.productos ?? [];
  const orders = pedidos.data ?? [];

  const cambiarEstado = useCambiarEstadoPedido();

  const todayIso = now.toLocaleDateString('sv-SE');

  const activeOrders = useMemo(() => orders.filter(o => o.status !== 'cancelado'), [orders]);
  const todayOrders = useMemo(
    () => orders.filter(o => new Date(o.createdAt).toLocaleDateString('sv-SE') === todayIso),
    [orders, todayIso]
  );
  const todayActive = useMemo(() => todayOrders.filter(o => o.status !== 'cancelado'), [todayOrders]);

  const todayRevenue = todayActive.reduce((a, b) => a + b.total, 0);
  const totalRevenue = activeOrders.reduce((a, b) => a + b.total, 0);
  const avgTicketToday = todayActive.length ? Math.round(todayRevenue / todayActive.length) : 0;

  const pendingCount = todayOrders.filter(o => o.status === 'pendiente' || o.status === 'aceptado' || o.status === 'preparacion').length;
  const deliveredToday = todayOrders.filter(o => o.status === 'entregado').length;

  const cargoToday = todayActive.filter(o => o.paymentMethod === 'cargo_habitacion').reduce((a, b) => a + b.total, 0);
  const cashToday = todayActive.filter(o => o.paymentMethod === 'efectivo').reduce((a, b) => a + b.total, 0);

  // Rooms with active stays or occupied status
  const activeStaysByRoom = useMemo(() => {
    const map = new Map<string, { guestName: string; checkIn: string }>();
    for (const s of stays.filter(x => x.status === 'activa')) {
      const g = guests.find(x => x.id === s.guestId);
      map.set(s.roomId, { guestName: g?.fullName || 'Huésped registrado', checkIn: s.checkIn });
    }
    return map;
  }, [stays, guests]);

  const occupiedRooms = rooms.filter(r => r.status === 'ocupada' || activeStaysByRoom.has(r.id));
  const occPct = rooms.length ? Math.round((occupiedRooms.length / rooms.length) * 100) : 0;

  // Hourly chart (today)
  const hourlyData = useMemo(() => {
    const buckets = Array.from({ length: 18 }, (_, i) => {
      const h = (i + 7) % 24;
      return { label: `${String(h).padStart(2, '0')}h`, h, pedidos: 0, ingresos: 0 };
    });
    for (const o of todayActive) {
      const h = new Date(o.createdAt).getHours();
      const b = buckets.find(x => x.h === h);
      if (b) { b.pedidos += 1; b.ingresos += o.total; }
    }
    return buckets.map(({ label, pedidos, ingresos }) => ({ label, pedidos, ingresos }));
  }, [todayActive]);

  // Last 7 days chart
  const dailyData = useMemo(() => {
    const days: { key: string; label: string; pedidos: number; ingresos: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(todayIso + 'T12:00:00');
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString('sv-SE');
      const label = d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' });
      days.push({ key, label, pedidos: 0, ingresos: 0 });
    }
    for (const o of activeOrders) {
      const k = new Date(o.createdAt).toLocaleDateString('sv-SE');
      const d = days.find(x => x.key === k);
      if (d) { d.pedidos += 1; d.ingresos += o.total; }
    }
    return days.map(({ label, pedidos, ingresos }) => ({ label, pedidos, ingresos }));
  }, [activeOrders, todayIso]);

  // Top products
  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; rev: number }>();
    for (const o of activeOrders) {
      for (const it of o.items) {
        const cur = map.get(it.productId) || { name: it.name, qty: 0, rev: 0 };
        cur.qty += it.qty;
        cur.rev += it.subtotal;
        map.set(it.productId, cur);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty).slice(0, 5);
  }, [activeOrders]);

  // Top guests / rooms by order count
  const topClients = useMemo(() => {
    const map = new Map<string, { label: string; room: string; orders: number; spent: number }>();
    for (const o of activeOrders) {
      const name = o.guestName?.trim() || activeStaysByRoom.get(o.roomId)?.guestName || `Habitación ${o.roomNumber}`;
      const key = `${o.roomNumber}::${name}`;
      const cur = map.get(key) || { label: name, room: o.roomNumber, orders: 0, spent: 0 };
      cur.orders += 1;
      cur.spent += o.total;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.orders - a.orders || b.spent - a.spent).slice(0, 5);
  }, [activeOrders, activeStaysByRoom]);

  const advanceOrder = (order: Order, next: OrderStatus) => {
    cambiarEstado.mutate({ id: order.id, cambio: {
      estado: next,
      aceptadoEn: (next === 'aceptado' || next === 'preparacion') ? (order.acceptedAt ?? new Date().toISOString()) : undefined,
      entregadoEn: next === 'entregado' ? (order.deliveredAt ?? new Date().toISOString()) : undefined,
    } });
  };

  const chartSeries: { label: string; pedidos: number; ingresos: number }[] = chartMode === 'hours' ? hourlyData : dailyData;
  const chartXKey = 'label';

  if (habitaciones.isPending || huespedes.isPending || estadias.isPending || catalogo.isPending || pedidos.isPending) {
    return <Cargando />;
  }
  if (habitaciones.isError || huespedes.isError || estadias.isError || catalogo.isError || pedidos.isError) {
    return <AvisoError error={habitaciones.error ?? huespedes.error ?? estadias.error ?? catalogo.error ?? pedidos.error}
      onRetry={() => { void habitaciones.refetch(); void huespedes.refetch(); void estadias.refetch(); void catalogo.refetch(); void pedidos.refetch(); }} />;
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-terracotta">
            <span className="h-2 w-2 rounded-full bg-[#3C8D40] animate-pulse-dot" />
            En vivo · {now.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
          <h1 className="font-serif text-3xl text-ink mt-0.5">Dashboard Room Service</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/admin/orders" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-ink ring-1 ring-line hover:bg-paper transition">
            <Receipt size={14} /> Todos los pedidos
          </Link>
          <Link to="/admin/rooms" className="inline-flex items-center gap-1.5 rounded-xl bg-brand-deep px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-terracotta transition">
            <BedDouble size={14} /> Gestionar habitaciones
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Dinero hoy + desglose */}
        <div className="rounded-2xl bg-gradient-to-br from-brand-deep to-[#461210] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/75">Facturación hoy</span>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-brand-sun"><DollarSign size={17} /></span>
          </div>
          <div className="tnum mt-2 font-serif text-3xl font-medium">{money(todayRevenue)}</div>
          <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11.5px] text-white/80">
            <span>Cargo hab: <strong className="tnum text-white">{money(cargoToday)}</strong></span>
            <span>Efectivo: <strong className="tnum text-white">{money(cashToday)}</strong></span>
          </div>
        </div>

        {/* KPI 2: Pedidos de hoy */}
        <div className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Pedidos de hoy</span>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-sun/25 text-brand-deep"><Receipt size={17} /></span>
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="tnum font-serif text-3xl font-medium text-ink">{todayOrders.length}</span>
            {pendingCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-terracotta/15 px-2 py-0.5 text-[11px] font-bold text-brand-terracotta">
                <Clock size={11} /> {pendingCount} activos
              </span>
            )}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
            <span>Entregados hoy: <strong className="tnum text-ink">{deliveredToday}</strong></span>
            <span>Histórico: <strong className="tnum text-ink">{orders.length}</strong></span>
          </div>
        </div>

        {/* KPI 3: Habitaciones con huéspedes */}
        <div className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Habitaciones ocupadas</span>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-leaf/15 text-brand-leaf"><BedDouble size={17} /></span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tnum font-serif text-3xl font-medium text-ink">{occupiedRooms.length}</span>
            <span className="text-sm text-muted">de {rooms.length} ({occPct}%)</span>
          </div>
          <div className="mt-3 space-y-1.5">
            <div className="h-2 w-full overflow-hidden rounded-full bg-paper-2">
              <div className="h-full rounded-full bg-brand-leaf transition-all duration-500" style={{ width: `${occPct}%` }} />
            </div>
            <div className="flex justify-between text-[11px] text-muted">
              <span>{rooms.filter(r => r.status === 'libre').length} libres</span>
              <span>{rooms.filter(r => r.status === 'limpieza').length} limpieza</span>
            </div>
          </div>
        </div>

        {/* KPI 4: Ticket promedio & Acumulado */}
        <div className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Ticket promedio hoy</span>
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-deep/10 text-brand-deep"><Sparkles size={17} /></span>
          </div>
          <div className="tnum mt-2 font-serif text-3xl font-medium text-ink">{money(avgTicketToday)}</div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[11.5px] text-muted">
            <span>Acumulado: <strong className="tnum text-ink">{money(totalRevenue)}</strong></span>
            <span>Carta: <strong className="tnum text-ink">{products.filter(p => p.available).length}/{products.length}</strong></span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bar Chart: Ventas / Pedidos */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-serif text-xl text-ink">Movimiento de ingresos</h2>
              <p className="text-xs text-muted">{chartMode === 'hours' ? 'Distribución horaria del día de hoy' : 'Últimos 7 días'}</p>
            </div>
            <div className="flex rounded-full bg-paper p-0.5 text-xs font-semibold ring-1 ring-line">
              <button onClick={() => setChartMode('hours')}
                className={cn('px-3 py-1 rounded-full transition', chartMode === 'hours' ? 'bg-brand-deep text-white' : 'text-muted hover:text-ink')}>
                Hoy por hora
              </button>
              <button onClick={() => setChartMode('days')}
                className={cn('px-3 py-1 rounded-full transition', chartMode === 'days' ? 'bg-brand-deep text-white' : 'text-muted hover:text-ink')}>
                7 días
              </button>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DACB" vertical={false} />
                <XAxis dataKey={chartXKey} tick={{ fontSize: 11, fill: '#7A6E66' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#7A6E66' }} axisLine={false} tickLine={false}
                  tickFormatter={v => v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`} />
                <Tooltip
                  cursor={{ fill: '#F5EFE6' }}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E4DACB', fontSize: 12 }}
                  formatter={(value: any, name: any) => [
                    name === 'ingresos' ? money(Number(value)) : `${value} pedidos`,
                    name === 'ingresos' ? 'Ingresos' : 'Pedidos',
                  ]}
                />
                <Bar dataKey="ingresos" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {chartSeries.map((entry, idx) => (
                    <Cell key={idx} fill={entry.ingresos > 0 ? '#6B1E1A' : '#E4DACB'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Productos */}
        <div className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl text-ink">Platos más pedidos</h2>
              <p className="text-xs text-muted">Ranking histórico por unidades</p>
            </div>
            <UtensilsCrossed size={18} className="text-brand-terracotta" />
          </div>

          {topProducts.length === 0 ? (
            <div className="flex-1 grid place-items-center text-center py-8 text-sm text-muted">
              Aún no hay pedidos registrados.
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {topProducts.map((tp, idx) => {
                const max = topProducts[0].qty || 1;
                const pct = Math.round((tp.qty / max) * 100);
                return (
                  <div key={tp.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink truncate pr-2">
                        <span className="tnum text-muted mr-1.5">#{idx + 1}</span>{tp.name}
                      </span>
                      <span className="tnum shrink-0 font-bold text-brand-deep">{tp.qty} u · {money(tp.rev)}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-paper">
                      <div className="h-full rounded-full bg-brand-terracotta transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Middle Row: Habitaciones con Huéspedes + Cliente con más pedidos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Habitaciones con huéspedes */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl text-ink">Habitaciones y huéspedes</h2>
              <p className="text-xs text-muted">Estado actual de las {rooms.length} habitaciones</p>
            </div>
            <Link to="/admin/rooms" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-deep hover:underline">
              Administrar <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {rooms.map(r => {
              const stay = activeStaysByRoom.get(r.id);
              const effStatus = stay ? 'ocupada' : r.status;
              const st = ROOM_STYLE[effStatus] || ROOM_STYLE.libre;
              const roomOrdersToday = todayActive.filter(o => o.roomNumber === r.number).length;
              return (
                <Link key={r.id} to="/admin/rooms"
                  className={cn('rounded-xl border p-3 transition hover:shadow-sm', st.card)}>
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-lg font-medium text-ink">Hab. {r.number}</span>
                    {roomOrdersToday > 0 && (
                      <span className="tnum rounded-full bg-brand-sun px-1.5 py-0.5 text-[10px] font-bold text-ink">
                        {roomOrdersToday} ped.
                      </span>
                    )}
                  </div>
                  <div className="mt-1 truncate text-[11.5px] font-medium text-ink-soft">
                    {stay ? stay.guestName : <span className="text-muted capitalize">{r.type}</span>}
                  </div>
                  <span className={cn('mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold', st.badge)}>
                    {st.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Cliente con más pedidos */}
        <div className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif text-xl text-ink">Clientes con más pedidos</h2>
              <p className="text-xs text-muted">Huéspedes / habitaciones más activos</p>
            </div>
            <Users size={18} className="text-brand-deep" />
          </div>

          {topClients.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted">Sin pedidos todavía.</div>
          ) : (
            <div className="space-y-2.5">
              {topClients.map((c, idx) => (
                <div key={`${c.room}-${c.label}`}
                  className={cn('flex items-center justify-between rounded-xl p-3 ring-1',
                    idx === 0 ? 'bg-brand-sun/15 ring-brand-sun/50' : 'bg-paper/60 ring-line')}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold',
                      idx === 0 ? 'bg-brand-sun text-ink' : 'bg-white text-muted ring-1 ring-line')}>
                      {idx === 0 ? <Crown size={15} /> : `#${idx + 1}`}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-semibold text-ink">{c.label}</div>
                      <div className="text-[11.5px] text-muted">Habitación {c.room} · {c.orders} {c.orders === 1 ? 'pedido' : 'pedidos'}</div>
                    </div>
                  </div>
                  <div className="tnum shrink-0 text-[13.5px] font-bold text-brand-deep">{money(c.spent)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Grilla de Pedidos de Hoy */}
      <div className="rounded-2xl bg-white p-5 ring-1 ring-line shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-serif text-xl text-ink">Grilla de pedidos de hoy</h2>
            <p className="text-xs text-muted">{todayOrders.length} {todayOrders.length === 1 ? 'pedido registrado hoy' : 'pedidos registrados hoy'}</p>
          </div>
          <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-deep hover:underline">
            Ver tablero completo <ArrowUpRight size={14} />
          </Link>
        </div>

        {todayOrders.length === 0 ? (
          <div className="rounded-xl bg-paper/60 py-10 text-center text-sm text-muted">
            Todavía no ingresaron pedidos hoy. Cuando un huésped envíe un pedido desde su habitación aparecerá aquí en vivo.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-wider text-muted">
                  <th className="py-2.5 pr-3">Hora</th>
                  <th className="py-2.5 pr-3">Hab.</th>
                  <th className="py-2.5 pr-3">Huésped</th>
                  <th className="py-2.5 pr-3">Detalle</th>
                  <th className="py-2.5 pr-3">Pago</th>
                  <th className="py-2.5 pr-3 text-right">Total</th>
                  <th className="py-2.5 pr-3">Estado</th>
                  <th className="py-2.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {todayOrders.map(o => {
                  const meta = STATUS_META[o.status];
                  const guest = o.guestName || activeStaysByRoom.get(o.roomId)?.guestName || '—';
                  const wa = findOrderGuestWhatsapp(o, stays, guests);
                  return (
                    <tr key={o.id} className="hover:bg-paper/40 transition">
                      <td className="tnum py-3 pr-3 font-medium text-ink">
                        {new Date(o.createdAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="inline-flex rounded-lg bg-brand-deep/10 px-2 py-0.5 text-xs font-bold text-brand-deep">
                          Hab. {o.roomNumber}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-medium text-ink">{guest}</td>
                      <td className="py-3 pr-3 max-w-[240px] truncate text-xs text-muted">
                        {o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        <span className="inline-flex items-center gap-1 text-ink-soft">
                          {o.paymentMethod === 'cargo_habitacion' ? <BedDouble size={13} /> : <Banknote size={13} />}
                          {o.paymentMethod === 'cargo_habitacion' ? 'Cargo hab.' : 'Efectivo'}
                        </span>
                      </td>
                      <td className="tnum py-3 pr-3 text-right font-bold text-brand-deep">{money(o.total)}</td>
                      <td className="py-3 pr-3">
                        <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold', meta.cls)}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {wa && (
                            <a
                              href={whatsappUrl(wa, `Hola ${guest}, te escribimos de Room Service (Hostería Atahualpa Yupanqui) por tu pedido de la Habitación ${o.roomNumber}.`)}
                              target="_blank"
                              rel="noreferrer"
                              title={`WhatsApp a ${guest}`}
                              className="grid h-7 w-7 place-items-center rounded-lg bg-[#1F6F43]/12 text-[#1F6F43] hover:bg-[#1F6F43] hover:text-white transition"
                            >
                              <WhatsAppIcon size={13} />
                            </a>
                          )}
                          {meta.next ? (
                            <button onClick={() => advanceOrder(o, meta.next!)}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-deep px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-terracotta transition">
                              <CheckCircle2 size={12} /> {meta.nextLabel}
                            </button>
                          ) : (
                            !wa && <span className="text-xs text-muted">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
