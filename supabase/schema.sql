-- Esquema para Hosteria Atahualpa Yupanqui Room Service
-- Pegar en: Supabase Dashboard -> SQL Editor -> Run

-- Tabla unica: cada coleccion de la app se guarda como documento JSON.
create table if not exists public.app_collections (
  key text primary key, -- 'rooms','guests','stays','categories','products','orders','events','settings'
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_collections enable row level security;

-- La app es publica (huescpes via QR) y usa la publishable key.
-- OJO: esto permite leer/escribir la tabla a quien tenga la URL+clave.
-- Endurecer con Supabase Auth para el panel admin cuando se requiera.
drop policy if exists "app_collections_select" on public.app_collections;
create policy "app_collections_select" on public.app_collections
  for select to anon, authenticated using (true);

drop policy if exists "app_collections_insert" on public.app_collections;
create policy "app_collections_insert" on public.app_collections
  for insert to anon, authenticated with check (true);

drop policy if exists "app_collections_update" on public.app_collections;
create policy "app_collections_update" on public.app_collections
  for update to anon, authenticated using (true) with check (true);

drop policy if exists "app_collections_delete" on public.app_collections;
create policy "app_collections_delete" on public.app_collections
  for delete to anon, authenticated using (true);

-- Realtime (la app ademas hace pull cada 15 s como respaldo).
do $$
begin
  alter publication supabase_realtime add table public.app_collections;
exception
  when duplicate_object then null;
end $$;
