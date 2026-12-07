import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { db, emailAdmin, isSupabaseEnabled } from '../lib/supabase';

export type EstadoSesion = 'cargando' | 'anonima' | 'admin';

/**
 * Sesión del panel: el usuario escribe usuario+contraseña y Supabase Auth la
 * valida contra auth.users. Con sesión activa el JWT trae role=authenticated y
 * las políticas RLS habilitan el CRUD de gestión; sin ella solo rige anon.
 */
export function useSesion() {
  const qc = useQueryClient();
  const [estado, setEstado] = useState<EstadoSesion>(isSupabaseEnabled ? 'cargando' : 'anonima');

  useEffect(() => {
    if (!isSupabaseEnabled) return;
    let vivo = true;
    const sb = db();
    void sb.auth.getSession().then(({ data }) => {
      if (vivo) setEstado(data.session ? 'admin' : 'anonima');
    });
    const { data: sub } = sb.auth.onAuthStateChange((_evento, sesion) => {
      // Al cambiar de sesión se tiran todas las cachés para no mezclar anon/admin.
      qc.clear();
      setEstado(sesion ? 'admin' : 'anonima');
    });
    return () => { vivo = false; sub.subscription.unsubscribe(); };
  }, [qc]);

  /** Devuelve null si entró, o un mensaje de error para mostrar. */
  const iniciarSesion = async (usuario: string, clave: string): Promise<string | null> => {
    if (!isSupabaseEnabled) return 'Faltan las credenciales de Supabase (VITE_SUPABASE_*).';
    if (!clave) return 'Ingresá la contraseña.';
    const { error } = await db().auth.signInWithPassword({ email: emailAdmin(usuario), password: clave });
    return error ? 'Usuario o contraseña incorrectos.' : null;
  };

  const cerrarSesion = async () => {
    if (isSupabaseEnabled) await db().auth.signOut();
  };

  return { estado, iniciarSesion, cerrarSesion };
}
