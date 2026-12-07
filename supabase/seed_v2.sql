-- ============================================================================
-- Seed v2 · catálogo canónico en español (idempotente)
-- Hace falta solo en una base VACÍA; migracion_v2.sql cubre los datos existentes.
-- Regenerar con: npx tsx scripts/generar-seed.ts
-- ============================================================================

-- Habitaciones
insert into public.habitaciones (id, numero, piso, tipo, capacidad, estado, activa) values
  ('room_1', '1', 1, 'doble', 2, 'libre', true),
  ('room_2', '2', 1, 'doble', 2, 'libre', true),
  ('room_3', '3', 1, 'doble', 2, 'libre', true),
  ('room_4', '4', 1, 'doble', 2, 'libre', true),
  ('room_5', '5', 1, 'doble', 2, 'libre', true),
  ('room_6', '6', 1, 'doble', 2, 'libre', true),
  ('room_7', '7', 1, 'doble', 2, 'libre', true),
  ('room_8', '8', 1, 'doble', 2, 'libre', true),
  ('room_9', '9', 1, 'doble', 2, 'libre', true),
  ('room_10', '10', 1, 'doble', 2, 'libre', true),
  ('room_11', '11', 2, 'triple', 3, 'libre', true),
  ('room_12', '12', 2, 'triple', 3, 'libre', true),
  ('room_13', '13', 2, 'triple', 3, 'libre', true),
  ('room_14', '14', 2, 'triple', 3, 'libre', true),
  ('room_15', '15', 2, 'triple', 3, 'libre', true),
  ('room_16', '16', 2, 'triple', 3, 'libre', true),
  ('room_17', '17', 2, 'triple', 3, 'libre', true),
  ('room_18', '18', 2, 'familiar', 4, 'libre', true),
  ('room_19', '19', 3, 'familiar', 4, 'libre', true),
  ('room_20', '20', 3, 'familiar', 4, 'libre', true),
  ('room_21', '21', 3, 'familiar', 4, 'libre', true),
  ('room_22', '22', 3, 'familiar', 4, 'libre', true),
  ('room_23', '23', 3, 'suite', 4, 'libre', true),
  ('room_24', '24', 3, 'suite', 4, 'libre', true),
  ('room_25', '25', 3, 'suite', 4, 'libre', true)
on conflict do nothing;

-- Categorías
insert into public.categorias (id, url_imagen, orden, disponible_desde, disponible_hasta, activa, icono) values
  ('cat_entradas', '/img/menu/empanadas.jpg', 1, '07:00', '01:00', true, null),
  ('cat_sandwiches', '/img/menu/sandwich-lomo.jpg', 2, '07:00', '01:00', true, null),
  ('cat_hamburguesas', '/img/menu/hamburguesa-gourmet.jpg', 3, '11:00', '01:00', true, null),
  ('cat_pizzetas', '/img/menu/pizzeta-especial.jpg', 4, '11:00', '01:00', true, null),
  ('cat_beb', '/img/menu/cerveza.jpg', 5, '07:00', '01:00', true, null)
on conflict do nothing;

-- Categorías · textos es/en/pt
insert into public.categoria_traduccion (categoria_id, idioma, nombre, descripcion) values
  ('cat_entradas', 'es', 'Para picar', 'Empanadas, picadas y clásicos para compartir'),
  ('cat_entradas', 'en', 'To share', 'Empanadas, snack boards and northern classics'),
  ('cat_entradas', 'pt', 'Para petiscar', 'Empanadas, tábuas e clássicos do norte'),
  ('cat_sandwiches', 'es', 'Sándwiches', 'En pan casero, recién armados'),
  ('cat_sandwiches', 'en', 'Sandwiches', 'On house-made bread, made to order'),
  ('cat_sandwiches', 'pt', 'Sanduíches', 'No pão caseiro, feitos na hora'),
  ('cat_hamburguesas', 'es', 'Hamburguesas', 'Medallones propios, con papas'),
  ('cat_hamburguesas', 'en', 'Burgers', 'Our own patties, served with fries'),
  ('cat_hamburguesas', 'pt', 'Hambúrgueres', 'Carne própria, com batatas'),
  ('cat_pizzetas', 'es', 'Pizzetas', 'Masa de molde, 4 porciones'),
  ('cat_pizzetas', 'en', 'Pizzettas', 'Pan-style dough, 4 slices'),
  ('cat_pizzetas', 'pt', 'Pizzetas', 'Massa de forma, 4 fatias'),
  ('cat_beb', 'es', 'Bebidas', 'Bien frías, directo a tu habitación'),
  ('cat_beb', 'en', 'Drinks', 'Ice-cold, straight to your room'),
  ('cat_beb', 'pt', 'Bebidas', 'Bem geladas, direto ao quarto')
