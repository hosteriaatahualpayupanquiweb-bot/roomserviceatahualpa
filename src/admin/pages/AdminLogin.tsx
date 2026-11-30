import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/store';
import { Button, Card, Input } from '../../shared/ui';

export function AdminLogin() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(false);
  const auth = useAuth();
  const nav = useNavigate();
  const submit = () => {
    if (auth.login(pw)) { nav('/admin'); } else setErr(true);
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface p-4">
      <Card className="p-6 w-full max-w-sm">
        <h2 className="font-serif text-2xl text-brand-deep mb-4">Administración</h2>
        <Input type="password" placeholder="Contraseña" value={pw} onChange={(e: any) => setPw(e.target.value)} onKeyDown={(e: any) => e.key === 'Enter' && submit()} />
        {err && <p className="text-brand-red text-sm mt-2">Contraseña incorrecta</p>}
        <Button className="w-full mt-4" onClick={submit}>Ingresar</Button>
        <p className="text-xs text-muted mt-3">Demo: admin123</p>
      </Card>
    </div>
  );
}