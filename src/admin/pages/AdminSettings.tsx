import { useState, useEffect } from 'react';
import { repo } from '../../data/storage/repository';
import { Button, Card, Input, Textarea } from '../../shared/ui';

export function AdminSettings() {
  const [s, setS] = useState(repo.getSettings());
  const [msg, setMsg] = useState('');
  useEffect(() => {}, []);
  const save = () => { repo.saveSettings(s); setMsg('Guardado'); setTimeout(() => setMsg(''), 2000); };
  const exportAll = () => {
    const blob = new Blob([repo.exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'backup-hostoria.json'; a.click();
    URL.revokeObjectURL(url);
  };
  const importAll = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { repo.importAll(r.result as string); setS(repo.getSettings()); setMsg('Importado'); } catch { setMsg('Error al importar'); } };
    r.readAsText(f);
  };
  const reset = () => { if (confirm('¿Restablecer todos los datos a valores iniciales?')) { repo.reset(); window.location.reload(); } };

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl text-brand-deep">Configuración</h1>
      <Card className="p-4 space-y-3">
        <h3 className="font-semibold text-brand-deep">General</h3>
        <Input placeholder="WhatsApp restaurante (con código país)" value={s.whatsappNumber} onChange={(e: any) => setS({ ...s, whatsappNumber: e.target.value })} />
        <div className="flex gap-2">
          <Input type="time" value={s.roomServiceFrom} onChange={(e: any) => setS({ ...s, roomServiceFrom: e.target.value })} />
          <Input type="time" value={s.roomServiceTo} onChange={(e: any) => setS({ ...s, roomServiceTo: e.target.value })} />
        </div>
        <Input type="number" placeholder="Cargo servicio fijo (ARS)" value={s.serviceFee} onChange={(e: any) => setS({ ...s, serviceFee: Number(e.target.value) })} />
        <Input type="number" placeholder="Cargo servicio (%)" value={s.serviceFeePercent} onChange={(e: any) => setS({ ...s, serviceFeePercent: Number(e.target.value) })} />
        <Input placeholder="Propinas (ej: 0,10,15,20)" value={s.tipOptions.join(',')} onChange={(e: any) => setS({ ...s, tipOptions: e.target.value.split(',').map((x: string) => Number(x.trim())).filter((n: number) => !isNaN(n)) })} />
        <Input placeholder="Contraseña admin" value={s.adminPassword} onChange={(e: any) => setS({ ...s, adminPassword: e.target.value })} />
        <Textarea placeholder="Bienvenida ES" value={s.welcomeText.es} onChange={(e: any) => setS({ ...s, welcomeText: { ...s.welcomeText, es: e.target.value } })} />
        <Textarea placeholder="Legal ES" value={s.legalText.es} onChange={(e: any) => setS({ ...s, legalText: { ...s.legalText, es: e.target.value } })} />
        <Button onClick={save}>Guardar</Button>
        {msg && <span className="text-brand-leaf text-sm">{msg}</span>}
      </Card>
      <Card className="p-4 space-y-3">
        <h3 className="font-semibold text-brand-deep">Datos</h3>
        <div className="flex gap-2 flex-wrap">
          <Button onClick={exportAll}>Exportar todo (JSON)</Button>
          <label className="inline-flex items-center px-4 py-2.5 rounded-xl bg-brand-sun text-brand-deep text-sm font-semibold cursor-pointer">
            Importar JSON
            <input type="file" accept="application/json" onChange={importAll} className="hidden" />
          </label>
          <Button variant="danger" onClick={reset}>Restablecer datos</Button>
        </div>
      </Card>
    </div>
  );
}