import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawKey = ((import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined)?.trim();

const url = rawUrl ? rawUrl.replace(/\/+$/, '') : undefined;
const key = rawKey || undefined;

export const supabase = (url && key) ? createClient(url, key) : null;

export const isSupabaseEnabled = !!supabase;
