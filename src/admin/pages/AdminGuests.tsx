import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { Button, Card, Input, Modal } from '../../shared/ui';
import type { Guest } from '../../shared/types';

export function AdminGuests() {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Guest | null>(null);
  const reload = async () => {
    await repo.refresh();
    setGuests(repo.getGuests());
  };
  useEffect(() => { reload(); }, []);
  const save = async (g: Guest) => {
    const list = guests.map(x => x.id === g.id ? g : x);
    if (!guests.find(x => x.id === g.id)) list.push(g);
    await repo.saveGuests(list); await reload(); setEditing(null);
  };
  const remove = async (id: string) => { await repo.deleteGuest(id); await reload(); };
  const filtered = guests.filter(g => g.fullName.toLowerCase().includes(q.toLowerCase()) || g.whatsapp.includes(q));
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="font-serif text-2xl text-brand-deep">Huéspedes</h1>
        <Button onClick={() => setEditing({ id: 'g_' + Date.now(), fullName: '', whatsapp: '', language: 'es', createdAt: new Date().toISOString() })}>+ Nuevo</Button>
      </div>
      <Input placeholder="Buscar..." value={q} onChange={(e: any) => setQ(e.target.value)} />
      <div className="space-y-2">
        {filtered.map(g => (
          <Card key={g.id} className="p-3 flex justify-between items-center">
            <div>
              <div className="font-semibold text-brand-deep">{g.fullName}</div>
              <div className="text-xs text-muted">{g.whatsapp} · {g.language} {g.email ? `· ${g.email}` : ''}</div>
              {g.notes && <div className="text-xs italic text-muted">{g.notes}</div>}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setEditing(g)}>Editar</Button>
              <Button variant="danger" onClick={() => remove(g.id)}>✕</Button>
            </div>
          </Card>
        ))}
      </div>
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Huésped">
        {editing && <GuestForm guest={editing} onSave={save} onCancel={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function GuestForm({ guest, onSave, onCancel }: any) {
  const [g, setG] = useState(guest);
  return (
    <div className="space-y-3">
      <Input placeholder="Nombre completo" value={g.fullName} onChange={(e: any) => setG({ ...g, fullName: e.target.value })} />
      <Input placeholder="WhatsApp (+54...)" value={g.whatsapp} onChange={(e: any) => setG({ ...g, whatsapp: e.target.value })} />
      <Input placeholder="Email" value={g.email ?? ''} onChange={(e: any) => setG({ ...g, email: e.target.value })} />
      <select value={g.language} onChange={(e: any) => setG({ ...g, language: e.target.value })} className="w-full rounded-xl border border-brand-deep/20 px-3 py-2.5 text-sm">
        <option value="es">Español</option><option value="en">English</option><option value="pt">Português</option>
      </select>
      <Input placeholder="Notas" value={g.notes ?? ''} onChange={(e: any) => setG({ ...g, notes: e.target.value })} />
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(g)}>Guardar</Button>
      </div>
    </div>
  );
}