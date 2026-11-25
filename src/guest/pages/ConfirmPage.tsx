import { useParams, Link } from 'react-router-dom';
import { repo } from '../../data/storage/repository';
import { useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { Button, Card } from '../../shared/ui';

export function ConfirmPage() {
  const { orderId } = useParams();
  const { lang } = useLang();
  const order = repo.getOrders().find(o => o.id === orderId);
  return (
    <div className="p-4 space-y-4 text-center">
      <Card className="p-6">
        <div className="text-5xl mb-2">✅</div>
        <h2 className="font-serif text-2xl text-brand-deep">{t('orderSent', lang)}</h2>
        {order && (
          <>
            <p className="text-sm text-muted mt-2">{t('room', lang)} {order.roomNumber} · ${order.total.toLocaleString('es-AR')}</p>
            <p className="text-sm text-muted mt-1">{t('estimatedDelivery', lang)}: 20–40 {t('minutes', lang)}</p>
          </>
        )}
      </Card>
      <Link to="/menu"><Button className="w-full">{lang === 'en' ? 'Order more' : lang === 'pt' ? 'Pedir mais' : 'Pedir otra cosa'}</Button></Link>
      <Link to="/" className="block text-brand-deep text-sm mt-2">Volver al inicio</Link>
    </div>
  );
}