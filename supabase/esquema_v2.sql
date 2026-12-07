-- ============================================================================
-- Esquema v2 relacional · Hostería Atahualpa Yupanqui Room Service
-- Pegar en: Supabase Dashboard -> SQL Editor -> Run
-- Requiere: esquema_v2.sql ejecutado una sola vez.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Tipos enum (valores en español)
-- ---------------------------------------------------------------------------
create type public.idioma as enum ('es', 'en', 'pt');
create type public.habitacion_tipo as enum ('simple', 'doble', 'triple', 'familiar', 'suite');
create type public.estado_habitacion as enum ('libre', 'ocupada', 'limpieza', 'mantenimiento', 'fuera');
create type public.estado_estadia as enum ('activa', 'finalizada');
create type public.tipo_evento as enum ('musica', 'gastronomia', 'bienestar', 'aventura', 'familia');
create type public.tipo_modificador as enum ('quitar', 'extra');
create type public.etiqueta as enum ('vegano', 'sin_gluten', 'picante', 'recomendado', 'lacteos', 'huevo', 'mariscos', 'frutos_secos');
create type public.alergeno as enum ('gluten', 'lacteos', 'huevo', 'mariscos', 'soja', 'frutos_secos', 'pescado', 'mostaza');
create type public.metodo_pago as enum ('efectivo', 'tarjeta', 'cargo_habitacion', 'mercadopago');
create type public.estado_pedido as enum ('pendiente', 'aceptado', 'preparacion', 'camino', 'entregado', 'cancelado');

-- ---------------------------------------------------------------------------
-- 2. Función de trigger para actualizado_en
-- ---------------------------------------------------------------------------
create or replace function public.tocar_actualizado_en()
returns trigger language plpgsql as $$
begin
  new.actualizado_en = now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Habitaciones, huéspedes y estadias
