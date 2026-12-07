-- ============================================================================
-- Admin v2 · usuario de Supabase Auth para el panel
-- ⚠️⚠️ ANTES DE EJECUTAR: reemplazá TU_CLAVE_AQUI por la contraseña real.
-- El login del admin usa: usuario "admin" + esa contraseña (signInWithPassword
-- resuelve a <usuario>@roomservice.local; se puede forzar el email completo
-- con VITE_ADMIN_EMAIL).
--
-- Este método crea el usuario por SQL (útil cuando el proyecto no tiene SMTP
-- configurado, porque no dispara ningún email). Requiere dos detalles que
-- GoTrue exige para poder leer la fila en el login:
--   1) los campos de texto de auth.users van con '' y NO NULL
--   2) debe existir la fila espejo en auth.identities
-- Alternativa sin SQL: Dashboard → Authentication → Add user
-- (email admin@roomservice.local, "Auto Confirm Password" ON).
--
-- Nota del proyecto hosteriaatahualpayupanquiweb: se detectó y arregló un
-- permiso roto del esquema auth (a supabase_auth_admin le faltaban los GRANTs
-- sobre auth.*, lo que provocaba 500 "Database error querying schema" en
-- CUALQUIER login). El bloque de permisos de abajo lo deja garantizado.
-- ============================================================================

-- 1) Permisos de GoTrue sobre su propio esquema (idempotente).
grant usage on schema auth to supabase_auth_admin;
grant all privileges on all tables in schema auth to supabase_auth_admin;
grant all privileges on all sequences in schema auth to supabase_auth_admin;
grant execute on all functions in schema auth to supabase_auth_admin;
alter default privileges in schema auth grant all on tables to supabase_auth_admin;
alter default privileges in schema auth grant all on sequences to supabase_auth_admin;
alter default privileges in schema auth grant all on functions to supabase_auth_admin;

-- 2) Reemplazar usuario existente (borra en cascada identidades y sesiones).
delete from auth.users where email = 'admin@roomservice.local';

-- 3) Usuario con textos en '' (nunca NULL) para que GoTrue pueda scannearlo.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  confirmation_token, recovery_token,
  email_change_token_new, email_change_token_current, email_change,
  phone, phone_change, phone_change_token, reauthentication_token,
  raw_app_meta_data, raw_user_meta_data
) values (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated', 'authenticated',
  'admin@roomservice.local',
  crypt('TU_CLAVE_AQUI', gen_salt('bf')),
  now(), now(), now(),
  '', '', '', '', '',
  '', '', '', '',
  '{"provider":"email","providers":["email"]}',
  '{"nombre":"Administrador"}'
);

-- 4) Identidad espejo (GoTrue la necesita en el password grant).
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select u.id, u.id, u.email,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email = 'admin@roomservice.local';

-- 5) Verificación
select u.email, i.provider as identidad
from auth.users u join auth.identities i on i.user_id = u.id
where u.email = 'admin@roomservice.local';

-- Para cambiar la contraseña más tarde, volver a correr este script con otra clave.
