import { useState, useMemo, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminInput } from '../../admin/ui';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';
import { format, parseISO, startOfDay, endOfDay, subDays, isWithinInterval } from 'date-fns';

const COLORS = ['#5B2A1F','#C96A2B','#E8B84A','#A6342A','#3F6B4A','#6B6B6B'];

type Tab = 'overview' | 'period' | 'room' | 'guest' | 'product' | 'hour' | 'payment' | 'export';

export function AdminReports() {
  const [tab, setTab] = useState<Tab>('overview');
  const [from, setFrom] = useState(format(subDays(new Date(), 30), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [orders, setOrders] = useState(repo.getOrders().filter(o => o.status !== 'cancelado'));
  useEffect(() => {
    (async () => {
      await repo.refresh();
      setOrders(repo.getOrders().filter(o => o.status !== 'cancelado'));
    })();
  }, []);
  const filtered = useMemo(() => orders.filter(o => {
    const d = parseISO(o.createdAt);
    return isWithinInterval(d, { start: startOfDay(parseISO(from)), end: endOfDay(parseISO(to)) });
  }), [orders, from, to]);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Resumen' },
    { id: 'period', label: 'Por perÃƒÂ­odo' },
    { id: 'room', label: 'Por habitaciÃƒÂ³n' },
    { id: 'guest', label: 'Por cliente' },
    { id: 'product', label: 'Por producto' },
    { id: 'hour', label: 'Por hora' },
    { id: 'payment', label: 'Por pago' },
    { id: 'export', label: 'Exportar' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-3xl text-slate-900">Ventas</h1>
        <p className="text-sm text-slate-500">Reportes y exportaciÃƒÂ³n de pedidos</p>
      </div>
      <div className="flex gap-2 flex-wrap items-center">
        <AdminInput type="date" value={from} onChange={(e: any) => setFrom(e.target.value)} />
        <span className="text-slate-500">a</span>
        <AdminInput type="date" value={to} onChange={(e: any) => setTo(e.target.value)} />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(t => <button key={t.id} onClick={() => setTab(t.id)} className={`shrink-0 px-3 py-1.5 rounded-full text-sm ${tab === t.id ? 'bg-brand-deep text-white' : 'bg-slate-100 text-slate-900'}`}>{t.label}</button>)}
      </div>

      {tab === 'overview' && <Overview orders={filtered} />}
      {tab === 'period' && <ByPeriod orders={filtered} />}
      {tab === 'room' && <ByRoom orders={filtered} />}
      {tab === 'guest' && <ByGuest orders={filtered} />}
      {tab === 'product' && <ByProduct orders={filtered} />}
      {tab === 'hour' && <ByHour orders={filtered} />}
      {tab === 'payment' && <ByPayment orders={filtered} />}
      {tab === 'export' && <Export orders={filtered} />}
    </div>
  );
}

function Overview({ orders }: any) {
  const revenue = orders.reduce((a: number, b: any) => a + b.total, 0);
  const count = orders.length;
  const avg = count ? Math.round(revenue / count) : 0;
  const tip = orders.reduce((a: number, b: any) => a + (b.tip || 0), 0);
  const fee = orders.reduce((a: number, b: any) => a + (b.serviceFee || 0), 0);
  const guests = new Set(orders.map((o: any) => o.guestName || o.roomNumber)).size;
  const max = orders.reduce((a: number, b: any) => Math.max(a, b.total), 0);
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <KPI label="Ingresos" value={`$${revenue.toLocaleString('es-AR')}`} />
      <KPI label="Pedidos" value={count} />
      <KPI label="Ticket promedio" value={`$${avg.toLocaleString('es-AR')}`} />
      <KPI label="Clientes ÃƒÂºnicos" value={guests} />
      <KPI label="Propina total" value={`$${tip.toLocaleString('es-AR')}`} />
      <KPI label="Cargo servicio" value={`$${fee.toLocaleString('es-AR')}`} />
      <KPI label="Pedido mÃƒÂ¡s alto" value={`$${max.toLocaleString('es-AR')}`} />
      <KPI label="Cancelados" value={repo.getOrders().filter((o: any) => o.status === 'cancelado').length} />
    </div>
  );
}

function KPI({ label, value }: any) {
  return <AdminCard className="p-4"><div className="text-sm text-slate-500">{label}</div><div className="text-xl font-bold text-slate-900">{value}</div></AdminCard>;
}

function ByPeriod({ orders }: any) {
  const map: Record<string, { day: string; revenue: number; orders: number }> = {};
  orders.forEach((o: any) => {
    const d = format(parseISO(o.createdAt), 'yyyy-MM-dd');
    if (!map[d]) map[d] = { day: d, revenue: 0, orders: 0 };
    map[d].revenue += o.total; map[d].orders += 1;
  });
  const data = Object.values(map).sort((a, b) => a.day.localeCompare(b.day));
  return (
    <AdminCard className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">Ingresos por dÃƒÂ­a</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="day" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="revenue" stroke="#C96A2B" name="Ingresos" />
          <Line type="monotone" dataKey="orders" stroke="#5B2A1F" name="Pedidos" />
        </LineChart>
      </ResponsiveContainer>
    </AdminCard>
  );
}

