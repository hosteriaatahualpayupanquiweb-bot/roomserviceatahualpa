import type { Category, Product, Room, Settings, Tag, Allergen, Modifier, HotelEvent, Lang, Guest, Stay } from '../../shared/types';

type L = Record<Lang, string>;
const l = (es: string, en: string, pt: string): L => ({ es, en, pt });

export const seedCategories: Category[] = [
  { id: 'cat_picar', name: l('Para picar', 'To share', 'Petiscos'), description: l('Clásicos del norte y algo para compartir', 'Northern classics and plates to share', 'Clássicos do norte para compartilhar'), image: '/img/menu/empanadas.jpg', sort: 1, availableFrom: '07:00', availableTo: '01:00', active: true },
  { id: 'cat_sand', name: l('Sándwiches', 'Sandwiches', 'Sanduíches'), description: l('En pan casero, recién armados', 'On house-made bread, made to order', 'No pão caseiro, feitos na hora'), image: '/img/menu/sandwich-lomo.jpg', sort: 2, availableFrom: '07:00', availableTo: '01:00', active: true },
  { id: 'cat_hamb', name: l('Hamburguesas', 'Burgers', 'Hambúrgueres'), description: l('Medallones propios, con papas', 'Our own patties, served with fries', 'Carne própria, com batatas'), image: '/img/menu/hamburguesa-gourmet.jpg', sort: 3, availableFrom: '11:00', availableTo: '01:00', active: true },
  { id: 'cat_pizz', name: l('Pizzetas', 'Pizzettas', 'Pizzetas'), description: l('Masa de molde, 4 porciones', 'Pan-style dough, 4 slices', 'Massa de forma, 4 pedaços'), image: '/img/menu/pizzeta-especial.jpg', sort: 4, availableFrom: '11:00', availableTo: '01:00', active: true },
  { id: 'cat_beb', name: l('Bebidas', 'Drinks', 'Bebidas'), description: l('Bien frías, directo a tu habitación', 'Ice-cold, straight to your room', 'Bem geladas, direto ao quarto'), image: '/img/menu/cerveza.jpg', sort: 5, availableFrom: '07:00', availableTo: '01:00', active: true },
];

const U = {
  unidad: l('unidad', 'each', 'unidade'),
  porcion: l('porción', 'portion', 'porção'),
  compartir: l('para compartir', 'to share', 'para compartilhar'),
  p4: l('4 porciones', '4 slices', '4 pedaços'),
};

