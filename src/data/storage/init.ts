import { repo } from './repository';
import { seedCategories, seedEvents, seedProducts, seedRooms, seedSettings } from '../mock/seed';

/** Bump when the seeded catalogue changes so existing installs get the new menu. */
const DATA_VERSION = 2;

export function initData() {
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
}
