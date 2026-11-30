import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { makeQRDataURL } from '../../lib/qr';
import { Button, Card, Input, Select, Modal } from '../../shared/ui';
import type { Room, Guest, Stay } from '../../shared/types';

export function AdminRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [editing, setEditing] = useState<Room | null>(null);
  const [checkinRoom, setCheckinRoom] = useState<Room | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrRoom, setQrRoom] = useState<Room | null>(null);

  const reload = async () => {
    await repo.refresh();
    setRooms(repo.getRooms()); setGuests(repo.getGuests()); setStays(repo.getStays());
  };
  useEffect(() => { reload(); }, []);

  const saveRoom = async (r: Room) => {
    const list = rooms.map(x => x.id === r.id ? r : x);
    if (!rooms.find(x => x.id === r.id)) list.push(r);
    await repo.saveRooms(list); await reload(); setEditing(null);
  };

  const removeRoom = async (id: string) => {
    await repo.deleteRoom(id); await reload();
  };

  const activeStay = (roomId: string) => stays.find(s => s.roomId === roomId && s.status === 'active');

  const doCheckin = async (roomId: string, guestId: string, notes?: string) => {
    const stay: Stay = { id: 'stay_' + Date.now(), roomId, guestId, checkIn: new Date().toISOString(), status: 'active', notes };
    const newStays = [...stays, stay];
    await repo.saveStays(newStays);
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
    const a = document.createElement('a');
    a.href = qrUrl; a.download = `qr-habitacion-${qrRoom.number}.png`; a.click();
  };

  const newGuestQuick = async (name: string, whatsapp: string) => {
    const g: Guest = { id: 'g_' + Date.now(), fullName: name, whatsapp, language: 'es', createdAt: new Date().toISOString() };
    await repo.saveGuests([...guests, g]); await reload(); return g.id;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="font-serif text-2xl text-brand-deep">Habitaciones</h1>
        <Button onClick={() => setEditing({ id: 'room_' + Date.now(), number: '', type: 'doble', capacity: 2, qrToken: 'tok_' + Math.random().toString(36).slice(2,8), active: true, status: 'free' } as Room)}>+ Nueva</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {rooms.map(r => {
          const stay = activeStay(r.id);
          const guest = stay ? guests.find(g => g.id === stay.guestId) : null;
          return (
            <Card key={r.id} className="p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-serif text-lg text-brand-deep">Hab. {r.number}</div>
                  <div className="text-xs text-muted">{r.type} · cap. {r.capacity} · piso {r.floor ?? '-'}</div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${r.status === 'free' ? 'bg-brand-leaf text-white' : r.status === 'occupied' ? 'bg-brand-terracotta text-white' : 'bg-muted/30 text-muted'}`}>{r.status}</span>
              </div>
              {guest && <div className="text-sm"><strong>{guest.fullName}</strong><br/><span className="text-xs text-muted">{guest.whatsapp}</span></div>}
              <div className="flex gap-2 flex-wrap">
                {r.status === 'free' && <Button variant="secondary" onClick={() => setCheckinRoom(r)}>Check-in</Button>}
                {r.status === 'occupied' && <Button variant="ghost" onClick={() => doCheckout(r.id)}>Check-out</Button>}
                <Button variant="ghost" onClick={() => generateQR(r)}>QR</Button>
                <Button variant="ghost" onClick={() => setEditing(r)}>Editar</Button>
                <Button variant="danger" onClick={() => removeRoom(r.id)}>✕</Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Habitación">
        {editing && <RoomForm room={editing} onSave={saveRoom} onCancel={() => setEditing(null)} />}
      </Modal>

      <Modal open={!!checkinRoom} onClose={() => setCheckinRoom(null)} title="Check-in">
        {checkinRoom && <CheckinForm room={checkinRoom} guests={guests} onNewGuest={newGuestQuick} onCheckin={doCheckin} onCancel={() => setCheckinRoom(null)} />}
      </Modal>

      <Modal open={!!qrUrl} onClose={() => { setQrUrl(null); setQrRoom(null); }} title={`QR Habitación ${qrRoom?.number}`}>
        {qrUrl && (
          <div className="text-center space-y-3">
            <img src={qrUrl} alt="QR" className="mx-auto" />
            <p className="text-xs text-muted">{window.location.origin}/r/{qrRoom?.number}?t={qrRoom?.qrToken}</p>
            <Button onClick={downloadQR}>Descargar PNG</Button>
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
      <div><label className="text-sm">Número</label><Input value={r.number} onChange={(e: any) => setR({ ...r, number: e.target.value })} /></div>
      <div><label className="text-sm">Tipo</label>
        <Select value={r.type} onChange={(e: any) => setR({ ...r, type: e.target.value })}>
          <option value="simple">Simple</option><option value="doble">Doble</option><option value="triple">Triple</option><option value="familiar">Familiar</option><option value="suite">Suite</option>
        </Select></div>
      <div><label className="text-sm">Capacidad</label><Input type="number" value={r.capacity} onChange={(e: any) => setR({ ...r, capacity: Number(e.target.value) })} /></div>
      <div><label className="text-sm">Piso</label><Input type="number" value={r.floor ?? ''} onChange={(e: any) => setR({ ...r, floor: Number(e.target.value) })} /></div>
      <div><label className="text-sm">Estado</label>
        <Select value={r.status} onChange={(e: any) => setR({ ...r, status: e.target.value })}>
          <option value="free">Libre</option><option value="occupied">Ocupada</option><option value="cleaning">Limpieza</option><option value="maintenance">Mantenimiento</option><option value="out">Fuera de servicio</option>
        </Select></div>
      <div><label className="text-sm">Notas</label><Input value={r.notes ?? ''} onChange={(e: any) => setR({ ...r, notes: e.target.value })} /></div>
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(r)}>Guardar</Button>
      </div>
    </div>
  );
}

function CheckinForm({ room, guests, onNewGuest, onCheckin, onCancel }: any) {
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [guestId, setGuestId] = useState(guests[0]?.id ?? '');
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');
  const submit = async () => {
    let gid = guestId;
    if (mode === 'new') gid = await onNewGuest(name, whatsapp);
    await onCheckin(room.id, gid, notes);
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button onClick={() => setMode('existing')} className={`px-3 py-1 rounded-full text-sm ${mode === 'existing' ? 'bg-brand-deep text-white' : 'bg-card'}`}>Existente</button>
        <button onClick={() => setMode('new')} className={`px-3 py-1 rounded-full text-sm ${mode === 'new' ? 'bg-brand-deep text-white' : 'bg-card'}`}>Nuevo</button>
      </div>
      {mode === 'existing' ? (
        <Select value={guestId} onChange={(e: any) => setGuestId(e.target.value)}>
          {guests.map((g: Guest) => <option key={g.id} value={g.id}>{g.fullName} · {g.whatsapp}</option>)}
        </Select>
      ) : (
        <>
          <Input placeholder="Nombre completo" value={name} onChange={(e: any) => setName(e.target.value)} />
          <Input placeholder="WhatsApp (+54...)" value={whatsapp} onChange={(e: any) => setWhatsapp(e.target.value)} />
        </>
      )}
      <Input placeholder="Notas" value={notes} onChange={(e: any) => setNotes(e.target.value)} />
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={submit}>Check-in</Button>
      </div>
    </div>
  );
}