export const seedProducts: Product[] = [
  // Para picar
  p('prod_emp_carne', 'cat_picar', l('Empanada de carne', 'Beef empanada', 'Empanada de carne'),
    l('Tucumana, cortada a cuchillo, con repulgue a mano. Horneada.', 'Tucumán-style, knife-cut beef, hand-crimped and baked.', 'Estilo tucumano, carne cortada na faca, assada.'),
    1600, U.unidad, ['recomendado'], ['gluten', 'huevo'], [], 1, '/img/menu/empanadas.jpg', true, 20),
  p('prod_emp_pollo', 'cat_picar', l('Empanada de pollo', 'Chicken empanada', 'Empanada de frango'),
    l('Pollo desmenuzado, cebolla de verdeo y un toque de pimentón.', 'Pulled chicken, spring onion and a hint of paprika.', 'Frango desfiado, cebolinha e páprica.'),
    1600, U.unidad, [], ['gluten', 'huevo'], [], 2, '/img/menu/empanadas.jpg', false, 20),
  p('prod_canastitas', 'cat_picar', l('Canastitas de choclo', 'Sweetcorn tartlets', 'Cestinhas de milho'),
    l('Hojaldre crocante relleno de humita cremosa y queso gratinado.', 'Crisp puff pastry filled with creamy humita and melted cheese.', 'Massa folhada com recheio cremoso de milho e queijo.'),
    1600, U.unidad, ['recomendado'], ['gluten', 'lacteos'], [], 3, '/img/menu/canastitas-choclo.jpg', false, 20),
  p('prod_rabas', 'cat_picar', l('Rabas', 'Fried calamari', 'Lula à dorê'),
    l('Anillos de calamar rebozados, limón y alioli de la casa.', 'Battered squid rings with lemon and house aioli.', 'Anéis de lula empanados, limão e aioli.'),
    18000, U.compartir, [], ['gluten', 'mariscos', 'huevo'], [], 4, '/img/menu/rabas.jpg', false, 25),
  p('prod_picada', 'cat_picar', l('Picada de fiambres', 'Charcuterie board', 'Tábua de frios'),
    l('Selección de fiambres y quesos regionales, aceitunas y pan.', 'Cured meats, regional cheeses, olives and bread.', 'Frios, queijos regionais, azeitonas e pão.'),
    22000, U.compartir, ['recomendado'], ['lacteos', 'gluten'], [], 5, '/img/menu/picada.jpg', true, 15),
  p('prod_volcan', 'cat_picar', l('Volcán de papas', 'Loaded fries', 'Vulcão de batatas'),
    l('Papas fritas bañadas en cheddar, panceta crocante y verdeo.', 'Fries topped with cheddar, crispy bacon and spring onion.', 'Batatas com cheddar, bacon crocante e cebolinha.'),
    9000, U.compartir, [], ['lacteos'], [mSinPanceta()], 6, '/img/menu/volcan-papas.jpg', false, 20),

  // Sándwiches
  p('prod_sand_miga', 'cat_sand', l('Sándwich de miga', 'Crustless ham & cheese', 'Sanduíche de miga'),
    l('Jamón cocido y queso en pan de miga fino. Triples.', 'Ham and cheese on thin crustless bread.', 'Presunto e queijo no pão de forma fino.'),
    7500, U.unidad, [], ['gluten', 'lacteos'], [], 1, '/img/menu/sandwich-miga.jpg', false, 10),
  p('prod_sand_ternera', 'cat_sand', l('Sándwich de ternera', 'Veal & cheese sandwich', 'Sanduíche de vitela'),
    l('Ternera braseada y queso derretido en pan casero.', 'Braised veal with melted cheese on house bread.', 'Vitela braseada e queijo no pão caseiro.'),
    9000, U.unidad, [], ['gluten', 'lacteos'], modCarne(), 2, '/img/menu/sandwich-ternera.jpg', false, 20),
  p('prod_sand_bondiola', 'cat_sand', l('Sándwich de bondiola', 'Pulled pork sandwich', 'Sanduíche de copa lombo'),
    l('Bondiola, verduras salteadas, queso y huevo a la plancha.', 'Pork shoulder, sautéed vegetables, cheese and fried egg.', 'Copa lombo, legumes salteados, queijo e ovo.'),
    9500, U.unidad, ['recomendado'], ['gluten', 'lacteos', 'huevo'], modCarne(), 3, '/img/menu/sandwich-bondiola.jpg', true, 20),
  p('prod_sand_lomo', 'cat_sand', l('Sándwich de lomo', 'Steak sandwich', 'Sanduíche de filé'),
    l('Lomo a la plancha, rúcula, queso y tomate.', 'Grilled tenderloin, arugula, cheese and tomato.', 'Filé grelhado, rúcula, queijo e tomate.'),
    10000, U.unidad, ['recomendado'], ['gluten', 'lacteos'], modCarne(), 4, '/img/menu/sandwich-lomo.jpg', true, 20),

  // Hamburguesas
  p('prod_hamb_gourmet', 'cat_hamb', l('Hamburguesa gourmet', 'Signature burger', 'Hambúrguer gourmet'),
    l('Doble medallón, cheddar, panceta, lechuga, tomate y salsa de la casa.', 'Double patty, cheddar, bacon, lettuce, tomato and house sauce.', 'Duplo, cheddar, bacon, alface, tomate e molho da casa.'),
    10000, U.unidad, ['recomendado'], ['gluten', 'lacteos', 'huevo'], modCarne(), 1, '/img/menu/hamburguesa-gourmet.jpg', true, 25),
  p('prod_hamb_veggie', 'cat_hamb', l('Hamburguesa veggie', 'Veggie burger', 'Hambúrguer vegetariano'),
    l('Medallón de legumbres y quinoa, palta, tomate y hojas verdes.', 'Legume & quinoa patty, avocado, tomato and greens.', 'Hambúrguer de grãos e quinoa, abacate e folhas.'),
    8500, U.unidad, ['vegano'], ['gluten'], modCarne(), 2, '/img/menu/hamburguesa-veggie.jpg', false, 25),

  // Pizzetas
  p('prod_pizz_comun', 'cat_pizz', l('Pizzeta común', 'Classic pizzetta', 'Pizzeta tradicional'),
    l('Salsa de tomate, mozzarella y orégano.', 'Tomato sauce, mozzarella and oregano.', 'Molho de tomate, muçarela e orégano.'),
    7000, U.p4, [], ['gluten', 'lacteos'], modPizza(), 1, '/img/menu/pizzeta-comun.jpg', false, 20),
  p('prod_pizz_especial', 'cat_pizz', l('Pizzeta especial', 'Special pizzetta', 'Pizzeta especial'),
    l('Mozzarella, jamón, morrones asados y aceitunas.', 'Mozzarella, ham, roasted peppers and olives.', 'Muçarela, presunto, pimentões e azeitonas.'),
    7500, U.p4, [], ['gluten', 'lacteos'], modPizza(), 2, '/img/menu/pizzeta-especial.jpg', false, 20),
  p('prod_pizz_fugazzeta', 'cat_pizz', l('Pizzeta fugazzeta', 'Fugazzeta', 'Fugazzeta'),
    l('Mucha mozzarella y cebolla dorada. Un clásico porteño.', 'Loads of mozzarella and golden onion. A Buenos Aires classic.', 'Muita muçarela e cebola dourada.'),
    7500, U.p4, [], ['gluten', 'lacteos'], modPizza(), 3, '/img/menu/pizzeta-fugazzeta.jpg', false, 20),
  p('prod_pizz_ternera', 'cat_pizz', l('Pizzeta de ternera', 'Veal pizzetta', 'Pizzeta de vitela'),
    l('Ternera desmechada, mozzarella y salsa criolla.', 'Shredded veal, mozzarella and criolla salsa.', 'Vitela desfiada, muçarela e molho crioulo.'),
    9000, U.p4, [], ['gluten', 'lacteos'], modPizza(), 4, '/img/menu/pizzeta-ternera.jpg', false, 20),
  p('prod_pizz_rucula', 'cat_pizz', l('Rúcula y jamón crudo', 'Arugula & prosciutto', 'Rúcula e presunto cru'),
    l('Mozzarella, jamón crudo, rúcula fresca y lascas de parmesano.', 'Mozzarella, prosciutto, fresh arugula and parmesan.', 'Muçarela, presunto cru, rúcula e parmesão.'),
    9000, U.p4, ['recomendado'], ['gluten', 'lacteos'], modPizza(), 5, '/img/menu/pizzeta-rucula.jpg', true, 20),

  // Bebidas
  p('prod_cerveza', 'cat_beb', l('Cerveza Corona', 'Corona beer', 'Cerveja Corona'), l('Porrón con lima.', 'Bottle, served with lime.', 'Long neck com limão.'), 6000, l('330 ml', '330 ml', '330 ml'), [], ['gluten'], bebMod(), 1, '/img/menu/cerveza.jpg', false, 5),
  p('prod_agua', 'cat_beb', l('Agua mineral', 'Mineral water', 'Água mineral'), l('Con o sin gas.', 'Still or sparkling.', 'Com ou sem gás.'), 2800, l('500 ml', '500 ml', '500 ml'), [], [], bebMod(), 2, '/img/menu/agua.jpg', false, 5),
  p('prod_agua_sab', 'cat_beb', l('Agua saborizada', 'Flavoured water', 'Água saborizada'), l('Pomelo, limón o manzana.', 'Grapefruit, lemon or apple.', 'Toranja, limão ou maçã.'), 3500, l('500 ml', '500 ml', '500 ml'), [], [], bebMod(), 3, '/img/menu/agua-saborizada.jpg', false, 5),
  p('prod_coca', 'cat_beb', l('Línea Coca-Cola', 'Coca-Cola range', 'Linha Coca-Cola'), l('Coca-Cola, Sprite o Fanta.', 'Coca-Cola, Sprite or Fanta.', 'Coca-Cola, Sprite ou Fanta.'), 3100, l('375 ml', '375 ml', '375 ml'), [], [], bebMod(), 4, '/img/menu/coca.jpg', false, 5),
  p('prod_pepsi', 'cat_beb', l('Línea Pepsi', 'Pepsi range', 'Linha Pepsi'), l('Pepsi, 7Up o Mirinda.', 'Pepsi, 7Up or Mirinda.', 'Pepsi, 7Up ou Mirinda.'), 3100, l('375 ml', '375 ml', '375 ml'), [], [], bebMod(), 5, '/img/menu/pepsi.jpg', false, 5),
  p('prod_tonica', 'cat_beb', l('Agua tónica', 'Tonic water', 'Água tônica'), l('Ideal para acompañar con hielo y limón.', 'Great over ice with lemon.', 'Ótima com gelo e limão.'), 3100, l('350 ml', '350 ml', '350 ml'), [], [], bebMod(), 6, '/img/menu/tonica.jpg', false, 5),
];

