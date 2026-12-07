import { useEffect, useState } from 'react';

/**
 * Devuelve un contador que se incrementa cuando Supabase trae cambios de otro
 * dispositivo (llegan por Realtime o por el pull periodico del espejo local).
 * Usarlo en las deps de useMemo/useEffect para re-renderizar con datos frescos.
 */
export function useRemoteRefresh(keys?: string[]): number {
  const [sync, setSync] = useState(0);
  const signature = keys ? keys.join(',') : '*';
  useEffect(() => {
    const on = (e: Event) => {
      const k = (e as CustomEvent<string>).detail;
      if (signature === '*' || signature.split(',').includes(k)) setSync(v => v + 1);
    };
    window.addEventListener('haya:remote', on);
    return () => window.removeEventListener('haya:remote', on);
  }, [signature]);
  return sync;
}
