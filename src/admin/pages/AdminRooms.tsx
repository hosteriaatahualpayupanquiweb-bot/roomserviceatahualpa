import { useMemo, useState } from 'react';
import {
  BedDouble, Plus, Users, Pencil, Trash2, LogIn, LogOut, QrCode,
  Check, Sparkles, Receipt, IdCard, Phone, Layers,
} from 'lucide-react';
import {
  useActualizarHabitacion, useCheckIn, useCheckOut, useEliminarHabitacion,
  useEstadias, useGuardarHabitacion, useHabitaciones, useHuespedes, usePedidos,
} from '../../data/consultas';
import { money } from '../../lib/utils';
import { whatsappUrl } from '../../lib/whatsapp';
import { WhatsAppIcon } from '../../guest/components';
import { AvisoError, Button, Card, Cargando, Input, Select, Modal, cn } from '../../shared/ui';
import type { Room, Guest, RoomStatus, OrderStatus } from '../../shared/types';

const STATUS_META: Record<RoomStatus, { label: string; badge: string; bar: string; tile: string }> = {
  libre:         { label: 'Libre',         badge: 'bg-brand-leaf/15 text-brand-leaf',  bar: 'bg-brand-leaf', tile: 'bg-white' },
  ocupada:       { label: 'Ocupada',       badge: 'bg-brand-deep text-white',         bar: 'bg-brand-deep', tile: 'bg-brand-deep/[.03]' },
  limpieza:      { label: 'Limpieza',      badge: 'bg-brand-sun/35 text-ink',         bar: 'bg-brand-sun',  tile: 'bg-brand-sun/[.06]' },
  mantenimiento: { label: 'Mantenimiento', badge: 'bg-brand-red/15 text-brand-red',   bar: 'bg-brand-red',  tile: 'bg-brand-red/[.04]' },
  fuera:         { label: 'Fuera serv.',   badge: 'bg-paper-2 text-muted',            bar: 'bg-muted',      tile: 'bg-paper/60 opacity-70' },
};

const ORDER_BADGE: Record<OrderStatus, { label: string; cls: string }> = {
  pendiente:   { label: 'Pendiente', cls: 'bg-brand-sun/30 text-brand-deep' },
  aceptado:    { label: 'Aceptado',  cls: 'bg-brand-terracotta/15 text-brand-terracotta' },
  preparacion: { label: 'Aceptado',  cls: 'bg-brand-terracotta/15 text-brand-terracotta' },
  camino:      { label: 'Aceptado',  cls: 'bg-brand-terracotta/15 text-brand-terracotta' },
  entregado:   { label: 'Entregado', cls: 'bg-brand-leaf/15 text-brand-leaf' },
  cancelado:   { label: 'Cancelado', cls: 'bg-brand-red/15 text-brand-red' },
};

