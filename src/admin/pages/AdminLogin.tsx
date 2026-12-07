import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { User, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { useSesion } from '../../data/sesion';
import { Logo } from '../../guest/components';

export function AdminLogin() {
  const [user, setUser] = useState('admin');
  const [pw, setPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const { estado, iniciarSesion } = useSesion();
  const nav = useNavigate();

  if (estado === 'admin') return <Navigate to="/admin" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr(null);
    const error = await iniciarSesion(user, pw);
    if (error) {
      setErr(error);
    } else {
      nav('/admin');
    }
  };

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-night flex flex-col md:flex-row">
      {/* Left / Background Hotel Image */}
      <div className="relative h-56 md:h-auto md:flex-1 overflow-hidden">
        <img
          src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSlH8l1X5KY7CHdyqV-FioeQ3GeN50bBxheWif4hOEAPQ&s=10"
          alt="Hostería Atahualpa Yupanqui"
          className="absolute inset-0 h-full w-full object-cover animate-ken"
        />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(21,16,14,.78)_0%,rgba(107,30,26,.45)_55%,rgba(21,16,14,.82)_100%)]" />

        {/* Hotel Branding over photo */}
        <div className="relative z-10 flex h-full flex-col justify-between p-6 md:p-12 text-white">
          <Logo light />

          <div className="hidden md:block max-w-md space-y-3">
            <div className="eyebrow text-brand-sun">Tafí Viejo · Tucumán</div>
            <h1 className="font-serif text-4xl lg:text-5xl font-light leading-[1.06] text-balance">
              Perdido en las <em className="italic text-brand-sun font-normal">Cerrazones</em>
            </h1>
            <p className="text-sm leading-relaxed text-white/80">
              Gestión integral de habitaciones, pedidos de Room Service, carta digital y agenda diaria de la hostería.
            </p>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs text-white/60">
            <span>Panel Administrativo</span>
            <span>·</span>
            <span>Interno Restaurante 201</span>
          </div>
        </div>
      </div>

      {/* Right Panel with Diagonal Cut on Desktop */}
      <div className="relative z-20 flex flex-1 md:max-w-[520px] lg:max-w-[560px] flex-col justify-center bg-surface px-6 py-10 sm:px-12 md:-ml-20 md:pl-24 md:[clip-path:polygon(13%_0,100%_0,100%_100%,0%_100%)] shadow-[-24px_0_60px_rgba(0,0,0,.35)]">
        <div className="motif-border motif-thin absolute inset-x-0 top-0" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: .5, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto w-full max-w-sm"
        >
          <div className="mb-5 flex items-center gap-3">
            <img
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR1oNvQH-Gps7_7Ra3E4ZyyzyHccxDhqQd7qabpimIHyQ&s=10"
              alt="Logo Hostería Atahualpa Yupanqui"
              className="h-12 w-12 rounded-xl object-contain bg-white p-1 ring-1 ring-line shadow-xs"
            />
            <div>
              <div className="eyebrow text-brand-terracotta">Acceso Staff</div>
              <h2 className="font-serif text-3xl text-ink leading-none mt-0.5">Iniciar sesión</h2>
            </div>
          </div>
          <p className="mt-1.5 text-sm text-muted">
            Ingresá con tus credenciales de administración.
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            <div>
              <label className="eyebrow text-muted block mb-1.5">Usuario</label>
              <div className="flex h-12 items-center gap-2.5 rounded-2xl bg-paper/70 px-3.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-brand-deep">
                <User size={17} className="shrink-0 text-muted" />
                <input
                  type="text"
                  autoComplete="username"
                  value={user}
                  onChange={e => { setUser(e.target.value); setErr(null); }}
                  placeholder="admin"
                  className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/60"
                />
              </div>
            </div>

            <div>
              <label className="eyebrow text-muted block mb-1.5">Contraseña</label>
              <div className="flex h-12 items-center gap-2.5 rounded-2xl bg-paper/70 px-3.5 ring-1 ring-line focus-within:ring-2 focus-within:ring-brand-deep">
                <Lock size={17} className="shrink-0 text-muted" />
                <input
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={pw}
                  onChange={e => { setPw(e.target.value); setErr(null); }}
                  placeholder="••••••"
                  className="h-full flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  aria-label={showPw ? 'Ocultar' : 'Mostrar'}
                  className="text-muted hover:text-ink p-1"
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {err && (
              <div className="flex items-center gap-2 rounded-xl bg-brand-red/10 px-3.5 py-2.5 text-xs font-semibold text-brand-red ring-1 ring-brand-red/20">
                <AlertCircle size={15} className="shrink-0" />
                <span>{err}</span>
              </div>
            )}

            <button
              type="submit"
              className="group flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-deep text-[15px] font-semibold text-white shadow-lg transition hover:bg-brand-terracotta active:scale-[.98]"
            >
              <span>Ingresar al panel</span>
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>

          <div className="mt-8 border-t border-line pt-5 flex items-center justify-between text-xs text-muted">
            <Link to="/" className="inline-flex items-center gap-1.5 font-medium hover:text-ink transition">
              <ArrowLeft size={14} /> Volver a la carta
            </Link>
            <span>Hostería Atahualpa Yupanqui</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
