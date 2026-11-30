import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../lib/store';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: 'ðŸ“Š' },
  { to: '/admin/rooms', label: 'Habitaciones', icon: 'ðŸ›ï¸' },
  { to: '/admin/guests', label: 'HuÃ©spedes', icon: 'ðŸ‘¤' },
  { to: '/admin/menu', label: 'MenÃº', icon: 'ðŸ“‹' },
  { to: '/admin/events', label: 'Eventos', icon: 'ðŸŽ­' },
  { to: '/admin/orders', label: 'Pedidos', icon: 'ðŸ§¾' },
  { to: '/admin/reports', label: 'Ventas', icon: 'ðŸ“ˆ' },
  { to: '/admin/settings', label: 'ConfiguraciÃ³n', icon: 'âš™ï¸' },
];

export function AdminLayout() {
  const auth = useAuth();
  if (!auth.isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <aside className="hidden md:flex w-60 flex-col bg-slate-900 text-slate-100">
        <div className="px-5 py-4 border-b border-slate-800">
          <div className="text-sm font-semibold tracking-tight">HosterÃ­a Atahualpa</div>
          <div className="text-xs text-slate-400 mt-0.5">AdministraciÃ³n</div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-auto">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/admin'}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'}`}>
              <span className="text-base">{n.icon}</span>
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-800">
          <button onClick={() => auth.logout()} className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800/60 hover:text-white transition">Salir</button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-semibold">Admin</span>
          <button onClick={() => auth.logout()} className="text-xs text-slate-300">Salir</button>
        </header>
        <div className="md:hidden flex gap-2 overflow-x-auto p-3 bg-white border-b border-slate-200">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === '/admin'}
              className={({ isActive }) => `shrink-0 px-3 py-1.5 rounded-full text-xs font-medium ${isActive ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {n.icon} {n.label}
            </NavLink>
          ))}
        </div>
        <main className="flex-1 p-4 md:p-8 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}