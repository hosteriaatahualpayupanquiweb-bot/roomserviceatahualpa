import { useEffect, useState } from 'react';
import { repo } from '../../data/storage/repository';
import { Card } from '../../shared/ui';

export function AdminDashboard() {
  const [rooms, setRooms] = useState(repo.getRooms());
  const [products, setProducts] = useState(repo.getProducts());
  const [orders, setOrders] = useState(repo.getOrders());
  const [guests, setGuests] = useState(repo.getGuests());
  useEffect(() => {
    (async () => {
      await repo.refresh();
      setRooms(repo.getRooms());
      setProducts(repo.getProducts());
      setOrders(repo.getOrders());
      setGuests(repo.getGuests());
    })();
  }, []);
  const revenue = orders.filter(o => o.status !== 'cancelado').reduce((a, b) => a + b.total, 0);
  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl text-brand-deep">Dashboard</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4"><div className="text-sm text-muted">Habitaciones</div><div className="text-2xl font-bold text-brand-deep">{rooms.length}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted">Productos</div><div className="text-2xl font-bold text-brand-deep">{products.length}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted">Pedidos</div><div className="text-2xl font-bold text-brand-deep">{orders.length}</div></Card>
        <Card className="p-4"><div className="text-sm text-muted">Huéspedes</div><div className="text-2xl font-bold text-brand-deep">{guests.length}</div></Card>
        <Card className="p-4 col-span-2"><div className="text-sm text-muted">Ingresos totales</div><div className="text-2xl font-bold text-brand-terracotta">${revenue.toLocaleString('es-AR')}</div></Card>
        <Card className="p-4 col-span-2"><div className="text-sm text-muted">Ocupadas</div><div className="text-2xl font-bold text-brand-deep">{rooms.filter(r => r.status === 'occupied').length}</div></Card>
      </div>
    </div>
  );
}