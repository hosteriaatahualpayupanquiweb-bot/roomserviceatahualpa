import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

/** True when the app was built with Supabase credentials (local dev may run without them). */
export const isSupabaseEnabled = Boolean(url && key);

/** Singleton client; null when Supabase env vars are not set (falls back to localStorage). */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
