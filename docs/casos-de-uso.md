# Casos de uso — Hostería Atahualpa Yupanqui Room Service

Roles:
- **Huésped (anon)**: sin login. Puede leer catálogo (carta, eventos, ajustes, habitaciones) y crear/seguir SU pedido.
- **Admin (authenticated)**: usuario de Supabase Auth (`admin@roomservice.local`). CRUD completo de gestión sobre todas las tablas.

| HU | Nombre | Rol | Tablas / RPCs |
|----|--------|-----|----------------|
| HU-01 | Ver carta por categoría | Huésped | `categorias`, `categoria_traduccion`, `productos`, `producto_traduccion`, `modificadores`, `producto_modificadores`, `ajustes` |
| HU-02 | Buscar un plato | Huésped | igual HU-01 (búsqueda en cliente sobre es/en/pt) |
| HU-03 | Entrar por link de habitación `/r/12` | Huésped | RPC `obtener_habitacion` (habitación + estadía activa + huésped) |
| HU-04 | Ver ficha de producto y elegir modificadores | Huésped | catálogo; el carrito vive en localStorage |
| HU-05 | Confirmar pedido (checkout) | Huésped | RPC `registrar_pedido` (inserta `pedidos` + `pedido_items` atómico), envía WhatsApp |
| HU-06 | Seguir mi pedido `/confirm/:token` | Huésped | RPC `obtener_pedido(token)` con sondeo hasta entregado/cancelado |
| HU-07 | Ver agenda del día | Huésped | `eventos`, `evento_traduccion` |
| HU-08 | Ver información de la hostería (Wi-Fi, horarios, internos) | Huésped | `ajustes`, `ajuste_traduccion` |
| HU-09 | Login al panel | Admin | Supabase Auth `signInWithPassword` |
| HU-10 | Dashboard en vivo (KPIs, gráficos, avanzar pedidos) | Admin | `pedidos` + items (select), RPC update estado; Realtime `pedidos` |
| HU-11 | Gestionar pedidos (aceptar → cocina → camino → entregado / cancelar con motivo) | Admin | update `pedidos.estado`, `aceptado_en`, `entregado_en`, `motivo_cancelacion` |
| HU-12 | CRUD de carta (categorías, productos, modificadores, reordenar, destacados) | Admin | `categorias`/`productos`/`modificadores` + traducciones + `producto_modificadores` |
| HU-13 | CRUD de eventos (tiempos, días de la semana o fecha puntual, destacar, duplicar) | Admin | `eventos` + `evento_traduccion` |
| HU-14 | CRUD de habitaciones (alta, edición, estado, eliminar, link QR) | Admin | `habitaciones` |
| HU-15 | Check-in (huésped existente o nuevo) | Admin | RPC `hacer_check_in` (crea `estadias` + ocupa `habitaciones`; crea `huespedes` si es nuevo) |
| HU-16 | Check-out / dejar lista la habitación | Admin | RPC `hacer_check_out` (finaliza estadía → limpieza) / update `habitaciones.estado='libre'` |
| HU-17 | CRUD de huéspedes (directorio, notas, idioma) | Admin | `huespedes` |
| HU-18 | Reportes de ventas (período, habitación, cliente, producto, hora, pago, export CSV/JSON) | Admin | select `pedidos` + items |
| HU-19 | Configurar hostería (WhatsApp, horarios, cargos, propinas, Wi-Fi, textos es/en/pt) | Admin | `ajustes` + `ajuste_traduccion` |

## Flujos principales

### HU-05 Confirmar pedido (flujo feliz)
1. Huésped con ítems en el carrito abre `/checkout`, elige habitación (grilla o link `/r/12`), nombre opcional, método de pago (cargo a habitación / efectivo) y notas.
2. La app calcula subtotal, cargo de servicio (regla de `ajustes`: fijo o %) y total.
3. Llama RPC `registrar_pedido` con los ítems como JSON (snapshot de nombre y precio). Se insertan `pedidos` (+ `token` uuid generado) y `pedido_items` en una transacción.
4. Se abre WhatsApp con el mensaje del ticket y se vacía el carrito.
5. Redirección a `/confirm/:token`.

**Alternativos**
- Sin conexión al enviar: la mutación muestra error y el carrito NO se vacía (reintento posible).
- Habitación fuera de servicio o link inválido: `/r/12` muestra "Habitación no disponible" (HU-03 alternativo).

### HU-06 Seguimiento del pedido
- El huésped lee su pedido solo con el `token` (no enumerables). La pantalla muestra los 4 pasos (Recibido → En cocina → En camino → Entregado) y sondea cada 4 s; deja de sondear al llegar a entregado/cancelado.
- Alternativo: si el admin cancela con motivo, el token sigue válido y la pantalla refleja `cancelado`.

### HU-15 Check-in
1. Admin abre `/admin/rooms`, pulsa Check-in en una habitación `libre`.
2. Elige huésped existente o crea uno nuevo con nombre (+WhatsApp opcional) y notas.
3. RPC `hacer_check_in`: inserta `estadias(activa)` y pasa la habitación a `ocupada` en la misma transacción.

**Alternativos**
- Habitación con estadía activa: la RPC lanza excepción y el modal muestra el error.
- Otro admin modificó la sala mientras: Realtime invalida la lista; el check-in se puede reintentar.

### HU-11 Gestión de pedidos (admin)
- Dashboard y `/admin/orders` listan pedidos con ítems; los botones de estado actualizan una sola fila (`update pedidos set estado=...`).
- "Aceptar"/"En cocina" fijan `aceptado_en` (una vez); "Entregar" fija `entregado_en`.
- Cancelar abre modal con motivo opcional → `motivo_cancelacion`.
- Los pedidos nuevos aparecen solos: canal Realtime sobre `pedidos` invalida la consulta.

### HU-03 Link de habitación `/r/12`
1. La app valida la habitación vía RPC `obtener_habitacion`.
2. Si hay estadía activa, usa el idioma preferido del huésped como idioma inicial y muestra su nombre en el checkout precargado.
3. Alternativo: habitación inexistente/inactiva/fuera de servicio → cartel "Habitación no disponible · Consultá en recepción".

## Reglas de negocio relevantes
- Precios en ARS; snapshot en `pedido_items` para que editar la carta no deforme la historia ni los reportes.
- Máximo 6 productos destacados (validación de cliente sobre la lista actual).
- Cargo de servicio: si `cargo_porcentaje > 0` se usa porcentaje sobre subtotal; si no, fijo.
- Ventana de cocina: `ajustes.servicio_desde/hasta` (soporta rango cruzado de medianoche) + horarios por categoría (`disponible_desde/hasta`).
- Un pedido sin `huesped_id` vinculado es válido (huésped eventual); el nombre queda como snapshot en `pedidos.nombre_huesped`.
