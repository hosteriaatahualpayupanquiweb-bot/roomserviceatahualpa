import { useState, useEffect } from 'react';
import { BedDouble, Plus, Users, Pencil, Trash2, LogIn, LogOut, QrCode, Check, Sparkles } from 'lucide-react';
import { repo } from '../../data/storage/repository';
import { Button, Card, Input, Select, Modal, cn } from '../../shared/ui';
import type { Room, Guest, Stay, RoomStatus } from '../../shared/types';

const STATUS_META: Record<RoomStatus, { label: string; badge: string; bar: string }> = {
  free:        { label: 'Libre',         badge: 'bg-brand-leaf/15 text-brand-leaf',  bar: 'bg-brand-leaf' },
  occupied:    { label: 'Ocupada',       badge: 'bg-brand-deep text-white',         bar: 'bg-brand-deep' },
  cleaning:    { label: 'Limpieza',      badge: 'bg-brand-sun/35 text-ink',         bar: 'bg-brand-sun' },
  maintenance: { label: 'Mantenimiento', badge: 'bg-brand-red/15 text-brand-red',   bar: 'bg-brand-red' },
  out:         { label: 'Fuera serv.',   badge: 'bg-paper-2 text-muted',            bar: 'bg-muted' },
};

export function AdminRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [filter, setFilter] = useState<'all' | RoomStatus>('all');
  const [editing, setEditing] = useState<Room | null>(null);
  const [checkinRoom, setCheckinRoom] = useState<Room | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const reload = () => { setRooms(repo.getRooms()); setGuests(repo.getGuests()); setStays(repo.getStays()); };
  useEffect(reload, []);

  const saveRoom = (r: Room) => {
    const list = rooms.map(x => x.id === r.id ? r : x);
    if (!rooms.find(x => x.id === r.id)) list.push(r);
    repo.saveRooms(list); reload(); setEditing(null);
  };

  const removeRoom = (id: string) => {
    if (!confirm('¿Eliminar esta habitación?')) return;
    repo.saveRooms(rooms.filter(r => r.id !== id)); reload();
  };

  const activeStay = (roomId: string) => stays.find(s => s.roomId === roomId && s.status === 'active');

  const doCheckin = (roomId: string, guestId: string, notes?: string) => {
    const stay: Stay = { id: 'stay_' + Date.now(), roomId, guestId, checkIn: new Date().toISOString(), status: 'active', notes };
    repo.saveStays([...stays, stay]);
    repo.saveRooms(rooms.map(r => r.id === roomId ? { ...r, status: 'occupied' } : r));
    reload(); setCheckinRoom(null);
  };

  const doCheckout = (roomId: string) => {
    const stay = activeStay(roomId);
    if (stay) {
      repo.saveStays(stays.map(s => s.id === stay.id ? { ...s, status: 'checked_out', checkOut: new Date().toISOString() } : s));
    }
    repo.saveRooms(rooms.map(r => r.id === roomId ? { ...r, status: 'cleaning' } : r));
    reload();
  };

  const markFree = (roomId: string) => {
    repo.saveRooms(rooms.map(r => r.id === roomId ? { ...r, status: 'free' } : r));
    reload();
  };

  const newGuestQuick = (name: string, whatsapp: string) => {
    const g: Guest = { id: 'g_' + Date.now(), fullName: name, whatsapp, language: 'es', createdAt: new Date().toISOString() };
    repo.saveGuests([...guests, g]); reload(); return g.id;
  };

  const copyQrLink = async (r: Room) => {
    const url = `${window.location.origin}/r/${r.number}`;
    try { await navigator.clipboard.writeText(url); } catch { /* noop */ }
    setCopiedId(r.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filtered = filter === 'all' ? rooms : rooms.filter(r => r.status === filter);

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">Alojamiento</div>
          <h1 className="font-serif text-3xl text-ink">Habitaciones</h1>
        </div>
        <Button onClick={() => setEditing({ id: 'room_' + Date.now(), number: '', type: 'doble', capacity: 2, floor: 1, active: true, status: 'free' })}>
          <Plus size={16} /> Nueva habitación
        </Button>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(['all', 'occupied', 'free', 'cleaning', 'maintenance'] as const).map(st => {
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
          const meta = STATUS_META[r.status] || STATUS_META.free;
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
                      <div className="text-xs text-muted mt-0.5 pl-5">{guest.whatsapp}</div>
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
                  {r.status === 'free' && (
                    <Button variant="secondary" className="!px-3 !py-1.5 !text-xs" onClick={() => setCheckinRoom(r)}>
                      <LogIn size={13} /> Check-in
                    </Button>
                  )}
                  {r.status === 'occupied' && (
                    <Button variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => doCheckout(r.id)}>
                      <LogOut size={13} /> Check-out
                    </Button>
                  )}
                  {r.status === 'cleaning' && (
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
        {editing && <RoomForm room={editing} onSave={saveRoom} onCancel={() => setEditing(null)} />}
      </Modal>

      <Modal open={!!checkinRoom} onClose={() => setCheckinRoom(null)} subtitle="Recepción" title={checkinRoom ? `Check-in · Hab. ${checkinRoom.number}` : 'Check-in'}>
        {checkinRoom && <CheckinForm room={checkinRoom} guests={guests} onNewGuest={newGuestQuick} onCheckin={doCheckin} onCancel={() => setCheckinRoom(null)} />}
      </Modal>
    </div>
  );
}

function RoomForm({ room, onSave, onCancel }: any) {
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
          <option value="free">Libre</option><option value="occupied">Ocupada</option>
          <option value="cleaning">Limpieza</option><option value="maintenance">Mantenimiento</option>
          <option value="out">Fuera de servicio</option>
        </Select>
      </div>

      <div>
        <label className="eyebrow text-muted block mb-1">Notas internas</label>
        <Input value={r.notes ?? ''} placeholder="Observaciones opcionales…" onChange={(e: any) => setR({ ...r, notes: e.target.value })} />
      </div>

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(r)}>Guardar habitación</Button>
      </div>
    </div>
  );
}

function CheckinForm({ room, guests, onNewGuest, onCheckin, onCancel }: any) {
  const [mode, setMode] = useState<'existing' | 'new'>(guests.length ? 'existing' : 'new');
  const [guestId, setGuestId] = useState(guests[0]?.id ?? '');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');

  const submit = () => {
    let gid = guestId;
    if (mode === 'new') {
      if (!name.trim()) return;
      gid = onNewGuest(name.trim(), whatsapp.trim());
    }
    if (!gid) return;
    onCheckin(room.id, gid, notes);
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

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={submit}>Confirmar Check-in</Button>
      </div>
    </div>
  );
}
