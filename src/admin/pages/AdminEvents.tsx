import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminTextarea, AdminBadge } from '../../admin/ui';
import { Modal } from '../../shared/ui';
import type { HotelEvent } from '../../shared/types';
import { EventsBanner, DayProgramme } from '../../guest/events';

const KINDS: HotelEvent['kind'][] = ['musica', 'gastronomia', 'bienestar', 'aventura', 'familia'];

function newEvent(): HotelEvent {
  return {
    id: 'ev_' + Date.now(),
    kind: 'gastronomia',
    image: '',
    start: '19:00',
    end: '21:00',
    active: true,
    featured: false,
    sort: 1,
    price: 0,
    title: { es: '', en: '', pt: '' },
    description: { es: '', en: '', pt: '' },
    location: { es: '', en: '', pt: '' },
  };
}

export function AdminEvents() {
  const [events, setEvents] = useState<HotelEvent[]>([]);
  const [editing, setEditing] = useState<HotelEvent | null>(null);
  const [preview, setPreview] = useState(false);

  const reload = async () => {
    await repo.refresh();
    setEvents(repo.getEvents());
  };
  useEffect(() => { reload(); }, []);

  const save = async (e: HotelEvent) => {
    const list = events.map(x => x.id === e.id ? e : x);
    if (!events.find(x => x.id === e.id)) list.push(e);
    await repo.saveEvents(list);
    await reload();
    setEditing(null);
    setPreview(true);
  };
  const remove = async (id: string) => { await repo.deleteEvent(id); await reload(); };
  const toggle = async (id: string, field: 'active' | 'featured') => {
    const e = events.find(x => x.id === id)!;
    (e as any)[field] = !(e as any)[field];
    await repo.saveEvents(events.map(x => x.id === id ? e : x));
    await reload();
  };
  const move = async (id: string, dir: -1 | 1) => {
    const sorted = [...events].sort((a, b) => a.sort - b.sort);
    const idx = sorted.findIndex(e => e.id === id);
    const ni = idx + dir;
    if (ni < 0 || ni >= sorted.length) return;
    const a = sorted[idx], b = sorted[ni];
    const tmp = a.sort; a.sort = b.sort; b.sort = tmp;
    await repo.saveEvents(events.map(e => e.id === a.id ? a : e.id === b.id ? b : e));
    await reload();
  };

  const sorted = [...events].sort((a, b) => a.sort - b.sort);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">Eventos</h1>
          <p className="text-sm text-slate-500">{events.length} eventos Ã‚Â· {events.filter(e => e.active).length} activos</p>
        </div>
        <AdminButton onClick={() => setEditing(newEvent())}>+ Nuevo evento</AdminButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {sorted.map(e => (
          <AdminCard key={e.id} className="p-4 flex gap-3">
            <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
              {e.image ? <img src={e.image} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-500">Sin imagen</div>}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-900 truncate">{e.title.es || '(sin tÃƒÂ­tulo)'}</span>
                <AdminBadge color={e.active ? 'leaf' : 'muted'}>{e.active ? 'Activo' : 'Inactivo'}</AdminBadge>
                {e.featured && <AdminBadge color="amber">Destacado</AdminBadge>}
              </div>
              <div className="text-xs text-slate-500 mt-1">{e.start}{e.end ? ` Ã¢â‚¬â€œ ${e.end}` : ''} Ã‚Â· {e.location.es} Ã‚Â· {e.kind}</div>
              {e.price ? <div className="text-xs text-slate-700 mt-1">${e.price.toLocaleString('es-AR')}</div> : null}
              <div className="flex gap-1 mt-2 flex-wrap">
                <button onClick={() => move(e.id, -1)} className="px-2 py-1 rounded bg-slate-100 text-xs">Ã¢â€“Â²</button>
                <button onClick={() => move(e.id, 1)} className="px-2 py-1 rounded bg-slate-100 text-xs">Ã¢â€“Â¼</button>
                <AdminButton variant="ghost" onClick={() => toggle(e.id, 'active')}>{e.active ? 'Desactivar' : 'Activar'}</AdminButton>
                <AdminButton variant="ghost" onClick={() => toggle(e.id, 'featured')}>{e.featured ? 'Quitar destacado' : 'Destacar'}</AdminButton>
                <AdminButton variant="ghost" onClick={() => setEditing(e)}>Editar</AdminButton>
                <AdminButton variant="danger" onClick={() => remove(e.id)}>Ã¢Å“â€¢</AdminButton>
              </div>
            </div>
          </AdminCard>
        ))}
      </div>

      {preview && sorted.filter(e => e.active).length > 0 && (
        <AdminCard className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Vista previa (al guardar)</h3>
            <AdminButton variant="ghost" onClick={() => setPreview(false)}>Cerrar</AdminButton>
          </div>
          <EventsBanner events={sorted.filter(e => e.active)} now={new Date()} lang="es" />
          <DayProgramme events={sorted.filter(e => e.active)} now={new Date()} lang="es" />
        </AdminCard>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Evento">
        {editing && <EventForm ev={editing} onSave={save} onCancel={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function EventForm({ ev, onSave, onCancel }: any) {
  const [e, setE] = useState(ev);
  const updateLang = (field: 'title' | 'description' | 'location', lang: string, value: string) => {
    setE((prev: any) => ({ ...prev, [field]: { ...prev[field], [lang]: value } }));
  };
  return (
    <div className="space-y-3 max-h-[70vh] overflow-auto">
      <AdminInput placeholder="TÃƒÂ­tulo ES" value={e.title.es} onChange={(x: any) => updateLang('title', 'es', x.target.value)} />
      <AdminInput placeholder="TÃƒÂ­tulo EN" value={e.title.en} onChange={(x: any) => updateLang('title', 'en', x.target.value)} />
      <AdminInput placeholder="TÃƒÂ­tulo PT" value={e.title.pt} onChange={(x: any) => updateLang('title', 'pt', x.target.value)} />
      <AdminTextarea placeholder="DescripciÃƒÂ³n ES" value={e.description.es} onChange={(x: any) => updateLang('description', 'es', x.target.value)} />
      <AdminTextarea placeholder="DescripciÃƒÂ³n EN" value={e.description.en} onChange={(x: any) => updateLang('description', 'en', x.target.value)} />
      <AdminTextarea placeholder="DescripciÃƒÂ³n PT" value={e.description.pt} onChange={(x: any) => updateLang('description', 'pt', x.target.value)} />
      <AdminInput placeholder="UbicaciÃƒÂ³n ES" value={e.location.es} onChange={(x: any) => updateLang('location', 'es', x.target.value)} />
      <AdminInput placeholder="UbicaciÃƒÂ³n EN" value={e.location.en} onChange={(x: any) => updateLang('location', 'en', x.target.value)} />
      <AdminInput placeholder="UbicaciÃƒÂ³n PT" value={e.location.pt} onChange={(x: any) => updateLang('location', 'pt', x.target.value)} />
      <AdminSelect value={e.kind} onChange={(x: any) => setE({ ...e, kind: x.target.value })}>
        {KINDS.map(k => <option key={k} value={k}>{k}</option>)}
      </AdminSelect>
      <AdminInput placeholder="URL de imagen" value={e.image} onChange={(x: any) => setE({ ...e, image: x.target.value })} />
      {e.image && <img src={e.image} alt="" className="w-32 h-32 object-cover rounded-lg" onError={(ev: any) => { ev.target.style.display = 'none'; }} />}
      <div className="flex gap-2">
        <AdminInput placeholder="Inicio (HH:mm)" value={e.start} onChange={(x: any) => setE({ ...e, start: x.target.value })} />
        <AdminInput placeholder="Fin (HH:mm)" value={e.end || ''} onChange={(x: any) => setE({ ...e, end: x.target.value })} />
      </div>
      <AdminInput type="number" placeholder="Precio (0 = sin cargo)" value={e.price || 0} onChange={(x: any) => setE({ ...e, price: Number(x.target.value) })} />
      <AdminInput type="number" placeholder="Orden" value={e.sort} onChange={(x: any) => setE({ ...e, sort: Number(x.target.value) })} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={e.active} onChange={x => setE({ ...e, active: x.target.checked })} /> Activo</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={e.featured} onChange={x => setE({ ...e, featured: x.target.checked })} /> Destacado (banner)</label>
      <div className="flex gap-2 justify-end">
        <AdminButton variant="ghost" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton onClick={() => onSave(e)}>Guardar</AdminButton>
      </div>
    </div>
  );
}