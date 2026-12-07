-- ============================================================================
-- Migración v2: JSON de app_collections -> tablas relacionales
-- Pegar en: Supabase Dashboard -> SQL Editor -> Run (después de esquema_v2.sql)
-- Es idempotente: puede correrse dos veces sin duplicar.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Habitaciones (status 'free'->'libre', 'occupied'->'ocupada', etc.)
-- ---------------------------------------------------------------------------
insert into public.habitaciones (id, numero, piso, tipo, capacidad, estado, activa, notas)
select
  h ->> 'id',
  h ->> 'number',
  (h ->> 'floor')::smallint,
  coalesce((h ->> 'type')::public.habitacion_tipo, 'doble'),
  coalesce((h ->> 'capacity')::smallint, 2),
  case h ->> 'status'
    when 'free' then 'libre'
    when 'occupied' then 'ocupada'
    when 'cleaning' then 'limpieza'
    when 'maintenance' then 'mantenimiento'
    else 'fuera'
  end::public.estado_habitacion,
  coalesce((h ->> 'active')::boolean, true),
  h ->> 'notes'
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) h
where a.key = 'rooms'
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Huéspedes
-- ---------------------------------------------------------------------------
insert into public.huespedes (id, nombre_completo, whatsapp, email, idioma, notas, creado_en)
select
  g ->> 'id',
  coalesce(g ->> 'fullName', 'Sin nombre'),
  coalesce(g ->> 'whatsapp', ''),
  nullif(g ->> 'email', ''),
  coalesce((g ->> 'language')::public.idioma, 'es'),
  g ->> 'notes',
  coalesce((g ->> 'createdAt')::timestamptz, now())
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) g
where a.key = 'guests'
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Estadias ('active'->'activa', 'checked_out'->'finalizada')
-- ---------------------------------------------------------------------------
insert into public.estadias (id, habitacion_id, huesped_id, check_in, check_out, estado, notas)
select
  e ->> 'id',
  e ->> 'roomId',
  e ->> 'guestId',
  coalesce((e ->> 'checkIn')::timestamptz, now()),
  (e ->> 'checkOut')::timestamptz,
  case when e ->> 'status' = 'active' then 'activa' else 'finalizada' end::public.estado_estadia,
  e ->> 'notes'
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) e
where a.key = 'stays'
  and (e ->> 'roomId') is not null
  and (e ->> 'guestId') is not null
  and exists (select 1 from public.habitaciones h where h.id = e ->> 'roomId')
  and exists (select 1 from public.huespedes g where g.id = e ->> 'guestId')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Categorías + traducciones
-- ---------------------------------------------------------------------------
insert into public.categorias (id, url_imagen, orden, disponible_desde, disponible_hasta, activa, icono)
select
  c ->> 'id',
  nullif(c ->> 'urlImagen', ''),
  coalesce((c ->> 'sort')::smallint, 0),
  (c ->> 'availableFrom')::time,
  (c ->> 'availableTo')::time,
  coalesce((c ->> 'active')::boolean, true),
  c ->> 'icon'
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) c
where a.key = 'categories'
on conflict (id) do nothing;

insert into public.categoria_traduccion (categoria_id, idioma, nombre, descripcion)
select
  c ->> 'id',
  l.idioma::public.idioma,
  c -> 'name' ->> l.idioma,
  nullif(c -> 'description' ->> l.idioma, '')
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) c
cross join (values ('es'), ('en'), ('pt')) as l (idioma)
where a.key = 'categories'
  and c -> 'name' ->> l.idioma is not null
on conflict (categoria_id, idioma) do nothing;

-- ---------------------------------------------------------------------------
-- Productos + traducciones
-- ---------------------------------------------------------------------------
insert into public.productos (id, categoria_id, url_imagen, precio, etiquetas, alergenos, disponible, destacado, preparacion_min, orden, creado_en, actualizado_en)
select
  p ->> 'id',
  nullif(p ->> 'categoryId', ''),
  nullif(p ->> 'urlImagen', ''),
  coalesce((p ->> 'price')::numeric, 0),
  coalesce((select array_agg(t ::public.etiqueta) from jsonb_array_elements_text(coalesce(p -> 'tags', '[]'::jsonb)) t), '{}'),
  coalesce((select array_agg(x ::public.alergeno) from jsonb_array_elements_text(coalesce(p -> 'allergens', '[]'::jsonb)) x), '{}'),
  coalesce((p ->> 'available')::boolean, true),
  coalesce((p ->> 'featured')::boolean, false),
  (p ->> 'prepMinutes')::smallint,
  coalesce((p ->> 'sort')::smallint, 0),
  coalesce((p ->> 'createdAt')::timestamptz, now()),
  coalesce((p ->> 'updatedAt')::timestamptz, now())
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) p
where a.key = 'products'
  and exists (select 1 from public.categorias c where c.id = p ->> 'categoryId')
on conflict (id) do nothing;