on conflict do nothing;

-- Modificadores
insert into public.modificadores (id, tipo, delta_precio, cantidad_max) values
  ('m_sin_panceta', 'quitar', 0, null),
  ('m_sin_cebolla', 'quitar', 0, null),
  ('m_sin_tomate', 'quitar', 0, null),
  ('m_extra_queso', 'extra', 1200, null),
  ('m_pan_sg', 'extra', 1500, null),
  ('m_sin_oregano', 'quitar', 0, null),
  ('m_extra_ing', 'extra', 1500, null),
  ('m_sin_hielo', 'quitar', 0, null),
  ('m_vaso_extra', 'extra', 0, null)
on conflict do nothing;

-- Modificadores · textos es/en/pt
insert into public.modificador_traduccion (modificador_id, idioma, nombre) values
  ('m_sin_panceta', 'es', 'Sin panceta'),
  ('m_sin_panceta', 'en', 'No bacon'),
  ('m_sin_panceta', 'pt', 'Sem bacon'),
  ('m_sin_cebolla', 'es', 'Sin cebolla'),
  ('m_sin_cebolla', 'en', 'No onion'),
  ('m_sin_cebolla', 'pt', 'Sem cebola'),
  ('m_sin_tomate', 'es', 'Sin tomate'),
  ('m_sin_tomate', 'en', 'No tomato'),
  ('m_sin_tomate', 'pt', 'Sem tomate'),
  ('m_extra_queso', 'es', 'Extra queso'),
  ('m_extra_queso', 'en', 'Extra cheese'),
  ('m_extra_queso', 'pt', 'Queijo extra'),
  ('m_pan_sg', 'es', 'Pan sin gluten'),
  ('m_pan_sg', 'en', 'Gluten-free bread'),
  ('m_pan_sg', 'pt', 'Pão sem glúten'),
  ('m_sin_oregano', 'es', 'Sin orégano'),
  ('m_sin_oregano', 'en', 'No oregano'),
  ('m_sin_oregano', 'pt', 'Sem orégano'),
  ('m_extra_ing', 'es', 'Extra mozzarella'),
  ('m_extra_ing', 'en', 'Extra mozzarella'),
  ('m_extra_ing', 'pt', 'Muçarela extra'),
  ('m_sin_hielo', 'es', 'Sin hielo'),
  ('m_sin_hielo', 'en', 'No ice'),
  ('m_sin_hielo', 'pt', 'Sem gelo'),
  ('m_vaso_extra', 'es', 'Vaso extra'),
  ('m_vaso_extra', 'en', 'Extra glass'),
  ('m_vaso_extra', 'pt', 'Copo extra')
on conflict do nothing;

