import { useParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, ChefHat, PackageCheck, Clock } from 'lucide-react';
import { useAjustes, usePedido } from '../../data/consultas';
import { useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { buildWhatsappMessage, whatsappUrl } from '../../lib/whatsapp';
import { money } from '../../lib/utils';
import { PriceLine, WhatsAppIcon } from '../components';
import { AvisoError, Cargando } from '../../shared/ui';
import { cn } from '../../shared/ui';
import type { OrderStatus } from '../../shared/types';

const STEPS: { key: OrderStatus; label: Record<string, string>; icon: typeof Check }[] = [
  { key: 'pendiente', label: { es: 'Pendiente', en: 'Pending', pt: 'Pendente' }, icon: Clock },
  { key: 'aceptado',  label: { es: 'Aceptado',  en: 'Accepted', pt: 'Aceito' },   icon: ChefHat },
  { key: 'entregado', label: { es: 'Entregado', en: 'Delivered', pt: 'Entregue' }, icon: PackageCheck },
];

export function ConfirmPage() {
  const { token = '' } = useParams();
  const { lang } = useLang();
  const pedido = usePedido(token);
  const ajustes = useAjustes();
  const order = pedido.data ?? undefined;
  const settings = ajustes.data;

  if (pedido.isPending) return <Cargando />;
  if (pedido.isError) return <AvisoError error={pedido.error} onRetry={() => void pedido.refetch()} />;

  const stepIndex = !order ? 0
    : order.status === 'entregado' ? 2
    : (order.status === 'aceptado' || order.status === 'preparacion' || order.status === 'camino') ? 1
    : 0;

  return (
    <div className="min-h-dvh bg-surface px-5 pb-12 pt-10">
      <div className="motif-border motif-thin -mx-5 -mt-10 mb-8" />

      {/* Encabezado de confirmación animado */}
      <div className="text-center">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-leaf text-white shadow-lg">
          <Check size={30} strokeWidth={2.6} />
        </motion.div>
        <h1 className="mt-4 font-serif text-[30px] leading-tight text-ink">{t('orderSent', lang)}</h1>
        {order && (
          <p className="mt-1.5 text-sm text-muted">
            {t('room', lang)} <strong className="text-ink">{order.roomNumber}</strong> · {t('estimatedDelivery', lang)}: 20–40 {t('minutes', lang)}
          </p>
        )}
      </div>

      {/* Seguimiento en 4 pasos */}
      <div className="mt-8 rounded-2xl bg-paper p-4 ring-1 ring-line">
        <div className="grid grid-cols-3 gap-2">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const done = idx <= stepIndex;
            return (
              <div key={s.key} className="flex flex-col items-center text-center">
                <div className={cn('grid h-9 w-9 place-items-center rounded-full transition',
                  done ? 'bg-brand-deep text-surface' : 'bg-surface text-muted ring-1 ring-line')}>
                  <Icon size={16} />
                </div>
                <span className={cn('mt-1.5 text-[11px] font-semibold leading-tight', done ? 'text-ink' : 'text-muted')}>
                  {s.label[lang] || s.label.es}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Resumen del pedido */}
      {order && (
        <div className="mt-5 rounded-2xl bg-paper/60 p-4 ring-1 ring-line space-y-2.5">
          <div className="eyebrow text-muted">{t('orderNo', lang)} #{order.id.slice(-5)}</div>
          <div className="divide-y divide-line">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex justify-between py-2 text-sm">
                <span><strong className="tnum">{it.qty}×</strong> {it.name}</span>
                <span className="tnum font-semibold">{money(it.subtotal)}</span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-line">
            <PriceLine label={t('total', lang)} value={money(order.total)} strong />
          </div>
        </div>
      )}

      {/* Acciones */}
      <div className="mt-6 space-y-3">
        {order && settings && (
          <a href={whatsappUrl(settings.whatsappNumber, buildWhatsappMessage(order, lang))} target="_blank" rel="noreferrer"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#1F6F43]/10 text-[13.5px] font-semibold text-[#1F6F43] ring-1 ring-[#1F6F43]/25 transition active:scale-[.98]">
            <WhatsAppIcon size={16} />
            {t('resendWhatsapp', lang)}
          </a>
        )}
        <Link to="/" className="flex h-12 w-full items-center justify-center rounded-2xl bg-brand-deep text-[15px] font-semibold text-surface transition active:scale-[.98]">
          {t('orderMore', lang)}
        </Link>
      </div>
    </div>
  );
}
