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
    else setErr('ContraseÃ±a incorrecta');
  };

  return (
    <div className="min-h-screen grid place-items-center bg-slate-50 p-4">
      <Card className="w-full max-w-sm p-6 space-y-4">
        <div className="text-center">
          <div className="font-serif text-2xl text-slate-900">HosterÃ­a Atahualpa</div>
          <div className="text-sm text-slate-500 mt-1">Acceso de administraciÃ³n</div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <Input type="password" placeholder="ContraseÃ±a" value={pw} onChange={(e: any) => setPw(e.target.value)} autoFocus />
          {err && <p className="text-sm text-red-600">{err}</p>}
          <Button className="w-full" type="submit">Ingresar</Button>
        </form>
      </Card>
    </div>
  );
}