-- Productos
insert into public.productos (id, categoria_id, url_imagen, precio, etiquetas, alergenos, disponible, destacado, preparacion_min, orden) values
  ('prod_emp_carne', 'cat_entradas', '/img/menu/empanadas.jpg', 1600, array['recomendado'::public.etiqueta], array['gluten','huevo'::public.alergeno], true, true, 20, 1),
  ('prod_canastitas', 'cat_entradas', '/img/menu/canastitas-choclo.jpg', 1600, array['recomendado'::public.etiqueta], array['gluten','lacteos'::public.alergeno], true, false, 20, 2),
  ('prod_rabas', 'cat_entradas', '/img/menu/rabas.jpg', 18000, '{}', array['gluten','mariscos','huevo'::public.alergeno], true, false, 25, 3),
  ('prod_picada', 'cat_entradas', '/img/menu/picada.jpg', 22000, array['recomendado'::public.etiqueta], array['lacteos','gluten'::public.alergeno], true, true, 15, 4),
  ('prod_volcan', 'cat_entradas', '/img/menu/volcan-papas.jpg', 9000, '{}', array['lacteos'::public.alergeno], true, false, 20, 5),
  ('prod_sand_miga', 'cat_sandwiches', '/img/menu/sandwich-miga.jpg', 7500, '{}', array['gluten','lacteos'::public.alergeno], true, false, 10, 1),
  ('prod_sand_ternera', 'cat_sandwiches', '/img/menu/sandwich-ternera.jpg', 9000, '{}', array['gluten','lacteos'::public.alergeno], true, false, 20, 2),
  ('prod_sand_bondiola', 'cat_sandwiches', '/img/menu/sandwich-bondiola.jpg', 9500, array['recomendado'::public.etiqueta], array['gluten','lacteos','huevo'::public.alergeno], true, true, 20, 3),
  ('prod_sand_lomo', 'cat_sandwiches', '/img/menu/sandwich-lomo.jpg', 10000, array['recomendado'::public.etiqueta], array['gluten','lacteos'::public.alergeno], true, true, 20, 4),
  ('prod_hamb_gourmet', 'cat_hamburguesas', '/img/menu/hamburguesa-gourmet.jpg', 10000, array['recomendado'::public.etiqueta], array['gluten','lacteos','huevo'::public.alergeno], true, true, 25, 1),
  ('prod_hamb_veggie', 'cat_hamburguesas', '/img/menu/hamburguesa-veggie.jpg', 8500, array['vegano'::public.etiqueta], array['gluten'::public.alergeno], true, false, 25, 2),
  ('prod_pizz_comun', 'cat_pizzetas', '/img/menu/pizzeta-comun.jpg', 7000, '{}', array['gluten','lacteos'::public.alergeno], true, false, 20, 1),
  ('prod_pizz_especial', 'cat_pizzetas', '/img/menu/pizzeta-especial.jpg', 7500, '{}', array['gluten','lacteos'::public.alergeno], true, false, 20, 2),
  ('prod_pizz_fugazzeta', 'cat_pizzetas', '/img/menu/pizzeta-fugazzeta.jpg', 7500, '{}', array['gluten','lacteos'::public.alergeno], true, false, 20, 3),
  ('prod_pizz_ternera', 'cat_pizzetas', '/img/menu/pizzeta-ternera.jpg', 9000, '{}', array['gluten','lacteos'::public.alergeno], true, false, 20, 4),
  ('prod_pizz_rucula', 'cat_pizzetas', '/img/menu/pizzeta-rucula.jpg', 9000, array['recomendado'::public.etiqueta], array['gluten','lacteos'::public.alergeno], true, true, 20, 5),
  ('prod_cerveza', 'cat_beb', '/img/menu/cerveza.jpg', 6000, '{}', array['gluten'::public.alergeno], true, false, 5, 1),
  ('prod_agua', 'cat_beb', '/img/menu/agua.jpg', 2800, '{}', '{}', true, false, 5, 2),
  ('prod_agua_sab', 'cat_beb', '/img/menu/agua-saborizada.jpg', 3500, '{}', '{}', true, false, 5, 3),
  ('prod_coca', 'cat_beb', '/img/menu/coca.jpg', 3100, '{}', '{}', true, false, 5, 4),
  ('prod_pepsi', 'cat_beb', '/img/menu/pepsi.jpg', 3100, '{}', '{}', true, false, 5, 5),
  ('prod_tonica', 'cat_beb', '/img/menu/tonica.jpg', 3100, '{}', '{}', true, false, 5, 6)
on conflict do nothing;

