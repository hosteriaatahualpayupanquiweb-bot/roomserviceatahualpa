import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { repo } from '../../data/storage/repository';
import { AdminButton, AdminCard, AdminInput } from '../../admin/ui';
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
    else setErr('ContraseÃƒÂ±a incorrecta');
  };

  return (
    <div className="min-h-screen grid place-items-center bg-slate-50 p-4">
      <AdminCard className="w-full max-w-sm p-6 space-y-4">
        <div className="text-center">
          <div className="font-serif text-2xl text-slate-900">HosterÃƒÂ­a Atahualpa</div>
          <div className="text-sm text-slate-500 mt-1">Acceso de administraciÃƒÂ³n</div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <AdminInput type="password" placeholder="ContraseÃƒÂ±a" value={pw} onChange={(e: any) => setPw(e.target.value)} autoFocus />
          {err && <p className="text-sm text-red-600">{err}</p>}
          <AdminButton className="w-full" type="submit">Ingresar</AdminButton>
        </form>
      </AdminCard>
    </div>
  );
}