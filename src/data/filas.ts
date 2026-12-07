import type {
  Category, Guest, HotelEvent, Modifier, Order, Product, Room, Settings, Stay,
} from '../shared/types';
import type { Lang } from '../shared/types';

/**
 * Tipos de fila (columnas snake_case del esquema v2 en Supabase) y mapeadores
 * hacia los tipos de UI definidos en shared/types. Los textos viven en tablas
 * *_traduccion (una fila por idioma) y acá se reensamblan como Record<Lang,string>.
 */

export const IDIOMAS: Lang[] = ['es', 'en', 'pt'];

/** 'HH:MM:SS' de Postgres → 'HH:MM' para la UI. */
const hm = (t: string | null | undefined) => (t ? t.slice(0, 5) : undefined);
/** Timestamp de Postgres → ISO string; null → undefined. */
const iso = (t: string | null | undefined) => (t ? new Date(t).toISOString() : undefined);
const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v));

/** Arma el Record<Lang, string> leyendo de cada fila de traducción su propio idioma. */
function textos<T extends { idioma: string }>(
  filas: T[] | null | undefined,
  pick: (f: T) => string | null,
): Record<Lang, string> {
  const out: Record<Lang, string> = { es: '', en: '', pt: '' };
  for (const f of filas ?? []) if (f.idioma in out) out[f.idioma as Lang] = pick(f) ?? '';
  return out;
}

/* ─────────────────────────── Habitaciones ─────────────────────────── */

export interface FilaHabitacion {
  id: string; numero: string; piso: number | null; tipo: string; capacidad: number;
  estado: string; activa: boolean; notas: string | null;
  creado_en?: string; actualizado_en?: string;
}

export const filaAHabitacion = (f: FilaHabitacion): Room => ({
  id: f.id, number: f.numero, floor: f.piso ?? undefined,
  type: f.tipo as Room['type'], capacity: f.capacidad,
  status: f.estado as Room['status'], active: f.activa, notes: f.notas ?? undefined,
});

export const habitacionAFila = (r: Room) => ({
  id: r.id, numero: r.number, piso: r.floor ?? null, tipo: r.type, capacidad: r.capacity,
  estado: r.status, activa: r.active, notas: r.notes ?? null,
});

/* ─────────────────────────── Huéspedes ─────────────────────────── */

export interface FilaHuesped {
  id: string; nombre_completo: string; dni: string | null; whatsapp: string; email: string | null;
  idioma: string; notas: string | null; creado_en?: string;
}

export const filaAHuesped = (f: FilaHuesped): Guest => ({
  id: f.id, fullName: f.nombre_completo, dni: f.dni ?? undefined, whatsapp: f.whatsapp, email: f.email ?? undefined,
  language: (IDIOMAS.includes(f.idioma as Lang) ? f.idioma : 'es') as Lang,
  notes: f.notas ?? undefined, createdAt: iso(f.creado_en) ?? new Date().toISOString(),
});

export const huespedAFila = (g: Guest) => ({
  id: g.id, nombre_completo: g.fullName, dni: g.dni ?? null, whatsapp: g.whatsapp, email: g.email ?? null,
  idioma: g.language, notas: g.notes ?? null,
});

/* ─────────────────────────── Estadias ─────────────────────────── */

export interface FilaEstadia {
  id: string; habitacion_id: string; huesped_id: string; check_in: string;
  check_out: string | null; estado: string; notas: string | null;
}

export const filaAEstadia = (f: FilaEstadia): Stay => ({
  id: f.id, roomId: f.habitacion_id, guestId: f.huesped_id,
  checkIn: iso(f.check_in) ?? new Date().toISOString(), checkOut: iso(f.check_out),
  status: f.estado as Stay['status'], notes: f.notas ?? undefined,
});

/* ─────────────────────────── Categorías ─────────────────────────── */

export interface FilaTraduccionCategoria { idioma: string; nombre: string; descripcion: string | null }

export interface FilaCategoria {
  id: string; url_imagen: string | null; orden: number; disponible_desde: string | null;
  disponible_hasta: string | null; activa: boolean; icono: string | null;
  categoria_traduccion?: FilaTraduccionCategoria[];
}