-- Productos · textos es/en/pt
insert into public.producto_traduccion (producto_id, idioma, nombre, descripcion, unidad) values
  ('prod_emp_carne', 'es', 'Empanadas de Carne y Pollo', 'De carne y de pollo, cortadas a cuchillo, con repulgue a mano. Horneadas.', 'unidad'),
  ('prod_emp_carne', 'en', 'Beef & Chicken Empanadas', 'Beef and chicken, knife-cut, hand-crimped and baked.', 'each'),
  ('prod_emp_carne', 'pt', 'Empanadas de Carne e Frango', 'De carne e frango, cortadas na faca, assadas.', 'unidade'),
  ('prod_canastitas', 'es', 'Canastitas de Choclo', 'Hojaldre crocante relleno de humita cremosa y queso gratinado.', 'unidad'),
  ('prod_canastitas', 'en', 'Sweetcorn Tartlets', 'Crisp puff pastry filled with creamy humita and melted cheese.', 'each'),
  ('prod_canastitas', 'pt', 'Cestinhas de Choclo', 'Massa folhada com recheio cremoso de milho e queijo.', 'unidade'),
  ('prod_rabas', 'es', 'Rabas', 'Anillos de calamar rebozados, limón y alioli de la casa.', 'para compartir'),
  ('prod_rabas', 'en', 'Fried calamari', 'Battered squid rings with lemon and house aioli.', 'to share'),
  ('prod_rabas', 'pt', 'Lula à dorê', 'Anéis de lula empanados, limão e aioli.', 'para compartilhar'),
  ('prod_picada', 'es', 'Picada de Fiambres', 'Selección de fiambres y quesos regionales, aceitunas y pan.', 'para compartir'),
  ('prod_picada', 'en', 'Charcuterie Board', 'Cured meats, regional cheeses, olives and bread.', 'to share'),
  ('prod_picada', 'pt', 'Tábua de Fiambres', 'Frios, queijos regionais, azeitonas e pão.', 'para compartilhar'),
  ('prod_volcan', 'es', 'Volcán de Papas', 'Papas fritas bañadas en cheddar, panceta crocante y verdeo.', 'para compartir'),
  ('prod_volcan', 'en', 'Loaded Fries', 'Fries topped with cheddar, crispy bacon and spring onion.', 'to share'),
  ('prod_volcan', 'pt', 'Vulcão de Batatas', 'Batatas com cheddar, bacon crocante e cebolinha.', 'para compartilhar'),
  ('prod_sand_miga', 'es', 'Sándwich de Miga de Jamón y Queso', 'Jamón cocido y queso en pan de miga fino. Triples.', 'unidad'),
  ('prod_sand_miga', 'en', 'Ham & Cheese Crustless Sandwich', 'Ham and cheese on thin crustless bread.', 'each'),
  ('prod_sand_miga', 'pt', 'Sanduíche de Miga de Presunto e Queijo', 'Presunto e queijo no pão de forma fino.', 'unidade'),
  ('prod_sand_ternera', 'es', 'Sándwich de Ternera y Queso', 'Ternera braseada y queso derretido en pan casero.', 'unidad'),
  ('prod_sand_ternera', 'en', 'Veal & Cheese Sandwich', 'Braised veal with melted cheese on house bread.', 'each'),
  ('prod_sand_ternera', 'pt', 'Sanduíche de Vitela e Queijo', 'Vitela braseada e queijo no pão caseiro.', 'unidade'),
  ('prod_sand_bondiola', 'es', 'Sándwich de Bondiola', 'Bondiola, verduras salteadas, queso y huevo a la plancha.', 'unidad'),
  ('prod_sand_bondiola', 'en', 'Pulled Pork Sandwich', 'Pork shoulder, sautéed vegetables, cheese and fried egg.', 'each'),
  ('prod_sand_bondiola', 'pt', 'Sanduíche de Bondiola', 'Copa lombo, legumes salteados, queijo e ovo.', 'unidade'),
  ('prod_sand_lomo', 'es', 'Sándwich de Lomo', 'Lomo a la plancha, rúcula, queso y tomate.', 'unidad'),
  ('prod_sand_lomo', 'en', 'Steak Sandwich', 'Grilled tenderloin, arugula, cheese and tomato.', 'each'),
  ('prod_sand_lomo', 'pt', 'Sanduíche de Lomo', 'Filé grelhado, rúcula, queijo e tomate.', 'unidade'),
  ('prod_hamb_gourmet', 'es', 'Hamburguesas Gourmet', 'Doble medallón, cheddar, panceta, lechuga, tomate y salsa de la casa.', 'unidad'),
  ('prod_hamb_gourmet', 'en', 'Gourmet Burgers', 'Double patty, cheddar, bacon, lettuce, tomato and house sauce.', 'each'),
  ('prod_hamb_gourmet', 'pt', 'Hambúrgueres Gourmet', 'Duplo, cheddar, bacon, alface, tomate e molho da casa.', 'unidade'),
  ('prod_hamb_veggie', 'es', 'Hamburguesas Veggie', 'Medallón de legumbres y quinoa, palta, tomate y hojas verdes.', 'unidad'),
  ('prod_hamb_veggie', 'en', 'Veggie Burgers', 'Legume & quinoa patty, avocado, tomato and greens.', 'each'),
  ('prod_hamb_veggie', 'pt', 'Hambúrgueres Veggie', 'Hambúrguer de grãos e quinoa, abacate e folhas.', 'unidade'),
  ('prod_pizz_comun', 'es', 'Pizzeta Común', 'Salsa de tomate, mozzarella y orégano.', '4 porciones'),
  ('prod_pizz_comun', 'en', 'Classic Pizzetta', 'Tomato sauce, mozzarella and oregano.', '4 slices'),
  ('prod_pizz_comun', 'pt', 'Pizzeta Comum', 'Molho de tomate, muçarela e orégano.', '4 pedaços'),
  ('prod_pizz_especial', 'es', 'Pizzeta Especial', 'Mozzarella, jamón, morrones asados y aceitunas.', '4 porciones'),
  ('prod_pizz_especial', 'en', 'Special Pizzetta', 'Mozzarella, ham, roasted peppers and olives.', '4 slices'),
  ('prod_pizz_especial', 'pt', 'Pizzeta Especial', 'Muçarela, presunto, pimentões e azeitonas.', '4 pedaços'),
  ('prod_pizz_fugazzeta', 'es', 'Pizzeta Fugazzeta', 'Mucha mozzarella y cebolla dorada. Un clásico porteño.', '4 porciones'),
  ('prod_pizz_fugazzeta', 'en', 'Fugazzeta', 'Loads of mozzarella and golden onion. A Buenos Aires classic.', '4 slices'),
  ('prod_pizz_fugazzeta', 'pt', 'Pizzeta Fugazzeta', 'Muita muçarela e cebola dourada.', '4 pedaços'),
  ('prod_pizz_ternera', 'es', 'Pizzeta de Ternera', 'Ternera desmechada, mozzarella y salsa criolla.', '4 porciones'),
  ('prod_pizz_ternera', 'en', 'Veal Pizzetta', 'Shredded veal, mozzarella and criolla salsa.', '4 slices'),
  ('prod_pizz_ternera', 'pt', 'Pizzeta de Vitela', 'Vitela desfiada, muçarela e molho crioulo.', '4 pedaços'),
  ('prod_pizz_rucula', 'es', 'Pizzeta de Rúcula y Jamón Crudo', 'Mozzarella, jamón crudo, rúcula fresca y lascas de parmesano.', '4 porciones'),
  ('prod_pizz_rucula', 'en', 'Arugula & Prosciutto Pizzetta', 'Mozzarella, prosciutto, fresh arugula and parmesan.', '4 slices'),
  ('prod_pizz_rucula', 'pt', 'Pizzeta de Rúcula e Presunto Cru', 'Muçarela, presunto cru, rúcula e parmesão.', '4 pedaços'),
  ('prod_cerveza', 'es', 'Cerveza Corona', 'Porrón con lima.', '330 ml'),
  ('prod_cerveza', 'en', 'Corona beer', 'Bottle, served with lime.', '330 ml'),
  ('prod_cerveza', 'pt', 'Cerveja Corona', 'Long neck com limão.', '330 ml'),
  ('prod_agua', 'es', 'Agua con o sin gas', 'Con o sin gas.', '500 ml'),
  ('prod_agua', 'en', 'Still or Sparkling Water', 'Still or sparkling.', '500 ml'),
  ('prod_agua', 'pt', 'Água com ou sem gás', 'Com ou sem gás.', '500 ml'),
  ('prod_agua_sab', 'es', 'Agua Saborizada', 'Pomelo, limón o manzana.', '500 ml'),
  ('prod_agua_sab', 'en', 'Flavoured Water', 'Grapefruit, lemon or apple.', '500 ml'),
  ('prod_agua_sab', 'pt', 'Água Saborizada', 'Toranja, limão ou maçã.', '500 ml'),
  ('prod_coca', 'es', 'Gaseosas Línea Coca-Cola', 'Coca-Cola, Sprite o Fanta.', '375 ml'),
  ('prod_coca', 'en', 'Coca-Cola Soft Drinks', 'Coca-Cola, Sprite or Fanta.', '375 ml'),
  ('prod_coca', 'pt', 'Refrigerantes Linha Coca-Cola', 'Coca-Cola, Sprite ou Fanta.', '375 ml'),
  ('prod_pepsi', 'es', 'Gaseosas Línea Pepsi', 'Pepsi, 7Up o Mirinda.', '375 ml'),
  ('prod_pepsi', 'en', 'Pepsi Soft Drinks', 'Pepsi, 7Up or Mirinda.', '375 ml'),
  ('prod_pepsi', 'pt', 'Refrigerantes Linha Pepsi', 'Pepsi, 7Up ou Mirinda.', '375 ml'),
  ('prod_tonica', 'es', 'Agua Tónica', 'Ideal para acompañar con hielo y limón.', '350 ml'),
  ('prod_tonica', 'en', 'Tonic Water', 'Great over ice with lemon.', '350 ml'),
  ('prod_tonica', 'pt', 'Água Tônica', 'Ótima com gelo e limão.', '350 ml')