-- ---------------------------------------------------------------------------
create table public.habitaciones (
  id text primary key default gen_random_uuid()::text,
  numero text not null unique,
  piso smallint,
  tipo public.habitacion_tipo not null default 'doble',
  capacidad smallint not null default 2,
  estado public.estado_habitacion not null default 'libre',
  activa boolean not null default true,
  notas text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.huespedes (
  id text primary key default gen_random_uuid()::text,
  nombre_completo text not null,
  dni text,
  whatsapp text not null default '',
  email text,
  idioma public.idioma not null default 'es',
  notas text,
  creado_en timestamptz not null default now()
);

create table public.estadias (
  id text primary key default gen_random_uuid()::text,
  habitacion_id text not null references public.habitaciones (id) on delete cascade,
  huesped_id text not null references public.huespedes (id) on delete cascade,
  check_in timestamptz not null default now(),
  check_out timestamptz,
  estado public.estado_estadia not null default 'activa',
  notas text
);
create index estadias_habitacion_idx on public.estadias (habitacion_id);
create index estadias_huesped_idx on public.estadias (huesped_id);

-- ---------------------------------------------------------------------------
-- 4. Catálogo: categorías, productos y modificadores (con traducciones)
-- ---------------------------------------------------------------------------
create table public.categorias (
  id text primary key default gen_random_uuid()::text,
  url_imagen text,
  orden smallint not null default 0,
  disponible_desde time,
  disponible_hasta time,
  activa boolean not null default true,
  icono text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.categoria_traduccion (
  categoria_id text not null references public.categorias (id) on delete cascade,
  idioma public.idioma not null,
  nombre text not null,
  descripcion text,
  primary key (categoria_id, idioma)
);

create table public.productos (
  id text primary key default gen_random_uuid()::text,
  categoria_id text references public.categorias (id) on delete set null,
  url_imagen text,
  precio numeric(10, 2) not null default 0,
  etiquetas public.etiqueta[] not null default '{}',
  alergenos public.alergeno[] not null default '{}',
  disponible boolean not null default true,
  destacado boolean not null default false,
  preparacion_min smallint,
  orden smallint not null default 0,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index productos_categoria_idx on public.productos (categoria_id);

create table public.producto_traduccion (
  producto_id text not null references public.productos (id) on delete cascade,
  idioma public.idioma not null,
  nombre text not null,
  descripcion text,
  unidad text,
  primary key (producto_id, idioma)
);

create table public.modificadores (
  id text primary key default gen_random_uuid()::text,
  tipo public.tipo_modificador not null default 'extra',
  delta_precio numeric(10, 2) not null default 0,
  cantidad_max smallint
);

create table public.modificador_traduccion (
  modificador_id text not null references public.modificadores (id) on delete cascade,
  idioma public.idioma not null,
  nombre text not null,
  primary key (modificador_id, idioma)
);

create table public.producto_modificadores (
  producto_id text not null references public.productos (id) on delete cascade,
  modificador_id text not null references public.modificadores (id) on delete cascade,
  orden smallint not null default 0,
  primary key (producto_id, modificador_id)
);

-- ---------------------------------------------------------------------------
-- 5. Eventos de la agenda (con traducciones)
-- ---------------------------------------------------------------------------
create table public.eventos (
  id text primary key default gen_random_uuid()::text,
  tipo public.tipo_evento not null,
  url_imagen text,
  fecha date,                          -- fecha puntual; si es NULL usa dias_semana
  dias_semana smallint[],              -- 0 = domingo … 6 = sábado; NULL/vacío = todos
  hora_inicio time not null,
  hora_fin time,
  precio numeric(10, 2),               -- NULL/0 = sin cargo
  destacado boolean not null default false,
  activo boolean not null default true,
  orden smallint not null default 0,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.evento_traduccion (
  evento_id text not null references public.eventos (id) on delete cascade,
  idioma public.idioma not null,
  titulo text not null,
  descripcion text,
  lugar text,
  primary key (evento_id, idioma)
);

-- ---------------------------------------------------------------------------
-- 6. Pedidos (con snapshot de nombre/precio para la historia)
-- ---------------------------------------------------------------------------
create table public.pedidos (
  id text primary key default gen_random_uuid()::text,
  token uuid not null default gen_random_uuid(),
  habitacion_id text references public.habitaciones (id) on delete set null,
  estancia_id text references public.estadias (id) on delete set null,
  numero text not null,                 -- snapshot del número de habitación
  nombre_huesped text,
  subtotal numeric(10, 2) not null default 0,
  cargo_servicio numeric(10, 2) not null default 0,
  propina numeric(10, 2) not null default 0,
  total numeric(10, 2) not null default 0,
  metodo_pago public.metodo_pago not null default 'cargo_habitacion',
  estado public.estado_pedido not null default 'pendiente',
  notas text,
  hora_deseada time,
  creado_en timestamptz not null default now(),
  aceptado_en timestamptz,
  entregado_en timestamptz,
  motivo_cancelacion text
);
create unique index pedidos_token_idx on public.pedidos (token);
create index pedidos_estado_idx on public.pedidos (estado);
create index pedidos_creado_en_idx on public.pedidos (creado_en desc);

create table public.pedido_items (
  id uuid primary key default gen_random_uuid(),
  pedido_id text not null references public.pedidos (id) on delete cascade,
  producto_id text references public.productos (id) on delete set null,
  nombre text not null,                 -- snapshot del nombre del producto
  cantidad smallint not null default 1,
  precio_unitario numeric(10, 2) not null default 0,
  subtotal numeric(10, 2) not null default 0,
  nota text,
  modificadores jsonb not null default '[]'  -- snapshot [{name, priceDelta, qty}]
);
create index pedido_items_pedido_idx on public.pedido_items (pedido_id);

-- ---------------------------------------------------------------------------
-- 7. Ajustes (fila única + textos traducidos)
-- ---------------------------------------------------------------------------
create table public.ajustes (
  id integer primary key default 1 check (id = 1),  -- fila única
  whatsapp text not null default '',
  cargo_servicio numeric(10, 2) not null default 0,
  cargo_porcentaje numeric(5, 2) not null default 0,
  propinas numeric[] not null default '{0,10,15,20}',
  idiomas public.idioma[] not null default '{es,en,pt}',
  servicio_desde time not null default '07:00',
  servicio_hasta time not null default '01:00',
  int_restaurante text,
  int_recepcion text,
  wifi_nombre text,
  wifi_clave text,
  desayuno_horario text,
  direccion text,
  email text,
  telefono text,
  instagram text,
  facebook text,
  restaurante_horario text,
  skybar_horario text,
  actualizado_en timestamptz not null default now()
);

create table public.ajuste_traduccion (
  ajuste_id integer not null references public.ajustes (id) on delete cascade,
  idioma public.idioma not null,
  bienvenida text,
  legal text,
  primary key (ajuste_id, idioma)
);

-- ---------------------------------------------------------------------------
-- 8. Triggers actualizado_en
-- ---------------------------------------------------------------------------
create trigger habitaciones_actualizar before update on public.habitaciones
  for each row execute function public.tocar_actualizado_en();
create trigger categorias_actualizar before update on public.categorias
  for each row execute function public.tocar_actualizado_en();
create trigger productos_actualizar before update on public.productos
  for each row execute function public.tocar_actualizado_en();
create trigger eventos_actualizar before update on public.eventos
  for each row execute function public.tocar_actualizado_en();

-- ---------------------------------------------------------------------------
-- 9. Funciones RPC
-- ---------------------------------------------------------------------------
-- Alta de pedido atómica (pedido + ítems) desde el huésped.
-- SECURITY INVOKER: aplica RLS (anon tiene permiso de INSERT).
-- Nota RLS: el INSERT se hace SIN RETURNING porque bajo RLS para anon el
-- RETURNING dispara el chequeo del lado SELECT; id y token se generan antes.
create or replace function public.registrar_pedido(
  p_numero text,
  p_habitacion_id text default null,
  p_estancia_id text default null,
  p_nombre_huesped text default null,
  p_metodo_pago public.metodo_pago default 'cargo_habitacion',
  p_notas text default null,
  p_hora_deseada time default null,
  p_subtotal numeric default 0,
  p_cargo_servicio numeric default 0,
  p_propina numeric default 0,
  p_total numeric default 0,
  p_items jsonb default '[]'::jsonb   -- [{producto_id, nombre, cantidad, precio_unitario, subtotal, nota, modificadores:[{name,priceDelta,qty}]}]
) returns jsonb language plpgsql as $$
declare
  v_pedido_id text := gen_random_uuid()::text;
  v_token uuid := gen_random_uuid();
  v_item jsonb;
begin
  if p_numero is null or btrim(p_numero) = '' then
    raise exception 'El pedido necesita un numero de habitacion';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido no tiene items';
  end if;

  insert into public.pedidos (
    id, token, habitacion_id, numero, estancia_id, nombre_huesped, metodo_pago, notas,
    hora_deseada, subtotal, cargo_servicio, propina, total
  ) values (
    v_pedido_id, v_token,
    nullif(p_habitacion_id, ''), p_numero, nullif(p_estancia_id, ''), nullif(p_nombre_huesped, ''),
    p_metodo_pago, nullif(p_notas, ''), p_hora_deseada,
    coalesce(p_subtotal, 0), coalesce(p_cargo_servicio, 0), coalesce(p_propina, 0), coalesce(p_total, 0)
  );

  for v_item in select * from jsonb_array_elements(p_items) loop
    insert into public.pedido_items (
      pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal, nota, modificadores
    ) values (
      v_pedido_id,
      nullif(v_item ->> 'producto_id', ''),
      coalesce(v_item ->> 'nombre', 'Producto'),
      coalesce((v_item ->> 'cantidad')::smallint, 1),
      coalesce((v_item ->> 'precio_unitario')::numeric, 0),
      coalesce((v_item ->> 'subtotal')::numeric, 0),
      nullif(v_item ->> 'nota', ''),
      coalesce(v_item -> 'modificadores', '[]'::jsonb)
    );
  end loop;

  return jsonb_build_object('id', v_pedido_id, 'token', v_token);
end $$;

-- Seguimiento del pedido por token (el token es el secreto de un solo uso).
-- SECURITY DEFINER: único camino para que anon lea SU pedido sin exponer los demás.
create or replace function public.obtener_pedido(p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(p) || jsonb_build_object(
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'nombre', i.nombre, 'cantidad', i.cantidad,
        'precio_unitario', i.precio_unitario, 'subtotal', i.subtotal,
        'nota', i.nota, 'modificadores', i.modificadores
      ) order by i.id)
      from public.pedido_items i where i.pedido_id = p.id
    ), '[]'::jsonb)
  )
  from public.pedidos p
  where p.token = p_token;
$$;

-- Validación del link /r/:numero del huésped (devuelve habitación + estadía activa).
-- SECURITY DEFINER para no exponer huespedes/estadias enteros a anon.
create or replace function public.obtener_habitacion(p_numero text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', h.id, 'numero', h.numero, 'estado', h.estado, 'activa', h.activa,
    'estancia', (
      select jsonb_build_object(
        'id', e.id, 'huesped_nombre', g.nombre_completo, 'huesped_idioma', g.idioma
      )
      from public.estadias e
      join public.huespedes g on g.id = e.huesped_id
      where e.habitacion_id = h.id and e.estado = 'activa'
      order by e.check_in desc limit 1
    )
  )
  from public.habitaciones h
  where h.numero = p_numero;
$$;

-- Check-in transaccional: crea la estadía y ocupa la habitación.
create or replace function public.hacer_check_in(
  p_habitacion_id text, p_huesped_id text, p_notas text default null
) returns text language plpgsql as $$
declare v_estadia_id text;
begin
  if exists (
    select 1 from public.estadias
    where habitacion_id = p_habitacion_id and estado = 'activa'
  ) then
    raise exception 'La habitación % ya tiene una estadía activa', p_habitacion_id;
  end if;

  insert into public.estadias (habitacion_id, huesped_id, notas)
  values (p_habitacion_id, p_huesped_id, nullif(p_notas, ''))
  returning id into v_estadia_id;

  update public.habitaciones set estado = 'ocupada' where id = p_habitacion_id;
  return v_estadia_id;
end $$;

-- Check-out transaccional: cierra la estadía y manda la habitación a limpieza.
create or replace function public.hacer_check_out(p_habitacion_id text)
returns void language plpgsql as $$
begin
  update public.estadias
  set estado = 'finalizada', check_out = now()
  where habitacion_id = p_habitacion_id and estado = 'activa';

  update public.habitaciones set estado = 'limpieza' where id = p_habitacion_id;
end $$;

-- ---------------------------------------------------------------------------
-- 10. RLS: activada en todas las tablas + políticas
-- ---------------------------------------------------------------------------
alter table public.habitaciones enable row level security;
alter table public.huespedes enable row level security;
alter table public.estadias enable row level security;
alter table public.categorias enable row level security;
alter table public.categoria_traduccion enable row level security;
alter table public.productos enable row level security;
alter table public.producto_traduccion enable row level security;
alter table public.modificadores enable row level security;
alter table public.modificador_traduccion enable row level security;
alter table public.producto_modificadores enable row level security;
alter table public.eventos enable row level security;
alter table public.evento_traduccion enable row level security;
alter table public.pedidos enable row level security;
alter table public.pedido_items enable row level security;
alter table public.ajustes enable row level security;
alter table public.ajuste_traduccion enable row level security;

-- Lectura pública del catálogo (huésped sin login).
create policy "catalogo_lectura" on public.categorias for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.categoria_traduccion for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.productos for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.producto_traduccion for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.modificadores for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.modificador_traduccion for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.producto_modificadores for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.eventos for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.evento_traduccion for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.ajustes for select to anon, authenticated using (true);
create policy "catalogo_lectura" on public.ajuste_traduccion for select to anon, authenticated using (true);
create policy "habitaciones_lectura" on public.habitaciones for select to anon, authenticated using (true);

-- Gestión (panel admin, rol authenticated): escritura completa.
create policy "habitaciones_gestion" on public.habitaciones to authenticated
  using (true) with check (true);
create policy "huespedes_gestion" on public.huespedes to authenticated
  using (true) with check (true);
create policy "estadias_gestion" on public.estadias to authenticated
  using (true) with check (true);
create policy "categorias_gestion" on public.categorias to authenticated
  using (true) with check (true);
create policy "categorias_gestion" on public.categoria_traduccion to authenticated
  using (true) with check (true);
create policy "productos_gestion" on public.productos to authenticated
  using (true) with check (true);
create policy "productos_gestion" on public.producto_traduccion to authenticated
  using (true) with check (true);
create policy "modificadores_gestion" on public.modificadores to authenticated
  using (true) with check (true);
create policy "modificadores_gestion" on public.modificador_traduccion to authenticated
  using (true) with check (true);
create policy "modificadores_gestion" on public.producto_modificadores to authenticated
  using (true) with check (true);
create policy "eventos_gestion" on public.eventos to authenticated
  using (true) with check (true);
create policy "eventos_gestion" on public.evento_traduccion to authenticated
  using (true) with check (true);
create policy "ajustes_gestion" on public.ajustes to authenticated
  using (true) with check (true);
create policy "ajustes_gestion" on public.ajuste_traduccion to authenticated
  using (true) with check (true);

-- Pedidos: alta pública (huésped); lectura y gestión solo del admin.
create policy "pedidos_alta" on public.pedidos for insert to anon, authenticated with check (true);
create policy "pedidos_items_alta" on public.pedido_items for insert to anon, authenticated with check (true);
create policy "pedidos_gestion_lectura" on public.pedidos for select to authenticated using (true);
create policy "pedidos_gestion_cambio" on public.pedidos for update to authenticated
  using (true) with check (true);
create policy "pedidos_items_gestion_lectura" on public.pedido_items for select to authenticated using (true);
create policy "pedidos_items_gestion_cambio" on public.pedido_items for update to authenticated
  using (true) with check (true);

-- ---------------------------------------------------------------------------
-- 11. GRANT explícitos (Data API) y EXECUTE de funciones
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.habitaciones, public.categorias, public.categoria_traduccion,
  public.productos, public.producto_traduccion, public.modificadores,
  public.modificador_traduccion, public.producto_modificadores, public.eventos,
  public.evento_traduccion, public.ajustes, public.ajuste_traduccion to anon, authenticated;

grant insert on public.pedidos, public.pedido_items to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;

grant execute on function public.registrar_pedido(text, text, text, text, public.metodo_pago, text, time, numeric, numeric, numeric, numeric, jsonb) to anon, authenticated;
grant execute on function public.obtener_pedido(uuid) to anon, authenticated;
grant execute on function public.obtener_habitacion(text) to anon, authenticated;
grant execute on function public.hacer_check_in(text, text, text) to authenticated;
grant execute on function public.hacer_check_out(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 12. Realtime (el admin escucha cambios de pedidos en vivo)
-- ---------------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.pedidos;
exception
  when duplicate_object then null;
end $$;

-- ============================================================================
-- Fin esquema v2. A continuación: migracion_v2.sql (datos) y seed_v2.sql (opcional).
-- ============================================================================
