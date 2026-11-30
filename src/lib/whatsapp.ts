import type { Order } from '../shared/types';

export function buildWhatsappMessage(order: Order, lang: string): string {
  const lines: string[] = [];
  lines.push('🛎️ *PEDIDO ROOM SERVICE*');
  lines.push('🏨 Hostería Atahualpa Yupanqui – Perdido en las Cerrazones');
  lines.push(`🛏️ ${lang === 'en' ? 'Room' : lang === 'pt' ? 'Quarto' : 'Habitación'}: ${order.roomNumber}`);
  if (order.guestName) lines.push(`👤 ${lang === 'en' ? 'Guest' : lang === 'pt' ? 'Hóspede' : 'Huésped'}: ${order.guestName}`);
  lines.push(`🕒 ${new Date(order.createdAt).toLocaleString('es-AR')} · ${lang === 'en' ? 'Delivery' : lang === 'pt' ? 'Entrega' : 'Entrega'}: ${order.desiredTime || '-'}`);
  lines.push('');
  lines.push('——— ' + (lang === 'en' ? 'ORDER' : lang === 'pt' ? 'PEDIDO' : 'PEDIDO') + ' ———');
  for (const it of order.items) {
    lines.push(`• ${it.qty}× ${it.name} — $${it.subtotal.toLocaleString('es-AR')}`);
    if (it.modifiers?.length) lines.push(`  (${it.modifiers.map(m => `${m.name}${m.qty > 1 ? ` x${m.qty}` : ''}`).join(', ')})`);
    if (it.note) lines.push(`  Nota: ${it.note}`);
  }
  lines.push('');
  lines.push(`💰 *${lang === 'en' ? 'Subtotal' : 'Subtotal'}: $${order.subtotal.toLocaleString('es-AR')}*`);
  if (order.serviceFee) lines.push(`🧾 ${lang === 'en' ? 'Service fee' : 'Cargo servicio'}: $${order.serviceFee.toLocaleString('es-AR')}`);
  if (order.tip) lines.push(`⭐ ${lang === 'en' ? 'Tip' : 'Propina'}: $${order.tip.toLocaleString('es-AR')}`);
  lines.push(`💵 *TOTAL: $${order.total.toLocaleString('es-AR')}*`);
  lines.push('');
  const pm = order.paymentMethod === 'efectivo' ? 'Efectivo' : order.paymentMethod === 'tarjeta' ? 'Tarjeta' : order.paymentMethod === 'cargo_habitacion' ? 'Cargo a habitación' : 'Mercado Pago';
  lines.push(`💳 ${lang === 'en' ? 'Payment' : 'Pago'}: ${pm}`);
  if (order.notes) lines.push(`📝 ${lang === 'en' ? 'Notes' : 'Notas'}: ${order.notes}`);
  return lines.join('\n');
}

export function whatsappUrl(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}