on conflict do nothing;

-- Productos ↔ modificadores
insert into public.producto_modificadores (producto_id, modificador_id, orden) values
  ('prod_volcan', 'm_sin_panceta', 0),
  ('prod_sand_ternera', 'm_sin_cebolla', 0),
  ('prod_sand_ternera', 'm_sin_tomate', 1),
  ('prod_sand_ternera', 'm_extra_queso', 2),
  ('prod_sand_ternera', 'm_pan_sg', 3),
  ('prod_sand_bondiola', 'm_sin_cebolla', 0),
  ('prod_sand_bondiola', 'm_sin_tomate', 1),
  ('prod_sand_bondiola', 'm_extra_queso', 2),
  ('prod_sand_bondiola', 'm_pan_sg', 3),
  ('prod_sand_lomo', 'm_sin_cebolla', 0),
  ('prod_sand_lomo', 'm_sin_tomate', 1),
  ('prod_sand_lomo', 'm_extra_queso', 2),
  ('prod_sand_lomo', 'm_pan_sg', 3),
  ('prod_hamb_gourmet', 'm_sin_cebolla', 0),
  ('prod_hamb_gourmet', 'm_sin_tomate', 1),
  ('prod_hamb_gourmet', 'm_extra_queso', 2),
  ('prod_hamb_gourmet', 'm_pan_sg', 3),
  ('prod_hamb_veggie', 'm_sin_cebolla', 0),
  ('prod_hamb_veggie', 'm_sin_tomate', 1),
  ('prod_hamb_veggie', 'm_extra_queso', 2),
  ('prod_hamb_veggie', 'm_pan_sg', 3),
  ('prod_pizz_comun', 'm_sin_oregano', 0),
  ('prod_pizz_comun', 'm_extra_ing', 1),
  ('prod_pizz_especial', 'm_sin_oregano', 0),
  ('prod_pizz_especial', 'm_extra_ing', 1),
  ('prod_pizz_fugazzeta', 'm_sin_oregano', 0),
  ('prod_pizz_fugazzeta', 'm_extra_ing', 1),
  ('prod_pizz_ternera', 'm_sin_oregano', 0),
  ('prod_pizz_ternera', 'm_extra_ing', 1),
  ('prod_pizz_rucula', 'm_sin_oregano', 0),
  ('prod_pizz_rucula', 'm_extra_ing', 1),
  ('prod_cerveza', 'm_sin_hielo', 0),
  ('prod_cerveza', 'm_vaso_extra', 1),
  ('prod_agua', 'm_sin_hielo', 0),
  ('prod_agua', 'm_vaso_extra', 1),
  ('prod_agua_sab', 'm_sin_hielo', 0),
  ('prod_agua_sab', 'm_vaso_extra', 1),
  ('prod_coca', 'm_sin_hielo', 0),
  ('prod_coca', 'm_vaso_extra', 1),
  ('prod_pepsi', 'm_sin_hielo', 0),
  ('prod_pepsi', 'm_vaso_extra', 1),
  ('prod_tonica', 'm_sin_hielo', 0),
  ('prod_tonica', 'm_vaso_extra', 1)