export const filaACategoria = (f: FilaCategoria): Category => ({
  id: f.id,
  name: textos(f.categoria_traduccion, t => t.nombre) as Category['name'],
  description: textos(f.categoria_traduccion, t => t.descripcion),
  urlImagen: f.url_imagen ?? undefined, sort: f.orden,
  availableFrom: hm(f.disponible_desde), availableTo: hm(f.disponible_hasta),
  active: f.activa, icon: f.icono ?? undefined,
});

/* ─────────────────────────── Productos ─────────────────────────── */

export interface FilaTraduccionModificador { idioma: string; nombre: string }

export interface FilaModificador {
  id: string; tipo: string; delta_precio: string | number; cantidad_max: number | null;
  modificador_traduccion?: FilaTraduccionModificador[];
}

export interface FilaTraduccionProducto { idioma: string; nombre: string; descripcion: string | null; unidad: string | null }

export interface FilaProducto {
  id: string; categoria_id: string | null; url_imagen: string | null; precio: string | number;
  etiquetas: string[] | null; alergenos: string[] | null; disponible: boolean; destacado: boolean;
  preparacion_min: number | null; orden: number; creado_en: string; actualizado_en: string;
  producto_traduccion?: FilaTraduccionProducto[];
  producto_modificadores?: { orden?: number; modificador: FilaModificador }[];
}

export const filaAModificador = (f: FilaModificador): Modifier => ({
  id: f.id,
  name: textos(f.modificador_traduccion, t => t.nombre),
  type: f.tipo as Modifier['type'], priceDelta: num(f.delta_precio) ?? 0,
  maxQty: f.cantidad_max ?? undefined,
});

export const filaAProducto = (f: FilaProducto): Product => ({
  id: f.id, categoryId: f.categoria_id ?? '',
  name: textos(f.producto_traduccion, t => t.nombre) as Product['name'],
  description: textos(f.producto_traduccion, t => t.descripcion) as Product['description'],
  price: num(f.precio) ?? 0,
  unit: textos(f.producto_traduccion, t => t.unidad) as Product['unit'],
  urlImagen: f.url_imagen ?? undefined,
  tags: (f.etiquetas ?? []) as Product['tags'],
  allergens: (f.alergenos ?? []) as Product['allergens'],
  modifiers: (f.producto_modificadores ?? []).map(j => filaAModificador(j.modificador)),
  available: f.disponible, featured: f.destacado, prepMinutes: f.preparacion_min ?? undefined,
  sort: f.orden,
  createdAt: iso(f.creado_en) ?? '', updatedAt: iso(f.actualizado_en) ?? '',
});

/* ─────────────────────────── Eventos ─────────────────────────── */

export interface FilaTraduccionEvento { idioma: string; titulo: string; descripcion: string | null; lugar: string | null }

export interface FilaEvento {
  id: string; tipo: string; url_imagen: string | null; fecha: string | null;
  dias_semana: number[] | null; hora_inicio: string; hora_fin: string | null;
  precio: string | number | null; destacado: boolean; activo: boolean; orden: number;
  evento_traduccion?: FilaTraduccionEvento[];
}

export const filaAEvento = (f: FilaEvento): HotelEvent => ({
  id: f.id,
  title: textos(f.evento_traduccion, t => t.titulo) as HotelEvent['title'],
  description: textos(f.evento_traduccion, t => t.descripcion) as HotelEvent['description'],
  location: textos(f.evento_traduccion, t => t.lugar) as HotelEvent['location'],
  kind: f.tipo as HotelEvent['kind'], urlImagen: f.url_imagen ?? undefined,
  date: f.fecha ?? undefined, weekdays: f.dias_semana ?? undefined,
  start: hm(f.hora_inicio) ?? '00:00', end: hm(f.hora_fin),
  price: num(f.precio), featured: f.destacado, active: f.activo, sort: f.orden,
});

/* ─────────────────────────── Pedidos ─────────────────────────── */

export interface FilaPedidoItem {
  id: string; pedido_id: string; producto_id: string | null; nombre: string;
  cantidad: number; precio_unitario: string | number; subtotal: string | number;
  nota: string | null; modificadores: { name: string; priceDelta: number; qty: number }[] | null;
}

