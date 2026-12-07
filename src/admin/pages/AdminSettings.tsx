import { useState } from 'react';
import { Save, Download, Upload, RotateCcw, CheckCircle2 } from 'lucide-react';
import { repo } from '../../data/storage/repository';
import { Button, Card, Input, Textarea } from '../../shared/ui';

export function AdminSettings() {
  const [s, setS] = useState(repo.getSettings());
  const [msg, setMsg] = useState('');

  const save = () => { repo.saveSettings(s); setMsg('Configuración guardada'); setTimeout(() => setMsg(''), 2500); };

  const exportAll = () => {
    const blob = new Blob([repo.exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'backup-hosteria.json'; a.click();
    URL.revokeObjectURL(url);
  };

  const importAll = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { repo.importAll(r.result as string); setS(repo.getSettings()); setMsg('Datos importados'); } catch { setMsg('Error al importar'); } };
    r.readAsText(f);
  };

  const reset = () => { if (confirm('¿Restablecer todos los datos a valores iniciales?')) { repo.reset(); window.location.reload(); } };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="eyebrow text-brand-terracotta">Sistema</div>
          <h1 className="font-serif text-3xl text-ink">Configuración</h1>
        </div>
        <div className="flex items-center gap-3">
          {msg && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-leaf/15 px-3 py-1.5 text-xs font-semibold text-brand-leaf">
              <CheckCircle2 size={14} /> {msg}
            </span>
          )}
          <Button onClick={save}><Save size={15} /> Guardar cambios</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-4">
          <h2 className="font-serif text-xl text-ink border-b border-line pb-2.5">Room Service y horarios</h2>
          <div>
            <label className="eyebrow text-muted block mb-1">WhatsApp del restaurante (con código país)</label>
            <Input value={s.whatsappNumber} onChange={(e: any) => setS({ ...s, whatsappNumber: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eyebrow text-muted block mb-1">Apertura</label>
              <Input type="time" value={s.roomServiceFrom} onChange={(e: any) => setS({ ...s, roomServiceFrom: e.target.value })} />
            </div>
            <div>
              <label className="eyebrow text-muted block mb-1">Cierre</label>
              <Input type="time" value={s.roomServiceTo} onChange={(e: any) => setS({ ...s, roomServiceTo: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eyebrow text-muted block mb-1">Cargo servicio fijo ($)</label>
              <Input type="number" value={s.serviceFee} onChange={(e: any) => setS({ ...s, serviceFee: Number(e.target.value) })} />
            </div>
            <div>
              <label className="eyebrow text-muted block mb-1">Cargo servicio (%)</label>
              <Input type="number" value={s.serviceFeePercent} onChange={(e: any) => setS({ ...s, serviceFeePercent: Number(e.target.value) })} />
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-serif text-xl text-ink border-b border-line pb-2.5">Hostería y Wi-Fi</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="eyebrow text-muted block mb-1">Red Wi-Fi</label>
              <Input value={s.wifiName || ''} onChange={(e: any) => setS({ ...s, wifiName: e.target.value })} />
            </div>
            <div>
              <label className="eyebrow text-muted block mb-1">Clave Wi-Fi</label>
              <Input value={s.wifiPassword || ''} onChange={(e: any) => setS({ ...s, wifiPassword: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="eyebrow text-muted block mb-1">Int. Rest.</label>
              <Input value={s.restaurantExt || ''} onChange={(e: any) => setS({ ...s, restaurantExt: e.target.value })} />
            </div>
            <div>
              <label className="eyebrow text-muted block mb-1">Int. Recep.</label>
              <Input value={s.receptionExt || ''} onChange={(e: any) => setS({ ...s, receptionExt: e.target.value })} />
            </div>
            <div>
              <label className="eyebrow text-muted block mb-1">Desayuno</label>
              <Input value={s.breakfastHours || ''} onChange={(e: any) => setS({ ...s, breakfastHours: e.target.value })} />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-5 space-y-4">
        <h2 className="font-serif text-xl text-ink border-b border-line pb-2.5">Textos al huésped (ES)</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="eyebrow text-muted block mb-1">Mensaje de bienvenida</label>
            <Textarea rows={2} value={s.welcomeText.es} onChange={(e: any) => setS({ ...s, welcomeText: { ...s.welcomeText, es: e.target.value } })} />
          </div>
          <div>
            <label className="eyebrow text-muted block mb-1">Nota legal / tiempo de entrega</label>
            <Textarea rows={2} value={s.legalText.es} onChange={(e: any) => setS({ ...s, legalText: { ...s.legalText, es: e.target.value } })} />
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="font-serif text-xl text-ink border-b border-line pb-2.5">Respaldo de datos</h2>
        <div className="flex gap-2.5 flex-wrap">
          <Button variant="ghost" onClick={exportAll}><Download size={15} /> Exportar todo (JSON)</Button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-sun text-ink text-sm font-semibold cursor-pointer hover:bg-brand-terracotta hover:text-white transition">
            <Upload size={15} /> Importar JSON
            <input type="file" accept="application/json" onChange={importAll} className="hidden" />
          </label>
          <Button variant="danger" onClick={reset}><RotateCcw size={15} /> Restablecer datos</Button>
        </div>
      </Card>
    </div>
  );
}