insert into public.producto_traduccion (producto_id, idioma, nombre, descripcion, unidad)
select
  p ->> 'id',
  l.idioma::public.idioma,
  p -> 'name' ->> l.idioma,
  nullif(p -> 'description' ->> l.idioma, ''),
  nullif(p -> 'unit' ->> l.idioma, '')
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) p
cross join (values ('es'), ('en'), ('pt')) as l (idioma)
where a.key = 'products'
  and p -> 'name' ->> l.idioma is not null
  and exists (select 1 from public.productos pr where pr.id = p ->> 'id')
on conflict (producto_id, idioma) do nothing;

-- ---------------------------------------------------------------------------
-- Modificadores embutidos -> tablas normalizadas
-- (los ids se comparten entre productos: 'm_sin_cebolla' etc.)
-- ---------------------------------------------------------------------------
insert into public.modificadores (id, tipo, delta_precio, cantidad_max)
select distinct on (m ->> 'id')
  m ->> 'id',
  case when m ->> 'type' = 'extra' then 'extra' else 'quitar' end::public.tipo_modificador,
  coalesce((m ->> 'priceDelta')::numeric, 0),
  (m ->> 'maxQty')::smallint
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) p
cross join lateral jsonb_array_elements(coalesce(p -> 'modifiers', '[]'::jsonb)) m
where a.key = 'products'
on conflict (id) do update
  set tipo = excluded.tipo,
      delta_precio = excluded.delta_precio,
      cantidad_max = excluded.cantidad_max;

insert into public.modificador_traduccion (modificador_id, idioma, nombre)
select distinct on (m ->> 'id', l.idioma)
  m ->> 'id',
  l.idioma::public.idioma,
  m -> 'name' ->> l.idioma
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) p
cross join lateral jsonb_array_elements(coalesce(p -> 'modifiers', '[]'::jsonb)) m
cross join (values ('es'), ('en'), ('pt')) as l (idioma)
where a.key = 'products'
  and m -> 'name' ->> l.idioma is not null
on conflict (modificador_id, idioma) do nothing;

insert into public.producto_modificadores (producto_id, modificador_id, orden)
select
  p ->> 'id',
  m.val ->> 'id',
  (m.o - 1)::smallint
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) p
cross join lateral jsonb_array_elements(coalesce(p -> 'modifiers', '[]'::jsonb)) with ordinality as m (val, o)
where a.key = 'products'
  and exists (select 1 from public.productos pr where pr.id = p ->> 'id')
  and exists (select 1 from public.modificadores mo where mo.id = m.val ->> 'id')
on conflict (producto_id, modificador_id) do nothing;