export function AdminRooms() {
  const habitaciones = useHabitaciones();
  const huespedes = useHuespedes();
  const estadias = useEstadias();
  const pedidos = usePedidos();

  const rooms = useMemo(() => habitaciones.data ?? [], [habitaciones.data]);
  const guests = useMemo(() => huespedes.data ?? [], [huespedes.data]);
  const stays = useMemo(() => estadias.data ?? [], [estadias.data]);
  const orders = useMemo(() => pedidos.data ?? [], [pedidos.data]);

  const guardarRoom = useGuardarHabitacion();
  const actualizarRoom = useActualizarHabitacion();
  const eliminarRoom = useEliminarHabitacion();
  const mutCheckIn = useCheckIn();
  const mutCheckOut = useCheckOut();

  const [filter, setFilter] = useState<'all' | RoomStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Room | null>(null);
  const [checkinRoom, setCheckinRoom] = useState<Room | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const saveRoom = (r: Room) => {
    guardarRoom.mutate(r, { onSuccess: () => setEditing(null) });
  };

  const removeRoom = (id: string) => {
    if (!confirm('¿Eliminar esta habitación?')) return;
    eliminarRoom.mutate(id, {
      onSuccess: () => { if (selectedId === id) setSelectedId(null); },
    });
  };

  const activeStay = (roomId: string) => stays.find(s => s.roomId === roomId && s.status === 'activa');

  const doCheckin = (args: { habitacionId: string; huespedId?: string; nombre?: string; whatsapp?: string; notas?: string }) => {
    mutCheckIn.mutate(args, { onSuccess: () => setCheckinRoom(null) });
  };

  const doCheckout = (roomId: string) => {
    mutCheckOut.mutate(roomId);
  };

  const changeStatus = (roomId: string, status: RoomStatus) => {
    actualizarRoom.mutate({ id: roomId, cambio: { status } });
  };

  const copyQrLink = async (r: Room) => {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
    const url = `${window.location.origin}${base}/r/${r.number}`;
    try { await navigator.clipboard.writeText(url); } catch { /* noop */ }
    setCopiedId(r.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filtered = filter === 'all' ? rooms : rooms.filter(r => r.status === filter);
  const selectedRoom = filtered.find(r => r.id === selectedId) ?? filtered[0] ?? null;

  const selectedStay = selectedRoom ? activeStay(selectedRoom.id) : undefined;
  const selectedGuest = selectedStay ? guests.find(g => g.id === selectedStay.guestId) : undefined;
  const selectedOrders = useMemo(() => {
    if (!selectedRoom) return [];
    return orders.filter(o =>
      selectedStay
        ? (o.stayId === selectedStay.id || o.roomId === selectedRoom.id)
        : o.roomId === selectedRoom.id
    );
  }, [orders, selectedRoom, selectedStay]);

  const selectedSpent = selectedOrders.filter(o => o.status !== 'cancelado').reduce((a, b) => a + b.total, 0);

  const cargando = habitaciones.isPending || huespedes.isPending || estadias.isPending;
  const conError = habitaciones.isError || huespedes.isError || estadias.isError;

  if (cargando) return <Cargando />;
  if (conError) return <AvisoError error={habitaciones.error ?? huespedes.error ?? estadias.error}
    onRetry={() => { void habitaciones.refetch(); void huespedes.refetch(); void estadias.refetch(); }} />;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">
            {rooms.filter(r => r.status === 'ocupada').length} ocupadas · {rooms.filter(r => r.status === 'libre').length} libres · {rooms.length} totales
          </div>
          <h1 className="font-serif text-3xl text-ink">Habitaciones</h1>
        </div>
        <Button onClick={() => setEditing({ id: '', number: '', type: 'doble', capacity: 2, floor: 1, active: true, status: 'libre' })}>
          <Plus size={16} /> Nueva habitación
        </Button>
      </div>

      {/* Filter Pills */}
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

      {/* Master-Detail: Compact Room Rack + Right Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_420px] gap-5 items-start">
        {/* Left: Compact Room Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5">
          {filtered.map(r => {
            const stay = activeStay(r.id);
            const guest = stay ? guests.find(g => g.id === stay.guestId) : null;
            const meta = STATUS_META[r.status] || STATUS_META.libre;
            const isSel = selectedRoom?.id === r.id;
            const roomOrdersCount = orders.filter(o => o.roomId === r.id && o.status !== 'cancelado').length;

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={cn(
                  'text-left rounded-2xl overflow-hidden ring-1 transition flex flex-col justify-between min-h-[104px]',
                  meta.tile,
                  isSel
                    ? 'ring-2 ring-brand-deep shadow-md scale-[1.01]'
                    : 'ring-line hover:ring-brand-deep/40 hover:shadow-sm'
                )}
              >
                <div className={cn('h-1.5 w-full', meta.bar)} />
                <div className="p-3 flex-1 flex flex-col justify-between w-full">
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-serif text-xl font-medium text-ink leading-none">
                      {r.number}
                    </span>
                    <span className={cn('rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none', meta.badge)}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-2.5">
                    {guest ? (
                      <div className="truncate text-xs font-semibold text-brand-deep">
                        {guest.fullName}
                      </div>
                    ) : (
                      <div className="truncate text-[11px] text-muted capitalize">
                        {r.type} · {r.capacity}p
                      </div>
                    )}
                    <div className="mt-1 flex items-center justify-between text-[10px] text-muted">
                      <span>Piso {r.floor ?? '—'}</span>
                      {roomOrdersCount > 0 && (
                        <span className="tnum rounded bg-brand-sun/35 px-1.5 py-0.5 font-bold text-brand-deep">
                          {roomOrdersCount} ped.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Detail Panel (Room Info + Guest Link + Orders) */}
        {selectedRoom && (() => {
          const meta = STATUS_META[selectedRoom.status] || STATUS_META.libre;
          return (
            <Card className="overflow-hidden lg:sticky lg:top-6 shadow-md">
              <div className={cn('h-2 w-full', meta.bar)} />
              <div className="p-5 space-y-5">
                {/* 1. Información central de la habitación */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-deep text-white shadow-xs">
                      <BedDouble size={22} />
                    </span>
                    <div>
                      <div className="eyebrow !text-[10px] text-brand-terracotta">Información de habitación</div>
                      <h2 className="font-serif text-2xl text-ink leading-tight">Habitación {selectedRoom.number}</h2>
                      <div className="mt-0.5 text-xs text-muted capitalize flex items-center gap-2">
                        <span className="inline-flex items-center gap-1"><Layers size={11} /> {selectedRoom.type}</span>
                        <span>·</span>
                        <span>{selectedRoom.capacity} personas</span>
                        <span>·</span>
                        <span>Piso {selectedRoom.floor ?? '—'}</span>
                      </div>
                    </div>
                  </div>
                  <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', meta.badge)}>
                    {meta.label}
                  </span>
                </div>

                {/* Cambio rápido de estado y notas */}
                <div className="rounded-2xl bg-paper/55 p-3.5 ring-1 ring-line space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="eyebrow text-muted">Estado</span>
                    <select
                      value={selectedRoom.status}
                      onChange={e => changeStatus(selectedRoom.id, e.target.value as RoomStatus)}
                      className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-ink ring-1 ring-line focus:outline-none focus:ring-brand-deep/40"
                    >
                      <option value="libre">Libre</option>
                      <option value="ocupada">Ocupada</option>
                      <option value="limpieza">Limpieza</option>
                      <option value="mantenimiento">Mantenimiento</option>
                      <option value="fuera">Fuera de servicio</option>
                    </select>
                  </div>
                  {selectedRoom.notes && (
                    <div className="border-t border-line pt-2 text-xs italic text-ink-soft">
                      “{selectedRoom.notes}”
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-line pt-2.5">
                    <button onClick={() => copyQrLink(selectedRoom)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-deep hover:underline">
                      {copiedId === selectedRoom.id ? <><Check size={13} className="text-brand-leaf" /> Link QR copiado</> : <><QrCode size={13} /> Copiar link QR (/r/{selectedRoom.number})</>}
                    </button>
                    <div className="flex items-center gap-1">
                      <button onClick={() => setEditing(selectedRoom)} title="Editar habitación"
                        className="grid h-7 w-7 place-items-center rounded-lg bg-white text-ink ring-1 ring-line hover:bg-paper transition">
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => removeRoom(selectedRoom.id)} title="Eliminar habitación"
                        className="grid h-7 w-7 place-items-center rounded-lg bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white transition">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Vinculación con el Huésped */}
                <div className="space-y-2">
                  <div className="eyebrow text-muted flex items-center gap-1.5">
                    <Users size={13} className="text-brand-terracotta" /> Vinculación con el huésped
                  </div>

                  {selectedGuest && selectedStay ? (
                    <div className="rounded-2xl bg-brand-deep/[.05] p-4 ring-1 ring-brand-deep/20 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-serif text-lg text-ink truncate">{selectedGuest.fullName}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                            {selectedGuest.dni && (
                              <span className="inline-flex items-center gap-1 tnum font-medium text-ink-soft">
                                <IdCard size={12} className="text-brand-terracotta" /> DNI {selectedGuest.dni}
                              </span>
                            )}
                            <span className="uppercase font-semibold">· {selectedGuest.language}</span>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted text-right">
                          Check-in<br />
                          <strong className="text-ink">{new Date(selectedStay.checkIn).toLocaleDateString('es-AR')}</strong>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs border-t border-brand-deep/10 pt-2.5">
                        <span className="inline-flex items-center gap-1.5 text-ink-soft">
                          <Phone size={12} className="text-brand-terracotta" /> {selectedGuest.whatsapp || 'Sin WhatsApp'}
                        </span>
                        {selectedGuest.whatsapp && (
                          <a
                            href={whatsappUrl(selectedGuest.whatsapp, `Hola ${selectedGuest.fullName}, te escribimos desde la Hostería Atahualpa Yupanqui (Habitación ${selectedRoom.number}).`)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#1F6F43] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#195C37] transition"
                          >
                            <WhatsAppIcon size={11} /> WhatsApp
                          </a>
                        )}
                      </div>

                      {selectedStay.notes && (
                        <div className="text-xs italic text-ink-soft">“{selectedStay.notes}”</div>
                      )}

                      <Button variant="ghost" className="w-full !bg-white" onClick={() => doCheckout(selectedRoom.id)} disabled={mutCheckOut.isPending}>
                        <LogOut size={14} /> Hacer Check-out (liberar)
                      </Button>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-line p-4 text-center space-y-2.5">
                      <p className="text-xs text-muted">No hay ningún huésped vinculado actualmente.</p>
                      <div className="flex gap-2 justify-center">
                        <Button variant="secondary" className="!text-xs" onClick={() => setCheckinRoom(selectedRoom)}>
                          <LogIn size={14} /> Check-in / Vincular huésped
                        </Button>
                        {selectedRoom.status === 'limpieza' && (
                          <Button variant="ghost" className="!text-xs text-brand-leaf" onClick={() => changeStatus(selectedRoom.id, 'libre')}>
                            <Sparkles size={14} /> Marcar libre
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Pedidos de la habitación */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="eyebrow text-muted flex items-center gap-1.5">
                      <Receipt size={13} className="text-brand-terracotta" /> Pedidos ({selectedOrders.length})
                    </span>
                    <span className="tnum text-sm font-bold text-brand-deep">{money(selectedSpent)}</span>
                  </div>

                  {selectedOrders.length === 0 ? (
                    <p className="text-xs text-muted py-2">Esta habitación aún no registra pedidos.</p>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {selectedOrders.map(o => {
                        const ob = ORDER_BADGE[o.status] ?? ORDER_BADGE.pendiente;
                        return (
                          <div key={o.id} className="rounded-xl bg-paper/60 p-3 ring-1 ring-line/70 text-xs space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="tnum font-semibold text-ink">
                                {new Date(o.createdAt).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', ob.cls)}>{ob.label}</span>
                                <span className="tnum font-bold text-brand-deep">{money(o.total)}</span>
                              </div>
                            </div>
                            <div className="text-muted">
                              {o.items.map(it => `${it.qty}× ${it.name}`).join(', ')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          );
        })()}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} subtitle="Configuración" title={editing?.number ? `Habitación ${editing.number}` : 'Nueva habitación'}>
        {editing && <RoomForm room={editing} onSave={saveRoom} onCancel={() => setEditing(null)} guardando={guardarRoom.isPending} error={guardarRoom.error} />}
      </Modal>

      <Modal open={!!checkinRoom} onClose={() => setCheckinRoom(null)} subtitle="Recepción" title={checkinRoom ? `Check-in · Hab. ${checkinRoom.number}` : 'Check-in'}>
        {checkinRoom && <CheckinForm room={checkinRoom} guests={guests} onCheckin={doCheckin} onCancel={() => setCheckinRoom(null)} guardando={mutCheckIn.isPending} error={mutCheckIn.error} />}
      </Modal>
    </div>
  );
}

function RoomForm({ room, onSave, onCancel, guardando, error }: any) {
  const [r, setR] = useState<Room>(room);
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

      {Boolean(error) && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(r)} disabled={guardando || !r.number.trim()}>{guardando ? 'Guardando…' : 'Guardar habitación'}</Button>
      </div>
    </div>
  );
}

function CheckinForm({ room, guests, onCheckin, onCancel, guardando, error }: any) {
  const [mode, setMode] = useState<'existing' | 'new'>(guests.length ? 'existing' : 'new');
  const [guestId, setGuestId] = useState(guests[0]?.id ?? '');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');

  const submit = () => {
    if (mode === 'new') {
      if (!name.trim()) return;
      onCheckin({ habitacionId: room.id, nombre: name.trim(), whatsapp: whatsapp.trim(), notas: notes.trim() || undefined });
    } else {
      if (!guestId) return;
      onCheckin({ habitacionId: room.id, huespedId: guestId, notas: notes.trim() || undefined });
    }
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
              {guests.map((g: Guest) => <option key={g.id} value={g.id}>{g.fullName}{g.dni ? ` · DNI ${g.dni}` : ''} · {g.whatsapp}</option>)}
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

      {Boolean(error) && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={submit} disabled={guardando}>{guardando ? 'Registrando…' : 'Confirmar Check-in'}</Button>
      </div>
    </div>
  );
}