function ByRoom({ orders }: any) {
  const map: Record<string, { room: string; revenue: number; orders: number }> = {};
  orders.forEach((o: any) => {
    const k = o.roomNumber;
    if (!map[k]) map[k] = { room: `Hab ${k}`, revenue: 0, orders: 0 };
    map[k].revenue += o.total; map[k].orders += 1;
  });
  const data = Object.values(map).sort((a, b) => b.revenue - a.revenue);
  return (
    <AdminCard className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">Ventas por habitaciÃƒÂ³n</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="room" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip />
          <Bar dataKey="revenue" fill="#C96A2B" name="Ingresos" />
          <Bar dataKey="orders" fill="#5B2A1F" name="Pedidos" />
        </BarChart>
      </ResponsiveContainer>
    </AdminCard>
  );
}

function ByGuest({ orders }: any) {
  const map: Record<string, { name: string; revenue: number; orders: number }> = {};
  orders.forEach((o: any) => {
    const k = o.guestName || `Hab ${o.roomNumber}`;
    if (!map[k]) map[k] = { name: k, revenue: 0, orders: 0 };
    map[k].revenue += o.total; map[k].orders += 1;
  });
  const data = Object.values(map).sort((a, b) => b.revenue - a.revenue);
  return (
    <AdminCard className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">Top clientes</h3>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-slate-500"><th>Cliente</th><th>Pedidos</th><th>Ingresos</th><th>Ticket prom.</th></tr></thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i} className="border-t"><td className="py-1">{d.name}</td><td>{d.orders}</td><td>${d.revenue.toLocaleString('es-AR')}</td><td>${Math.round(d.revenue / d.orders).toLocaleString('es-AR')}</td></tr>
          ))}
        </tbody>
      </table>
    </AdminCard>
  );
}

function ByProduct({ orders }: any) {
  const map: Record<string, { name: string; qty: number; revenue: number }> = {};
  orders.forEach((o: any) => {
    o.items.forEach((it: any) => {
      if (!map[it.name]) map[it.name] = { name: it.name, qty: 0, revenue: 0 };
      map[it.name].qty += it.qty;
      map[it.name].revenue += it.subtotal;
    });
  });
  const data = Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 12);
  return (
    <AdminCard className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">Productos mÃƒÂ¡s vendidos</h3>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" tick={{ fontSize: 10 }} />
          <YAxis dataKey="name" type="category" tick={{ fontSize: 9 }} width={140} />
          <Tooltip />
          <Bar dataKey="revenue" fill="#C96A2B" name="Ingresos" />
        </BarChart>
      </ResponsiveContainer>
    </AdminCard>
  );
}

function ByHour({ orders }: any) {
  const arr = Array.from({ length: 24 }, (_, h) => ({ hour: `${h}:00`, revenue: 0, orders: 0 }));
  orders.forEach((o: any) => {
    const h = new Date(o.createdAt).getHours();
    arr[h].revenue += o.total; arr[h].orders += 1;
  });
  return (
    <AdminCard className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">Ventas por hora del dÃƒÂ­a</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={arr}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="hour" tick={{ fontSize: 9 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip />
          <Bar dataKey="revenue" fill="#5B2A1F" name="Ingresos" />
        </BarChart>
      </ResponsiveContainer>
    </AdminCard>
  );
}

function ByPayment({ orders }: any) {
  const map: Record<string, number> = {};
  orders.forEach((o: any) => { map[o.paymentMethod] = (map[o.paymentMethod] || 0) + o.total; });
  const data = Object.entries(map).map(([name, value]) => ({ name, value }));
  return (
    <AdminCard className="p-4">
      <h3 className="font-semibold text-slate-900 mb-2">Ventas por mÃƒÂ©todo de pago</h3>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" outerRadius={90} label>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </AdminCard>
  );
}

function Export({ orders }: any) {
  const exportCSV = () => {
    const header = ['id','fecha','habitacion','huesped','items','subtotal','cargo_servicio','propina','total','pago','estado','notas'];
    const rows = orders.map((o: any) => [
      o.id, o.createdAt, o.roomNumber, o.guestName || '', o.items.map((i: any) => `${i.qty}x ${i.name}`).join(' | '),
      o.subtotal, o.serviceFee, o.tip, o.total, o.paymentMethod, o.status, (o.notes || '').replace(/,/g,';'),
    ]);
    const csv = [header, ...rows].map(r => r.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ventas-room-service.csv'; a.click();
    URL.revokeObjectURL(url);
  };
  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(orders, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'pedidos.json'; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <AdminCard className="p-4 space-y-3">
      <h3 className="font-semibold text-slate-900">Exportar datos</h3>
      <p className="text-sm text-slate-500">Exporta los pedidos del rango seleccionado.</p>
      <div className="flex gap-2 flex-wrap">
        <AdminButton onClick={exportCSV}>Exportar CSV</AdminButton>
        <AdminButton variant="secondary" onClick={exportJSON}>Exportar JSON</AdminButton>
      </div>
    </AdminCard>
  );
}