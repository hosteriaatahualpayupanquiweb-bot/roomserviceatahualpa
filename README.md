# Hostería Atahualpa Yupanqui — Room Service Web App

Webapp mobile-first para pedir room service desde la habitación. El huésped elige su número de habitación (o usa un enlace directo tipo `/r/12`) y el pedido se envía por WhatsApp al restaurante "Perdido en las Cerrazones" con el detalle. Panel de administración con CRUD completo sobre Supabase (esquema relacional en español, RLS y tiempo real).

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

Abrir http://localhost:5173 — requiere `.env` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (copiar de `.env.example`); sin esas variables la app muestra un aviso de credenciales faltantes.

- Huésped: abrir la web y elegir habitación, o ir directo a `/r/12`.
- Admin: `/admin/login` (usuario `admin` + la contraseña del usuario de Supabase Auth).

## Base de datos (esquema v2 relacional)

Tablas en español, todas con RLS: `habitaciones`, `huespedes`, `estadias`, `categorias` + `categoria_traduccion`, `productos` + `producto_traduccion`, `modificadores` + `modificador_traduccion` + `producto_modificadores`, `eventos` + `evento_traduccion`, `pedidos` + `pedido_items`, `ajustes` + `ajuste_traduccion`. Los textos es/en/pt viven en tablas de traducción (1 fila por idioma); los pedidos guardan snapshot de nombre/precio para que la historia no se deforme al editar la carta.

Los SQL se corren en **Supabase Dashboard → SQL Editor**, en este orden (los 4 primeros una sola vez):

1. `supabase/esquema_v2.sql` — tipos enum, tablas, triggers, índices, RLS, GRANTs, RPCs (`registrar_pedido`, `obtener_pedido`, `obtener_habitacion`, `hacer_check_in`, `hacer_check_out`) y alta de `pedidos` al publication realtime.
2. `supabase/migracion_v2.sql` — mueve los datos del JSON viejo de `app_collections` a las tablas nuevas (idempotente). Al final imprime conteos para verificar.
3. `supabase/admin_v2.sql` — crea el usuario `admin@roomservice.local` en Supabase Auth. **Reemplazar `TU_CLAVE_AQUI` antes de ejecutar.** (Alternativa: Dashboard → Authentication → Add user con ese email.)
4. `supabase/limpieza_v2.sql` — cuando todo verificado: borra `app_collections` y las tablas huérfanas `rs_*`.

Para una base nueva sin datos legacy, usar `supabase/seed_v2.sql` (catálogo canónico en español, idempotente). Regenerarlo tras editar `src/data/mock/seed.ts`:

```bash
npx tsx scripts/generar-seed.ts
```

## Scripts de datos

- Las lecturas usan **TanStack Query** (`src/data/consultas.ts`): claves `catalogo`, `eventos`, `habitaciones`, `huespedes`, `estadias`, `pedidos`, `ajustes`.
- Las escrituras son servicios CRUD por entidad (`src/data/servicios.ts`) con mutaciones que invalidan la consulta afectada; el panel además se sincroniza por **Realtime** (`useTiempoReal`), sin polls.
- El checkout del huésped crea pedido + ítems en una sola transacción vía RPC `registrar_pedido`, y recibe un `token` uuid para seguir su pedido en `/confirm/:token` (sondeo por RPC `obtener_pedido`).
- Check-in/check-out también son RPCs transaccionales.

## Seguridad

- Cabeceras web endurecidas en `netlify.toml`: CSP estricta, HSTS, `X-Frame-Options: DENY`, etc.
- La conexión a Supabase usa solo la **publishable key**. No hay clave secreta en el frontend.
- **RLS por rol**: el huésped (anon) puede leer catálogo y crear su pedido; el panel (rol `authenticated`, sesión de Supabase Auth) tiene CRUD completo sobre gestión. Sin login no hay escritura posible en tablas de administración.
- `obtener_pedido` y `obtener_habitacion` son `SECURITY DEFINER` con acceso por secreto uuid / validación de habitación; no exponen tablas enteras a anon.
- La contraseña del admin ya no vive en el bundle ni en la tabla de ajustes: se valida server-side contra `auth.users`.
- El carrito del huésped sigue en `localStorage` (`haya_cart`); ningún secreto se persiste en el navegador.

## Documentación

- Casos de uso con flujos feliz/alternativos y permisos por tabla: `docs/casos-de-uso.md`.