on conflict do nothing;

-- Eventos
insert into public.eventos (id, tipo, url_imagen, fecha, dias_semana, hora_inicio, hora_fin, precio, destacado, activo, orden) values
  ('ev_desayuno', 'gastronomia', '/img/events/desayuno.jpg', null, null, '07:00', '10:30', null, false, true, 1),
  ('ev_trekking', 'aventura', '/img/events/trekking.jpg', null, array[0,2,3,4,6::smallint], '09:30', '12:30', null, false, true, 2),
  ('ev_spa', 'bienestar', '/img/events/spa.jpg', null, null, '15:00', '20:00', 25000, false, true, 3),
  ('ev_vinos', 'gastronomia', '/img/events/vinos.jpg', null, array[3,5::smallint], '19:30', '21:00', 18000, true, true, 4),
  ('ev_fogon', 'familia', '/img/events/fogon.jpg', null, array[0,1,2,3,4::smallint], '21:00', '23:00', null, false, true, 5),
  ('ev_pena', 'musica', '/img/events/pena.jpg', null, array[3,5,6::smallint], '21:30', '00:30', null, true, true, 6),
  ('ev_asado', 'gastronomia', '/img/events/asado.jpg', null, array[0::smallint], '13:00', '16:00', 32000, false, true, 7),
  ('ev_estrellas', 'aventura', '/img/events/estrellas.jpg', null, array[5,6::smallint], '22:30', '23:30', null, false, true, 8)
