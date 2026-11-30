import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminInput, AdminTextarea } from '../../admin/ui';

export function AdminSettings() {
  const [s, setS] = useState(repo.getSettings());
  const [msg, setMsg] = useState('');
  useEffect(() => {
    (async () => {
      await repo.refresh();
      setS(repo.getSettings());
    })();
  }, []);
  const save = async () => { await repo.saveSettings(s); setMsg('Guardado'); setTimeout(() => setMsg(''), 2000); };
  const exportAll = () => {
    const blob = new Blob([repo.exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'backup-hostoria.json'; a.click();
    URL.revokeObjectURL(url);
  };
  const importAll = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = async () => { try { await repo.importAll(r.result as string); await repo.refresh(); setS(repo.getSettings()); setMsg('Importado'); } catch { setMsg('Error al importar'); } };
    r.readAsText(f);
  };
  const reset = async () => { if (confirm('Ã‚Â¿Restablecer todos los datos a valores iniciales?')) { await repo.reset(); window.location.reload(); } };

  const set = (patch: any) => setS((prev: any) => ({ ...prev, ...patch }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="font-serif text-3xl text-slate-900">ConfiguraciÃƒÂ³n</h1>
          <p className="text-sm text-slate-500">Ajustes generales del hotel y del sistema</p>
        </div>
        <div className="flex items-center gap-2">
          {msg && <span className="text-brand-leaf text-sm">{msg}</span>}
          <AdminButton onClick={save}>Guardar cambios</AdminButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AdminCard className="p-4 space-y-3">
          <h3 className="font-semibold text-slate-900">General</h3>
          <AdminInput placeholder="WhatsApp restaurante (con cÃƒÂ³digo paÃƒÂ­s)" value={s.whatsappNumber} onChange={(e: any) => set({ whatsappNumber: e.target.value })} />
          <AdminInput placeholder="DirecciÃƒÂ³n" value={s.address || ''} onChange={(e: any) => set({ address: e.target.value })} />
          <AdminInput placeholder="Email de reservas" value={s.email || ''} onChange={(e: any) => set({ email: e.target.value })} />
          <AdminInput placeholder="TelÃƒÂ©fono / WhatsApp" value={s.phone || ''} onChange={(e: any) => set({ phone: e.target.value })} />
          <AdminInput placeholder="Instagram (sin @)" value={s.instagram || ''} onChange={(e: any) => set({ instagram: e.target.value })} />
          <AdminInput placeholder="Facebook (nombre de pÃƒÂ¡gina)" value={s.facebook || ''} onChange={(e: any) => set({ facebook: e.target.value })} />
          <AdminInput placeholder="ContraseÃƒÂ±a admin" value={s.adminPassword} onChange={(e: any) => set({ adminPassword: e.target.value })} />
        </AdminCard>

        <AdminCard className="p-4 space-y-3">
          <h3 className="font-semibold text-slate-900">Horarios</h3>
          <div className="flex gap-2">
            <AdminInput type="time" value={s.roomServiceFrom} onChange={(e: any) => set({ roomServiceFrom: e.target.value })} />
            <AdminInput type="time" value={s.roomServiceTo} onChange={(e: any) => set({ roomServiceTo: e.target.value })} />
          </div>
          <AdminInput placeholder="Horario restaurante (ej: 07:00 Ã¢â‚¬â€œ 01:00)" value={s.restaurantHours || ''} onChange={(e: any) => set({ restaurantHours: e.target.value })} />
          <AdminInput placeholder="Horario Sky Bar (ej: 19:30 Ã¢â‚¬â€œ 22:30)" value={s.skyBarHours || ''} onChange={(e: any) => set({ skyBarHours: e.target.value })} />
          <AdminInput placeholder="Horario desayuno (ej: 07:00 Ã¢â‚¬â€œ 10:30)" value={s.breakfastHours || ''} onChange={(e: any) => set({ breakfastHours: e.target.value })} />
        </AdminCard>

        <AdminCard className="p-4 space-y-3">
          <h3 className="font-semibold text-slate-900">Pagos y servicio</h3>
          <AdminInput type="number" placeholder="Cargo servicio fijo (ARS)" value={s.serviceFee} onChange={(e: any) => set({ serviceFee: Number(e.target.value) })} />
          <AdminInput type="number" placeholder="Cargo servicio (%)" value={s.serviceFeePercent} onChange={(e: any) => set({ serviceFeePercent: Number(e.target.value) })} />
          <AdminInput placeholder="Propinas (ej: 0,10,15,20)" value={s.tipOptions.join(',')} onChange={(e: any) => set({ tipOptions: e.target.value.split(',').map((x: string) => Number(x.trim())).filter((n: number) => !isNaN(n)) })} />
        </AdminCard>

        <AdminCard className="p-4 space-y-3">
          <h3 className="font-semibold text-slate-900">Textos</h3>
          <AdminTextarea placeholder="Bienvenida ES" value={s.welcomeText.es} onChange={(e: any) => set({ welcomeText: { ...s.welcomeText, es: e.target.value } })} />
          <AdminTextarea placeholder="Legal ES" value={s.legalText.es} onChange={(e: any) => set({ legalText: { ...s.legalText, es: e.target.value } })} />
        </AdminCard>
      </div>

      <AdminCard className="p-4 space-y-3">
        <h3 className="font-semibold text-slate-900">Datos</h3>
        <div className="flex gap-2 flex-wrap">
          <AdminButton onClick={exportAll}>Exportar todo (JSON)</AdminButton>
          <label className="inline-flex items-center px-4 py-2.5 rounded-xl bg-amber-100 text-slate-900 text-sm font-semibold cursor-pointer">
            Importar JSON
            <input type="file" accept="application/json" onChange={importAll} className="hidden" />
          </label>
          <AdminButton variant="danger" onClick={reset}>Restablecer datos</AdminButton>
        </div>
      </AdminCard>
    </div>
  );
}