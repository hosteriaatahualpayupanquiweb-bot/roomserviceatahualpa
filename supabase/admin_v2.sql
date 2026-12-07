-- ============================================================================
-- Admin v2 · usuario de Supabase Auth para el panel
-- ⚠️⚠️ ANTES DE EJECUTAR: reemplazá TU_CLAVE_AQUI por la contraseña real del panel.
-- El login del admin usa: usuario "admin" + esa contraseña (signInWithPassword).
-- Alternativa sin SQL: Dashboard -> Authentication -> Add user (email
-- admin@roomservice.local, "Auto Confirm Password off? no: confirmar", email
-- confirmed) y listo.
-- ============================================================================

-- Elimina una versión anterior del usuario (y sus sesiones) para recrearlo limpio.
delete from auth.users where email = 'admin@roomservice.local';

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
) values (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@roomservice.local',
  crypt('TU_CLAVE_AQUI', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}',
  '{"nombre":"Administrador"}'
);

-- Para cambiar la contraseña más tarde, volver a correr este script con otra clave.
