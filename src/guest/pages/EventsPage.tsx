import { useMemo, useState } from 'react';
import { useEventos } from '../../data/consultas';
import { useLang } from '../../lib/store';
import { t } from '../../lib/i18n';
import { eventPhase, eventsForDay, useNow, useReveal } from '../../lib/utils';
import { LangSwitch, SectionTitle } from '../components';
import { DayProgramme, EventsBanner, kindLabel } from '../events';
import { AvisoError, Cargando } from '../../shared/ui';
import type { EventKind } from '../../shared/types';
import { cn } from '../../shared/ui';

export function EventsPage() {
  const { lang } = useLang();
  const now = useNow();
  const eventos = useEventos();
  const revealRef = useReveal<HTMLDivElement>();
  const [kind, setKind] = useState<EventKind | 'all'>('all');

  const today = useMemo(
    () => eventsForDay(eventos.data ?? [], now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventos.data, Math.floor(now.getTime() / 600000)]
  );
  const banner = useMemo(() => {
    const upcoming = today.filter(e => eventPhase(e, now).state !== 'done');
    const list = upcoming.length ? upcoming : today;
    return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  }, [today.length, Math.floor(now.getTime() / 60000)]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = kind === 'all' ? today : today.filter(e => e.kind === kind);
  const kinds = Array.from(new Set(today.map(e => e.kind)));
  const dateLabel = now.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'pt' ? 'pt-BR' : 'es-AR', { weekday: 'long', day: 'numeric', month: 'long' });

  if (eventos.isPending) return <Cargando />;
  if (eventos.isError) return <AvisoError error={eventos.error} onRetry={() => void eventos.refetch()} />;

  return (
    <div ref={revealRef} className="bg-surface">
      <header className="sticky top-0 z-30 border-b border-line/80 bg-surface/95 backdrop-blur-xl">
        <div className="motif-border motif-thin" />
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <div className="eyebrow !text-[10px] text-brand-terracotta">{dateLabel}</div>
            <h1 className="font-serif text-[22px] leading-tight">{t('todayAtHotel', lang)}</h1>
          </div>
          <LangSwitch />
        </div>
      </header>

      <div className="px-4 pt-4 space-y-6">
        {banner.length > 0 ? (
          <EventsBanner events={banner} now={now} lang={lang} />
        ) : (
          <p className="py-12 text-center text-sm text-muted">{t('noEventsToday', lang)}</p>
        )}

        {kinds.length > 1 && (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            <button onClick={() => setKind('all')}
              className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition',
                kind === 'all' ? 'bg-brand-deep text-surface' : 'bg-paper text-ink-soft')}>
              {t('all', lang)}
            </button>
            {kinds.map(k => (
              <button key={k} onClick={() => setKind(k)}
                className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition',
                  kind === k ? 'bg-brand-deep text-surface' : 'bg-paper text-ink-soft')}>
                {kindLabel(k, lang)}
              </button>
            ))}
          </div>
        )}

        {filtered.length > 0 && (
          <section>
            <SectionTitle eyebrow={t('events', lang)} title={lang === 'en' ? 'Daily schedule' : lang === 'pt' ? 'Programação do dia' : 'Grilla del día'} className="mb-3" />
            <div className="rounded-[22px] bg-paper px-5 py-1 ring-1 ring-line/60">
              <DayProgramme events={filtered} now={now} lang={lang} />
            </div>
            <p className="mt-4 text-center text-[12px] text-muted">{t('bookAtReception', lang)}</p>
          </section>
        )}
      </div>
    </div>
  );
}
