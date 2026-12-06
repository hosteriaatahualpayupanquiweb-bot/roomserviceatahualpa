import { isSupabaseEnabled } from '../../lib/supabase';
import { repo } from './repository';
import { SupabaseRepository } from './supabaseRepository';
import { seedCategories, seedEvents, seedProducts, seedRooms, seedSettings } from '../mock/seed';

/** Bump when the seeded catalogue changes so existing installs get the new menu. */
const DATA_VERSION = 2;

let started: Promise<void> | null = null;

/** Loads data (from Supabase if configured) and applies seeds; safe to call twice (StrictMode). */
export function initData(): Promise<void> {
  started ??= runInit().catch(e => console.error('[init] error inicializando datos', e));
  return started;
}

async function runInit() {
  // 1. Traer el estado compartido desde Supabase al espejo local.
  if (isSupabaseEnabled && repo instanceof SupabaseRepository) await repo.pull();

  // 2. Sembrar lo que falte (mismo comportamiento que la version local).
  const current = Number(localStorage.getItem('haya_version') || 0);
  const outdated = current < DATA_VERSION;

  if (repo.getRooms().length === 0) repo.saveRooms(seedRooms);
  if (outdated || repo.getCategories().length === 0) repo.saveCategories(seedCategories);
  if (outdated || repo.getProducts().length === 0) repo.saveProducts(seedProducts);
  if (outdated || repo.getEvents().length === 0) repo.saveEvents(seedEvents);

  const s = repo.getSettings();
  if (!s || !s.whatsappNumber) repo.saveSettings(seedSettings);
  else if (outdated) repo.saveSettings({ ...seedSettings, ...s, welcomeText: seedSettings.welcomeText, legalText: seedSettings.legalText });

  if (outdated) {
    localStorage.removeItem('haya_cart');
    localStorage.setItem('haya_version', String(DATA_VERSION));
  }

  // 3. Asegurar que lo sembrado quede subido a la BD antes de renderizar.
  if (repo instanceof SupabaseRepository) await repo.flushNow();
}
