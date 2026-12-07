import { useState } from 'react';
import { BedDouble, Plus, Users, Pencil, Trash2, LogIn, LogOut, QrCode, Check, Sparkles } from 'lucide-react';
import {
  useActualizarHabitacion, useCheckIn, useCheckOut, useEliminarHabitacion,
  useEstadias, useGuardarHabitacion, useHabitaciones, useHuespedes,
} from '../../data/consultas';
import { AvisoError, Button, Card, Cargando, Input, Select, Modal, cn } from '../../shared/ui';
import { whatsappUrl } from '../../lib/whatsapp';
import { WhatsAppIcon } from '../../guest/components';
import type { Room, Guest, RoomStatus } from '../../shared/types';

const STATUS_META: Record<RoomStatus, { label: string; badge: string; bar: string }> = {
  libre:         { label: 'Libre',         badge: 'bg-brand-leaf/15 text-brand-leaf',  bar: 'bg-brand-leaf' },
  ocupada:       { label: 'Ocupada',       badge: 'bg-brand-deep text-white',         bar: 'bg-brand-deep' },
  limpieza:      { label: 'Limpieza',      badge: 'bg-brand-sun/35 text-ink',         bar: 'bg-brand-sun' },
  mantenimiento: { label: 'Mantenimiento', badge: 'bg-brand-red/15 text-brand-red',   bar: 'bg-brand-red' },
  fuera:         { label: 'Fuera serv.',   badge: 'bg-paper-2 text-muted',            bar: 'bg-muted' },
};

