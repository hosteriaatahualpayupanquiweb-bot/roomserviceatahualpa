import { isSupabaseEnabled } from '../../lib/supabase';
import { repo } from './repository';
import { SupabaseRepository } from './supabaseRepository';
import { seedCategories, seedEvents, seedProducts, seedRooms, seedSettings } from '../mock/seed';

/** Bump when the seeded catalogue changes so existing local installs get the new menu. */
const DATA_VERSION = 3;

/** Categorías del catálogo viejo (estructuras previas a la taxonomía oficial). */
const LEGACY_CATEGORY_IDS = ['cat_picar', 'cat_sand', 'cat_hamb', 'cat_pizz', 'cat_roomservice'];

let started: Promise<void> | null = null;

/** Loads data (from Supabase if configured) and applies seeds; safe to call twice (StrictMode). */
export function initData(): Promise<void> {
  started ??= runInit().catch(e => console.error('[init] error inicializando datos', e));
  return started;
}

async function runInit() {
  const remote = isSupabaseEnabled && repo instanceof SupabaseRepository ? repo : null;

  // 1. Traer el estado compartido desde Supabase al espejo local.
  if (remote) await remote.pull();

  // 2. Migración única del catálogo legado (5 categorías / 23 productos)
  //    al catálogo oficial (2 categorías / 22 productos). No toca el resto.
  if (
    repo.getCategories().some(c => LEGACY_CATEGORY_IDS.includes(c.id)) ||
    repo.getProducts().some(p => LEGACY_CATEGORY_IDS.includes(p.categoryId) || p.id === 'prod_emp_pollo')
  ) {
    repo.saveCategories(seedCategories);
    repo.saveProducts(seedProducts);
  }

  // 3. Sembrar solo lo que falte.
  const current = Number(localStorage.getItem('haya_version') || 0);
  if (remote) {
    // Con Supabase la base es la fuente de verdad: nada de re-sembrar por versión,
    // para no pisar ediciones del admin.
    if (repo.getRooms().length === 0 && !remote.hasRemoteKey('rooms')) repo.saveRooms(seedRooms);
    if (repo.getCategories().length === 0 && !remote.hasRemoteKey('categories')) repo.saveCategories(seedCategories);
    if (repo.getProducts().length === 0 && !remote.hasRemoteKey('products')) repo.saveProducts(seedProducts);
    if (repo.getEvents().length === 0 && !remote.hasRemoteKey('events')) repo.saveEvents(seedEvents);
    const s = repo.getSettings();
    if ((!s || !s.whatsappNumber) && !remote.hasRemoteKey('settings')) repo.saveSettings(seedSettings);
  } else {
    // Modo 100% local (sin env vars): comportamiento clásico, re-siembra al cambiar versión.
    const outdated = current < DATA_VERSION;
    if (repo.getRooms().length === 0) repo.saveRooms(seedRooms);
    if (outdated || repo.getCategories().length === 0) repo.saveCategories(seedCategories);
    if (outdated || repo.getProducts().length === 0) repo.saveProducts(seedProducts);
    if (outdated || repo.getEvents().length === 0) repo.saveEvents(seedEvents);
    const s = repo.getSettings();
    if (!s || !s.whatsappNumber) repo.saveSettings(seedSettings);
    else if (outdated) repo.saveSettings({ ...seedSettings, ...s, welcomeText: seedSettings.welcomeText, legalText: seedSettings.legalText });
  }

  if (current < DATA_VERSION) {
    localStorage.removeItem('haya_cart');
    localStorage.setItem('haya_version', String(DATA_VERSION));
  }

  // 4. Asegurar que lo sembrado quede subido a la BD antes de renderizar.
  if (remote) await remote.flushNow();
}
