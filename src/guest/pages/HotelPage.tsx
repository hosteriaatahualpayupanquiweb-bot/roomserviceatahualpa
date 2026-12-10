import { Link } from 'react-router-dom';
import { Wifi, Phone, Coffee, Clock, MapPin, Copy, Sparkles } from 'lucide-react';
import { useAjustes } from '../../data/consultas';
import { useLang, useToast } from '../../lib/store';
import { t } from '../../lib/i18n';
import { haptic, isOpen, useNow, assetUrl } from '../../lib/utils';
import { LangSwitch, Logo } from '../components';
import { AvisoError, Cargando } from '../../shared/ui';

export function HotelPage() {
  const { lang } = useLang();
  const toast = useToast();
  const now = useNow();
  const ajustes = useAjustes();

  if (ajustes.isPending) return <Cargando />;
  if (ajustes.isError || !ajustes.data) return <AvisoError error={ajustes.error} onRetry={() => void ajustes.refetch()} />;
  const settings = ajustes.data;
  const open = isOpen(settings.roomServiceFrom, settings.roomServiceTo, now);

  const copyWifi = async () => {
    try { await navigator.clipboard.writeText(settings.wifiPassword || ''); } catch { /* ignore */ }
    haptic(); toast.show(`Wi-Fi · ${t('copied', lang)}`);
  };

  return (
    <div className="bg-surface">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-surface/95 backdrop-blur-xl">
        <div className="motif-border motif-thin" />
        <div className="flex items-center justify-between px-4 py-3">
          <Logo className="scale-[0.9] origin-left" />
          <LangSwitch />
        </div>
      </header>

      <div className="px-4 pt-5 space-y-4">
        {/* Hero Card */}
        <div className="relative overflow-hidden rounded-3xl bg-night text-white">
          <img src={assetUrl('/img/hero/ok.jpg')} alt="Hostería Atahualpa Yupanqui" className="h-44 w-full object-cover opacity-85" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(21,16,14,.1)_0%,rgba(21,16,14,.92)_100%)]" />
          <div className="absolute inset-x-0 bottom-0 p-5">
            <div className="eyebrow text-brand-sun">Tafí Viejo · Tucumán</div>
            <h1 className="mt-1 font-serif text-[26px] leading-tight">Hostería Atahualpa Yupanqui</h1>
            <p className="mt-1 text-[13px] text-white/80">Restaurante Perdido en las Cerrazones</p>
          </div>
        </div>

        {/* Wi-Fi */}
        <button onClick={copyWifi} className="flex w-full items-center justify-between rounded-2xl bg-paper p-4 text-left ring-1 ring-line transition active:scale-[.985]">
          <div className="flex items-center gap-3.5">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-deep/10 text-brand-deep"><Wifi size={20} /></span>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Wi-Fi · {settings.wifiName || 'AtahualpaYupanqui'}</div>
              <div className="mt-0.5 font-mono text-[15px] font-semibold text-ink">{settings.wifiPassword || 'hosteria2026'}</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold ring-1 ring-line">
            <Copy size={13} /> {t('copy', lang)}
          </span>
        </button>

        {/* Phones */}
        <div className="grid grid-cols-2 gap-3">
          <a href={`tel:${settings.restaurantExt || '201'}`} className="flex flex-col rounded-2xl bg-paper p-4 ring-1 ring-line transition active:scale-[.98]">
            <Phone size={18} className="text-brand-terracotta" />
            <span className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">{t('callRestaurant', lang)}</span>
            <span className="mt-0.5 text-[16px] font-semibold text-ink">{t('ext', lang)} {settings.restaurantExt || '201'}</span>
          </a>
          <a href={`tel:${settings.receptionExt || '9'}`} className="flex flex-col rounded-2xl bg-paper p-4 ring-1 ring-line transition active:scale-[.98]">
            <Phone size={18} className="text-brand-terracotta" />
            <span className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-muted">{t('reception', lang)}</span>
            <span className="mt-0.5 text-[16px] font-semibold text-ink">{t('ext', lang)} {settings.receptionExt || '9'}</span>
          </a>
        </div>

        {/* Hours */}
        <div className="rounded-2xl bg-paper p-4 ring-1 ring-line space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Clock size={17} className="text-brand-deep" />
              <span className="text-[14px] font-semibold">Room Service</span>
            </div>
            <div className="flex items-center gap-2 text-[13px]">
              <span className={`h-2 w-2 rounded-full ${open ? 'bg-[#3C8D40]' : 'bg-muted/50'}`} />
              <span className="tnum font-medium">{settings.roomServiceFrom} – {settings.roomServiceTo}</span>
            </div>
          </div>
          <div className="border-t border-line pt-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Coffee size={17} className="text-brand-deep" />
              <span className="text-[14px] font-semibold">{t('breakfast', lang)}</span>
            </div>
            <span className="tnum text-[13px] font-medium text-ink-soft">{settings.breakfastHours || '07:00 – 10:30'}</span>
          </div>
          <div className="border-t border-line pt-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Sparkles size={17} className="text-brand-deep" />
              <span className="text-[14px] font-semibold">Spa & Pileta</span>
            </div>
            <span className="text-[13px] text-muted">{t('bookAtReception', lang)}</span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl bg-paper/50 p-4 text-[12.5px] text-muted ring-1 ring-line/60">
          <MapPin size={16} className="mt-0.5 shrink-0 text-brand-terracotta" />
          <span>{settings.legalText?.[lang]}</span>
        </div>

        <div className="pt-2 pb-4 text-center">
          <Link to="/admin/login" className="text-[11px] font-medium text-muted underline decoration-line underline-offset-4 hover:text-ink">
            Acceso Staff / Administración
          </Link>
        </div>
      </div>
    </div>
  );
}