function p(
  id: string, categoryId: string, name: L, description: L, price: number, unit: L,
  tags: Tag[], allergens: Allergen[], modifiers: Modifier[], sort: number,
  photo?: string, featured = false, prepMinutes = 20,
): Product {
  const now = new Date().toISOString();
  return { id, categoryId, name, description, price, unit, photo, tags, allergens, modifiers, available: true, featured, prepMinutes, sort, createdAt: now, updatedAt: now };
}

function mSinPanceta(): Modifier {
  return { id: 'm_sin_panceta', name: l('Sin panceta', 'No bacon', 'Sem bacon'), type: 'remove', priceDelta: 0 };
}
function modCarne(): Modifier[] {
  return [
    { id: 'm_sin_cebolla', name: l('Sin cebolla', 'No onion', 'Sem cebola'), type: 'remove', priceDelta: 0 },
    { id: 'm_sin_tomate', name: l('Sin tomate', 'No tomato', 'Sem tomate'), type: 'remove', priceDelta: 0 },
    { id: 'm_extra_queso', name: l('Extra queso', 'Extra cheese', 'Queijo extra'), type: 'extra', priceDelta: 1200 },
    { id: 'm_pan_sg', name: l('Pan sin gluten', 'Gluten-free bread', 'Pão sem glúten'), type: 'extra', priceDelta: 1500 },
  ];
}
function modPizza(): Modifier[] {
  return [
    { id: 'm_sin_oregano', name: l('Sin orégano', 'No oregano', 'Sem orégano'), type: 'remove', priceDelta: 0 },
    { id: 'm_extra_ing', name: l('Extra mozzarella', 'Extra mozzarella', 'Muçarela extra'), type: 'extra', priceDelta: 1500 },
  ];
}
function bebMod(): Modifier[] {
  return [
    { id: 'm_sin_hielo', name: l('Sin hielo', 'No ice', 'Sem gelo'), type: 'remove', priceDelta: 0 },
    { id: 'm_vaso_extra', name: l('Vaso extra', 'Extra glass', 'Copo extra'), type: 'extra', priceDelta: 0 },
  ];
}

