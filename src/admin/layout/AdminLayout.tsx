import { Navigate, Outlet, NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, BedDouble, Users, UtensilsCrossed,
  CalendarDays, Receipt, TrendingUp, Settings, LogOut, ExternalLink,
} from 'lucide-react';
import { useSesion } from '../../data/sesion';
import { useTiempoReal } from '../../data/consultas';
import { cn } from '../../shared/ui';

const nav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/orders', label: 'Pedidos', icon: Receipt },
  { to: '/admin/rooms', label: 'Habitaciones', icon: BedDouble },
  { to: '/admin/guests', label: 'Huéspedes', icon: Users },
  { to: '/admin/menu', label: 'Menú', icon: UtensilsCrossed },
  { to: '/admin/events', label: 'Eventos', icon: CalendarDays },
  { to: '/admin/reports', label: 'Ventas', icon: TrendingUp },
  { to: '/admin/settings', label: 'Configuración', icon: Settings },
];

export function AdminLayout() {
  const { estado, cerrarSesion } = useSesion();
  useTiempoReal();

  if (estado === 'cargando') {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F7F3EC]">
        <p className="text-sm text-muted animate-pulse">Verificando sesión…</p>
      </div>
    );
  }
  if (estado !== 'admin') return <Navigate to="/admin/login" replace />;

  return (
    <div className="min-h-screen flex bg-[#F7F3EC] text-ink">
      <aside className="w-64 shrink-0 bg-brand-deep text-white flex-col justify-between hidden md:flex sticky top-0 h-screen">
        <div>
          <div className="motif-border motif-thin" />
          <div className="px-5 pt-5 pb-4 border-b border-white/10">
            <div className="eyebrow !text-[9.5px] text-brand-sun">Hostería Atahualpa Yupanqui</div>
            <div className="font-serif text-xl mt-0.5">Panel de Gestión</div>
          </div>
          <nav className="p-3 space-y-1">
            {nav.map(n => {
              const Icon = n.icon;
              return (
                <NavLink key={n.to} to={n.to} end={n.to === '/admin'}
                  className={({ isActive }) => cn(
                    'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition',
                    isActive ? 'bg-white text-brand-deep font-semibold shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'
                  )}>
                  <Icon size={17} strokeWidth={1.9} />
                  <span>{n.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
        <div className="p-3 border-t border-white/10 space-y-1.5">
          <Link to="/" target="_blank"
            className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition">
            <span>Ver carta huésped</span>
            <ExternalLink size={14} />
          </Link>
          <button onClick={() => void cerrarSesion()}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-white/75 hover:bg-white/10 hover:text-white transition">
            <LogOut size={15} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 md:p-7 overflow-auto">
        <div className="md:hidden flex items-center justify-between gap-2 pb-3 mb-2 border-b border-line">
          <div className="font-serif text-base text-brand-deep">Panel de Gestión</div>
          <button onClick={() => void cerrarSesion()}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-red/10 px-3 py-1.5 text-xs font-semibold text-brand-red">
            <LogOut size={13} /> Salir
          </button>
        </div>
        <div className="md:hidden flex gap-1.5 overflow-x-auto pb-4 no-scrollbar">
          {nav.map(n => {
            const Icon = n.icon;
            return (
              <NavLink key={n.to} to={n.to} end={n.to === '/admin'}
                className={({ isActive }) => cn(
                  'shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition',
                  isActive ? 'bg-brand-deep text-white' : 'bg-white text-brand-deep ring-1 ring-line'
                )}>
                <Icon size={13} /> {n.label}
              </NavLink>
            );
          })}
        </div>
        <Outlet />
      </main>
    </div>
  );
}
