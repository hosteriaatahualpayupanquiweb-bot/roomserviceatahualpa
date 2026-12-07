import { useState } from 'react';
import { Plus, Search, Phone, Mail, Pencil, Trash2, Users } from 'lucide-react';
import { useEliminarHuesped, useGuardarHuesped, useHuespedes } from '../../data/consultas';
import { Button, Card, Input, Select, Modal, Cargando, AvisoError } from '../../shared/ui';
import type { Guest } from '../../shared/types';

export function AdminGuests() {
  const huespedes = useHuespedes();
  const guests = huespedes.data ?? [];
  const guardar = useGuardarHuesped();
  const eliminar = useEliminarHuesped();

  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Guest | null>(null);

  const save = (g: Guest) => {
    guardar.mutate(g, { onSuccess: () => setEditing(null) });
  };

  const remove = (id: string) => {
    if (!confirm('¿Eliminar este huésped?')) return;
    eliminar.mutate(id);
  };

  const filtered = guests.filter(g =>
    g.fullName.toLowerCase().includes(q.toLowerCase()) || g.whatsapp.includes(q) || (g.email || '').toLowerCase().includes(q.toLowerCase())
  );

  if (huespedes.isPending) return <Cargando />;
  if (huespedes.isError) return <AvisoError error={huespedes.error} onRetry={() => void huespedes.refetch()} />;

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">Directorio</div>
          <h1 className="font-serif text-3xl text-ink">Huéspedes</h1>
        </div>
        <Button onClick={() => setEditing({ id: '', fullName: '', whatsapp: '', language: 'es', createdAt: new Date().toISOString() })}>
          <Plus size={16} /> Nuevo huésped
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <Input className="!pl-10 !bg-white" placeholder="Buscar por nombre, WhatsApp o email…" value={q} onChange={(e: any) => setQ(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <Users size={28} className="mx-auto text-muted/60 mb-2" />
          <p className="text-sm text-muted">No hay huéspedes que coincidan con la búsqueda.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(g => {
            const initials = g.fullName.split(' ').filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
            return (
              <Card key={g.id} className="p-4 flex flex-col justify-between gap-3 transition hover:shadow-md">
                <div className="flex items-start gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-deep text-sm font-bold text-white">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[15.5px] text-ink truncate">{g.fullName || 'Sin nombre'}</h3>
                      <span className="rounded-full bg-paper px-2 py-0.5 text-[10px] font-bold uppercase text-brand-deep ring-1 ring-line">
                        {g.language}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1 text-xs text-muted">
                      <div className="flex items-center gap-1.5"><Phone size={12} className="text-brand-terracotta" /> {g.whatsapp || '—'}</div>
                      {g.email && <div className="flex items-center gap-1.5 truncate"><Mail size={12} className="text-brand-terracotta" /> {g.email}</div>}
                    </div>
                    {g.notes && <p className="mt-2 text-xs italic text-ink-soft bg-paper/70 rounded-lg px-2.5 py-1.5">“{g.notes}”</p>}
                  </div>
                </div>

                <div className="flex justify-end gap-1.5 pt-2 border-t border-line">
                  <Button variant="ghost" className="!px-3 !py-1.5 !text-xs" onClick={() => setEditing(g)}>
                    <Pencil size={13} /> Editar
                  </Button>
                  <Button variant="danger" className="!px-2.5 !py-1.5 !text-xs" onClick={() => remove(g.id)}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} subtitle="Ficha de contacto" title={editing?.fullName ? editing.fullName : 'Nuevo huésped'}>
        {editing && <GuestForm guest={editing} onSave={save} onCancel={() => setEditing(null)} guardando={guardar.isPending} error={guardar.error} />}
      </Modal>
    </div>
  );
}

function GuestForm({ guest, onSave, onCancel, guardando, error }: any) {
  const [g, setG] = useState(guest);
  return (
    <div className="space-y-4">
      <div>
        <label className="eyebrow text-muted block mb-1">Nombre completo</label>
        <Input placeholder="Ej: Juan Pérez" value={g.fullName} onChange={(e: any) => setG({ ...g, fullName: e.target.value })} />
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
        <Input placeholder="Preferencias o alergias…" value={g.notes ?? ''} onChange={(e: any) => setG({ ...g, notes: e.target.value })} />
      </div>

      {error && <p className="text-xs font-semibold text-brand-red">{String(error)}</p>}

      <div className="flex gap-2 justify-end pt-2 border-t border-line">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={() => onSave(g)} disabled={guardando || !g.fullName.trim()}>{guardando ? 'Guardando…' : 'Guardar huésped'}</Button>
      </div>
    </div>
  );
}
