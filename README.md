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

- Sin base de datos en este MVP: datos en `localStorage` con seed inicial.
- Arquitectura con repository pattern para migrar fácilmente a Supabase.
- Paleta y menú basados en la carta física de la hostería.