import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...a: any[]) { return twMerge(clsx(a)); }

export function Button({ className, variant = 'primary', ...props }: any) {
  const base = 'inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50';
  const v: any = {
    primary: 'bg-brand-deep text-white hover:bg-brand-terracotta',
    secondary: 'bg-brand-sun text-brand-deep hover:bg-brand-terracotta hover:text-white',
    ghost: 'bg-transparent text-brand-deep hover:bg-card',
    danger: 'bg-brand-red text-white hover:opacity-90',
  };
  return <button className={cn(base, v[variant], className)} {...props} />;
}

export function Card({ className, ...props }: any) {
  return <div className={cn('bg-white rounded-2xl shadow-sm border border-brand-deep/10', className)} {...props} />;
}

export function Input({ className, ...props }: any) {
  return <input className={cn('w-full rounded-xl border border-brand-deep/20 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-terracotta', className)} {...props} />;
}

export function Textarea({ className, ...props }: any) {
  return <textarea className={cn('w-full rounded-xl border border-brand-deep/20 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-terracotta', className)} {...props} />;
}

export function Select({ className, ...props }: any) {
  return <select className={cn('w-full rounded-xl border border-brand-deep/20 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-terracotta', className)} {...props} />;
}

export function Badge({ className, color = 'deep', children }: any) {
  const c: any = {
    deep: 'bg-brand-deep text-white',
    terracotta: 'bg-brand-terracotta text-white',
    sun: 'bg-brand-sun text-brand-deep',
    leaf: 'bg-brand-leaf text-white',
    red: 'bg-brand-red text-white',
    muted: 'bg-muted/20 text-muted',
  };
  return <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold', c[color], className)}>{children}</span>;
}

export function Modal({ open, onClose, title, children }: any) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-5 max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
        {title && <h3 className="font-serif text-xl mb-3 text-brand-deep">{title}</h3>}
        {children}
      </div>
    </div>
  );
}