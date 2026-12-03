-- MK Store — initial schema, RLS, secure order placement
-- Run once on a fresh Supabase project.

create extension if not exists pgcrypto;

-- ---------- Enums ----------
do $$ begin
  create type product_type as enum ('weight', 'fixed');
exception when duplicate_object then null; end $$;
do $$ begin
  create type product_status as enum ('available', 'coming_soon', 'out_of_stock');
exception when duplicate_object then null; end $$;
do $$ begin
  create type order_status as enum ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

-- ---------- Admins ----------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- True when no admin has been set up yet (used by the first-time setup screen)
create or replace function public.admin_setup_open()
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.admin_users);
$$;

-- The first signed-in user may claim admin, only while there is no admin at all
create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  lock table public.admin_users in exclusive mode;
  if exists (select 1 from public.admin_users) then return false; end if;
  insert into public.admin_users(user_id) values (auth.uid());
  return true;
end $$;

-- ---------- Catalog ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  is_visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  short_description text,
  description text,
  product_type product_type not null default 'weight',
  price_per_100g numeric(10,2) check (price_per_100g is null or price_per_100g >= 0),
  fixed_price numeric(10,2) check (fixed_price is null or fixed_price >= 0),
  compare_at_price numeric(10,2),
  allow_custom_weight boolean not null default false,
  min_custom_weight int not null default 50 check (min_custom_weight > 0),
  max_custom_weight int not null default 5000,
  custom_weight_step int not null default 50 check (custom_weight_step > 0),
  status product_status not null default 'available',
  badge text,
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_category_idx on public.products(category_id);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx on public.product_images(product_id);

create table if not exists public.product_weight_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  grams int not null check (grams > 0),
  sort_order int not null default 0,
  unique (product_id, grams)
);

-- ---------- Content ----------
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.homepage_sections (
  key text primary key,
  title text,
  subtitle text,
  is_visible boolean not null default true,
  sort_order int not null default 0
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text,
  link_url text,
  button_text text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  city text,
  rating int not null default 5 check (rating between 1 and 5),
  body text not null,
  is_visible boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  governorate text not null unique,
  fee numeric(10,2) not null default 0 check (fee >= 0),
  is_active boolean not null default true,
  sort_order int not null default 0
);

-- ---------- Orders ----------
create sequence if not exists public.order_number_seq start 10001;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default ('MK-' || nextval('public.order_number_seq')),
  public_token uuid not null default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  whatsapp text,
  governorate text not null,
  city text not null,
  address text not null,
  notes text,
  payment_method text not null default 'cash_on_delivery',
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2) not null default 0,
  total numeric(10,2) not null,
  status order_status not null default 'pending',
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_idx on public.orders(created_at desc);
create index if not exists orders_status_idx on public.orders(status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  product_type product_type not null,
  image_url text,
  weight_grams int,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(10,2) not null
);
create index if not exists order_items_order_idx on public.order_items(order_id);

-- ---------- updated_at triggers ----------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- ---------- RLS ----------
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_weight_options enable row level security;
alter table public.site_settings enable row level security;
alter table public.homepage_sections enable row level security;
alter table public.banners enable row level security;
alter table public.reviews enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- admin_users: admins can see the list; no direct writes (claim_first_admin only)
create policy admin_users_admin_read on public.admin_users for select to authenticated using (public.is_admin());

-- Public read of published catalog
create policy categories_public_read on public.categories for select using (is_visible or public.is_admin());
create policy products_public_read on public.products for select using (
  (is_visible and (category_id is null or exists (select 1 from public.categories c where c.id = category_id and c.is_visible)))
  or public.is_admin());
create policy product_images_public_read on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id));
create policy weight_options_public_read on public.product_weight_options for select using (
  exists (select 1 from public.products p where p.id = product_id));

