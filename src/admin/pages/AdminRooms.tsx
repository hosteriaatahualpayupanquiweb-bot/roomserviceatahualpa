import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { makeQRDataURL } from '../../lib/qr';
import { AdminButton, AdminCard, AdminInput, AdminSelect, AdminBadge } from '../../admin/ui';
import { Modal } from '../../shared/ui';
import type { Room, Guest, Stay } from '../../shared/types';

export function AdminRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [editing, setEditing] = useState<Room | null>(null);
  const [checkinRoom, setCheckinRoom] = useState<Room | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrRoom, setQrRoom] = useState<Room | null>(null);
  const [filter, setFilter] = useState<'all' | Room['status']>('all');

  const reload = async () => {
    await repo.refresh();
    setRooms(repo.getRooms()); setGuests(repo.getGuests()); setStays(repo.getStays());
  };
  useEffect(() => { reload(); }, []);

  const activeStay = (roomId: string) => stays.find(s => s.roomId === roomId && s.status === 'active');

  const saveRoom = async (r: Room) => {
    const list = rooms.map(x => x.id === r.id ? r : x);
    if (!rooms.find(x => x.id === r.id)) list.push(r);
    await repo.saveRooms(list); await reload(); setEditing(null);
  };
  const removeRoom = async (id: string) => { await repo.deleteRoom(id); await reload(); };

  const doCheckin = async (roomId: string, guestId: string, notes?: string) => {
    const stay: Stay = { id: 'stay_' + Date.now(), roomId, guestId, checkIn: new Date().toISOString(), status: 'active', notes };
    await repo.saveStays([...stays, stay]);
    const room = rooms.find(r => r.id === roomId)!;
    room.status = 'occupied';
    await repo.saveRooms(rooms.map(r => r.id === roomId ? room : r));
    await reload(); setCheckinRoom(null);
  };
  const doCheckout = async (roomId: string) => {
    const stay = activeStay(roomId);
    if (stay) {
      stay.status = 'checked_out';
      stay.checkOut = new Date().toISOString();
      await repo.saveStays(stays.map(s => s.id === stay.id ? stay : s));
    }
    const room = rooms.find(r => r.id === roomId)!;
    room.status = 'cleaning';
    await repo.saveRooms(rooms.map(r => r.id === roomId ? room : r));
    await reload();
  };

  const generateQR = async (r: Room) => {
    const url = `${window.location.origin}/r/${r.number}?t=${r.qrToken}`;
    const data = await makeQRDataURL(url);
    setQrUrl(data); setQrRoom(r);
  };
  const downloadQR = () => {
    if (!qrUrl || !qrRoom) return;
    const a = document.createElement('a'); a.href = qrUrl; a.download = `qr-habitacion-${qrRoom.number}.png`; a.click();
  };
  const newGuestQuick = async (name: string, whatsapp: string, dni: string) => {
    const g: Guest = { id: 'g_' + Date.now(), fullName: name, dni, whatsapp, language: 'es', createdAt: new Date().toISOString() };
    await repo.saveGuests([...guests, g]); await reload(); return g.id;
  };

  const filtered = filter === 'all' ? rooms : rooms.filter(r => r.status === filter);

  const statusBadge = (s: Room['status']) => {
    const map: any = { free: 'green', occupied: 'indigo', cleaning: 'amber', maintenance: 'slate', out: 'red' };
    const label: any = { free: 'Libre', occupied: 'Ocupada', cleaning: 'Limpieza', maintenance: 'Mant.', out: 'Fuera' };
    return <AdminBadge color={map[s]}>{label[s]}</AdminBadge>;
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">Habitaciones</h1>
          <p className="text-sm text-slate-500">{rooms.length} unidades Ã‚Â· {rooms.filter(r => r.status === 'occupied').length} ocupadas</p>
        </div>
        <div className="flex gap-2">
          <AdminSelect value={filter} onChange={(e: any) => setFilter(e.target.value)} className="w-40">
            <option value="all">Todos los estados</option>
            <option value="free">Libres</option>
            <option value="occupied">Ocupadas</option>
            <option value="cleaning">Limpieza</option>
            <option value="maintenance">Mantenimiento</option>
          </AdminSelect>
          <AdminButton onClick={() => setEditing({ id: 'room_' + Date.now(), number: '', type: 'doble', capacity: 2, qrToken: 'tok_' + Math.random().toString(36).slice(2,8), active: true, status: 'free' } as Room)}>+ Nueva</AdminButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map(r => {
          const stay = activeStay(r.id);
          const guest = stay ? guests.find(g => g.id === stay.guestId) : null;
          return (
            <AdminCard key={r.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-serif text-2xl text-slate-900">Hab. {r.number}</div>
                  <div className="text-xs text-slate-500">{r.type} Ã‚Â· cap. {r.capacity} Ã‚Â· piso {r.floor ?? '-'}</div>
                </div>
                {statusBadge(r.status)}
              </div>

              {guest && stay && (
                <div className="rounded-xl bg-slate-50 p-3 text-sm space-y-1">
                  <div className="font-semibold text-slate-900">{guest.fullName}</div>
                  {guest.dni && <div className="text-xs text-slate-500">DNI {guest.dni}</div>}
                  <div className="text-xs text-slate-500">
                    Ingreso: {new Date(stay.checkIn).toLocaleDateString('es-AR')}
                    {stay.checkOut && ` Ã‚Â· Salida: ${new Date(stay.checkOut).toLocaleDateString('es-AR')}`}
                  </div>
                  {guest.whatsapp && <div className="text-xs text-slate-500">{guest.whatsapp}</div>}
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {r.status === 'free' && <AdminButton variant="secondary" onClick={() => setCheckinRoom(r)}>Check-in</AdminButton>}
                {r.status === 'occupied' && <AdminButton variant="ghost" onClick={() => doCheckout(r.id)}>Check-out</AdminButton>}
                <AdminButton variant="ghost" onClick={() => generateQR(r)}>QR</AdminButton>
                <AdminButton variant="ghost" onClick={() => setEditing(r)}>Editar</AdminButton>
                <AdminButton variant="danger" onClick={() => removeRoom(r.id)}>Ã¢Å“â€¢</AdminButton>
              </div>
            </AdminCard>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? `HabitaciÃƒÂ³n ${editing.number || 'nueva'}` : ''}>
        {editing && <RoomForm room={editing} onSave={saveRoom} onCancel={() => setEditing(null)} />}
      </Modal>

      <Modal open={!!checkinRoom} onClose={() => setCheckinRoom(null)} title={`Check-in Ã‚Â· Hab. ${checkinRoom?.number}`}>
        {checkinRoom && <CheckinForm room={checkinRoom} guests={guests} onNewGuest={newGuestQuick} onCheckin={doCheckin} onCancel={() => setCheckinRoom(null)} />}
      </Modal>

      <Modal open={!!qrUrl} onClose={() => { setQrUrl(null); setQrRoom(null); }} title={`QR Ã‚Â· Hab. ${qrRoom?.number}`}>
        {qrUrl && (
          <div className="text-center space-y-3">
            <img src={qrUrl} alt="QR" className="mx-auto rounded-lg" />
            <p className="text-xs text-slate-500 break-all">{window.location.origin}/r/{qrRoom?.number}?t={qrRoom?.qrToken}</p>
            <AdminButton onClick={downloadQR}>Descargar PNG</AdminButton>
          </div>
        )}
      </Modal>
    </div>
  );
}

function RoomForm({ room, onSave, onCancel }: any) {
  const [r, setR] = useState(room);
  return (
    <div className="space-y-3">
      <div><label className="text-sm">NÃƒÂºmero</label><AdminInput value={r.number} onChange={(e: any) => setR({ ...r, number: e.target.value })} /></div>
      <div><label className="text-sm">Tipo</label>
        <AdminSelect value={r.type} onChange={(e: any) => setR({ ...r, type: e.target.value })}>
          <option value="simple">Simple</option><option value="doble">Doble</option><option value="triple">Triple</option><option value="familiar">Familiar</option><option value="suite">Suite</option>
        </AdminSelect></div>
      <div><label className="text-sm">Capacidad</label><AdminInput type="number" value={r.capacity} onChange={(e: any) => setR({ ...r, capacity: Number(e.target.value) })} /></div>
      <div><label className="text-sm">Piso</label><AdminInput type="number" value={r.floor ?? ''} onChange={(e: any) => setR({ ...r, floor: Number(e.target.value) })} /></div>
      <div><label className="text-sm">Estado</label>
        <AdminSelect value={r.status} onChange={(e: any) => setR({ ...r, status: e.target.value })}>
          <option value="free">Libre</option><option value="occupied">Ocupada</option><option value="cleaning">Limpieza</option><option value="maintenance">Mantenimiento</option><option value="out">Fuera de servicio</option>
        </AdminSelect></div>
      <div><label className="text-sm">Notas</label><AdminInput value={r.notes ?? ''} onChange={(e: any) => setR({ ...r, notes: e.target.value })} /></div>
      <div className="flex gap-2 justify-end">
        <AdminButton variant="ghost" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton onClick={() => onSave(r)}>Guardar</AdminButton>
      </div>
    </div>
  );
}

function CheckinForm({ room, guests, onNewGuest, onCheckin, onCancel }: any) {
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [guestId, setGuestId] = useState(guests[0]?.id ?? '');
  const [name, setName] = useState('');
  const [dni, setDni] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const submit = async () => {
    let gid = guestId;
    if (mode === 'new') gid = await onNewGuest(name, whatsapp, dni);
    await onCheckin(room.id, gid, notes);
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button onClick={() => setMode('existing')} className={`px-3 py-1 rounded-full text-sm ${mode === 'existing' ? 'bg-brand-deep text-white' : 'bg-slate-100'}`}>Existente</button>
        <button onClick={() => setMode('new')} className={`px-3 py-1 rounded-full text-sm ${mode === 'new' ? 'bg-brand-deep text-white' : 'bg-slate-100'}`}>Nuevo</button>
      </div>
      {mode === 'existing' ? (
        <AdminSelect value={guestId} onChange={(e: any) => setGuestId(e.target.value)}>
          {guests.map((g: any) => <option key={g.id} value={g.id}>{g.fullName} {g.dni ? `Ã‚Â· DNI ${g.dni}` : ''}</option>)}
        </AdminSelect>
      ) : (
        <>
          <AdminInput placeholder="Nombre y apellido" value={name} onChange={(e: any) => setName(e.target.value)} />
          <AdminInput placeholder="DNI" value={dni} onChange={(e: any) => setDni(e.target.value)} />
          <AdminInput placeholder="WhatsApp (+54...)" value={whatsapp} onChange={(e: any) => setWhatsapp(e.target.value)} />
        </>
      )}
      <AdminInput placeholder="Notas" value={notes} onChange={(e: any) => setNotes(e.target.value)} />
      <div className="flex gap-2 justify-end">
        <AdminButton variant="ghost" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton onClick={submit}>Check-in</AdminButton>
      </div>
    </div>
  );
}