# Hostería Atahualpa Yupanqui — Room Service Web App

Webapp mobile-first para pedir room service desde la habitación. El huésped elige su número de habitación (o usa un enlace directo tipo `/r/12`) y el pedido se envía por WhatsApp al restaurante "Perdido en las Cerrazones" con el detalle.

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

Abrir http://localhost:5173

- Huésped: abrir la web y elegir habitación, o ir directo a `/r/12`.
- Admin: `/admin/login` (usuario `admin`, clave `123456`).

## Build

```bash
npm run build
npm run preview
```

## Notas

- Datos compartidos en Supabase (tabla `app_collections`) cuando el build incluye `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`; sin esas variables la app funciona con `localStorage`.
- Catálogo oficial según la carta de "Perdido en las Cerrazones": 5 categorías (Para picar, Sándwiches, Hamburguesas, Pizzetas, Bebidas) y 22 productos. Semilla en `src/data/mock/seed.ts`; el resto se edita desde el admin y vive en la base de datos.

## Seguridad

- Cabeceras web endurecidas en `netlify.toml`: CSP estricta (sin scripts inline, Supabase y Google Fonts como únicos orígenes externos), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` y COOP/CORP.
- La conexión a Supabase usa solo la **publishable key** (pública por diseño). No existe clave secreta en el frontend.
- Login de admin: usuario `admin` con contraseña fija `123456`, validado en cliente (sin gestión de usuarios por ahora). Limitación conocida: al ser una SPA, la validación es simbólica; cualquier dato escrito en la BD puede ser editado por quien tenga la URL+clave publishable. Endurecer con Supabase Auth + RLS por rol cuando se requiera.
- El carrito del huésped vive en `localStorage` (`haya_cart`); ningún secreto se persiste en el navegador.
- Paleta y menú basados en la carta física de la hostería.