create policy site_settings_public_read on public.site_settings for select using (true);
create policy homepage_sections_public_read on public.homepage_sections for select using (true);
create policy banners_public_read on public.banners for select using (is_active or public.is_admin());
create policy reviews_public_read on public.reviews for select using (is_visible or public.is_admin());
create policy delivery_zones_public_read on public.delivery_zones for select using (is_active or public.is_admin());

-- Admin write everywhere
do $$
declare t text;
begin
  foreach t in array array['categories','products','product_images','product_weight_options','site_settings',
                           'homepage_sections','banners','reviews','delivery_zones']
  loop
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_admin())', t||'_admin_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t||'_admin_upd', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_admin())', t||'_admin_del', t);
  end loop;
end $$;

-- Orders: admins only (customers create orders via place_order RPC)
create policy orders_admin_read on public.orders for select to authenticated using (public.is_admin());
create policy orders_admin_upd on public.orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy orders_admin_del on public.orders for delete to authenticated using (public.is_admin());
create policy order_items_admin_read on public.order_items for select to authenticated using (public.is_admin());
create policy order_items_admin_del on public.order_items for delete to authenticated using (public.is_admin());

-- ---------- Secure order placement ----------
-- Prices are always computed here from the database; prices sent by the browser are ignored.
create or replace function public.place_order(payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c jsonb := payload->'customer';
  items jsonb := payload->'items';
  it jsonb;
  p public.products%rowtype;
  v_grams int;
  v_qty int;
  v_unit numeric(10,2);
  v_line numeric(10,2);
  v_subtotal numeric(10,2) := 0;
  v_fee numeric(10,2);
  v_order public.orders%rowtype;
  v_img text;
  v_name text := btrim(coalesce(c->>'name',''));
  v_phone text := regexp_replace(coalesce(c->>'phone',''), '[^0-9+]', '', 'g');
  v_wa text := nullif(regexp_replace(coalesce(c->>'whatsapp',''), '[^0-9+]', '', 'g'), '');
  v_gov text := btrim(coalesce(c->>'governorate',''));
  v_city text := btrim(coalesce(c->>'city',''));
  v_addr text := btrim(coalesce(c->>'address',''));
  v_notes text := nullif(btrim(coalesce(c->>'notes','')), '');
begin
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'INVALID_NAME'; end if;
  if length(regexp_replace(v_phone, '\D', '', 'g')) not between 10 and 14 then raise exception 'INVALID_PHONE'; end if;
  if v_wa is not null and length(regexp_replace(v_wa, '\D', '', 'g')) not between 10 and 14 then raise exception 'INVALID_WHATSAPP'; end if;
  if length(v_gov) = 0 or length(v_city) = 0 or length(v_addr) < 5 then raise exception 'INVALID_ADDRESS'; end if;
  if length(v_addr) > 500 or length(coalesce(v_notes,'')) > 1000 then raise exception 'TOO_LONG'; end if;
  if jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'EMPTY_CART'; end if;
  if jsonb_array_length(items) > 50 then raise exception 'TOO_MANY_ITEMS'; end if;

  -- delivery fee
  select fee into v_fee from public.delivery_zones where governorate = v_gov and is_active;
  if v_fee is null then
    select coalesce((value->>'default_fee')::numeric, 0) into v_fee from public.site_settings where key = 'delivery';
    v_fee := coalesce(v_fee, 0);
  end if;

  insert into public.orders(customer_name, phone, whatsapp, governorate, city, address, notes, subtotal, delivery_fee, total)
  values (v_name, v_phone, v_wa, v_gov, v_city, v_addr, v_notes, 0, v_fee, 0)
  returning * into v_order;

  for it in select * from jsonb_array_elements(items) loop
    select * into p from public.products where id = (it->>'product_id')::uuid;
    if not found or not p.is_visible then raise exception 'PRODUCT_NOT_FOUND'; end if;
    if p.status <> 'available' then raise exception 'PRODUCT_UNAVAILABLE:%', p.name; end if;
    v_qty := (it->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'INVALID_QUANTITY'; end if;

    if p.product_type = 'weight' then
      v_grams := (it->>'weight_grams')::int;
      if v_grams is null or p.price_per_100g is null then raise exception 'INVALID_WEIGHT'; end if;
      if not exists (select 1 from public.product_weight_options w where w.product_id = p.id and w.grams = v_grams) then
        if not p.allow_custom_weight
           or v_grams < p.min_custom_weight or v_grams > p.max_custom_weight
           or v_grams % p.custom_weight_step <> 0 then
          raise exception 'INVALID_WEIGHT';
        end if;
      end if;
      v_unit := round(p.price_per_100g * v_grams / 100.0, 2);
    else
      v_grams := null;
      if p.fixed_price is null then raise exception 'INVALID_PRICE'; end if;
      v_unit := p.fixed_price;
    end if;

    v_line := v_unit * v_qty;
    v_subtotal := v_subtotal + v_line;
    select url into v_img from public.product_images where product_id = p.id order by sort_order, created_at limit 1;

    insert into public.order_items(order_id, product_id, product_name, product_type, image_url, weight_grams, unit_price, quantity, line_total)
    values (v_order.id, p.id, p.name, p.product_type, v_img, v_grams, v_unit, v_qty, v_line);
  end loop;

  update public.orders set subtotal = v_subtotal, total = v_subtotal + v_fee where id = v_order.id;

  return jsonb_build_object('order_number', v_order.order_number, 'token', v_order.public_token);
end $$;

-- Order confirmation lookup (needs the secret token returned at checkout)
create or replace function public.get_order_public(p_order_number text, p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'customer_name', o.customer_name, 'phone', o.phone,
    'governorate', o.governorate, 'city', o.city, 'address', o.address,
    'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'total', o.total,
    'status', o.status, 'created_at', o.created_at, 'payment_method', o.payment_method,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'product_name', i.product_name, 'weight_grams', i.weight_grams, 'unit_price', i.unit_price,
        'quantity', i.quantity, 'line_total', i.line_total, 'image_url', i.image_url) order by i.id)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o where o.order_number = p_order_number and o.public_token = p_token;
$$;

-- Dashboard stats (admins only)
create or replace function public.admin_stats(p_days int default 14)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'total_orders', (select count(*) from orders),
    'total_revenue', (select coalesce(sum(total),0) from orders where status <> 'cancelled'),
    'pending_orders', (select count(*) from orders where status = 'pending'),
    'completed_orders', (select count(*) from orders where status = 'delivered'),
    'total_products', (select count(*) from products),
    'sales', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'revenue', coalesce(s.rev,0), 'orders', coalesce(s.cnt,0)) order by d), '[]'::jsonb)
              from generate_series((now() at time zone 'Africa/Cairo')::date - (p_days-1), (now() at time zone 'Africa/Cairo')::date, interval '1 day') d
              left join (select (created_at at time zone 'Africa/Cairo')::date as sday, sum(total) as rev, count(*) as cnt
                         from orders where status <> 'cancelled' group by 1) s on s.sday = d::date)
  ) into r;
  return r;
end $$;

revoke all on function public.place_order(jsonb) from public;
grant execute on function public.place_order(jsonb) to anon, authenticated;
grant execute on function public.get_order_public(text, uuid) to anon, authenticated;
grant execute on function public.admin_stats(int) to authenticated;
grant execute on function public.claim_first_admin() to authenticated;
grant execute on function public.admin_setup_open() to anon, authenticated;
revoke execute on function public.admin_stats(int) from anon;
revoke execute on function public.claim_first_admin() from anon;

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('media', 'media', true)
on conflict (id) do nothing;

create policy media_public_read on storage.objects for select using (bucket_id = 'media');
create policy media_admin_ins on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy media_admin_upd on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy media_admin_del on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());