export function AdminRooms() {
  const habitaciones = useHabitaciones();
  const huespedes = useHuespedes();
  const estadias = useEstadias();
  const rooms = habitaciones.data ?? [];
  const guests = huespedes.data ?? [];
  const stays = estadias.data ?? [];

  const guardarRoom = useGuardarHabitacion();
  const actualizarRoom = useActualizarHabitacion();
  const eliminarRoom = useEliminarHabitacion();
  const mutCheckIn = useCheckIn();
  const mutCheckOut = useCheckOut();

  const [filter, setFilter] = useState<'all' | RoomStatus>('all');
  const [editing, setEditing] = useState<Room | null>(null);
  const [checkinRoom, setCheckinRoom] = useState<Room | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const saveRoom = (r: Room) => {
    guardarRoom.mutate(r, { onSuccess: () => setEditing(null) });
  };

  const removeRoom = (id: string) => {
    if (!confirm('¿Eliminar esta habitación?')) return;
    eliminarRoom.mutate(id);
  };

  const activeStay = (roomId: string) => stays.find(s => s.roomId === roomId && s.status === 'activa');

  const doCheckin = (args: { habitacionId: string; huespedId?: string; nombre?: string; whatsapp?: string; notas?: string }) => {
    mutCheckIn.mutate(args, { onSuccess: () => setCheckinRoom(null) });
  };

  const doCheckout = (roomId: string) => {
    mutCheckOut.mutate(roomId);
  };

  const markFree = (roomId: string) => {
    actualizarRoom.mutate({ id: roomId, cambio: { status: 'libre' } });
  };

  const copyQrLink = async (r: Room) => {
    const url = `${window.location.origin}/r/${r.number}`;
    try { await navigator.clipboard.writeText(url); } catch { /* noop */ }
    setCopiedId(r.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filtered = filter === 'all' ? rooms : rooms.filter(r => r.status === filter);

  const cargando = habitaciones.isPending || huespedes.isPending || estadias.isPending;
  const conError = habitaciones.isError || huespedes.isError || estadias.isError;

  if (cargando) return <Cargando />;
  if (conError) return <AvisoError error={habitaciones.error ?? huespedes.error ?? estadias.error}
    onRetry={() => { void habitaciones.refetch(); void huespedes.refetch(); void estadias.refetch(); }} />;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">Alojamiento</div>
          <h1 className="font-serif text-3xl text-ink">Habitaciones</h1>
        </div>
        <Button onClick={() => setEditing({ id: '', number: '', type: 'doble', capacity: 2, floor: 1, active: true, status: 'libre' })}>
          <Plus size={16} /> Nueva habitación
        </Button>
      </div>

      {/* Píldoras de filtro */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(['all', 'ocupada', 'libre', 'limpieza', 'mantenimiento'] as const).map(st => {
          const count = st === 'all' ? rooms.length : rooms.filter(r => r.status === st).length;
          const label = st === 'all' ? 'Todas' : STATUS_META[st].label;
          return (
            <button key={st} onClick={() => setFilter(st)}
              className={cn('shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                filter === st ? 'bg-brand-deep text-white shadow-xs' : 'bg-white text-ink-soft ring-1 ring-line hover:bg-paper')}>
              {label} <span className="tnum opacity-75 ml-1">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(r => {
          const stay = activeStay(r.id);
          const guest = stay ? guests.find(g => g.id === stay.guestId) : null;
          const meta = STATUS_META[r.status] || STATUS_META.libre;
          return (
            <Card key={r.id} className="overflow-hidden flex flex-col justify-between transition hover:shadow-md">
              <div>
                <div className={cn('h-1.5 w-full', meta.bar)} />
                <div className="p-4 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-paper text-brand-deep ring-1 ring-line">
                        <BedDouble size={20} />
                      </span>
                      <div>
                        <div className="font-serif text-xl text-ink leading-tight">Habitación {r.number}</div>
                        <div className="text-xs text-muted capitalize mt-0.5">{r.type} · {r.capacity} pers. · Piso {r.floor ?? '—'}</div>
                      </div>
                    </div>
                    <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-semibold', meta.badge)}>
                      {meta.label}
                    </span>
                  </div>

                  {guest ? (
                    <div className="rounded-xl bg-paper/70 px-3.5 py-2.5 ring-1 ring-line">
                      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <Users size={14} className="text-brand-deep shrink-0" />
                        <span className="truncate">{guest.fullName}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1 pl-5">
                        <span className="text-xs text-muted">{guest.whatsapp || 'Sin WhatsApp'}</span>
                        {guest.whatsapp && (
                          <a
                            href={whatsappUrl(guest.whatsapp, `Hola ${guest.fullName}, te escribimos desde la Hostería Atahualpa Yupanqui (Habitación ${r.number}).`)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#1F6F43] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#195C37] transition"
                          >
                            <WhatsAppIcon size={11} /> WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-line px-3.5 py-2.5 text-xs text-muted">
                      Sin huésped asignado
                    </div>
                  )}

                  {r.notes && <p className="text-xs italic text-muted">“{r.notes}”</p>}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-line bg-paper/40 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  {r.status === 'libre' && (
                    <Button variant="secondary" className="!px-3 !py-1.5 !text-xs" onClick={() => setCheckinRoom(r)}>
                      <LogIn size={13} /> Check-in
                    </Button>
                  )}
                  {r.status === 'ocupada' && (
                    <Button variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => doCheckout(r.id)}>
                      <LogOut size={13} /> Check-out
                    </Button>
                  )}
                  {r.status === 'limpieza' && (
                    <Button variant="ghost" className="!px-3 !py-1.5 !text-xs text-brand-leaf" onClick={() => markFree(r.id)}>
                      <Sparkles size={13} /> Lista
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button onClick={() => copyQrLink(r)} title="Copiar link QR"
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white hover:text-brand-deep transition">
                    {copiedId === r.id ? <Check size={15} className="text-brand-leaf" /> : <QrCode size={15} />}
                  </button>
                  <button onClick={() => setEditing(r)} title="Editar"
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white hover:text-ink transition">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => removeRoom(r.id)} title="Eliminar"
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-brand-red/10 hover:text-brand-red transition">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} subtitle="Configuración" title={editing?.number ? `Habitación ${editing.number}` : 'Nueva habitación'}>
        {editing && <RoomForm room={editing} onSave={saveRoom} onCancel={() => setEditing(null)} guardando={guardarRoom.isPending} />}
      </Modal>

      <Modal open={!!checkinRoom} onClose={() => setCheckinRoom(null)} subtitle="Recepción" title={checkinRoom ? `Check-in · Hab. ${checkinRoom.number}` : 'Check-in'}>
        {checkinRoom && <CheckinForm room={checkinRoom} guests={guests} onCheckin={doCheckin} onCancel={() => setCheckinRoom(null)} enviando={mutCheckIn.isPending} error={mutCheckIn.error} />}
      </Modal>
    </div>
  );
}

function RoomForm({ room, onSave, onCancel, guardando }: any) {
  const [r, setR] = useState(room);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="eyebrow text-muted block mb-1">Número</label>
          <Input value={r.number} placeholder="Ej: 16" onChange={(e: any) => setR({ ...r, number: e.target.value })} />
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Piso</label>
          <Input type="number" value={r.floor ?? ''} onChange={(e: any) => setR({ ...r, floor: Number(e.target.value) })} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="eyebrow text-muted block mb-1">Tipo</label>
          <Select value={r.type} onChange={(e: any) => setR({ ...r, type: e.target.value })}>
            <option value="simple">Simple</option><option value="doble">Doble</option>
            <option value="triple">Triple</option><option value="familiar">Familiar</option>
            <option value="suite">Suite</option>
          </Select>
        </div>
        <div>
          <label className="eyebrow text-muted block mb-1">Capacidad</label>
          <Input type="number" value={r.capacity} onChange={(e: any) => setR({ ...r, capacity: Number(e.target.value) })} />
        </div>
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Estado</label>
        <Select value={r.status} onChange={(e: any) => setR({ ...r, status: e.target.value })}>
          <option value="libre">Libre</option><option value="ocupada">Ocupada</option>
          <option value="limpieza">Limpieza</option><option value="mantenimiento">Mantenimiento</option>
          <option value="fuera">Fuera de servicio</option>
        </Select>
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Notas internas</label>
        <Input value={r.notes ?? ''} placeholder="Observaciones opcionales…" onChange={(e: any) => setR({ ...r, notes: e.target.value })} />
      </div>

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(r)} disabled={guardando || !r.number.trim()}>Guardar habitación</Button>
      </div>
    </div>
  );
}

function CheckinForm({ room, guests, onCheckin, onCancel, enviando, error }: any) {
  const [mode, setMode] = useState<'existing' | 'new'>(guests.length ? 'existing' : 'new');
  const [guestId, setGuestId] = useState(guests[0]?.id ?? '');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');

  const submit = () => {
    if (mode === 'new') {
      if (!name.trim()) return;
      onCheckin({ habitacionId: room.id, nombre: name.trim(), whatsapp: whatsapp.trim(), notas: notes });
      return;
    }
    if (!guestId) return;
    onCheckin({ habitacionId: room.id, huespedId: guestId, notas: notes });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-paper p-1 ring-1 ring-line">
        <button type="button" onClick={() => setMode('existing')}
          className={cn('py-2 rounded-lg text-xs font-semibold transition', mode === 'existing' ? 'bg-brand-deep text-white shadow-xs' : 'text-muted hover:text-ink')}>
          Huésped existente
        </button>
        <button type="button" onClick={() => setMode('new')}
          className={cn('py-2 rounded-lg text-xs font-semibold transition', mode === 'new' ? 'bg-brand-deep text-white shadow-xs' : 'text-muted hover:text-ink')}>
          Nuevo huésped
        </button>
      </div>

      {mode === 'existing' ? (
        <div>
          <label className="eyebrow text-muted block mb-1">Seleccionar huésped</label>
          {guests.length === 0 ? (
            <p className="text-xs text-muted py-2">No hay huéspedes cargados. Cambiá a "Nuevo huésped".</p>
          ) : (
            <Select value={guestId} onChange={(e: any) => setGuestId(e.target.value)}>
              {guests.map((g: Guest) => <option key={g.id} value={g.id}>{g.fullName} · {g.whatsapp}</option>)}
            </Select>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="eyebrow text-muted block mb-1">Nombre completo</label>
            <Input placeholder="Ej: Lucía Fernández" value={name} onChange={(e: any) => setName(e.target.value)} />
          </div>
          <div>
            <label className="eyebrow text-muted block mb-1">WhatsApp</label>
            <Input placeholder="+54 9 381 ..." value={whatsapp} onChange={(e: any) => setWhatsapp(e.target.value)} />
          </div>
        </div>
      )}

      <div>
        <label className="eyebrow text-muted block mb-1">Notas de estadía</label>
        <Input placeholder="Ej: Check-out tardío, alergias…" value={notes} onChange={(e: any) => setNotes(e.target.value)} />
      </div>

      {error && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={submit} disabled={enviando}>{enviando ? 'Registrando…' : 'Confirmar Check-in'}</Button>
      </div>
    </div>
  );
}
