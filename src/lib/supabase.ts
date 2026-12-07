import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/** True when the app was built with Supabase credentials. */
export const isSupabaseEnabled = Boolean(url && key);

/** Singleton client; null when Supabase env vars are not set. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

/** Cliente garantizado: los servicios de datos fallan claro si faltan credenciales. */
export function db(): SupabaseClient {
  if (!supabase) throw new Error('Faltan VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY en el entorno.');
  return supabase;
}

/**
 * El login de admin usa Supabase Auth: el usuario escribe usuario+contraseña como siempre,
 * pero la contraseña se valida contra auth.users. El dominio es fijo, así el admin solo
 * recuerda "admin" + su clave. Sobreescribible con VITE_ADMIN_EMAIL (email completo).
 */
export function emailAdmin(usuario: string): string {
  const custom = import.meta.env.VITE_ADMIN_EMAIL as string | undefined;
  if (custom) return custom;
  const name = (usuario || 'admin').trim().toLowerCase().replace(/\s+/g, '-');
  if (name.includes('@')) return name;
  return `${name}@roomservice.local`;
}
