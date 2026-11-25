import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';
import { CartBar, Toast } from './components';
import { useLang } from '../lib/store';

const HIDE_CART_BAR = ['/cart', '/checkout', '/confirm', '/product'];

export function GuestLayout() {
  const { pathname } = useLocation();
  const { lang } = useLang();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);
  const showBar = !HIDE_CART_BAR.some(p => pathname.startsWith(p));

  return (
    <div className="min-h-dvh bg-[#E9E1D4] md:py-6">
      <div className="relative mx-auto min-h-dvh max-w-[440px] overflow-x-clip bg-surface md:min-h-[calc(100dvh-3rem)] md:rounded-[28px] md:shadow-[0_40px_120px_-40px_rgba(28,21,18,.45)] md:ring-1 md:ring-ink/5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.main key={pathname}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            transition={{ duration: .28, ease: [0.16, 1, 0.3, 1] }}
            className={showBar ? 'pb-28' : ''}>
            <Outlet />
          </motion.main>
        </AnimatePresence>
        {showBar && <CartBar />}
        <Toast />
      </div>
    </div>
  );
}