on conflict do nothing;

-- Eventos · textos es/en/pt
insert into public.evento_traduccion (evento_id, idioma, titulo, descripcion, lugar) values
  ('ev_desayuno', 'es', 'Desayuno de campo', 'Panificados caseros, dulce de cayote, quesos de Tafí y café de especialidad.', 'Restaurante'),
  ('ev_desayuno', 'en', 'Country breakfast', 'Home-baked bread, cayote jam, Tafí cheeses and specialty coffee.', 'Restaurant'),
  ('ev_desayuno', 'pt', 'Café da manhã', 'Pães caseiros, doce de cayote, queijos de Tafí e café especial.', 'Restaurante'),
  ('ev_trekking', 'es', 'Caminata a la Quebrada de Lules', 'Salida guiada por las yungas. Traé calzado cómodo y agua.', 'Salida desde recepción'),
  ('ev_trekking', 'en', 'Guided hike to Lules Gorge', 'Guided walk through the cloud forest. Bring comfy shoes and water.', 'Meet at reception'),
  ('ev_trekking', 'pt', 'Caminhada guiada', 'Passeio guiado pela floresta. Traga calçado confortável.', 'Saída da recepção'),
  ('ev_spa', 'es', 'Masajes descontracturantes', 'Turnos de 50 minutos. Reservá con anticipación en recepción.', 'Sala de bienestar'),
  ('ev_spa', 'en', 'Relaxing massages', '50-minute sessions. Book ahead at reception.', 'Wellness room'),
  ('ev_spa', 'pt', 'Massagens relaxantes', 'Sessões de 50 minutos. Reserve na recepção.', 'Sala de bem-estar'),
  ('ev_vinos', 'es', 'Cata de vinos de altura', 'Torrontés y malbec de los Valles Calchaquíes, maridados con quesos regionales.', 'Bar del lobby'),
  ('ev_vinos', 'en', 'High-altitude wine tasting', 'Torrontés and malbec from the Calchaquí Valleys, paired with regional cheeses.', 'Lobby bar'),
  ('ev_vinos', 'pt', 'Degustação de vinhos', 'Torrontés e malbec dos Vales Calchaquíes com queijos regionais.', 'Bar do lobby'),
  ('ev_fogon', 'es', 'Fogón y cielo estrellado', 'Malvaviscos, mate cocido y una charla sobre las constelaciones del cielo tucumano.', 'Jardín'),
  ('ev_fogon', 'en', 'Campfire & stargazing', 'Marshmallows, warm mate and a chat about the constellations above Tucumán.', 'Garden'),
  ('ev_fogon', 'pt', 'Fogueira e estrelas', 'Marshmallows, mate e as constelações do céu tucumano.', 'Jardim'),
  ('ev_pena', 'es', 'Peña folklórica', 'Zambas y chacareras en vivo, en homenaje a Don Atahualpa. Empanadas y vino a la carta.', 'Salón principal'),
  ('ev_pena', 'en', 'Folk music night', 'Live zambas and chacareras honouring Don Atahualpa. Empanadas and wine à la carte.', 'Main hall'),
  ('ev_pena', 'pt', 'Noite de folclore', 'Zambas e chacareras ao vivo em homenagem a Don Atahualpa.', 'Salão principal'),
  ('ev_asado', 'es', 'Asado criollo del domingo', 'Parrilla a la leña, ensaladas de estación y postre casero.', 'Quincho'),
  ('ev_asado', 'en', 'Sunday asado', 'Wood-fired grill, seasonal salads and homemade dessert.', 'Grill house'),
  ('ev_asado', 'pt', 'Churrasco de domingo', 'Churrasco na lenha, saladas e sobremesa caseira.', 'Quiosque'),
  ('ev_estrellas', 'es', 'Observación astronómica', 'Telescopio y guía especializado. Sujeto a condiciones climáticas.', 'Mirador'),
  ('ev_estrellas', 'en', 'Telescope night', 'Telescope with a specialist guide. Weather permitting.', 'Lookout'),
  ('ev_estrellas', 'pt', 'Observação astronômica', 'Telescópio e guia especializado. Sujeito ao clima.', 'Mirante')
