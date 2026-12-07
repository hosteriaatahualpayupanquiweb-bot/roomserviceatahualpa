import { useMemo, useState } from 'react';
import {
  Plus, CalendarDays, Clock, MapPin, Star, Eye, EyeOff,
  Pencil, Trash2, Copy, ChevronUp, ChevronDown, Upload, Sparkles,
} from 'lucide-react';
import { useActualizarEvento, useEliminarEvento, useEventos, useGuardarEvento } from '../../data/consultas';
import { money, toMin, useNow } from '../../lib/utils';
import { AvisoError, Button, Card, Input, Select, Modal, Textarea, cn, Cargando } from '../../shared/ui';
import type { HotelEvent, Lang } from '../../shared/types';
import { EventsBanner, DayProgramme, kindLabel } from '../../guest/events';

const KINDS: HotelEvent['kind'][] = ['musica', 'gastronomia', 'bienestar', 'aventura', 'familia'];
const WEEKDAYS = [
  { id: 1, short: 'Lun', full: 'Lunes' },
  { id: 2, short: 'Mar', full: 'Martes' },
  { id: 3, short: 'Mié', full: 'Miércoles' },
  { id: 4, short: 'Jue', full: 'Jueves' },
  { id: 5, short: 'Vie', full: 'Viernes' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
  { id: 0, short: 'Dom', full: 'Domingo' },
];

const KIND_COLOR: Record<HotelEvent['kind'], string> = {
  musica: 'bg-purple-100 text-purple-800',
  gastronomia: 'bg-brand-terracotta/15 text-brand-terracotta',
  bienestar: 'bg-brand-leaf/15 text-brand-leaf',
  aventura: 'bg-sky-100 text-sky-800',
  familia: 'bg-brand-sun/35 text-brand-deep',
};

function newEvent(sort = 1, dayFilter?: number | 'all'): HotelEvent {
  return {
    id: '',
    kind: 'gastronomia',
    urlImagen: '',
    start: '19:00',
    end: '21:00',
    weekdays: typeof dayFilter === 'number' ? [dayFilter] : undefined,
    active: true,
    featured: false,
    sort,
    price: 0,
    title: { es: '', en: '', pt: '' },
    description: { es: '', en: '', pt: '' },
    location: { es: '', en: '', pt: '' },
  };
}

function appliesToDay(e: HotelEvent, wd: number) {
  if (e.date) return new Date(e.date + 'T12:00:00').getDay() === wd;
  return !e.weekdays?.length || e.weekdays.includes(wd);
}

export function AdminEvents() {
  const now = useNow(30000);
  const eventos = useEventos();
  const guardar = useGuardarEvento();
  const actualizar = useActualizarEvento();
  const eliminar = useEliminarEvento();

  const events = useMemo(() => eventos.data ?? [], [eventos.data]);

  const [dayFilter, setDayFilter] = useState<'all' | number>('all');
  const [kindFilter, setKindFilter] = useState<'all' | HotelEvent['kind']>('all');
  const [editing, setEditing] = useState<HotelEvent | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const save = (e: HotelEvent) => {
    guardar.mutate(e, { onSuccess: () => setEditing(null) });
  };

  const remove = (id: string) => {
    if (!confirm('¿Eliminar este evento de la agenda?')) return;
    eliminar.mutate(id);
  };

  const duplicate = (e: HotelEvent) => {
    const copia: HotelEvent = {
      ...e,
      id: '',
      title: { ...e.title, es: `${e.title.es} (copia)` },
      sort: events.length + 1,
    };
    setEditing(copia);
  };

  const toggle = (id: string, field: 'active' | 'featured') => {
    const cur = events.find(e => e.id === id);
    if (!cur) return;
    actualizar.mutate({ id, cambio: { [field]: !cur[field] } as Partial<Pick<HotelEvent, 'active' | 'featured'>> });
  };

  const move = (id: string, dir: -1 | 1) => {
    const bySort = [...events].sort((a, b) => a.sort - b.sort);
    const idx = bySort.findIndex(e => e.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= bySort.length) return;
    const a = bySort[idx], b = bySort[ni];
    actualizar.mutate({ id: a.id, cambio: { sort: b.sort } });
    actualizar.mutate({ id: b.id, cambio: { sort: a.sort } });
  };

  // Orden cronológico (por hora de inicio, luego orden)
  const visible = useMemo(() => {
    return events
      .filter(e => (dayFilter === 'all' || appliesToDay(e, dayFilter)) && (kindFilter === 'all' || e.kind === kindFilter))
      .sort((a, b) => toMin(a.start) - toMin(b.start) || a.sort - b.sort);
  }, [events, dayFilter, kindFilter]);

  const todayWd = now.getDay();

  if (eventos.isPending) return <Cargando />;
  if (eventos.isError) return <AvisoError error={eventos.error} onRetry={() => void eventos.refetch()} />;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">Grilla Semanal y Cronología</div>
          <h1 className="font-serif text-3xl text-ink">Eventos y Actividades</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setPreviewOpen(true)}>
            <Sparkles size={15} /> Vista previa huésped
          </Button>
          <Button onClick={() => setEditing(newEvent(events.length + 1, dayFilter))}>
            <Plus size={15} /> Nuevo evento
          </Button>
        </div>
      </div>

      {/* Barra organizadora semanal */}
      <Card className="p-3.5 space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="eyebrow text-muted flex items-center gap-1.5">
            <CalendarDays size={13} className="text-brand-terracotta" /> Organizador de la semana
          </span>
          <span className="text-xs text-muted">{visible.length} {visible.length === 1 ? 'actividad' : 'actividades'} en vista</span>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button onClick={() => setDayFilter('all')}
            className={cn('shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition',
              dayFilter === 'all' ? 'bg-brand-deep text-white shadow-xs' : 'bg-paper text-ink-soft hover:bg-paper-2')}>
            Toda la semana <span className="tnum opacity-75 ml-1">({events.length})</span>
          </button>
          {WEEKDAYS.map(d => {
            const count = events.filter(e => appliesToDay(e, d.id)).length;
            const isToday = d.id === todayWd;
            const active = dayFilter === d.id;
            return (
              <button key={d.id} onClick={() => setDayFilter(d.id)}
                className={cn('relative shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition flex items-center gap-1.5',
                  active ? 'bg-brand-deep text-white shadow-xs' : 'bg-paper text-ink-soft hover:bg-paper-2')}>
                {isToday && <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-brand-sun' : 'bg-brand-leaf')} title="Hoy" />}
                <span>{d.short}</span>
                <span className={cn('tnum rounded-full px-1.5 py-0.5 text-[10px]',
                  active ? 'bg-white/20 text-white' : 'bg-white text-muted')}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Filtro por tipo */}
        <div className="flex gap-1.5 overflow-x-auto pt-1 border-t border-line no-scrollbar">
          <button onClick={() => setKindFilter('all')}
            className={cn('shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold transition',
              kindFilter === 'all' ? 'bg-ink text-white' : 'text-muted hover:text-ink')}>
            Todas las categorías
          </button>
          {KINDS.map(k => (
            <button key={k} onClick={() => setKindFilter(k)}
              className={cn('shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold transition',
                kindFilter === k ? 'bg-ink text-white' : 'text-muted hover:text-ink')}>
              {kindLabel(k, 'es')}
            </button>
          ))}
        </div>
      </Card>

      {/* Línea de tiempo cronológica */}
      {visible.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <CalendarDays size={28} className="mx-auto text-muted/60" />
          <p className="text-sm text-muted">No hay eventos programados para este filtro.</p>
          <Button onClick={() => setEditing(newEvent(events.length + 1, dayFilter))}><Plus size={15} /> Crear evento</Button>
        </Card>
      ) : (
        <div className="relative pl-4 sm:pl-6 space-y-3 before:absolute before:left-[23px] sm:before:left-[31px] before:top-4 before:bottom-4 before:w-0.5 before:bg-line">
          {visible.map(e => {
            const dayBadges = e.date
              ? [new Date(e.date + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })]
              : (!e.weekdays?.length ? ['Todos los días'] : WEEKDAYS.filter(w => e.weekdays?.includes(w.id)).map(w => w.short));

            return (
              <div key={e.id || 'nuevo'} className="relative flex gap-3 sm:gap-4 items-stretch">
                {/* Nodo de la línea */}
                <div className="relative z-10 mt-5 shrink-0">
                  <div className={cn('grid h-4 w-4 place-items-center rounded-full ring-4 ring-[#F7F3EC]',
                    e.active ? (e.featured ? 'bg-brand-sun' : 'bg-brand-deep') : 'bg-muted/40')} />
                </div>

                <Card className={cn('flex-1 p-4 transition hover:shadow-md', !e.active && 'opacity-60 bg-paper/40')}>
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Hora + imagen */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-16 text-center rounded-xl bg-paper px-2 py-2 ring-1 ring-line">
                        <div className="tnum font-serif text-lg font-medium text-brand-deep leading-none">{e.start}</div>
                        <div className="tnum text-[10px] text-muted mt-1">{e.end ? `a ${e.end}` : '—'}</div>
                      </div>
                      <div className="h-16 w-22 rounded-xl bg-paper overflow-hidden ring-1 ring-line shrink-0">
                        {e.urlImagen
                          ? <img src={e.urlImagen} alt="" className="h-full w-full object-cover" />
                          : <div className="grid h-full w-full place-items-center text-xs text-muted"><CalendarDays size={18} /></div>}
                      </div>
                    </div>

                    {/* Detalles */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold uppercase', KIND_COLOR[e.kind])}>
                          {kindLabel(e.kind, 'es')}
                        </span>
                        {e.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-sun/35 px-2 py-0.5 text-[10px] font-bold text-brand-deep">
                            <Star size={10} className="fill-brand-deep" /> En banner
                          </span>
                        )}
                        {!e.active && (
                          <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[10px] font-bold text-muted">Oculto</span>
                        )}
                      </div>

                      <h3 className="font-serif text-lg text-ink mt-1 truncate">{e.title.es || '(sin título)'}</h3>
                      <p className="text-xs text-muted line-clamp-1">{e.description.es}</p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-ink-soft">
                          <MapPin size={12} className="text-brand-terracotta" /> {e.location.es || '—'}
                        </span>
                        <span className="text-muted">·</span>
                        <span className="tnum font-semibold text-brand-deep">{e.price ? money(e.price) : 'Sin cargo'}</span>
                        <span className="text-muted">·</span>
                        <div className="flex flex-wrap gap-1">
                          {dayBadges.map(b => (
                            <span key={b} className="rounded-md bg-paper px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-soft ring-1 ring-line">
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Acciones */}
                    <div className="flex items-center justify-end gap-1 shrink-0 border-t md:border-t-0 border-line pt-2.5 md:pt-0">
                      <div className="flex flex-col mr-1">
                        <button onClick={() => move(e.id, -1)} title="Subir orden" className="p-0.5 text-muted hover:text-ink"><ChevronUp size={14} /></button>
                        <button onClick={() => move(e.id, 1)} title="Bajar orden" className="p-0.5 text-muted hover:text-ink"><ChevronDown size={14} /></button>
                      </div>
                      <button onClick={() => toggle(e.id, 'featured')} title={e.featured ? 'Quitar del banner' : 'Destacar en banner'}
                        className={cn('grid h-8 w-8 place-items-center rounded-lg transition',
                          e.featured ? 'bg-brand-sun/35 text-brand-deep' : 'bg-paper text-muted hover:text-ink')}>
                        <Star size={14} className={e.featured ? 'fill-brand-deep' : ''} />
                      </button>
                      <button onClick={() => toggle(e.id, 'active')} title={e.active ? 'Ocultar' : 'Activar'}
                        className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition',
                          e.active ? 'bg-brand-leaf/12 text-brand-leaf' : 'bg-paper-2 text-muted')}>
                        {e.active ? <><Eye size={13} /> Activo</> : <><EyeOff size={13} /> Oculto</>}
                      </button>
                      <button onClick={() => duplicate(e)} title="Duplicar"
                        className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-muted hover:text-ink transition"><Copy size={14} /></button>
                      <button onClick={() => setEditing(e)} title="Editar"
                        className="grid h-8 w-8 place-items-center rounded-lg bg-paper text-ink hover:bg-paper-2 transition"><Pencil size={14} /></button>
                      <button onClick={() => remove(e.id)} title="Eliminar"
                        className="grid h-8 w-8 place-items-center rounded-lg bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white transition"><Trash2 size={14} /></button>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal crear/editar */}
      <Modal open={!!editing} onClose={() => setEditing(null)} subtitle="Agenda de la Hostería" title={editing?.title.es ? editing.title.es : 'Nuevo evento'}>
        {editing && <EventForm ev={editing} onSave={save} onCancel={() => setEditing(null)} guardando={guardar.isPending} error={guardar.error} />}
      </Modal>

      {/* Vista previa huésped */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} subtitle="Así lo ve el huésped" title="Vista previa de Agenda">
        <div className="space-y-5">
          <EventsBanner events={visible.filter(e => e.active)} now={now} lang="es" />
          <div className="rounded-2xl bg-paper px-4 py-1 ring-1 ring-line">
            <DayProgramme events={visible.filter(e => e.active)} now={now} lang="es" />
          </div>
        </div>
      </Modal>
    </div>
  );
}

function EventForm({ ev, onSave, onCancel, guardando, error }: {
  ev: HotelEvent; onSave: (e: HotelEvent) => void; onCancel: () => void; guardando?: boolean; error?: unknown;
}) {
  const [e, setE] = useState<HotelEvent>(ev);
  const [langTab, setLangTab] = useState<Lang>('es');

  const updateLang = (field: 'title' | 'description' | 'location', lang: Lang, value: string) => {
    setE(prev => ({ ...prev, [field]: { ...prev[field], [lang]: value } }));
  };

  const onPhoto = (evt: React.ChangeEvent<HTMLInputElement>) => {
    const f = evt.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => setE(prev => ({ ...prev, urlImagen: r.result as string }));
    r.readAsDataURL(f);
  };

  const toggleWeekday = (wd: number) => {
    setE(prev => {
      const cur = prev.weekdays || [];
      const next = cur.includes(wd) ? cur.filter(x => x !== wd) : [...cur, wd];
      return { ...prev, weekdays: next.length ? next : undefined, date: undefined };
    });
  };

  return (
    <div className="space-y-4">
      {/* Foto */}
      <div className="flex items-center gap-4">
        <div className="h-20 w-24 shrink-0 rounded-2xl bg-paper overflow-hidden ring-1 ring-line">
          {e.urlImagen ? <img src={e.urlImagen} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full w-full place-items-center text-muted"><CalendarDays size={22} /></div>}
        </div>
        <div className="flex-1 space-y-2">
          <label className="inline-flex items-center gap-1.5 rounded-xl bg-paper px-3 py-2 text-xs font-semibold text-ink ring-1 ring-line cursor-pointer hover:bg-paper-2 transition">
            <Upload size={13} /> Subir imagen
            <input type="file" accept="image/*" onChange={onPhoto} className="hidden" />
          </label>
          <Input value={e.urlImagen || ''} placeholder="URL de imagen (https://… o /img/events/…)" onChange={(x: any) => setE({ ...e, urlImagen: x.target.value })} className="!py-1.5 !text-xs" />
        </div>
      </div>

      {/* Tipo y precio */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="eyebrow text-muted block mb-1">Categoría</label>
          <Select value={e.kind} onChange={(x: any) => setE({ ...e, kind: x.target.value })}>
            {KINDS.map(k => <option key={k} value={k}>{kindLabel(k, 'es')}</option>)}
          </Select>
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Precio (0 = Sin cargo)</label>
          <Input type="number" value={e.price || 0} onChange={(x: any) => setE({ ...e, price: Number(x.target.value) })} />
        </div>
      </div>

      {/* Textos por idioma */}
      <div className="rounded-2xl bg-paper/50 p-3.5 ring-1 ring-line space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="eyebrow text-muted">Textos por idioma</span>
          <div className="flex gap-1 rounded-full bg-white p-0.5 ring-1 ring-line">
            {(['es', 'en', 'pt'] as Lang[]).map(l => (
              <button key={l} type="button" onClick={() => setLangTab(l)}
                className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase transition',
                  langTab === l ? 'bg-brand-deep text-white' : 'text-muted')}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <Input placeholder={`Título (${langTab.toUpperCase()})`} value={e.title[langTab]}
          onChange={(x: any) => updateLang('title', langTab, x.target.value)} />
        <Textarea rows={2} placeholder={`Descripción (${langTab.toUpperCase()})`} value={e.description[langTab]}
          onChange={(x: any) => updateLang('description', langTab, x.target.value)} />
        <Input placeholder={`Ubicación (${langTab.toUpperCase()})`} value={e.location[langTab]}
          onChange={(x: any) => updateLang('location', langTab, x.target.value)} />
      </div>

      {/* Horario y orden */}
      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="eyebrow text-muted block mb-1"><Clock size={10} className="inline mr-1" />Inicio</label>
          <Input type="time" value={e.start} onChange={(x: any) => setE({ ...e, start: x.target.value })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Fin</label>
          <Input type="time" value={e.end || ''} onChange={(x: any) => setE({ ...e, end: x.target.value })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Orden</label>
          <Input type="number" value={e.sort} onChange={(x: any) => setE({ ...e, sort: Number(x.target.value) })} />
        </div>
      </div>

      {/* Días de la semana o fecha puntual */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="eyebrow text-muted">Días de la semana</span>
          <button type="button" onClick={() => setE({ ...e, weekdays: undefined, date: undefined })}
            className={cn('text-xs font-semibold px-2 py-0.5 rounded-full',
              !e.weekdays?.length && !e.date ? 'bg-brand-deep text-white' : 'text-brand-deep hover:underline')}>
            Todos los días
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map(w => {
            const on = !!e.weekdays?.includes(w.id);
            return (
              <button key={w.id} type="button" onClick={() => toggleWeekday(w.id)}
                className={cn('py-2 rounded-xl text-xs font-semibold ring-1 transition',
                  on ? 'bg-brand-deep text-white ring-brand-deep' : 'bg-paper/60 text-ink-soft ring-line hover:bg-paper')}>
                {w.short}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <label className="text-xs text-muted shrink-0">O fecha puntual:</label>
          <Input type="date" className="!py-1.5 !text-xs" value={e.date || ''}
            onChange={(x: any) => setE({ ...e, date: x.target.value || undefined, weekdays: x.target.value ? undefined : e.weekdays })} />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 pt-1">
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-brand-deep" checked={e.active} onChange={x => setE({ ...e, active: x.target.checked })} />
          Evento activo
        </label>
        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
          <input type="checkbox" className="h-4 w-4 accent-brand-deep" checked={!!e.featured} onChange={x => setE({ ...e, featured: x.target.checked })} />
          Destacado en banner principal
        </label>
      </div>

      {Boolean(error) && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-3 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(e)} disabled={guardando || !e.title.es.trim()}>{guardando ? 'Guardando…' : 'Guardar evento'}</Button>
      </div>
    </div>
  );
}