export interface FilaPedido {
  id: string; token: string; numero: string; nombre_huesped: string | null;
  subtotal: string | number; cargo_servicio: string | number; propina: string | number;
  total: string | number; metodo_pago: string; estado: string; notas: string | null;
  hora_deseada: string | null; creado_en: string; aceptado_en: string | null;
  entregado_en: string | null; motivo_cancelacion: string | null;
  habitacion_id: string | null; estancia_id: string | null;
  pedido_items?: FilaPedidoItem[];
}

export const filaAPedido = (f: FilaPedido): Order => ({
  id: f.id, token: f.token,
  roomId: f.habitacion_id ?? '', roomNumber: f.numero, stayId: f.estancia_id ?? undefined,
  guestName: f.nombre_huesped ?? undefined,
  items: (f.pedido_items ?? []).map(i => ({
    productId: i.producto_id ?? '', name: i.nombre, qty: i.cantidad,
    unitPrice: num(i.precio_unitario) ?? 0,
    modifiers: i.modificadores ?? [], note: i.nota ?? undefined,
    subtotal: num(i.subtotal) ?? 0,
  })),
  subtotal: num(f.subtotal) ?? 0, serviceFee: num(f.cargo_servicio) ?? 0,
  tip: num(f.propina) ?? 0, total: num(f.total) ?? 0,
  paymentMethod: f.metodo_pago as Order['paymentMethod'],
  notes: f.notas ?? undefined, desiredTime: hm(f.hora_deseada),
  status: f.estado as Order['status'],
  createdAt: iso(f.creado_en) ?? '', acceptedAt: iso(f.aceptado_en), deliveredAt: iso(f.entregado_en),
  cancelReason: f.motivo_cancelacion ?? undefined,
});

/* ─────────────────────────── Ajustes ─────────────────────────── */

export interface FilaTraduccionAjuste { idioma: string; bienvenida: string | null; legal: string | null }

export interface FilaAjustes {
  id: number; whatsapp: string; cargo_servicio: string | number; cargo_porcentaje: string | number;
  propinas: number[] | null; idiomas: string[] | null; servicio_desde: string; servicio_hasta: string;
  int_restaurante: string | null; int_recepcion: string | null; wifi_nombre: string | null;
  wifi_clave: string | null; desayuno_horario: string | null; direccion: string | null;
  email: string | null; telefono: string | null; instagram: string | null; facebook: string | null;
  restaurante_horario: string | null; skybar_horario: string | null;
  ajuste_traduccion?: FilaTraduccionAjuste[];
}

export const filaAAjustes = (f: FilaAjustes): Settings => ({
  whatsappNumber: f.whatsapp,
  serviceFee: num(f.cargo_servicio) ?? 0,
  serviceFeePercent: num(f.cargo_porcentaje) ?? 0,
  tipOptions: f.propinas ?? [0, 10, 15, 20],
  roomServiceFrom: hm(f.servicio_desde) ?? '07:00',
  roomServiceTo: hm(f.servicio_hasta) ?? '01:00',
  enabledLangs: (f.idiomas?.filter(l => IDIOMAS.includes(l as Lang)) as Lang[]) ?? ['es', 'en', 'pt'],
  welcomeText: textos(f.ajuste_traduccion, t => t.bienvenida) as Settings['welcomeText'],
  legalText: textos(f.ajuste_traduccion, t => t.legal) as Settings['legalText'],
  restaurantExt: f.int_restaurante ?? undefined, receptionExt: f.int_recepcion ?? undefined,
  wifiName: f.wifi_nombre ?? undefined, wifiPassword: f.wifi_clave ?? undefined,
  breakfastHours: f.desayuno_horario ?? undefined, address: f.direccion ?? undefined,
  email: f.email ?? undefined, phone: f.telefono ?? undefined, instagram: f.instagram ?? undefined,
  facebook: f.facebook ?? undefined, restaurantHours: f.restaurante_horario ?? undefined,
  skyBarHours: f.skybar_horario ?? undefined,
});