export const seedEvents: HotelEvent[] = [
  { id: 'ev_desayuno', kind: 'gastronomia', image: '/img/events/desayuno.jpg', start: '07:00', end: '10:30', active: true, sort: 1,
    title: l('Desayuno de campo', 'Country breakfast', 'Café da manhã'),
    description: l('Panificados caseros, dulce de cayote, quesos de Tafí y café de especialidad.', 'Home-baked bread, cayote jam, Tafí cheeses and specialty coffee.', 'Pães caseiros, doce de cayote, queijos de Tafí e café especial.'),
    location: l('Restaurante', 'Restaurant', 'Restaurante') },
  { id: 'ev_trekking', kind: 'aventura', image: '/img/events/trekking.jpg', start: '09:30', end: '12:30', active: true, sort: 2, weekdays: [0, 2, 3, 4, 6],
    title: l('Caminata a la Quebrada de Lules', 'Guided hike to Lules Gorge', 'Caminhada guiada'),
    description: l('Salida guiada por las yungas. Traé calzado cómodo y agua.', 'Guided walk through the cloud forest. Bring comfy shoes and water.', 'Passeio guiado pela floresta. Traga calçado confortável.'),
    location: l('Salida desde recepción', 'Meet at reception', 'Saída da recepção') },
  { id: 'ev_spa', kind: 'bienestar', image: '/img/events/spa.jpg', start: '15:00', end: '20:00', active: true, sort: 3,
    title: l('Masajes descontracturantes', 'Relaxing massages', 'Massagens relaxantes'),
    description: l('Turnos de 50 minutos. Reservá con anticipación en recepción.', '50-minute sessions. Book ahead at reception.', 'Sessões de 50 minutos. Reserve na recepção.'),
    location: l('Sala de bienestar', 'Wellness room', 'Sala de bem-estar'), price: 25000 },
  { id: 'ev_vinos', kind: 'gastronomia', image: '/img/events/vinos.jpg', start: '19:30', end: '21:00', active: true, sort: 4, weekdays: [3, 5], featured: true,
    title: l('Cata de vinos de altura', 'High-altitude wine tasting', 'Degustação de vinhos'),
    description: l('Torrontés y malbec de los Valles Calchaquíes, maridados con quesos regionales.', 'Torrontés and malbec from the Calchaquí Valleys, paired with regional cheeses.', 'Torrontés e malbec dos Vales Calchaquíes com queijos regionais.'),
    location: l('Bar del lobby', 'Lobby bar', 'Bar do lobby'), price: 18000 },
  { id: 'ev_fogon', kind: 'familia', image: '/img/events/fogon.jpg', start: '21:00', end: '23:00', active: true, sort: 5, weekdays: [0, 1, 2, 3, 4],
    title: l('Fogón y cielo estrellado', 'Campfire & stargazing', 'Fogueira e estrelas'),
    description: l('Malvaviscos, mate cocido y una charla sobre las constelaciones del cielo tucumano.', 'Marshmallows, warm mate and a chat about the constellations above Tucumán.', 'Marshmallows, mate e as constelações do céu tucumano.'),
    location: l('Jardín', 'Garden', 'Jardim') },
  { id: 'ev_pena', kind: 'musica', image: '/img/events/pena.jpg', start: '21:30', end: '00:30', active: true, sort: 6, weekdays: [3, 5, 6], featured: true,
    title: l('Peña folklórica', 'Folk music night', 'Noite de folclore'),
    description: l('Zambas y chacareras en vivo, en homenaje a Don Atahualpa. Empanadas y vino a la carta.', 'Live zambas and chacareras honouring Don Atahualpa. Empanadas and wine à la carte.', 'Zambas e chacareras ao vivo em homenagem a Don Atahualpa.'),
    location: l('Salón principal', 'Main hall', 'Salão principal') },
  { id: 'ev_asado', kind: 'gastronomia', image: '/img/events/asado.jpg', start: '13:00', end: '16:00', active: true, sort: 7, weekdays: [0],
    title: l('Asado criollo del domingo', 'Sunday asado', 'Churrasco de domingo'),
    description: l('Parrilla a la leña, ensaladas de estación y postre casero.', 'Wood-fired grill, seasonal salads and homemade dessert.', 'Churrasco na lenha, saladas e sobremesa caseira.'),
    location: l('Quincho', 'Grill house', 'Quiosque'), price: 32000 },
  { id: 'ev_estrellas', kind: 'aventura', image: '/img/events/estrellas.jpg', start: '22:30', end: '23:30', active: true, sort: 8, weekdays: [5, 6],
    title: l('Observación astronómica', 'Telescope night', 'Observação astronômica'),
    description: l('Telescopio y guía especializado. Sujeto a condiciones climáticas.', 'Telescope with a specialist guide. Weather permitting.', 'Telescópio e guia especializado. Sujeito ao clima.'),
    location: l('Mirador', 'Lookout', 'Mirante') },
];

