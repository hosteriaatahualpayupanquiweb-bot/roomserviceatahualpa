import { Outlet, useLocation, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { UtensilsCrossed, CalendarDays, Info } from 'lucide-react';
import { CartBar, Toast } from './components';
import { useCart, useLang } from '../lib/store';
import { t } from '../lib/i18n';
import { cn } from '../shared/ui';

const HIDE_CHROME = ['/cart', '/checkout', '/confirm', '/product'];

export function GuestLayout() {
  const { pathname } = useLocation();
  const { lang } = useLang();
  const roomNumber = useCart(s => s.roomNumber);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  const onSplash = pathname === '/' && !roomNumber;
  const showChrome = !onSplash && !HIDE_CHROME.some(p => pathname.startsWith(p));

  const isMenu = pathname === '/' || pathname.startsWith('/r/') || pathname === '/menu';
  const isEvents = pathname === '/events';
  const isHotel = pathname === '/hotel';

  return (
    <div className="min-h-dvh bg-[#E9E1D4] md:py-6">
      <div className="relative mx-auto min-h-dvh max-w-[440px] overflow-x-clip bg-surface md:min-h-[calc(100dvh-3rem)] md:rounded-[28px] md:shadow-[0_40px_120px_-40px_rgba(28,21,18,.45)] md:ring-1 md:ring-ink/5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.main key={pathname}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
            transition={{ duration: .22, ease: [0.16, 1, 0.3, 1] }}
            className={showChrome ? 'pb-36' : ''}>
            <Outlet />
          </motion.main>
        </AnimatePresence>

        {showChrome && (
          <>
            <CartBar bottomOffset="bottom-[64px]" />
            <nav aria-label="Navegación" className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[440px] border-t border-line bg-surface/95 backdrop-blur-xl safe-bottom">
              <div className="grid grid-cols-3 h-14">
                <Link to="/" className={cn('flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors',
                  isMenu ? 'text-brand-deep' : 'text-muted hover:text-ink')}>
                  <UtensilsCrossed size={19} strokeWidth={isMenu ? 2.2 : 1.7} />
                  <span>{lang === 'en' ? 'Order' : lang === 'pt' ? 'Pedir' : 'Pedir'}</span>
                </Link>
                <Link to="/events" className={cn('flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors',
                  isEvents ? 'text-brand-deep' : 'text-muted hover:text-ink')}>
                  <CalendarDays size={19} strokeWidth={isEvents ? 2.2 : 1.7} />
                  <span>{t('events', lang)}</span>
                </Link>
                <Link to="/hotel" className={cn('flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors',
                  isHotel ? 'text-brand-deep' : 'text-muted hover:text-ink')}>
                  <Info size={19} strokeWidth={isHotel ? 2.2 : 1.7} />
                  <span>Hostería</span>
                </Link>
              </div>
            </nav>
          </>
        )}
        <Toast />
      </div>
    </div>
  );
}
