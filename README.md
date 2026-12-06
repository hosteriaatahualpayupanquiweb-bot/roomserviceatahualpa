# Hostería Atahualpa Yupanqui — Room Service Web App

Webapp mobile-first para pedir room service escaneando un QR en cada habitación. El pedido se envía por WhatsApp al restaurante "Perdido en las Cerrazones" con el detalle y el número de habitación.

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

Abrir http://localhost:5173

- Huésped: escanear QR o ir a `/r/1?t=<token>` (ver admin para generar QR).
- Admin: `/admin/login` (demo: `admin123`).

## Build

```bash
npm run build
npm run preview
```

## Notas

- Datos compartidos en Supabase (tabla `app_collections`) cuando el build incluye `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`; sin esas variables la app funciona con `localStorage`.
- Catálogo oficial según la carta de "Perdido en las Cerrazones": 2 categorías (Room Service, Bebidas) y 22 productos. Semilla en `src/data/mock/seed.ts`; el resto se edita desde el admin y vive en la base de datos.
- Paleta y menú basados en la carta física de la hostería.