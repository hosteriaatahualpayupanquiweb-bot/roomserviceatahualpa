-- ============================================================================
-- 10 Casos de uso completos · Hostería Atahualpa Yupanqui Room Service
-- Idempotente: limpia y recrea los registros demo_*, dejando intacto el catálogo.
-- ============================================================================

-- 0) Limpieza previa de casos demo
delete from public.pedido_items where pedido_id like 'demo_ord_%';
delete from public.pedidos where id like 'demo_ord_%';
delete from public.estadias where id like 'demo_stay_%';
delete from public.huespedes where id like 'demo_g_%';
update public.habitaciones set estado = 'libre', notas = null;

-- 1) 10 Huéspedes variados (ES / EN / PT)
insert into public.huespedes (id, nombre_completo, whatsapp, email, idioma, notas) values
  ('demo_g_1',  'Lucía Fernández',       '+54 9 381 512 4401', 'lucia.fernandez@gmail.com',  'es', 'Cliente frecuente · prefiere piso alto'),
  ('demo_g_2',  'Martín Echeverría',     '+54 9 11 6432 8890', 'm.echeverria@outlook.com',   'es', 'Alergia leve a mariscos'),
  ('demo_g_3',  'Camila & Tomás Ruiz',   '+54 9 351 409 1122', 'camila.ruiz@gmail.com',      'es', 'Aniversario · pidieron vista a las yungas'),
  ('demo_g_4',  'Sarah Jenkins',         '+1 415 890 3312',    'sarah.jenkins@icloud.com',   'en', 'Vegetarian · prefers English menu'),
  ('demo_g_5',  'Rafael Oliveira',       '+55 11 98421 7765',  'rafa.oliveira@uol.com.br',   'pt', 'Hóspede do Brasil · check-out tardio'),
  ('demo_g_6',  'Valentina Morales',     '+54 9 381 601 9933', 'valen.morales@gmail.com',    'es', 'Viaje de trabajo · factura A'),
  ('demo_g_7',  'Familia Sosa',          '+54 9 387 522 7741', 'sosa.familia@gmail.com',     'es', 'Con 2 niños · cuna solicitada'),
  ('demo_g_8',  'Diego Alarcón',         '+54 9 261 488 2201', 'diego.alarcon@gmail.com',    'es', 'Check-out realizado hoy a la mañana'),
  ('demo_g_9',  'Beatriz Mendes',        '+55 21 99120 3344',  'bia.mendes@gmail.com',       'pt', 'Check-out ontem · deixou avaliação 5★'),
  ('demo_g_10', 'Federico Paz',          '+54 9 381 477 6500', 'fede.paz@yahoo.com.ar',      'es', 'Reserva confirmada para el próximo viernes')
on conflict (id) do update set
  nombre_completo = excluded.nombre_completo,
  whatsapp = excluded.whatsapp,
  email = excluded.email,
  idioma = excluded.idioma,
  notas = excluded.notas;

-- 2) Estados de habitaciones (7 ocupadas, 2 limpieza, 1 mantenimiento, resto libres)
update public.habitaciones set estado = 'ocupada',       notas = 'Vista al cerro'                where id = 'room_2';
update public.habitaciones set estado = 'ocupada',       notas = 'Huésped frecuente'             where id = 'room_4';
update public.habitaciones set estado = 'ocupada',       notas = 'Decoración aniversario'        where id = 'room_7';
update public.habitaciones set estado = 'ocupada',       notas = 'Menú en inglés'                where id = 'room_9';
update public.habitaciones set estado = 'ocupada',       notas = 'Late check-out autorizado'     where id = 'room_12';
update public.habitaciones set estado = 'ocupada',       notas = null                            where id = 'room_15';
update public.habitaciones set estado = 'ocupada',       notas = 'Suite familiar con cuna'       where id = 'room_21';
update public.habitaciones set estado = 'limpieza',      notas = 'Salió Diego Alarcón 10:00'     where id = 'room_3';
update public.habitaciones set estado = 'limpieza',      notas = 'Repaso general'                where id = 'room_10';
update public.habitaciones set estado = 'mantenimiento', notas = 'Revisión aire acondicionado'   where id = 'room_18';

