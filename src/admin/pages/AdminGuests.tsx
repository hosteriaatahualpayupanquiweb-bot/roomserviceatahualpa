import { useMemo, useState } from 'react';
import {
  Plus, Search, Phone, Mail, Pencil, Trash2, Users, IdCard,
  BedDouble, Receipt, Calendar, MessageSquare, Globe,
} from 'lucide-react';
import {
  useEliminarHuesped, useEstadias, useGuardarHuesped,
  useHabitaciones, useHuespedes, usePedidos,
} from '../../data/consultas';
import { money } from '../../lib/utils';
import { whatsappUrl } from '../../lib/whatsapp';
import { WhatsAppIcon } from '../../guest/components';
import { Button, Card, Input, Select, Modal, Textarea, Cargando, AvisoError, cn } from '../../shared/ui';
import type { Guest } from '../../shared/types';

export function AdminGuests() {
  const huespedes = useHuespedes();
  const estadias = useEstadias();
  const habitaciones = useHabitaciones();
  const pedidos = usePedidos();

  const guests = useMemo(() => huespedes.data ?? [], [huespedes.data]);
  const stays = useMemo(() => estadias.data ?? [], [estadias.data]);
  const rooms = useMemo(() => habitaciones.data ?? [], [habitaciones.data]);
  const orders = useMemo(() => pedidos.data ?? [], [pedidos.data]);

  const guardar = useGuardarHuesped();
  const eliminar = useEliminarHuesped();

  const [q, setQ] = useState('');
  const [stayFilter, setStayFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Guest | null>(null);

  const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const digits = (s: string) => s.replace(/[.\-\s]/g, '').toLowerCase();

  // Enrich each guest with active stay, room, and order history
  const enriched = useMemo(() => {
    return guests.map(g => {
      const guestStays = stays.filter(s => s.guestId === g.id);
      const activeStay = guestStays.find(s => s.status === 'activa');
      const room = activeStay ? rooms.find(r => r.id === activeStay.roomId) : undefined;
      const stayIds = new Set(guestStays.map(s => s.id));
      const guestOrders = orders.filter(o =>
        (o.stayId && stayIds.has(o.stayId)) ||
        (o.guestName && norm(o.guestName) === norm(g.fullName))
      );
      const totalSpent = guestOrders.filter(o => o.status !== 'cancelado').reduce((a, b) => a + b.total, 0);
      return { guest: g, activeStay, room, guestStays, guestOrders, totalSpent };
    });
  }, [guests, stays, rooms, orders]);

  const filtered = useMemo(() => {
    const nq = norm(q.trim());
    const dq = digits(q.trim());
    return enriched.filter(item => {
      if (stayFilter === 'active' && !item.activeStay) return false;
      if (stayFilter === 'inactive' && item.activeStay) return false;
      if (!nq) return true;
      const g = item.guest;
      return (
        norm(g.fullName).includes(nq) ||
        (g.dni ? digits(g.dni).includes(dq) : false) ||
        digits(g.whatsapp).includes(dq) ||
        norm(g.email || '').includes(nq)
      );
    });
  }, [enriched, q, stayFilter]);

  const activeItem = filtered.find(x => x.guest.id === selectedId) ?? filtered[0] ?? null;

  const save = (g: Guest) => {
    guardar.mutate(g, {
      onSuccess: newId => {
        setEditing(null);
        if (typeof newId === 'string') setSelectedId(newId);
      },
    });
  };

  const remove = (id: string) => {
    if (!confirm('¿Eliminar este huésped?')) return;
    eliminar.mutate(id, {
      onSuccess: () => { if (selectedId === id) setSelectedId(null); },
    });
  };

  const onKeyNav = (e: React.KeyboardEvent) => {
    if (!filtered.length) return;
    const idx = filtered.findIndex(x => x.guest.id === activeItem?.guest.id);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedId(filtered[Math.min(filtered.length - 1, idx + 1)].guest.id);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedId(filtered[Math.max(0, idx - 1)].guest.id);
    }
  };

  if (huespedes.isPending) return <Cargando />;
  if (huespedes.isError) return <AvisoError error={huespedes.error} onRetry={() => void huespedes.refetch()} />;

  const activeCount = enriched.filter(x => x.activeStay).length;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">
            {guests.length} registrados · {activeCount} hospedados ahora
          </div>
          <h1 className="font-serif text-3xl text-ink">Huéspedes</h1>
        </div>
        <Button onClick={() => setEditing({ id: '', fullName: '', dni: '', whatsapp: '', language: 'es', createdAt: new Date().toISOString() })}>
          <Plus size={16} /> Nuevo huésped
        </Button>
      </div>

      {/* Search & Filters */}
      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <Input
            className="!pl-10"
            placeholder="Buscar por DNI, nombre, apellido, WhatsApp o email…"
            value={q}
            onChange={(e: any) => setQ(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5">
          {([
            { id: 'all', label: `Todos (${enriched.length})` },
            { id: 'active', label: `Hospedados (${activeCount})` },
            { id: 'inactive', label: `Sin estadía (${enriched.length - activeCount})` },
          ] as const).map(f => (
            <button key={f.id} onClick={() => setStayFilter(f.id)}
              className={cn('rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                stayFilter === f.id ? 'bg-brand-deep text-white shadow-xs' : 'bg-paper text-ink-soft hover:bg-paper-2')}>
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <Users size={30} className="mx-auto text-muted/60 mb-2" />
          <p className="text-sm text-muted">No hay huéspedes que coincidan con la búsqueda.</p>
        </Card>
      ) : (
        /* Master-Detail: Grilla a la izquierda + Ficha del cliente a la derecha */
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_410px] gap-5 items-start">
          {/* Grilla interactiva */}
          <Card className="overflow-hidden" tabIndex={0} onKeyDown={onKeyNav}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper/70 text-[11px] uppercase tracking-wider text-muted">
                    <th className="py-3 pl-4 pr-3">Huésped</th>
                    <th className="py-3 px-3">DNI / Doc.</th>
                    <th className="py-3 px-3">Habitación</th>
                    <th className="py-3 px-3 hidden sm:table-cell">WhatsApp</th>
                    <th className="py-3 pl-3 pr-4 text-right">Consumo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map(({ guest: g, room, guestOrders, totalSpent }) => {
                    const isSel = activeItem?.guest.id === g.id;
                    const initials = g.fullName.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
                    return (
                      <tr
                        key={g.id}
                        onClick={() => setSelectedId(g.id)}
                        className={cn(
                          'cursor-pointer transition',
                          isSel ? 'bg-brand-deep/8 ring-1 ring-inset ring-brand-deep/30' : 'hover:bg-paper/50'
                        )}
                      >
                        <td className="py-3 pl-4 pr-3">
                          <div className="flex items-center gap-3">
                            <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold',
                              isSel ? 'bg-brand-deep text-white' : 'bg-paper text-brand-deep ring-1 ring-line')}>
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-ink truncate">{g.fullName}</div>
                              <div className="text-[11px] text-muted uppercase">{g.language}</div>
                            </div>
                          </div>
                        </td>
                        <td className="tnum py-3 px-3 text-xs font-medium text-ink-soft">
                          {g.dni || <span className="text-muted">—</span>}
                        </td>
                        <td className="py-3 px-3">
                          {room ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-leaf/15 px-2.5 py-0.5 text-[11px] font-bold text-brand-leaf">
                              <BedDouble size={11} /> Hab. {room.number}
                            </span>
                          ) : (
                            <span className="text-xs text-muted">Sin estadía</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-muted hidden sm:table-cell">
                          {g.whatsapp ? (
                            <a
                              href={whatsappUrl(g.whatsapp, `Hola ${g.fullName}, te escribimos desde la Hostería Atahualpa Yupanqui.`)}
                              target="_blank"
                              rel="noreferrer"
                              onClick={e => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 font-medium text-[#1F6F43] hover:underline"
                            >
                              <WhatsAppIcon size={13} /> {g.whatsapp}
                            </a>
                          ) : '—'}
                        </td>
                        <td className="tnum py-3 pl-3 pr-4 text-right">
                          <div className="text-xs font-bold text-brand-deep">{money(totalSpent)}</div>
                          <div className="text-[10.5px] text-muted">{guestOrders.length} ped.</div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-line bg-paper/40 px-4 py-2 text-[11px] text-muted flex justify-between">
              <span>Tip: podés moverte con las flechas ↑ / ↓ del teclado</span>
              <span>{filtered.length} resultados</span>
            </div>
          </Card>

          {/* Ficha del Cliente */}
          {activeItem && (
            <Card className="overflow-hidden lg:sticky lg:top-6 shadow-md">
              <div className="h-2 w-full bg-gradient-to-r from-brand-deep via-brand-terracotta to-brand-sun" />
              <div className="p-5 space-y-5">
                {/* Identidad */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-deep font-serif text-xl font-medium text-white shadow-sm">
                      {activeItem.guest.fullName.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?'}
                    </span>
                    <div className="min-w-0">
                      <div className="eyebrow !text-[10px] text-brand-terracotta">Ficha de Huésped</div>
                      <h2 className="font-serif text-2xl text-ink leading-tight truncate">{activeItem.guest.fullName}</h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="inline-flex items-center gap-1 tnum font-semibold text-ink-soft">
                          <IdCard size={13} className="text-brand-terracotta" />
                          {activeItem.guest.dni ? `DNI ${activeItem.guest.dni}` : 'Sin DNI'}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 uppercase font-semibold">
                          <Globe size={12} /> {activeItem.guest.language}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Estadía actual */}
                {activeItem.room && activeItem.activeStay ? (
                  <div className="rounded-2xl bg-brand-leaf/10 p-3.5 ring-1 ring-brand-leaf/25 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-leaf text-white">
                        <BedDouble size={17} />
                      </span>
                      <div>
                        <div className="text-xs font-bold text-brand-leaf uppercase tracking-wider">Hospedado ahora</div>
                        <div className="text-sm font-semibold text-ink">Habitación {activeItem.room.number} · {activeItem.room.type}</div>
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-muted">
                      Check-in<br />
                      <strong className="text-ink">{new Date(activeItem.activeStay.checkIn).toLocaleDateString('es-AR')}</strong>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-paper/70 px-3.5 py-2.5 text-xs text-muted ring-1 ring-line flex items-center gap-2">
                    <Calendar size={14} /> Sin estadía activa en este momento
                  </div>
                )}

                {/* Contacto */}
                <div className="space-y-2 rounded-2xl bg-paper/50 p-3.5 ring-1 ring-line text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted flex items-center gap-1.5"><Phone size={13} className="text-brand-terracotta" /> WhatsApp</span>
                    {activeItem.guest.whatsapp ? (
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{activeItem.guest.whatsapp}</span>
                        <a
                          href={whatsappUrl(activeItem.guest.whatsapp, `Hola ${activeItem.guest.fullName}, te escribimos desde la Hostería Atahualpa Yupanqui.`)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#1F6F43] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#195C37] transition"
                        >
                          <WhatsAppIcon size={12} /> Enviar
                        </a>
                      </div>
                    ) : (
                      <span className="font-semibold text-ink">—</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-line pt-2">
                    <span className="text-muted flex items-center gap-1.5"><Mail size={13} className="text-brand-terracotta" /> Email</span>
                    <span className="font-medium text-ink truncate max-w-[220px]">{activeItem.guest.email || '—'}</span>
                  </div>
                  {activeItem.guest.notes && (
                    <div className="border-t border-line pt-2 flex items-start gap-1.5 text-ink-soft">
                      <MessageSquare size={13} className="text-brand-terracotta shrink-0 mt-0.5" />
                      <span className="italic">“{activeItem.guest.notes}”</span>
                    </div>
                  )}
                </div>

                {/* Resumen de pedidos */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="eyebrow text-muted flex items-center gap-1.5"><Receipt size={13} /> Historial Room Service</span>
                    <span className="tnum text-sm font-bold text-brand-deep">{money(activeItem.totalSpent)}</span>
                  </div>
                  {activeItem.guestOrders.length === 0 ? (
                    <p className="text-xs text-muted py-2">Sin pedidos registrados.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {activeItem.guestOrders.slice(0, 5).map(o => (
                        <div key={o.id} className="flex items-center justify-between rounded-xl bg-paper/60 px-3 py-2 text-xs ring-1 ring-line/60">
                          <div className="min-w-0 pr-2">
                            <span className="font-semibold text-ink">Hab. {o.roomNumber}</span>
                            <span className="text-muted ml-1.5">· {new Date(o.createdAt).toLocaleDateString('es-AR')}</span>
                            <div className="truncate text-[11px] text-muted">{o.items.map(i => `${i.qty}× ${i.name}`).join(', ')}</div>
                          </div>
                          <span className="tnum font-bold text-brand-deep shrink-0">{money(o.total)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Acciones CRUD */}
                <div className="flex gap-2 pt-3 border-t border-line">
                  <Button variant="ghost" className="flex-1" onClick={() => setEditing(activeItem.guest)}>
                    <Pencil size={14} /> Editar ficha
                  </Button>
                  <Button variant="danger" onClick={() => remove(activeItem.guest.id)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} subtitle="Ficha de contacto" title={editing?.fullName ? editing.fullName : 'Nuevo huésped'}>
        {editing && <GuestForm guest={editing} onSave={save} onCancel={() => setEditing(null)} guardando={guardar.isPending} error={guardar.error} />}
      </Modal>
    </div>
  );
}

function GuestForm({ guest, onSave, onCancel, guardando, error }: any) {
  const [g, setG] = useState<Guest>(guest);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="eyebrow text-muted block mb-1">Nombre y Apellido</label>
          <Input placeholder="Ej: Lucía Fernández" value={g.fullName} onChange={(e: any) => setG({ ...g, fullName: e.target.value })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">DNI / Documento</label>
          <Input placeholder="34.812.904" value={g.dni ?? ''} onChange={(e: any) => setG({ ...g, dni: e.target.value })} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="eyebrow text-muted block mb-1">WhatsApp</label>
          <Input placeholder="+54 9 381..." value={g.whatsapp} onChange={(e: any) => setG({ ...g, whatsapp: e.target.value })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Idioma preferido</label>
          <Select value={g.language} onChange={(e: any) => setG({ ...g, language: e.target.value })}>
            <option value="es">Español</option><option value="en">English</option><option value="pt">Português</option>
          </Select>
        </div>
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Email</label>
        <Input placeholder="correo@ejemplo.com" value={g.email ?? ''} onChange={(e: any) => setG({ ...g, email: e.target.value })} />
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Notas</label>
        <Textarea rows={2} placeholder="Preferencias, alergias o comentarios…" value={g.notes ?? ''} onChange={(e: any) => setG({ ...g, notes: e.target.value })} />
      </div>

      {Boolean(error) && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(g)} disabled={guardando || !g.fullName.trim()}>{guardando ? 'Guardando…' : 'Guardar huésped'}</Button>
      </div>
    </div>
  );
}
