-- ============================================================================
-- Limpieza v2 · elimina el esquema viejo una vez verificada la migración
-- ============================================================================

-- Tabla JSON-documental de la v1 (previo backup local en este despliegue: 31 KB JSON).
drop table if exists public.app_collections cascade;

-- Tablas rs_* huérfanas (la app nunca las usó; esquema relacional abandonado).
drop table if exists public.rs_events cascade;
drop table if exists public.rs_products cascade;
drop table if exists public.rs_rooms cascade;
drop table if exists public.rs_categories cascade;
drop table if exists public.rs_settings cascade;
drop table if exists public.rs_orders cascade;
drop table if exists public.rs_guests cascade;
drop table if exists public.rs_stays cascade;

-- Estado final: sólo tablas v2 + app_collections ya no existe.
select tablename from pg_tables where schemaname='public' order by 1