-- 3) Estadías (7 activas + 2 finalizadas)
insert into public.estadias (id, habitacion_id, huesped_id, check_in, check_out, estado, notas) values
  ('demo_stay_1', 'room_4',  'demo_g_1', now() - interval '2 days', null, 'activa', 'Estadía de 4 noches'),
  ('demo_stay_2', 'room_2',  'demo_g_2', now() - interval '1 day',  null, 'activa', null),
  ('demo_stay_3', 'room_7',  'demo_g_3', now() - interval '1 day',  null, 'activa', 'Pack bienvenida entregado'),
  ('demo_stay_4', 'room_9',  'demo_g_4', now() - interval '3 days', null, 'activa', null),
  ('demo_stay_5', 'room_12', 'demo_g_5', now() - interval '2 days', null, 'activa', null),
  ('demo_stay_6', 'room_15', 'demo_g_6', now() - interval '6 hours', null, 'activa', 'Check-in temprano'),
  ('demo_stay_7', 'room_21', 'demo_g_7', now() - interval '1 day',  null, 'activa', null),
  ('demo_stay_8', 'room_3',  'demo_g_8', now() - interval '3 days', now() - interval '3 hours', 'finalizada', 'Sin consumos pendientes'),
  ('demo_stay_9', 'room_10', 'demo_g_9', now() - interval '4 days', now() - interval '1 day',   'finalizada', 'Pagó en recepción');

-- 4) 10 Pedidos (casos de uso completos: hoy + días previos, todos los estados y pagos)
-- Caso 1: Hab 4 (Lucía) · HOY · PENDIENTE (recién llegado) · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, notas, creado_en)
values ('demo_ord_1', 'room_4', 'demo_stay_1', '4', 'Lucía Fernández', 15600, 0, 0, 15600, 'cargo_habitacion', 'pendiente', 'Sin cebolla en el sándwich, por favor', now() - interval '6 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal, nota) values
  ('demo_ord_1', 'prod_sand_bondiola', 'Sándwich de Bondiola', 1, 9500, 9500, 'Sin cebolla'),
  ('demo_ord_1', 'prod_emp_carne',     'Empanadas de Carne y Pollo', 2, 1600, 3200, null),
  ('demo_ord_1', 'prod_agua',          'Agua con o sin gas', 1, 2900, 2900, 'Sin gas');

-- Caso 2: Hab 21 (Familia Sosa) · HOY · ACEPTADO · Efectivo
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, notas, creado_en, aceptado_en)
values ('demo_ord_2', 'room_21', 'demo_stay_7', '21', 'Familia Sosa', 23700, 0, 0, 23700, 'efectivo', 'aceptado', 'Pagan con billete de $20.000 + $5.000', now() - interval '15 minutes', now() - interval '12 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_2', 'prod_pizz_especial', 'Pizzeta Especial', 1, 7500, 7500),
  ('demo_ord_2', 'prod_hamb_gourmet',  'Hamburguesas Gourmet', 1, 10000, 10000),
  ('demo_ord_2', 'prod_coca',          'Gaseosas Línea Coca-Cola', 2, 3100, 6200);

-- Caso 3: Hab 7 (Camila & Tomás) · HOY · EN COCINA (preparacion) · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, notas, creado_en, aceptado_en)
values ('demo_ord_3', 'room_7', 'demo_stay_3', '7', 'Camila & Tomás Ruiz', 24000, 0, 0, 24000, 'cargo_habitacion', 'preparacion', 'Dos copas para la cerveza', now() - interval '26 minutes', now() - interval '22 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_3', 'prod_rabas',   'Rabas', 1, 18000, 18000),
  ('demo_ord_3', 'prod_cerveza', 'Cerveza Corona', 1, 6000, 6000);

-- Caso 4: Hab 9 (Sarah Jenkins) · HOY · EN CAMINO · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, notas, creado_en, aceptado_en)
values ('demo_ord_4', 'room_9', 'demo_stay_4', '9', 'Sarah Jenkins', 11300, 0, 0, 11300, 'cargo_habitacion', 'camino', 'Knock gently please', now() - interval '38 minutes', now() - interval '35 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_4', 'prod_hamb_veggie', 'Hamburguesas Veggie', 1, 8500, 8500),
  ('demo_ord_4', 'prod_agua',        'Agua con o sin gas', 1, 2800, 2800);