export const seedRooms: Room[] = Array.from({ length: 25 }, (_, i) => {
  const n = i + 1;
  const type = (n <= 10 ? 'doble' : n <= 18 ? 'triple' : n <= 22 ? 'familiar' : 'suite') as Room['type'];
  return {
    id: `room_${n}`,
    number: String(n),
    floor: n <= 8 ? 1 : n <= 16 ? 2 : 3,
    type,
    capacity: type === 'doble' ? 2 : type === 'triple' ? 3 : type === 'familiar' ? 4 : 2,
    qrToken: `tok_${n}_${Math.random().toString(36).slice(2, 8)}`,
    active: true,
    status: 'free' as const,
  };
});

const guestNames = [
  'María González', 'Juan Pérez', 'Lucía Fernández', 'Carlos Rodríguez', 'Ana Martínez',
  'Diego López', 'Sofía García', 'Martín Sánchez', 'Valentina Romero', 'Matías Díaz',
  'Camila Torres', 'Sebastián Ruiz', 'Florencia Castro', 'Nicolás Herrera', 'Julieta Molina',
  'Federico Vega', 'Agustina Silva', 'Tomás Cabrera', 'Martina Ríos', 'Lucas Acosta',
  'Paula Mendoza', 'Ignacio Peralta', 'Daniela Campos', 'Gonzalo Vargas', 'Carolina Paz',
];

