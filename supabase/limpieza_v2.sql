-- ============================================================================
-- Limpieza v2 · elimina el esquema viejo una vez verificada la migración
-- Correr SOLO después de que los conteos de migracion_v2.sql coincidan y la
-- app nueva funcione contra las tablas relacionales.
-- ============================================================================

-- Tabla JSON-documental de la v1.
drop table if exists public.app_collections;

-- Tablas rs_* huérfanas (la app nunca las usó; esquema relacional abandonado).
drop table if exists public.rs_events;
drop table if exists public.rs_products;
drop table if exists public.rs_categories;
drop table if exists public.rs_rooms;
drop table if exists public.rs_settings;
drop table if exists public.rs_orders;
drop table if exists public.rs_guests;
drop table if exists public.rs_stays;
