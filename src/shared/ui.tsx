import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { X } from 'lucide-react';

export function cn(...a: any[]) { return twMerge(clsx(a)); }

export function Button({ className, variant = 'primary', ...props }: any) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50 cursor-pointer';
  const v: any = {
    primary: 'bg-brand-deep text-white shadow-xs hover:bg-brand-terracotta',
    secondary: 'bg-brand-sun text-ink hover:bg-brand-terracotta hover:text-white',
    ghost: 'bg-paper/70 text-ink hover:bg-paper-2 ring-1 ring-line',
    danger: 'bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white ring-1 ring-brand-red/20',
  };
  return <button className={cn(base, v[variant], className)} {...props} />;
}

export function Card({ className, ...props }: any) {
  return <div className={cn('bg-white rounded-2xl ring-1 ring-line shadow-[0_2px_12px_-4px_rgba(28,21,18,.07)]', className)} {...props} />;
}

export function Input({ className, ...props }: any) {
  return <input className={cn('w-full rounded-xl bg-paper/45 px-3.5 py-2.5 text-sm ring-1 ring-line transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-deep/40 placeholder:text-muted/70', className)} {...props} />;
}

export function Textarea({ className, ...props }: any) {
  return <textarea className={cn('w-full rounded-xl bg-paper/45 px-3.5 py-2.5 text-sm ring-1 ring-line transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-deep/40 placeholder:text-muted/70', className)} {...props} />;
}

export function Select({ className, ...props }: any) {
  return <select className={cn('w-full rounded-xl bg-paper/45 px-3.5 py-2.5 text-sm ring-1 ring-line transition focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-deep/40', className)} {...props} />;
}

export function Badge({ className, color = 'deep', children }: any) {
  const c: any = {
    deep: 'bg-brand-deep text-white',
    terracotta: 'bg-brand-terracotta text-white',
    sun: 'bg-brand-sun/30 text-brand-deep',
    leaf: 'bg-brand-leaf/15 text-brand-leaf',
    red: 'bg-brand-red/15 text-brand-red',
    muted: 'bg-paper text-muted ring-1 ring-line',
  };
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', c[color], className)}>{children}</span>;
}

export function Modal({ open, onClose, title, subtitle, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-in" onClick={onClose}>
      <div
        className="relative bg-surface w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl ring-1 ring-ink/10 max-h-[90vh] flex flex-col overflow-hidden animate-fade-up"
        onClick={e => e.stopPropagation()}
      >
        <div className="motif-border motif-thin shrink-0" />
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3 border-b border-line bg-white">
          <div>
            {subtitle && <div className="eyebrow !text-[10px] text-brand-terracotta mb-0.5">{subtitle}</div>}
            {title && <h3 className="font-serif text-2xl text-ink leading-tight">{title}</h3>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-muted hover:text-ink hover:bg-paper-2 transition"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-6 overflow-auto">{children}</div>
      </div>
    </div>
  );
}

/** Pantalla simple de carga para listas/vistas mientras llegan los datos. */
export function Cargando({ label = 'Cargando datos…' }: { label?: string }) {
  return (
    <div className="space-y-4 py-8">
      <div className="mx-auto max-w-5xl animate-pulse space-y-4 px-1">
        <div className="h-8 w-56 rounded-xl bg-paper-2/70" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="h-28 rounded-2xl bg-paper-2/60" />)}
        </div>
      </div>
      <p className="text-center text-sm text-muted">{label}</p>
    </div>
  );
}

/** Bloque de error con botón de reintento (usar con el error de useQuery). */
export function AvisoError({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const mensaje = error instanceof Error ? error.message : String(error ?? '');
  return (
    <Card className="mx-auto my-10 max-w-xl p-8 text-center space-y-3">
      <p className="text-sm font-semibold text-brand-red">No se pudieron cargar los datos</p>
      <p className="text-xs text-muted break-words">{mensaje}</p>
      {onRetry && (
        <Button onClick={onRetry}>Reintentar</Button>
      )}
    </Card>
  );
}
