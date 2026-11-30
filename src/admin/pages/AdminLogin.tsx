import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { repo } from '../../data/storage/repository';
import { Button, Card, Input } from '../../shared/ui';
import { useAuth } from '../../lib/store';

export function AdminLogin() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const auth = useAuth();
  const navigate = useNavigate();

  const submit = async (e: any) => {
    e.preventDefault();
    await repo.refresh();
    const ok = auth.login(pw);
    if (ok) navigate('/admin');
    else setErr('Contraseña incorrecta');
  };

  return (
    <div className="min-h-screen grid place-items-center bg-surface p-4">
      <Card className="w-full max-w-sm p-6 space-y-4">
        <div className="text-center">
          <div className="font-serif text-2xl text-brand-deep">Hostería Atahualpa</div>
          <div className="text-sm text-muted mt-1">Acceso de administración</div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <Input type="password" placeholder="Contraseña" value={pw} onChange={(e: any) => setPw(e.target.value)} autoFocus />
          {err && <p className="text-sm text-brand-red">{err}</p>}
          <Button className="w-full" type="submit">Ingresar</Button>
        </form>
      </Card>
    </div>
  );
}