export const seedGuests: Guest[] = guestNames.map((name, i) => ({
  id: `g_${i + 1}`,
  fullName: name,
  dni: String(30000000 + i * 123456).slice(0, 8),
  whatsapp: `+54 9 381 5${String(100000 + i).slice(1)}`,
  email: `huesped${i + 1}@example.com`,
  language: 'es' as Lang,
  notes: i < 5 ? 'Huésped de prueba' : undefined,
  createdAt: new Date().toISOString(),
}));

export const seedStays: Stay[] = Array.from({ length: 5 }, (_, i) => ({
  id: `stay_${i + 1}`,
  roomId: `room_${i + 1}`,
  guestId: `g_${i + 1}`,
  checkIn: new Date(Date.now() - (i + 1) * 86400000).toISOString(),
  checkOut: new Date(Date.now() + (3 - i) * 86400000).toISOString(),
  status: 'active' as const,
  notes: 'Estadía de prueba',
}));

export const seedSettings: Settings = {
  whatsappNumber: '5493815000774',
  serviceFee: 0,
  serviceFeePercent: 0,
  tipOptions: [0, 10, 15, 20],
  roomServiceFrom: '07:00',
  roomServiceTo: '01:00',
  enabledLangs: ['es', 'en', 'pt'],
  welcomeText: {
    es: 'Bienvenido a la Hostería Municipal Atahualpa Yupanqui: elegancia y tradición en la yunga de Tafí Viejo. Lo mejor de nuestra cocina, sin salir de tu habitación.',
    en: 'Welcome to Hostería Municipal Atahualpa Yupanqui: elegance and tradition in the yunga of Tafí Viejo. The best of our kitchen, without leaving your room.',
    pt: 'Bem-vindo à Hostería Municipal Atahualpa Yupanqui: elegância e tradição na yunga de Tafí Viejo. O melhor da nossa cozinha, sem sair do quarto.',
  },
  legalText: {
    es: 'Precios en pesos argentinos, IVA incluido. Entrega estimada 20–40 min. Restaurante "Perdido en las Cerrazones" · Paysandú 2400, Tafí Viejo, Tucumán.',
    en: 'Prices in Argentine pesos, VAT included. Estimated delivery 20–40 min. Restaurant "Perdido en las Cerrazones" · Paysandú 2400, Tafí Viejo, Tucumán.',
    pt: 'Preços em pesos argentinos, IVA incluso. Entrega estimada 20–40 min. Restaurante "Perdido en las Cerrazones" · Paysandú 2400, Tafí Viejo, Tucumán.',
  },
  adminPassword: 'admin123',
  restaurantExt: '201',
  receptionExt: '9',
  wifiName: 'AtahualpaYupanqui',
  wifiPassword: 'hosteria2026',
  breakfastHours: '07:00 – 10:30',
  address: 'Paysandú 2400, Tafí Viejo, Tucumán, Argentina (CP 4103)',
  email: 'reservashosteriatafiviejo@gmail.com',
  phone: '+54 9 381 500-0774',
  instagram: '@hosteria_atahualpa_yupanqui',
  facebook: 'HosteriaAtahualpaYupanqui',
  restaurantHours: '07:00 – 01:00',
  skyBarHours: '19:30 – 22:30',
};
