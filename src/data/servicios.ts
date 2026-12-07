import { db } from '../lib/supabase';
import type {
  Category, Guest, HotelEvent, Order, Product, Room, Settings, Stay,
} from '../shared/types';
import {
  IDIOMAS,
  filaAAjustes, filaACategoria, filaAEstadia, filaAEvento, filaAHabitacion, filaAHuesped,
  filaAModificador, filaAPedido, filaAProducto,
  habitacionAFila, huespedAFila,
  type FilaAjustes, type FilaCategoria, type FilaEstadia, type FilaEvento,
  type FilaHabitacion, type FilaHuesped, type FilaPedido, type FilaProducto,
} from './filas';

/** Lanza Error con el mensaje de Postgres si la llamada falló. */
function oops(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

/** Reemplaza las filas de traducción de una entidad por las nuevas. */
async function sincronizarTraducciones(
  tabla: string, columnaForanea: string, entidadId: string | number,
  filas: Record<string, unknown>[],
): Promise<void> {
  const sb = db();
  const { error: borrar } = await sb.from(tabla).delete().eq(columnaForanea, entidadId);
  oops(borrar);
  if (filas.length) {
    const { error: insertar } = await sb.from(tabla).insert(filas);
    oops(insertar);
  }
}

/* ─────────────────────────── Catálogo ─────────────────────────── */

export interface Catalogo { categorias: Category[]; productos: Product[] }

interface FilaProductoConModificadores extends FilaProducto {
  producto_modificadores?: { orden: number; modificador: NonNullable<FilaProducto['producto_modificadores']>[number]['modificador'] }[];
}

export async function listarCatalogo(): Promise<Catalogo> {
  const sb = db();
  const [cats, prods] = await Promise.all([
    sb.from('categorias').select('*, categoria_traduccion(*)').order('orden'),
    sb.from('productos')
      .select('*, producto_traduccion(*), producto_modificadores(orden, modificador:modificadores(*, modificador_traduccion(*)))')
      .order('orden'),
  ]);
  oops(cats.error); oops(prods.error);
  return {
    categorias: (cats.data as FilaCategoria[]).map(filaACategoria),
    productos: (prods.data as FilaProductoConModificadores[]).map(p => {
      const ui = filaAProducto(p);
      ui.modifiers = (p.producto_modificadores ?? [])
        .slice()
        .sort((a, b) => a.orden - b.orden)
        .map(j => filaAModificador(j.modificador));
      return ui;
    }),
  };
}

export async function guardarCategoria(c: Category): Promise<void> {
  const sb = db();
  const id = c.id || crypto.randomUUID();
  const { error } = await sb.from('categorias').upsert({
    id, url_imagen: c.urlImagen ?? null, orden: c.sort,
    disponible_desde: c.availableFrom ?? null, disponible_hasta: c.availableTo ?? null,
    activa: c.active, icono: c.icon ?? null,
  });
  oops(error);
  await sincronizarTraducciones('categoria_traduccion', 'categoria_id', id,
    IDIOMAS.filter(l => (c.name[l] ?? '').trim()).map(l => ({
      categoria_id: id, idioma: l, nombre: c.name[l], descripcion: c.description?.[l] || null,
    })));
}

export async function eliminarCategoria(id: string): Promise<void> {
  const { error } = await db().from('categorias').delete().eq('id', id);
  oops(error);
}

/** Cambio rápido de una categoría (orden/visibilidad) sin reescribir textos. */
export async function actualizarCategoria(id: string, cambio: Partial<Pick<Category, 'sort' | 'active'>>): Promise<void> {
  const fila: Record<string, unknown> = {};
  if (cambio.sort !== undefined) fila.orden = cambio.sort;
  if (cambio.active !== undefined) fila.activa = cambio.active;
  const { error } = await db().from('categorias').update(fila).eq('id', id);
  oops(error);
}

/** Da de alta/actualiza el producto y sincroniza textos, modificadores y vínculos. */
export async function guardarProducto(p: Product): Promise<void> {
  const sb = db();
  const id = p.id || crypto.randomUUID();
  const { error } = await sb.from('productos').upsert({
    id, categoria_id: p.categoryId || null, url_imagen: p.urlImagen ?? null, precio: p.price,
    etiquetas: p.tags, alergenos: p.allergens, disponible: p.available,
    destacado: !!p.featured, preparacion_min: p.prepMinutes ?? null, orden: p.sort,
  });
  oops(error);

  await sincronizarTraducciones('producto_traduccion', 'producto_id', id,
    IDIOMAS.filter(l => (p.name[l] ?? '').trim()).map(l => ({
      producto_id: id, idioma: l, nombre: p.name[l],
      descripcion: p.description?.[l] || null, unidad: p.unit?.[l] || null,
    })));

  const { error: desvincular } = await sb.from('producto_modificadores').delete().eq('producto_id', id);
  oops(desvincular);

  for (const [i, m] of (p.modifiers ?? []).entries()) {
    const modId = m.id || crypto.randomUUID();
    const { error: fm } = await sb.from('modificadores').upsert({
      id: modId, tipo: m.type, delta_precio: m.priceDelta, cantidad_max: m.maxQty ?? null,
    });
    oops(fm);
    await sincronizarTraducciones('modificador_traduccion', 'modificador_id', modId,
      IDIOMAS.filter(l => (m.name[l] ?? '').trim()).map(l => ({ modificador_id: modId, idioma: l, nombre: m.name[l] })));
    const { error: link } = await sb.from('producto_modificadores').insert({
      producto_id: id, modificador_id: modId, orden: i,
    });
    oops(link);
  }
}

/** Cambio rápido de un producto sin reescribir textos/modificadores. */
export async function actualizarProducto(id: string, cambio: Partial<Pick<Product, 'available' | 'featured' | 'categoryId' | 'sort'>>): Promise<void> {
  const fila: Record<string, unknown> = {};
  if (cambio.available !== undefined) fila.disponible = cambio.available;
  if (cambio.featured !== undefined) fila.destacado = cambio.featured;
  if (cambio.categoryId !== undefined) fila.categoria_id = cambio.categoryId || null;
  if (cambio.sort !== undefined) fila.orden = cambio.sort;
  const { error } = await db().from('productos').update(fila).eq('id', id);
  oops(error);
}

export async function eliminarProducto(id: string): Promise<void> {
  const { error } = await db().from('productos').delete().eq('id', id);
  oops(error);
}

/* ─────────────────────────── Eventos ─────────────────────────── */

export async function listarEventos(): Promise<HotelEvent[]> {
  const { data, error } = await db().from('eventos')
    .select('*, evento_traduccion(*)').order('hora_inicio');
  oops(error);
  return ((data ?? []) as FilaEvento[]).map(filaAEvento);
}

export async function guardarEvento(e: HotelEvent): Promise<void> {
  const sb = db();
  const id = e.id || crypto.randomUUID();
  const { error } = await sb.from('eventos').upsert({
    id, tipo: e.kind, url_imagen: e.urlImagen || null, fecha: e.date || null,
    dias_semana: e.weekdays?.length ? e.weekdays : null,
    hora_inicio: e.start, hora_fin: e.end || null, precio: e.price || null,
    destacado: !!e.featured, activo: e.active, orden: e.sort,
  });
  oops(error);
  await sincronizarTraducciones('evento_traduccion', 'evento_id', id,
    IDIOMAS.filter(l => (e.title[l] ?? '').trim()).map(l => ({
      evento_id: id, idioma: l, titulo: e.title[l],
      descripcion: e.description?.[l] || null, lugar: e.location?.[l] || null,
    })));
}

export async function actualizarEvento(id: string, cambio: Partial<Pick<HotelEvent, 'active' | 'featured' | 'sort'>>): Promise<void> {
  const fila: Record<string, unknown> = {};
  if (cambio.active !== undefined) fila.activo = cambio.active;
  if (cambio.featured !== undefined) fila.destacado = cambio.featured;
  if (cambio.sort !== undefined) fila.orden = cambio.sort;
  const { error } = await db().from('eventos').update(fila).eq('id', id);
  oops(error);
}

export async function eliminarEvento(id: string): Promise<void> {
  const { error } = await db().from('eventos').delete().eq('id', id);
  oops(error);
}

/* ─────────────────────── Habitaciones / huéspedes / estadias ─────────────────────── */

export async function listarHabitaciones(): Promise<Room[]> {
  const { data, error } = await db().from('habitaciones').select('*');
  oops(error);
  return ((data ?? []) as FilaHabitacion[]).map(filaAHabitacion)
    .sort((a, b) => Number(a.number) - Number(b.number));
}

export async function guardarHabitacion(r: Room): Promise<void> {
  const fila = habitacionAFila(r);
  const id = r.id || crypto.randomUUID();
  const { error } = await db().from('habitaciones').upsert({ ...fila, id });
  oops(error);
}

export async function actualizarHabitacion(id: string, cambio: Partial<Pick<Room, 'status' | 'active'>>): Promise<void> {
  const fila: Record<string, unknown> = {};
  if (cambio.status !== undefined) fila.estado = cambio.status;
  if (cambio.active !== undefined) fila.activa = cambio.active;
  const { error } = await db().from('habitaciones').update(fila).eq('id', id);
  oops(error);
}

export async function eliminarHabitacion(id: string): Promise<void> {
  const { error } = await db().from('habitaciones').delete().eq('id', id);
  oops(error);
}

export async function listarHuespedes(): Promise<Guest[]> {
  const { data, error } = await db().from('huespedes').select('*');
  oops(error);
  return ((data ?? []) as FilaHuesped[]).map(filaAHuesped);
}

/** Crea o actualiza un huésped y devuelve su id (sirve también para alta rápida). */
export async function guardarHuesped(g: Guest): Promise<string> {
  const fila = huespedAFila(g);
  const id = g.id || crypto.randomUUID();
  const { data, error } = await db().from('huespedes').upsert({ ...fila, id }).select('id').single();
  oops(error);
  return (data as { id: string }).id;
}

export async function eliminarHuesped(id: string): Promise<void> {
  const { error } = await db().from('huespedes').delete().eq('id', id);
  oops(error);
}

export async function listarEstadias(): Promise<Stay[]> {
  const { data, error } = await db().from('estadias').select('*').order('check_in');
  oops(error);
  return ((data ?? []) as FilaEstadia[]).map(filaAEstadia);
}

export async function hacerCheckIn(habitacionId: string, huespedId: string, notas?: string): Promise<string> {
  const { data, error } = await db().rpc('hacer_check_in', {
    p_habitacion_id: habitacionId, p_huesped_id: huespedId, p_notas: notas || null,
  });
  oops(error);
  return data as string;
}

export async function hacerCheckOut(habitacionId: string): Promise<void> {
  const { error } = await db().rpc('hacer_check_out', { p_habitacion_id: habitacionId });
  oops(error);
}

/**
 * Check-in completo: toma huésped existente (huespedId) o crea uno nuevo con
 * nombre/whatsapp, y luego abre la estadía (RPC transaccional).
 */
export async function checkIn(args: {
  habitacionId: string; huespedId?: string; nombre?: string; whatsapp?: string; notas?: string;
}): Promise<string> {
  let huespedId = args.huespedId;
  if (!huespedId) {
    if (!args.nombre?.trim()) throw new Error('El huésped necesita nombre.');
    huespedId = await guardarHuesped({
      id: '', fullName: args.nombre.trim(), whatsapp: args.whatsapp?.trim() ?? '',
      language: 'es', createdAt: new Date().toISOString(),
    });
  }
  return hacerCheckIn(args.habitacionId, huespedId, args.notas);
}

/* ─────────────────────────── Pedidos ─────────────────────────── */

export async function listarPedidos(): Promise<Order[]> {
  const { data, error } = await db().from('pedidos')
    .select('*, pedido_items(*)').order('creado_en', { ascending: false });
  oops(error);
  return ((data ?? []) as FilaPedido[]).map(filaAPedido);
}

/** Alta de pedido desde el huésped (RPC transaccional). Devuelve id + token. */
export async function registrarPedido(p: {
  habitacionId?: string; numero: string; estanciaId?: string; nombreHuesped?: string;
  metodoPago: string; notas?: string; horaDeseada?: string;
  subtotal: number; cargoServicio: number; propina: number; total: number;
  items: {
    producto_id?: string; nombre: string; cantidad: number; precio_unitario: number;
    subtotal: number; nota?: string;
    modificadores: { name: string; priceDelta: number; qty: number }[];
  }[];
}): Promise<{ id: string; token: string }> {
  const { data, error } = await db().rpc('registrar_pedido', {
    p_habitacion_id: p.habitacionId || null, p_numero: p.numero,
    p_estancia_id: p.estanciaId || null, p_nombre_huesped: p.nombreHuesped || null,
    p_metodo_pago: p.metodoPago, p_notas: p.notas || null, p_hora_deseada: p.horaDeseada || null,
    p_subtotal: p.subtotal, p_cargo_servicio: p.cargoServicio, p_propina: p.propina, p_total: p.total,
    p_items: p.items,
  });
  oops(error);
  return data as { id: string; token: string };
}

/** Seguimiento del pedido por token (RPC SECURITY DEFINER, para el huésped). */
export async function obtenerPedido(token: string): Promise<Order | null> {
  const { data, error } = await db().rpc('obtener_pedido', { p_token: token });
  oops(error);
  return data ? filaAPedido(data as FilaPedido) : null;
}

export interface CambioEstadoPedido {
  estado: string; aceptadoEn?: string | null; entregadoEn?: string | null; motivoCancelacion?: string | null;
}

export async function cambiarEstadoPedido(id: string, cambio: CambioEstadoPedido): Promise<void> {
  const fila: Record<string, unknown> = { estado: cambio.estado };
  if (cambio.aceptadoEn !== undefined) fila.aceptado_en = cambio.aceptadoEn;
  if (cambio.entregadoEn !== undefined) fila.entregado_en = cambio.entregadoEn;
  if (cambio.motivoCancelacion !== undefined) fila.motivo_cancelacion = cambio.motivoCancelacion;
  const { error } = await db().from('pedidos').update(fila).eq('id', id);
  oops(error);
}

/* ─────────────────────────── Ajustes ─────────────────────────── */

export async function listarAjustes(): Promise<Settings> {
  const { data, error } = await db().from('ajustes').select('*, ajuste_traduccion(*)').eq('id', 1).maybeSingle();
  oops(error);
  if (!data) throw new Error('Falta la fila de ajustes (id=1). Ejecitá seed_v2.sql o migracion_v2.sql.');
  return filaAAjustes(data as FilaAjustes);
}

export async function guardarAjustes(a: Settings): Promise<void> {
  const sb = db();
  const { error } = await sb.from('ajustes').upsert({
    id: 1, whatsapp: a.whatsappNumber, cargo_servicio: a.serviceFee,
    cargo_porcentaje: a.serviceFeePercent, propinas: a.tipOptions, idiomas: a.enabledLangs,
    servicio_desde: a.roomServiceFrom, servicio_hasta: a.roomServiceTo,
    int_restaurante: a.restaurantExt || null, int_recepcion: a.receptionExt || null,
    wifi_nombre: a.wifiName || null, wifi_clave: a.wifiPassword || null,
    desayuno_horario: a.breakfastHours || null, direccion: a.address || null,
    email: a.email || null, telefono: a.phone || null, instagram: a.instagram || null,
    facebook: a.facebook || null, restaurante_horario: a.restaurantHours || null,
    skybar_horario: a.skyBarHours || null,
  });
  oops(error);
  await sincronizarTraducciones('ajuste_traduccion', 'ajuste_id', 1,
    IDIOMAS.map(l => ({
      ajuste_id: 1, idioma: l,
      bienvenida: a.welcomeText?.[l] || null, legal: a.legalText?.[l] || null,
    })).filter(f => f.bienvenida || f.legal));
}

/* ─────────────────────── Link público de habitación ─────────────────────── */

export interface HabitacionVisitante {
  id: string; numero: string; estado: string; activa: boolean;
  estancia?: { id: string; huesped_nombre?: string; huesped_idioma?: string } | null;
}

/** RPC usada por /r/:numero: valida la habitación y trae la estadía activa. */
export async function obtenerHabitacionVisitante(numero: string): Promise<HabitacionVisitante | null> {
  const { data, error } = await db().rpc('obtener_habitacion', { p_numero: numero });
  oops(error);
  return (data as HabitacionVisitante | null) ?? null;
}

/* ─────────────────────────── Respaldo ─────────────────────────── */

/** JSON con todos los datos (equivale al exportAll de la v1). */
export async function exportarTodo(): Promise<string> {
  const [catalogo, eventos, habitaciones, huespedes, estadias, pedidos, ajustes] = await Promise.all([
    listarCatalogo(), listarEventos(), listarHabitaciones(), listarHuespedes(),
    listarEstadias(), listarPedidos(), listarAjustes(),
  ]);
  return JSON.stringify({
    categorias: catalogo.categorias, productos: catalogo.productos, eventos,
    habitaciones, huespedes, estadias, pedidos, ajustes,
  }, null, 2);
}
