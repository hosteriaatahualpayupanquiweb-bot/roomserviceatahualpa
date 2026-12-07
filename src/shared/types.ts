export type Lang = 'es' | 'en' | 'pt';

/** Estados de habitación (valores del enum estado_habitacion en Postgres). */
export type RoomStatus = 'libre' | 'ocupada' | 'limpieza' | 'mantenimiento' | 'fuera';

export type Room = {
  id: string;
  number: string;
  floor?: number;
  type: 'simple' | 'doble' | 'triple' | 'familiar' | 'suite';
  capacity: number;
  active: boolean;
  status: RoomStatus;
  notes?: string;
};

export type Guest = {
  id: string;
  fullName: string;
  dni?: string;
  whatsapp: string;
  email?: string;
  language: Lang;
  notes?: string;
  createdAt: string;
};

export type Stay = {
  id: string;
  roomId: string;
  guestId: string;
  checkIn: string;
  checkOut?: string;
  /** Valores del enum estado_estadia en Postgres. */
  status: 'activa' | 'finalizada';
  notes?: string;
};

export type Category = {
  id: string;
  name: Record<Lang, string>;
  description?: Record<Lang, string>;
  urlImagen?: string;
  sort: number;
  availableFrom?: string;
  availableTo?: string;
  active: boolean;
  icon?: string;
};

export type EventKind = 'musica' | 'gastronomia' | 'bienestar' | 'aventura' | 'familia';

export type HotelEvent = {
  id: string;
  title: Record<Lang, string>;
  description: Record<Lang, string>;
  location: Record<Lang, string>;
  kind: EventKind;
  urlImagen?: string;
  /** Specific date YYYY-MM-DD. If absent, uses `weekdays`. */
  date?: string;
  /** 0 = domingo … 6 = sábado. Empty / undefined + no date = todos los días. */
  weekdays?: number[];
  start: string; // HH:mm
  end?: string;  // HH:mm
  price?: number; // 0 / undefined = sin cargo
  featured?: boolean;
  active: boolean;
  sort: number;
};

export type Tag = 'vegano' | 'sin_gluten' | 'picante' | 'recomendado' | 'lacteos' | 'huevo' | 'mariscos' | 'frutos_secos';

export type Allergen = 'gluten' | 'lacteos' | 'huevo' | 'mariscos' | 'soja' | 'frutos_secos' | 'pescado' | 'mostaza';

export type Modifier = {
  id: string;
  name: Record<Lang, string>;
  /** Valores del enum tipo_modificador en Postgres. */
  type: 'quitar' | 'extra';
  priceDelta: number;
  maxQty?: number;
};

export type Product = {
  id: string;
  categoryId: string;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
  price: number;
  unit: Record<Lang, string>;
  urlImagen?: string;
  tags: Tag[];
  allergens: Allergen[];
  modifiers: Modifier[];
  available: boolean;
  featured?: boolean;
  prepMinutes?: number;
  sort: number;
  createdAt: string;
  updatedAt: string;
};

export type CartItem = {
  key: string;
  productId: string;
  qty: number;
  modifiers: { modifierId: string; qty: number }[];
  note?: string;
};

export type PaymentMethod = 'efectivo' | 'tarjeta' | 'cargo_habitacion' | 'mercadopago';

export type OrderStatus = 'pendiente' | 'aceptado' | 'preparacion' | 'camino' | 'entregado' | 'cancelado';

export type Order = {
  id: string;
  /** Token secreto de un solo uso: el huésped sigue su pedido con /confirm/:token. */
  token?: string;
  roomId: string;
  roomNumber: string;
  stayId?: string;
  guestName?: string;
  items: {
    productId: string;
    name: string;
    qty: number;
    unitPrice: number;
    modifiers: { name: string; priceDelta: number; qty: number }[];
    note?: string;
    subtotal: number;
  }[];
  subtotal: number;
  serviceFee: number;
  tip: number;
  total: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  desiredTime?: string;
  status: OrderStatus;
  createdAt: string;
  acceptedAt?: string;
  deliveredAt?: string;
  cancelReason?: string;
};

export type Settings = {
  whatsappNumber: string;
  serviceFee: number;
  serviceFeePercent: number;
  tipOptions: number[];
  roomServiceFrom: string;
  roomServiceTo: string;
  enabledLangs: Lang[];
  welcomeText: Record<Lang, string>;
  legalText: Record<Lang, string>;
  restaurantExt?: string;
  receptionExt?: string;
  wifiName?: string;
  wifiPassword?: string;
  breakfastHours?: string;
  address?: string;
  email?: string;
  phone?: string;
  instagram?: string;
  facebook?: string;
  restaurantHours?: string;
  skyBarHours?: string;
};