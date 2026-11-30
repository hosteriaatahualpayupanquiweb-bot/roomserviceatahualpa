import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../lib/store';
import { Button } from '../../shared/ui';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: '📊', hint: 'Resumen general' },
  { to: '/admin/rooms', label: 'Habitaciones', icon: '🛏️', hint: '25 unidades' },
  { to: '/admin/guests', label: 'Huéspedes', icon: '👤', hint: 'Registro' },
  { to: '/admin/menu', label: 'Menú', icon: '📋', hint: 'Carta y precios' },
  { to: '/admin/events', label: 'Eventos', icon: '🎭', hint: 'Agenda' },
  { to: '/admin/orders', label: 'Pedidos', icon: '🧾', hint: 'En vivo' },
  { to: '/admin/reports', label: 'Ventas', icon: '📈', hint: 'Reportes' },
  { to: '/admin/settings', label: 'Configuración', icon: '⚙️', hint: 'Sistema' },
];

export function AdminLayout() {
  const auth = useAuth();
  if (!auth.isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen flex bg-surface text-ink">
      <aside className="hidden md:flex w-64 flex-col bg-brand-deep text-white shadow-xl">
        <div className="p-5 border-b border-white/10">
          <div className="font-serif text-xl font-semibold">Hostería Atahualpa</div>
          <div className="text-xs text-white/70 mt-1">Panel de administración</div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-auto">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/admin'}
              className={({ isActive }) => `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${isActive ? 'bg-white/20 text-white shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
              <span className="text-lg">{n.icon}</span>
              <span className="flex-1">
                <span className="block font-semibold leading-tight">{n.label}</span>
                <span className="block text-[11px] text-white/60 leading-tight">{n.hint}</span>
              </span>
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <Button variant="ghost" className="text-white w-full justify-start" onClick={() => auth.logout()}>Salir</Button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-30 bg-brand-deep text-white px-3 py-2 flex items-center justify-between">
          <div className="font-serif text-lg">Admin</div>
          <Button variant="ghost" className="text-white" onClick={() => auth.logout()}>Salir</Button>
        </header>
        <div className="md:hidden flex gap-2 overflow-x-auto p-3 bg-surface border-b border-line">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/admin'}
              className={({ isActive }) => `shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${isActive ? 'bg-brand-deep text-white' : 'bg-card text-brand-deep'}`}>
              {n.icon} {n.label}
            </NavLink>
          ))}
        </div>
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}