import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Wifi, Phone, Coffee, Plus, Info, ShoppingBag } from 'lucide-react';
import { repo } from '../../data/storage/repository';
import { useCart, useLang, useToast } from '../../lib/store';
import { t } from '../../lib/i18n';
import { eventPhase, eventsForDay, greeting, haptic, isOpen, money, useNow, useReveal } from '../../lib/utils';
import { Img, LangSwitch, Logo, SectionTitle, useCartTotals } from '../components';
import { DayProgramme, EventsBanner } from '../events';

type Status = 'loading' | 'ok' | 'invalid' | 'noroom';

export function HomePage() {
  const { room } = useParams();
  const navigate = useNavigate();
  const { lang } = useLang();
  const cart = useCart();
  const { count: cartCount } = useCartTotals();
  const toast = useToast();
  const now = useNow();
  const revealRef = useReveal<HTMLDivElement>();
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    if (!room) { setStatus(cart.roomNumber ? 'ok' : 'noroom'); return; }
    const r = repo.getRooms().find(x => x.number === room);
    if (!r || !r.active) { setStatus('invalid'); return; }
    const token = new URLSearchParams(window.location.search).get('t');
    if (token && token !== r.qrToken) { setStatus('invalid'); return; }
    const stay = repo.getStays().find(s => s.roomId === r.id && s.status === 'active');
    let gName = '';
    if (stay) {
      const g = repo.getGuests().find(x => x.id === stay.guestId);
      if (g) { gName = g.fullName; if (g.language) useLang.getState().setLang(g.language); }
    }
    cart.setRoom(r.id, r.number, stay?.id, gName);
    setStatus('ok');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room]);

  const settings = repo.getSettings();
  const products = repo.getProducts().filter(p => p.available);
  const categories = repo.getCategories().filter(c => c.active).sort((a, b) => a.sort - b.sort);
  const featured = products.filter(p => p.featured);
  const today = eventsForDay(repo.getEvents(), now);
  const banner = useMemo(() => {
    const upcoming = today.filter(e => eventPhase(e, now).state !== 'done');
    const list = upcoming.length ? upcoming : today;
    return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || 0);
  }, [today.length, Math.floor(now.getTime() / 60000)]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = isOpen(settings.roomServiceFrom, settings.roomServiceTo, now);
  const firstName = cart.guestName?.split(' ')[0];
  const dateLabel = now.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'pt' ? 'pt-BR' : 'es-AR', { weekday: 'long', day: 'numeric', month: 'long' });

  const copyWifi = async () => {
    try { await navigator.clipboard.writeText(settings.wifiPassword || ''); } catch { /* ignore */ }
    haptic(); toast.show(`Wi-Fi · ${t('copied', lang)}`);
  };
  const quickAdd = (id: string) => { cart.add(id); haptic(); toast.show(t('added', lang)); };

  return (
    <div ref={revealRef}>
      {/* ───── Hero ───── */}
      <section className="relative h-[min(78dvh,640px)] min-h-[520px] overflow-hidden bg-night text-white">
        <img src="/img/hero/ok.jpg" alt="Hostería Municipal Atahualpa Yupanqui, Tafí Viejo" className="absolute inset-0 h-full w-full object-cover animate-ken" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(21,16,14,.7)_0%,rgba(21,16,14,.1)_30%,rgba(21,16,14,.25)_55%,#15100E_100%)]" />

        <div className="relative z-10 flex items-center justify-between px-5 pt-5 animate-fade-in">
          <Logo light />
          <div className="flex items-center gap-2">
            <Link to="/cart" className="relative grid h-10 w-10 place-items-center rounded-full bg-white/12 ring-1 ring-white/20 backdrop-blur-md transition active:scale-95">
              <ShoppingBag size={18} strokeWidth={1.8} className="text-white" />
              {cartCount > 0 && <span className="absolute -right-1 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-sun px-1 text-[10px] font-bold text-ink">{cartCount}</span>}
            </Link>
            <LangSwitch light />
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-7">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .9, ease: [0.16, 1, 0.3, 1] }}>
            <div className="eyebrow text-white/70">
              {status === 'ok' && cart.roomNumber ? `${t('room', lang)} ${cart.roomNumber}` : 'Room service'} · Tafí Viejo
            </div>
            <h1 className="mt-3 font-serif text-[44px] leading-[.98] font-light tracking-[-0.02em] text-balance">
              {greeting(lang, now)}{firstName ? <>,<br /><em className="font-normal italic text-brand-sun">{firstName}</em></> : '.'}
            </h1>
            <p className="mt-3 max-w-[30ch] text-[15px] leading-relaxed text-white/80">{settings.welcomeText?.[lang]}</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .9, delay: .15, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 flex items-center gap-3">
            <button onClick={() => navigate('/menu')}
              className="group flex h-[56px] flex-1 items-center justify-between rounded-full bg-brand-sun pl-6 pr-1.5 text-[15px] font-bold text-brand-deep shadow-[0_12px_32px_-8px_rgba(217,164,65,.55)] transition active:scale-[.98] hover:shadow-[0_16px_40px_-8px_rgba(217,164,65,.7)]">
              <span className="flex items-center gap-2">
                {cartCount > 0 && <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-deep text-[11px] font-bold text-brand-sun">{cartCount}</span>}
                {t('orderRoomService', lang)}
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-deep text-brand-sun transition-transform group-hover:translate-x-0.5">
                <ArrowRight size={18} strokeWidth={2} />
              </span>
            </button>
          </motion.div>

          <div className="mt-4 flex items-center gap-2 text-[12.5px] text-white/75">
            <span className={`h-2 w-2 rounded-full ${open ? 'bg-[#7CC77F] animate-pulse-dot' : 'bg-white/40'}`} />
            {open
              ? <>{t('kitchenOpen', lang)} · {t('until', lang)} {settings.roomServiceTo}</>
              : <>{t('kitchenClosed', lang)} · {t('opensAt', lang)} {settings.roomServiceFrom}</>}
          </div>
        </div>
      </section>
      <div className="motif-border" />

      {status === 'invalid' && (
        <div className="mx-5 mt-5 flex gap-3 rounded-2xl bg-brand-red/8 p-4 text-sm text-brand-red ring-1 ring-brand-red/20">
          <Info size={18} className="mt-0.5 shrink-0" /> <span>{t('invalidQR', lang)}. {t('bookAtReception', lang)}.</span>
        </div>
      )}
      {status === 'noroom' && (
        <div className="mx-5 mt-5 flex gap-3 rounded-2xl bg-paper p-4 text-[13px] text-ink-soft ring-1 ring-line">
          <Info size={17} className="mt-0.5 shrink-0 text-brand-terracotta" /> <span>{t('demoMode', lang)}</span>
        </div>
      )}

      {/* ───── Today ───── */}
      <section className="px-5 pt-10">
        <SectionTitle eyebrow={dateLabel} title={t('todayAtHotel', lang)} className="reveal mb-5" />
        {banner.length > 0 ? (
          <div className="reveal"><EventsBanner events={banner} now={now} lang={lang} /></div>
        ) : (
          <p className="text-sm text-muted">{t('noEventsToday', lang)}</p>
        )}
        {today.length > 0 && (
          <div className="mt-6 rounded-[22px] bg-paper px-5 py-1 ring-1 ring-line/60">
            <DayProgramme events={today} now={now} lang={lang} />
          </div>
        )}
      </section>

      {/* ───── Essentials ───── */}
      <section className="reveal grid grid-cols-3 gap-2.5 px-5 pt-8">
        <button onClick={copyWifi} className="group flex flex-col items-start rounded-2xl bg-surface p-3.5 text-left ring-1 ring-line transition active:scale-[.97] hover:ring-ink/20">
          <Wifi size={18} strokeWidth={1.6} className="text-brand-terracotta" />
          <span className="mt-6 text-[11px] uppercase tracking-wider text-muted">Wi-Fi</span>
          <span className="mt-0.5 text-[13px] font-semibold leading-tight">{t('copy', lang)} {lang === 'en' ? 'password' : lang === 'pt' ? 'senha' : 'clave'}</span>
        </button>
        <a href={`tel:${settings.restaurantExt || '201'}`} className="flex flex-col items-start rounded-2xl bg-surface p-3.5 ring-1 ring-line transition active:scale-[.97] hover:ring-ink/20">
          <Phone size={18} strokeWidth={1.6} className="text-brand-terracotta" />
          <span className="mt-6 text-[11px] uppercase tracking-wider text-muted">{t('callRestaurant', lang)}</span>
          <span className="mt-0.5 text-[13px] font-semibold leading-tight">{t('ext', lang)} {settings.restaurantExt || '201'}</span>
        </a>
        <div className="flex flex-col items-start rounded-2xl bg-surface p-3.5 ring-1 ring-line">
          <Coffee size={18} strokeWidth={1.6} className="text-brand-terracotta" />
          <span className="mt-6 text-[11px] uppercase tracking-wider text-muted">{t('breakfast', lang)}</span>
          <span className="tnum mt-0.5 text-[13px] font-semibold leading-tight">{settings.breakfastHours || '07:00 – 10:30'}</span>
        </div>
      </section>

      {/* ───── Favourites ───── */}
      {featured.length > 0 && (
        <section className="pt-12">
          <SectionTitle eyebrow="Perdido en las Cerrazones" title={t('houseFavourites', lang)} className="reveal mb-5 px-5"
            action={<Link to="/menu" className="mb-1 shrink-0 text-[13px] font-semibold underline decoration-line underline-offset-4">{t('seeAll', lang)}</Link>} />
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 scroll-px-5">
            {featured.map((p, k) => (
              <motion.div key={p.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: k * .06, duration: .6, ease: [0.16, 1, 0.3, 1] }}
                className="w-[200px] shrink-0 snap-start">
                <Link to={`/product/${p.id}`} className="group block">
                  <div className="relative">
                    <Img src={p.photo} alt={p.name[lang]} className="aspect-[4/5] rounded-[18px]" imgClassName="group-hover:scale-[1.04]" />
                    <button onClick={(e) => { e.preventDefault(); quickAdd(p.id); }} aria-label={t('addToCart', lang)}
                      className="absolute bottom-2.5 right-2.5 grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-lg transition active:scale-90">
                      <Plus size={18} strokeWidth={2} />
                    </button>
                  </div>
                  <div className="mt-3 text-[15px] font-semibold leading-tight">{p.name[lang]}</div>
                  <div className="tnum mt-1 text-[14px] text-muted">{money(p.price)}</div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ───── Menu index ───── */}
      <section className="px-5 pt-12">
        <SectionTitle eyebrow={t('menu', lang)} title={t('explore', lang)} className="reveal mb-4" />
        <ul>
          {categories.map((c, k) => (
            <li key={c.id} className="reveal" style={{ transitionDelay: `${k * 40}ms` }}>
              <Link to={`/menu#${c.id}`} className="group flex items-center gap-4 border-b border-line py-4">
                <span className="tnum w-6 font-serif text-[13px] text-muted">{String(k + 1).padStart(2, '0')}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-serif text-[22px] leading-tight transition-colors group-hover:text-brand-deep">{c.name[lang]}</div>
                  {c.description && <div className="mt-0.5 truncate text-[13px] text-muted">{c.description[lang]}</div>}
                </div>
                <Img src={c.image} alt="" className="h-14 w-14 shrink-0 rounded-full" imgClassName="group-hover:scale-110" />
                <ArrowUpRight size={18} strokeWidth={1.5} className="shrink-0 text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ───── Footer ───── */}
      <footer className="mt-14 bg-night px-5 pb-32 pt-10 text-white/70">
        <Logo light />
        <p className="mt-5 max-w-[34ch] text-[13px] leading-relaxed">
          Restaurante <span className="text-white">Perdido en las Cerrazones</span> · Hotel 4★ · Tafí Viejo, Tucumán.
        </p>
        {settings.address && <p className="mt-2 text-[12.5px] text-white/70">{settings.address}</p>}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-white/60">
          {settings.phone && <a href={`tel:${settings.phone.replace(/\s/g, '')}`} className="hover:text-white">{settings.phone}</a>}
          {settings.email && <a href={`mailto:${settings.email}`} className="hover:text-white">{settings.email}</a>}
          {settings.instagram && <span>@{settings.instagram.replace(/^@/, '')}</span>}
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-white/50">{settings.legalText?.[lang]}</p>
        <div className="mt-8 flex items-center justify-between text-[11px] text-white/40">
          <span>© {now.getFullYear()} Hostería Atahualpa Yupanqui</span>
          <Link to="/admin/login" className="hover:text-white/70">Staff</Link>
        </div>
      </footer>
    </div>
  );
}
