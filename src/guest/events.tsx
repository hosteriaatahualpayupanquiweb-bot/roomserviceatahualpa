import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, MapPin } from 'lucide-react';
import type { HotelEvent, Lang } from '../shared/types';
import { eventPhase, money, relTime, assetUrl } from '../lib/utils';
import { t } from '../lib/i18n';
import { cn } from '../shared/ui';

const KIND_LABEL: Record<HotelEvent['kind'], Record<Lang, string>> = {
  musica: { es: 'Música', en: 'Music', pt: 'Música' },
  gastronomia: { es: 'Gastronomía', en: 'Food & wine', pt: 'Gastronomia' },
  bienestar: { es: 'Bienestar', en: 'Wellness', pt: 'Bem-estar' },
  aventura: { es: 'Naturaleza', en: 'Outdoors', pt: 'Natureza' },
  familia: { es: 'En familia', en: 'Family', pt: 'Família' },
};
export const kindLabel = (k: HotelEvent['kind'], lang: Lang) => KIND_LABEL[k][lang];

export function PhaseChip({ e, now, lang, dark }: { e: HotelEvent; now: Date; lang: Lang; dark?: boolean }) {
  const ph = eventPhase(e, now);
  if (ph.state === 'live') return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6B3A] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
      <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse-dot" />{t('live', lang)}
    </span>
  );
  if (ph.state === 'done') return <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider', dark ? 'bg-white/15 text-white/70' : 'bg-ink/5 text-muted')}>{t('finished', lang)}</span>;
  return (
    <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider',
      ph.state === 'soon' ? 'bg-brand-sun text-ink' : dark ? 'bg-white/15 text-white backdrop-blur' : 'bg-ink/5 text-ink-soft')}>
      {ph.state === 'soon' ? relTime(ph.minutes, lang) : e.start}
    </span>
  );
}

/** Stories-style auto-advancing banner of today's highlights. */
export function EventsBanner({ events, now, lang }: { events: HotelEvent[]; now: Date; lang: Lang }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const DURATION = 5500;
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (paused || events.length < 2) return;
    timer.current = window.setTimeout(() => setI(v => (v + 1) % events.length), DURATION);
    return () => clearTimeout(timer.current);
  }, [i, paused, events.length]);

  if (!events.length) return null;
  const e = events[Math.min(i, events.length - 1)];
  const go = (d: number) => setI(v => (v + d + events.length) % events.length);

  return (
    <div className="relative aspect-[4/4.6] w-full overflow-hidden rounded-[22px] bg-night text-white select-none"
      onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)} onPointerLeave={() => setPaused(false)}>
      <AnimatePresence initial={false}>
        <motion.img key={e.id} src={assetUrl(e.urlImagen)} alt="" draggable={false}
          initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
          transition={{ opacity: { duration: .6 }, scale: { duration: 6, ease: 'linear' } }}
          className="absolute inset-0 h-full w-full object-cover" />
      </AnimatePresence>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(21,16,14,.55)_0%,rgba(21,16,14,0)_28%,rgba(21,16,14,.15)_50%,rgba(21,16,14,.92)_100%)]" />

      {/* progress segments */}
      <div className="absolute inset-x-4 top-4 flex gap-1.5">
        {events.map((ev, k) => (
          <div key={ev.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
            <div key={`${k}-${i}`} className="h-full origin-left rounded-full bg-white"
              style={k < i ? { transform: 'scaleX(1)' } : k === i ? { animation: `progress ${DURATION}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running' } : { transform: 'scaleX(0)' }} />
          </div>
        ))}
      </div>

      {/* tap zones */}
      <button aria-label="prev" className="absolute inset-y-0 left-0 w-1/3" onClick={() => go(-1)} />
      <button aria-label="next" className="absolute inset-y-0 right-0 w-2/3" onClick={() => go(1)} />

      <AnimatePresence mode="wait">
        <motion.div key={e.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .45, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-x-0 bottom-0 p-5">
          <div className="mb-3 flex items-center gap-2">
            <PhaseChip e={e} now={now} lang={lang} dark />
            <span className="eyebrow text-white/70">{kindLabel(e.kind, lang)}</span>
          </div>
          <h3 className="font-serif text-[30px] leading-[1.02] font-light text-balance">{e.title[lang]}</h3>
          <p className="mt-2 line-clamp-2 text-[14px] leading-snug text-white/80">{e.description[lang]}</p>
          <div className="mt-4 flex items-center gap-4 text-[13px] text-white/85">
            <span className="inline-flex items-center gap-1.5"><Clock size={14} strokeWidth={1.8} />{e.start}{e.end ? ` – ${e.end}` : ''}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin size={14} strokeWidth={1.8} />{e.location[lang]}</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Printed-programme style agenda for the day. */
export function DayProgramme({ events, now, lang }: { events: HotelEvent[]; now: Date; lang: Lang }) {
  return (
    <ol className="relative">
      {events.map((e, k) => {
        const ph = eventPhase(e, now);
        return (
          <li key={e.id} className={cn('reveal grid grid-cols-[56px_1fr_auto] items-start gap-3 border-b border-line py-4 last:border-0', ph.state === 'done' && 'opacity-45')}
            style={{ transitionDelay: `${k * 50}ms` }}>
            <div className="tnum font-serif text-[19px] leading-none pt-0.5">{e.start}</div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-[15px] font-semibold">{e.title[lang]}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
                <span className="inline-flex items-center gap-1"><MapPin size={12} strokeWidth={1.8} />{e.location[lang]}</span>
                <span>{e.price ? money(e.price) : t('free_', lang)}</span>
              </div>
            </div>
            <div className="pt-0.5">{(ph.state === 'live' || ph.state === 'soon') && <PhaseChip e={e} now={now} lang={lang} />}</div>
          </li>
        );
      })}
    </ol>
  );
}