-- ---------------------------------------------------------------------------
-- Eventos + traducciones
-- ---------------------------------------------------------------------------
insert into public.eventos (id, tipo, url_imagen, fecha, dias_semana, hora_inicio, hora_fin, precio, destacado, activo, orden)
select
  e ->> 'id',
  (e ->> 'kind')::public.tipo_evento,
  nullif(e ->> 'urlImagen', ''),
  (e ->> 'date')::date,
  case when jsonb_array_length(coalesce(e -> 'weekdays', '[]'::jsonb)) > 0
    then (select array_agg((x #>> '{}')::smallint) from jsonb_array_elements(e -> 'weekdays') x)
  end,
  (e ->> 'start')::time,
  (e ->> 'end')::time,
  nullif((e ->> 'price')::numeric, 0),
  coalesce((e ->> 'featured')::boolean, false),
  coalesce((e ->> 'active')::boolean, true),
  coalesce((e ->> 'sort')::smallint, 0)
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) e
where a.key = 'events'
  and e ->> 'kind' in ('musica', 'gastronomia', 'bienestar', 'aventura', 'familia')
on conflict (id) do nothing;

insert into public.evento_traduccion (evento_id, idioma, titulo, descripcion, lugar)
select
  e ->> 'id',
  l.idioma::public.idioma,
  e -> 'title' ->> l.idioma,
  nullif(e -> 'description' ->> l.idioma, ''),
  nullif(e -> 'location' ->> l.idioma, '')
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) e
cross join (values ('es'), ('en'), ('pt')) as l (idioma)
where a.key = 'events'
  and e -> 'title' ->> l.idioma is not null
on conflict (evento_id, idioma) do nothing;

-- ---------------------------------------------------------------------------
-- Ajustes (objeto único de settings) + textos traducidos
-- ---------------------------------------------------------------------------
insert into public.ajustes (
  id, whatsapp, cargo_servicio, cargo_porcentaje, propinas, idiomas,
  servicio_desde, servicio_hasta, int_restaurante, int_recepcion,
  wifi_nombre, wifi_clave, desayuno_horario, direccion, email, telefono,
  instagram, facebook, restaurante_horario, skybar_horario
)
select
  1,
  coalesce(s ->> 'whatsappNumber', ''),
  coalesce((s ->> 'serviceFee')::numeric, 0),
  coalesce((s ->> 'serviceFeePercent')::numeric, 0),
  coalesce((select array_agg((x #>> '{}')::numeric) from jsonb_array_elements(coalesce(s -> 'tipOptions', '[]'::jsonb)) x), '{0,10,15,20}'),
  coalesce((select array_agg((x #>> '{}')::public.idioma) from jsonb_array_elements(coalesce(s -> 'enabledLangs', '[]'::jsonb)) x), '{es,en,pt}'),
  coalesce((s ->> 'roomServiceFrom')::time, '07:00'),
  coalesce((s ->> 'roomServiceTo')::time, '01:00'),
  s ->> 'restaurantExt',
  s ->> 'receptionExt',
  s ->> 'wifiName',
  s ->> 'wifiPassword',
  s ->> 'breakfastHours',
  s ->> 'address',
  s ->> 'email',
  s ->> 'phone',
  s ->> 'instagram',
  s ->> 'facebook',
  s ->> 'restaurantHours',
  s ->> 'skyBarHours'
from public.app_collections q
cross join lateral (select q.data as s) o
where q.key = 'settings';

insert into public.ajuste_traduccion (ajuste_id, idioma, bienvenida, legal)
select
  1,
  l.idioma::public.idioma,
  nullif(s -> 'welcomeText' ->> l.idioma, ''),
  nullif(s -> 'legalText' ->> l.idioma, '')
from public.app_collections q
cross join lateral (select q.data as s) o
cross join (values ('es'), ('en'), ('pt')) as l (idioma)
where q.key = 'settings'
  and (s -> 'welcomeText' ->> l.idioma is not null or s -> 'legalText' ->> l.idioma is not null)
on conflict (ajuste_id, idioma) do nothing;

-- ---------------------------------------------------------------------------
-- Pedidos + ítems (ids legacy 'ord_...' se conservan como texto)
-- ---------------------------------------------------------------------------
insert into public.pedidos (
  id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total,
  metodo_pago, estado, notas, hora_deseada, creado_en, aceptado_en,
  entregado_en, motivo_cancelacion, habitacion_id, estancia_id
)
select
  o ->> 'id',
  coalesce(o ->> 'roomNumber', '?'),
  nullif(o ->> 'guestName', ''),
  coalesce((o ->> 'subtotal')::numeric, 0),
  coalesce((o ->> 'serviceFee')::numeric, 0),
  coalesce((o ->> 'tip')::numeric, 0),
  coalesce((o ->> 'total')::numeric, 0),
  coalesce((o ->> 'paymentMethod')::public.metodo_pago, 'cargo_habitacion'),
  coalesce((o ->> 'status')::public.estado_pedido, 'pendiente'),
  nullif(o ->> 'notes', ''),
  (o ->> 'desiredTime')::time,
  coalesce((o ->> 'createdAt')::timestamptz, now()),
  (o ->> 'acceptedAt')::timestamptz,
  (o ->> 'deliveredAt')::timestamptz,
  nullif(o ->> 'cancelReason', ''),
  nullif(o ->> 'roomId', ''),
  nullif(o ->> 'stayId', '')
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) o
where a.key = 'orders'
on conflict (id) do nothing;

insert into public.pedido_items (
  pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal,
  nota, modificadores
)
select
  o ->> 'id',
  case when exists (select 1 from public.productos p where p.id = i ->> 'productId') then i ->> 'productId' end,
  coalesce(i ->> 'name', 'Producto'),
  coalesce((i ->> 'qty')::smallint, 1),
  coalesce((i ->> 'unitPrice')::numeric, 0),
  coalesce((i ->> 'subtotal')::numeric, 0),
  nullif(i ->> 'note', ''),
  coalesce(i -> 'modifiers', '[]'::jsonb)
from public.app_collections a
cross join lateral jsonb_array_elements(a.data) o
cross join lateral jsonb_array_elements(coalesce(o -> 'items', '[]'::jsonb)) i
where a.key = 'orders'
  and not exists (
    select 1 from public.pedido_items pi
    where pi.pedido_id = o ->> 'id' and coalesce(pi.nombre, '') = coalesce(i ->> 'name', 'Producto')
  );

-- ---------------------------------------------------------------------------
-- Verificación (los conteos nuevos deben coincidir con los del JSON)
-- ---------------------------------------------------------------------------
select 'habitaciones' as tabla, count(*) as filas from public.habitaciones
union all select 'huespedes', count(*) from public.huespedes
union all select 'estadias', count(*) from public.estadias
union all select 'categorias', count(*) from public.categorias
union all select 'productos', count(*) from public.productos
union all select 'modificadores', count(*) from public.modificadores
union all select 'eventos', count(*) from public.eventos
union all select 'pedidos', count(*) from public.pedidos
union all select 'pedido_items', count(*) from public.pedido_items
union all select 'ajustes', count(*) from public.ajustes;

-- ============================================================================
-- Si los conteos coinciden, corre limpieza_v2.sql (baja app_collections y rs_*).
-- ============================================================================
