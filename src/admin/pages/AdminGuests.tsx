import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminInput, AdminBadge } from '../../admin/ui';
import { Modal } from '../../shared/ui';
import type { Guest, Stay } from '../../shared/types';

export function AdminGuests() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stays, setStays] = useState<Stay[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Guest | null>(null);

  const reload = async () => {
    await repo.refresh();
    setGuests(repo.getGuests()); setStays(repo.getStays());
  };
  useEffect(() => { reload(); }, []);

  const save = async (g: Guest) => {
    const list = guests.map(x => x.id === g.id ? g : x);
    if (!guests.find(x => x.id === g.id)) list.push(g);
    await repo.saveGuests(list); await reload(); setEditing(null);
  };
  const remove = async (id: string) => { await repo.deleteGuest(id); await reload(); };

  const activeStay = (guestId: string) => stays.find(s => s.guestId === guestId && s.status === 'active');
  const filtered = guests.filter(g =>
    g.fullName.toLowerCase().includes(q.toLowerCase()) ||
    (g.dni || '').includes(q) ||
    g.whatsapp.includes(q)
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">HuÃƒÂ©spedes</h1>
          <p className="text-sm text-slate-500">{guests.length} registrados</p>
        </div>
        <AdminButton onClick={() => setEditing({ id: 'g_' + Date.now(), fullName: '', dni: '', whatsapp: '', language: 'es', createdAt: new Date().toISOString() })}>+ Nuevo</AdminButton>
      </div>

      <AdminCard className="p-3">
        <AdminInput placeholder="Buscar por nombre, DNI o WhatsApp..." value={q} onChange={(e: any) => setQ(e.target.value)} />
      </AdminCard>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map(g => {
          const stay = activeStay(g.id);
          return (
            <AdminCard key={g.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-slate-900">{g.fullName}</div>
                  {g.dni && <div className="text-xs text-slate-500">DNI {g.dni}</div>}
                </div>
                {stay && <AdminBadge color="indigo">En casa</AdminBadge>}
              </div>
              <div className="text-xs text-slate-500 space-y-0.5">
                {g.whatsapp && <div>{g.whatsapp}</div>}
                {g.email && <div>{g.email}</div>}
                {stay && <div>Hab. {roomsNumber(stay.roomId)} Ã‚Â· {new Date(stay.checkIn).toLocaleDateString('es-AR')} Ã¢â€ â€™ {stay.checkOut ? new Date(stay.checkOut).toLocaleDateString('es-AR') : 'Ã¢â‚¬â€'}</div>}
              </div>
              {g.notes && <div className="text-xs italic text-slate-500">{g.notes}</div>}
              <div className="flex gap-2 pt-1">
                <AdminButton variant="ghost" onClick={() => setEditing(g)}>Editar</AdminButton>
                <AdminButton variant="danger" onClick={() => remove(g.id)}>Eliminar</AdminButton>
              </div>
            </AdminCard>
          );
        })}
        {filtered.length === 0 && <p className="text-sm text-slate-500 col-span-full">Sin huÃƒÂ©spedes que coincidan</p>}
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing ? 'HuÃƒÂ©sped' : ''}>
        {editing && <GuestForm guest={editing} onSave={save} onCancel={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function roomsNumber(roomId: string) {
  return roomId.replace('room_', '');
}

function GuestForm({ guest, onSave, onCancel }: any) {
  const [g, setG] = useState(guest);
  return (
    <div className="space-y-3">
      <AdminInput placeholder="Nombre y apellido" value={g.fullName} onChange={(e: any) => setG({ ...g, fullName: e.target.value })} />
      <AdminInput placeholder="DNI" value={g.dni ?? ''} onChange={(e: any) => setG({ ...g, dni: e.target.value })} />
      <AdminInput placeholder="WhatsApp (+54...)" value={g.whatsapp} onChange={(e: any) => setG({ ...g, whatsapp: e.target.value })} />
      <AdminInput placeholder="Email" value={g.email ?? ''} onChange={(e: any) => setG({ ...g, email: e.target.value })} />
      <select value={g.language} onChange={(e: any) => setG({ ...g, language: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
        <option value="es">EspaÃƒÂ±ol</option><option value="en">English</option><option value="pt">PortuguÃƒÂªs</option>
      </select>
      <AdminInput placeholder="Notas" value={g.notes ?? ''} onChange={(e: any) => setG({ ...g, notes: e.target.value })} />
      <div className="flex gap-2 justify-end">
        <AdminButton variant="ghost" onClick={onCancel}>Cancelar</AdminButton>
        <AdminButton onClick={() => onSave(g)}>Guardar</AdminButton>
      </div>
    </div>
  );
}