on conflict do nothing;

-- Ajustes (fila única)
insert into public.ajustes (id, whatsapp, cargo_servicio, cargo_porcentaje, propinas, idiomas, servicio_desde, servicio_hasta, int_restaurante, int_recepcion, wifi_nombre, wifi_clave, desayuno_horario, direccion, email, telefono, instagram, facebook, restaurante_horario, skybar_horario) values
  (1, '5493815000774', 0, 0, array[0,10,15,20::numeric], array['es','en','pt'::public.idioma], '07:00', '01:00', '201', '9', 'AtahualpaYupanqui', 'hosteria2026', '07:00 – 10:30', 'Paysandú 2400, Tafí Viejo, Tucumán, Argentina (CP 4103)', 'reservashosteriatafiviejo@gmail.com', '+54 9 381 500-0774', '@hosteria_atahualpa_yupanqui', 'HosteriaAtahualpaYupanqui', '07:00 – 01:00', '19:30 – 22:30')
on conflict do nothing;

-- Ajustes · textos es/en/pt
insert into public.ajuste_traduccion (ajuste_id, idioma, bienvenida, legal) values
  (1, 'es', 'Bienvenido a la Hostería Municipal Atahualpa Yupanqui: elegancia y tradición en la yunga de Tafí Viejo. Lo mejor de nuestra cocina, sin salir de tu habitación.', 'Precios en pesos argentinos, IVA incluido. Entrega estimada 20–40 min. Restaurante "Perdido en las Cerrazones" · Paysandú 2400, Tafí Viejo, Tucumán.'),
  (1, 'en', 'Welcome to Hostería Municipal Atahualpa Yupanqui: elegance and tradition in the yunga of Tafí Viejo. The best of our kitchen, without leaving your room.', 'Prices in Argentine pesos, VAT included. Estimated delivery 20–40 min. Restaurant "Perdido en las Cerrazones" · Paysandú 2400, Tafí Viejo, Tucumán.'),
  (1, 'pt', 'Bem-vindo à Hostería Municipal Atahualpa Yupanqui: elegância e tradição na yunga de Tafí Viejo. O melhor da nossa cozinha, sem sair do quarto.', 'Preços em pesos argentinos, IVA incluso. Entrega estimada 20–40 min. Restaurante "Perdido en las Cerrazones" · Paysandú 2400, Tafí Viejo, Tucumán.')
on conflict do nothing;
