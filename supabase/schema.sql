-- Esquema para el proyecto roomserviceatahualpa (Supabase)
-- Ejecutar en: Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.rs_rooms (
  id text primary key, number text not null, floor int, type text, capacity int,
  qr_token text, active boolean default true, status text default 'free', notes text,
  created_at timestamptz default now()
);
create table if not exists public.rs_guests (
  id text primary key, full_name text not null, whatsapp text, email text,
  language text default 'es', notes text, created_at timestamptz default now()
);
create table if not exists public.rs_stays (
  id text primary key, room_id text references public.rs_rooms(id) on delete cascade,
  guest_id text references public.rs_guests(id) on delete set null,
  check_in timestamptz, check_out timestamptz, status text default 'active', notes text
);
create table if not exists public.rs_categories (
  id text primary key, name jsonb, description jsonb, image text, sort int default 0,
  available_from text, available_to text, active boolean default true, icon text
);
create table if not exists public.rs_products (
  id text primary key, category_id text references public.rs_categories(id) on delete set null,
  name jsonb, description jsonb, price numeric, unit jsonb, photo text, tags text[],
  allergens text[], modifiers jsonb, available boolean default true, featured boolean default false,
  prep_minutes int, sort int default 0, created_at timestamptz default now(), updated_at timestamptz default now()
);
create table if not exists public.rs_events (
  id text primary key, title jsonb, description jsonb, location jsonb, kind text, image text,
  date text, weekdays int[], "start" text, "end" text, price numeric, featured boolean default false,
  active boolean default true, sort int default 0
);
create table if not exists public.rs_settings (id int primary key default 1, data jsonb not null);
create table if not exists public.rs_orders (
  id text primary key, room_id text, room_number text, stay_id text, guest_name text,
  items jsonb, subtotal numeric, service_fee numeric, tip numeric, total numeric,
  payment_method text, notes text, desired_time text, status text default 'pendiente',
  created_at timestamptz default now(), accepted_at timestamptz, delivered_at timestamptz, cancel_reason text
);

alter table public.rs_rooms enable row level security;
alter table public.rs_guests enable row level security;
alter table public.rs_stays enable row level security;
alter table public.rs_categories enable row level security;
alter table public.rs_products enable row level security;
alter table public.rs_events enable row level security;
alter table public.rs_settings enable row level security;
alter table public.rs_orders enable row level security;

create policy "rs_categories_read" on public.rs_categories for select using (true);
create policy "rs_products_read" on public.rs_products for select using (true);
create policy "rs_events_read" on public.rs_events for select using (true);
create policy "rs_settings_read" on public.rs_settings for select using (true);
create policy "rs_rooms_read" on public.rs_rooms for select using (true);
create policy "rs_orders_insert" on public.rs_orders for insert with check (true);
create policy "rs_orders_read" on public.rs_orders for select using (true);
create policy "rs_orders_update" on public.rs_orders for update using (true);
create policy "rs_guests_all" on public.rs_guests for all using (true) with check (true);
create policy "rs_stays_all" on public.rs_stays for all using (true) with check (true);
create policy "rs_rooms_write" on public.rs_rooms for all using (true) with check (true);
create policy "rs_settings_write" on public.rs_settings for all using (true) with check (true);
create policy "rs_categories_write" on public.rs_categories for all using (true) with check (true);
create policy "rs_products_write" on public.rs_products for all using (true) with check (true);
create policy "rs_events_write" on public.rs_events for all using (true) with check (true);
```<|end|><|start|><|start|>assistant to=write<|channel|>analysis <|constrain|>xml<|message|><rfl:parameter name="path">
C:\Users\EDC\Desktop\roomserviceatahualpa\supabase\README.md