-- Caso 5: Hab 4 (Lucía, 2do pedido hoy) · HOY · ENTREGADO · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, creado_en, aceptado_en, entregado_en)
values ('demo_ord_5', 'room_4', 'demo_stay_1', '4', 'Lucía Fernández', 6300, 0, 0, 6300, 'cargo_habitacion', 'entregado', now() - interval '2 hours', now() - interval '115 minutes', now() - interval '90 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_5', 'prod_canastitas', 'Canastitas de Choclo', 2, 1600, 3200),
  ('demo_ord_5', 'prod_tonica',     'Agua Tónica', 1, 3100, 3100);

-- Caso 6: Hab 12 (Rafael Oliveira) · HOY · ENTREGADO · Efectivo
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, creado_en, aceptado_en, entregado_en)
values ('demo_ord_6', 'room_12', 'demo_stay_5', '12', 'Rafael Oliveira', 15000, 0, 0, 15000, 'efectivo', 'entregado', now() - interval '3 hours', now() - interval '175 minutes', now() - interval '145 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_6', 'prod_sand_ternera', 'Sándwich de Ternera y Queso', 1, 9000, 9000),
  ('demo_ord_6', 'prod_cerveza',      'Cerveza Corona', 1, 6000, 6000);

-- Caso 7: Hab 15 (Valentina Morales) · HOY · CANCELADO · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, motivo_cancelacion, creado_en)
values ('demo_ord_7', 'room_15', 'demo_stay_6', '15', 'Valentina Morales', 7500, 0, 0, 7500, 'cargo_habitacion', 'cancelado', 'La huésped decidió bajar al restaurante', now() - interval '4 hours');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_7', 'prod_sand_miga', 'Sándwich de Miga de Jamón y Queso', 1, 7500, 7500);

-- Caso 8: Hab 4 (Lucía, 3er pedido en su estadía) · AYER · ENTREGADO · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, creado_en, aceptado_en, entregado_en)
values ('demo_ord_8', 'room_4', 'demo_stay_1', '4', 'Lucía Fernández', 13100, 0, 0, 13100, 'cargo_habitacion', 'entregado', now() - interval '1 day', now() - interval '23 hours 50 minutes', now() - interval '23 hours 20 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_8', 'prod_hamb_gourmet', 'Hamburguesas Gourmet', 1, 10000, 10000),
  ('demo_ord_8', 'prod_coca',         'Gaseosas Línea Coca-Cola', 1, 3100, 3100);

-- Caso 9: Hab 12 (Rafael Oliveira, 2do pedido) · HACE 2 DÍAS · ENTREGADO · Cargo a habitación
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, creado_en, aceptado_en, entregado_en)
values ('demo_ord_9', 'room_12', 'demo_stay_5', '12', 'Rafael Oliveira', 10500, 0, 0, 10500, 'cargo_habitacion', 'entregado', now() - interval '2 days', now() - interval '47 hours 50 minutes', now() - interval '47 hours 25 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_9', 'prod_pizz_comun', 'Pizzeta Común', 1, 7000, 7000),
  ('demo_ord_9', 'prod_agua_sab',   'Agua Saborizada', 1, 3500, 3500);

-- Caso 10: Hab 2 (Martín Echeverría) · HACE 3 DÍAS · ENTREGADO · Efectivo
insert into public.pedidos (id, habitacion_id, estancia_id, numero, nombre_huesped, subtotal, cargo_servicio, propina, total, metodo_pago, estado, creado_en, aceptado_en, entregado_en)
values ('demo_ord_10', 'room_2', 'demo_stay_2', '2', 'Martín Echeverría', 15500, 0, 0, 15500, 'efectivo', 'entregado', now() - interval '3 days', now() - interval '71 hours 50 minutes', now() - interval '71 hours 20 minutes');
insert into public.pedido_items (pedido_id, producto_id, nombre, cantidad, precio_unitario, subtotal) values
  ('demo_ord_10', 'prod_sand_bondiola', 'Sándwich de Bondiola', 1, 9500, 9500),
  ('demo_ord_10', 'prod_cerveza',       'Cerveza Corona', 1, 6000, 6000);

-- Verificación rápida
select
  (select count(*) from public.habitaciones where estado = 'ocupada') as habitaciones_ocupadas,
  (select count(*) from public.huespedes where id like 'demo_g_%') as huespedes_demo,
  (select count(*) from public.estadias where estado = 'activa') as estadias_activas,
  (select count(*) from public.pedidos where id like 'demo_ord_%') as pedidos_demo;
