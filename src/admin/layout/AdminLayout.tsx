import { Navigate, Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../../lib/store';
import { Button } from '../../shared/ui';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: '📊' },
  { to: '/admin/rooms', label: 'Habitaciones', icon: '🛏️' },
  { to: '/admin/guests', label: 'Huéspedes', icon: '👤' },
  { to: '/admin/menu', label: 'Menú', icon: '📋' },
  { to: '/admin/events', label: 'Eventos', icon: 'E' },
  { to: '/admin/orders', label: 'Pedidos', icon: '🧾' },
  { to: '/admin/reports', label: 'Ventas', icon: '📈' },
  { to: '/admin/settings', label: 'Configuración', icon: '⚙️' },
];

export function AdminLayout() {
  const auth = useAuth();
  if (!auth.isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen flex bg-surface">
      <aside className="w-60 bg-brand-deep text-white p-4 hidden md:block">
        <div className="font-serif text-lg mb-4">Admin</div>
        <nav className="space-y-1">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/admin'} className={({ isActive }) => `flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${isActive ? 'bg-white/20' : 'hover:bg-white/10'}`}>
              <span>{n.icon}</span>{n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6">
          <Button variant="ghost" className="text-white w-full" onClick={() => auth.logout()}>Salir</Button>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-6 overflow-auto">
        <div className="md:hidden flex gap-2 overflow-x-auto pb-3">
          {nav.map(n => <NavLink key={n.to} to={n.to} end={n.to === '/admin'} className={({isActive}) => `shrink-0 px-3 py-1.5 rounded-full text-xs ${isActive ? 'bg-brand-deep text-white' : 'bg-card text-brand-deep'}`}>{n.icon} {n.label}</NavLink>)}
        </div>
        <Outlet />
      </main>
    </div>
  );
}