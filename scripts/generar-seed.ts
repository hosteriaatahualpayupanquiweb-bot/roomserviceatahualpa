import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  seedCategories,
  seedEvents,
  seedProducts,
  seedRooms,
  seedSettings,
} from '../src/data/mock/seed.ts';

const q = (v: string | null | undefined) => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replaceAll("'", "''")}'`);
const n = (v: number | null | undefined) => (v === undefined || v === null ? 'null' : String(v));
const b = (v: boolean | null | undefined) => (v ? 'true' : 'false');

const langs = ['es', 'en', 'pt'] as const;

/** Acumula sentencias INSERT ... VALUES ... ON CONFLICT DO NOTHING. */
const stmts: string[] = [];
function insert(comentario: string, columnas: string, tabla: string, filas: string[]) {
  if (!filas.length) return;
  stmts.push(`-- ${comentario}\ninsert into public.${tabla} (${columnas}) values\n${filas.join(',\n')}\non conflict do nothing;`);
}

// Recolección de modificadores únicos (comparten id entre productos).
const mods = new Map<string, (typeof seedProducts)[number]['modifiers'][number]>();
for (const p of seedProducts) for (const m of p.modifiers ?? []) if (!mods.has(m.id)) mods.set(m.id, m);

insert(
  'Habitaciones',
  'id, numero, piso, tipo, capacidad, estado, activa',
  'habitaciones',
  seedRooms.map(r => `  (${q(r.id)}, ${q(r.number)}, ${n(r.floor)}, ${q(r.type)}, ${n(r.capacity)}, 'libre', ${b(r.active)})`),

);

insert(
  'Categorías',
  'id, url_imagen, orden, disponible_desde, disponible_hasta, activa, icono',
  'categorias',
  seedCategories.map(c => `  (${q(c.id)}, ${q(c.urlImagen)}, ${n(c.sort)}, ${q(c.availableFrom)}, ${q(c.availableTo)}, ${b(c.active)}, ${q(c.icon)})`),
);
insert(
  'Categorías · textos es/en/pt',
  'categoria_id, idioma, nombre, descripcion',
  'categoria_traduccion',
  seedCategories.flatMap(c => langs.map(l => `  (${q(c.id)}, ${q(l)}, ${q(c.name[l])}, ${q(c.description?.[l])})`)),
);

insert(
  'Modificadores',
  'id, tipo, delta_precio, cantidad_max',
  'modificadores',
  [...mods.values()].map(m => `  (${q(m.id)}, ${q(m.type === 'extra' ? 'extra' : 'quitar')}, ${n(m.priceDelta)}, ${n(m.maxQty)})`),
);
insert(
  'Modificadores · textos es/en/pt',
  'modificador_id, idioma, nombre',
  'modificador_traduccion',
  [...mods.values()].flatMap(m => langs.map(l => `  (${q(m.id)}, ${q(l)}, ${q(m.name[l])})`)),
);

insert(
  'Productos',
  'id, categoria_id, url_imagen, precio, etiquetas, alergenos, disponible, destacado, preparacion_min, orden',
  'productos',
  seedProducts.map(p => `  (${q(p.id)}, ${q(p.categoryId)}, ${q(p.urlImagen)}, ${n(p.price)}, ${p.tags.length ? `array[${p.tags.map(t => q(t)).join(',')}::public.etiqueta]` : "'{}'"}, ${p.allergens.length ? `array[${p.allergens.map(a => q(a)).join(',')}::public.alergeno]` : "'{}'"}, ${b(p.available)}, ${b(p.featured)}, ${n(p.prepMinutes)}, ${n(p.sort)})`),
);
insert(
  'Productos · textos es/en/pt',
  'producto_id, idioma, nombre, descripcion, unidad',
  'producto_traduccion',
  seedProducts.flatMap(p => langs.map(l => `  (${q(p.id)}, ${q(l)}, ${q(p.name[l])}, ${q(p.description[l])}, ${q(p.unit[l])})`)),
);
insert(
  'Productos ↔ modificadores',
  'producto_id, modificador_id, orden',
  'producto_modificadores',
  seedProducts.flatMap(p => (p.modifiers ?? []).map((m, i) => `  (${q(p.id)}, ${q(m.id)}, ${i})`)),
);

insert(
  'Eventos',
  'id, tipo, url_imagen, fecha, dias_semana, hora_inicio, hora_fin, precio, destacado, activo, orden',
  'eventos',
  seedEvents.map(e => `  (${q(e.id)}, ${q(e.kind)}, ${q(e.urlImagen)}, ${q(e.date)}, ${e.weekdays?.length ? `array[${e.weekdays.join(',')}::smallint]` : 'null'}, ${q(e.start)}, ${q(e.end)}, ${n(e.price)}, ${b(e.featured)}, ${b(e.active)}, ${n(e.sort)})`),
);
insert(
  'Eventos · textos es/en/pt',
  'evento_id, idioma, titulo, descripcion, lugar',
  'evento_traduccion',
  seedEvents.flatMap(e => langs.map(l => `  (${q(e.id)}, ${q(l)}, ${q(e.title[l])}, ${q(e.description[l])}, ${q(e.location[l])})`)),
);

const s = seedSettings;
insert(
  'Ajustes (fila única)',
  'id, whatsapp, cargo_servicio, cargo_porcentaje, propinas, idiomas, servicio_desde, servicio_hasta, int_restaurante, int_recepcion, wifi_nombre, wifi_clave, desayuno_horario, direccion, email, telefono, instagram, facebook, restaurante_horario, skybar_horario',
  'ajustes',
  [`  (1, ${q(s.whatsappNumber)}, ${n(s.serviceFee)}, ${n(s.serviceFeePercent)}, array[${s.tipOptions.map(x => `${x}`).join(',')}::numeric], array[${s.enabledLangs.map(l => q(l)).join(',')}::public.idioma], ${q(s.roomServiceFrom)}, ${q(s.roomServiceTo)}, ${q(s.restaurantExt)}, ${q(s.receptionExt)}, ${q(s.wifiName)}, ${q(s.wifiPassword)}, ${q(s.breakfastHours)}, ${q(s.address)}, ${q(s.email)}, ${q(s.phone)}, ${q(s.instagram)}, ${q(s.facebook)}, ${q(s.restaurantHours)}, ${q(s.skyBarHours)})`],
);
insert(
  'Ajustes · textos es/en/pt',
  'ajuste_id, idioma, bienvenida, legal',
  'ajuste_traduccion',
  langs.map(l => `  (1, ${q(l)}, ${q(s.welcomeText[l])}, ${q(s.legalText[l])})`),
);

const encabezado = `-- ============================================================================
-- Seed v2 · catálogo canónico en español (idempotente)
-- Hace falta solo en una base VACÍA; migracion_v2.sql cubre los datos existentes.
-- Regenerar con: npx tsx scripts/generar-seed.ts
-- ============================================================================\n\n`;

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'seed_v2.sql');
writeFileSync(out, encabezado + stmts.join('\n\n') + '\n');
console.log('Escrito', out);
