-- Offers / bundles: several products (each with its own weight & quantity) sold together at a discount.
-- The bundle price is always computed on the server from the current product prices.

create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  -- percent: % off the items total | amount: EGP off the items total | price: fixed bundle price
  discount_type text not null default 'percent' check (discount_type in ('percent', 'amount', 'price')),
  discount_value numeric(10,2) not null default 0 check (discount_value >= 0),
  badge text,
  is_visible boolean not null default true,
  ends_at timestamptz,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  weight_grams int check (weight_grams is null or weight_grams > 0),
  quantity int not null default 1 check (quantity between 1 and 99),
  sort_order int not null default 0
);
create index if not exists bundle_items_bundle_idx on public.bundle_items(bundle_id);

drop trigger if exists bundles_touch on public.bundles;
create trigger bundles_touch before update on public.bundles for each row execute function public.touch_updated_at();

alter table public.bundles enable row level security;
alter table public.bundle_items enable row level security;
create policy bundles_public_read on public.bundles for select using (is_visible or public.is_admin());
create policy bundle_items_public_read on public.bundle_items for select using (
  public.is_admin() or exists (select 1 from public.bundles b where b.id = bundle_id and b.is_visible));
do $$ declare t text; begin
  foreach t in array array['bundles', 'bundle_items'] loop
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_admin())', t||'_admin_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.is_admin()) with check (public.is_admin())', t||'_admin_upd', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.is_admin())', t||'_admin_del', t);
  end loop;
end $$;
grant select on public.bundles, public.bundle_items to anon, authenticated;
grant insert, update, delete on public.bundles, public.bundle_items to authenticated;

-- Order lines that are bundles keep a snapshot of the contents and the price before discount
alter table public.order_items
  add column if not exists bundle_id uuid references public.bundles(id) on delete set null,
  add column if not exists bundle_contents jsonb,
  add column if not exists original_unit_price numeric(10,2);

-- Homepage section for offers
insert into public.homepage_sections(key, title, subtitle, is_visible, sort_order)
values ('offers', 'عروض وباقات التوفير', 'اشتري أكتر ووفّر أكتر', true, 3)
on conflict (key) do nothing;

-- Price of one bundle from live product prices. Raises BUNDLE_UNAVAILABLE:<name> if it can't be sold.
create or replace function private.bundle_quote(p_bundle_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  b public.bundles%rowtype;
  r record;
  v_unit numeric(10,2);
  v_original numeric(10,2) := 0;
  v_final numeric(10,2);
  v_contents jsonb := '[]'::jsonb;
  v_n int := 0;
begin
  select * into b from public.bundles where id = p_bundle_id;
  if not found or not b.is_visible or (b.ends_at is not null and b.ends_at < now()) then
    raise exception 'BUNDLE_UNAVAILABLE:%', coalesce(b.name, '');
  end if;
  for r in
    select bi.weight_grams, bi.quantity, p.*
    from public.bundle_items bi join public.products p on p.id = bi.product_id
    where bi.bundle_id = b.id order by bi.sort_order, bi.id
  loop
    if not r.is_visible or r.status <> 'available' then raise exception 'BUNDLE_UNAVAILABLE:%', b.name; end if;
    if r.product_type = 'weight' then
      if r.weight_grams is null or r.price_per_100g is null then raise exception 'BUNDLE_UNAVAILABLE:%', b.name; end if;
      v_unit := round(r.price_per_100g * r.weight_grams / 100.0, 2);
    else
      if r.fixed_price is null then raise exception 'BUNDLE_UNAVAILABLE:%', b.name; end if;
      v_unit := r.fixed_price;
    end if;
    v_original := v_original + v_unit * r.quantity;
    v_n := v_n + 1;
    v_contents := v_contents || jsonb_build_object(
      'product_id', r.id, 'name', r.name,
      'weight_grams', case when r.product_type = 'weight' then r.weight_grams end,
      'quantity', r.quantity);
  end loop;
  if v_n = 0 then raise exception 'BUNDLE_UNAVAILABLE:%', b.name; end if;

  v_final := case b.discount_type
    when 'percent' then v_original * (1 - least(b.discount_value, 100) / 100.0)
    when 'amount' then v_original - b.discount_value
    else b.discount_value end;
  v_final := greatest(0, round(least(v_final, v_original), 0));

  return jsonb_build_object('name', b.name, 'image_url', b.image_url,
    'original', v_original, 'price', v_final, 'contents', v_contents);
end $$;
revoke all on function private.bundle_quote(uuid) from public, anon, authenticated;

-- place_order: items can now be {product_id, weight_grams, quantity} or {bundle_id, quantity}
create or replace function public.place_order(payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c jsonb := payload->'customer';
  items jsonb := payload->'items';
  it jsonb;
  p public.products%rowtype;
  q jsonb;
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

  select fee into v_fee from public.delivery_zones where governorate = v_gov and is_active;
  if v_fee is null then
    select coalesce((value->>'default_fee')::numeric, 0) into v_fee from public.site_settings where key = 'delivery';
    v_fee := coalesce(v_fee, 0);
  end if;

  insert into public.orders(customer_name, phone, whatsapp, governorate, city, address, notes, subtotal, delivery_fee, total)
  values (v_name, v_phone, v_wa, v_gov, v_city, v_addr, v_notes, 0, v_fee, 0)
  returning * into v_order;

  for it in select * from jsonb_array_elements(items) loop
    v_qty := (it->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 99 then raise exception 'INVALID_QUANTITY'; end if;

    if it ? 'bundle_id' and nullif(it->>'bundle_id', '') is not null then
      q := private.bundle_quote((it->>'bundle_id')::uuid);
      v_unit := (q->>'price')::numeric;
      v_line := v_unit * v_qty;
      v_subtotal := v_subtotal + v_line;
      insert into public.order_items(order_id, product_id, product_name, product_type, image_url, weight_grams,
                                     unit_price, quantity, line_total, bundle_id, bundle_contents, original_unit_price)
      values (v_order.id, null, q->>'name', 'fixed', q->>'image_url', null,
              v_unit, v_qty, v_line, (it->>'bundle_id')::uuid, q->'contents', (q->>'original')::numeric);
      continue;
    end if;

    select * into p from public.products where id = (it->>'product_id')::uuid;
    if not found or not p.is_visible then raise exception 'PRODUCT_NOT_FOUND'; end if;
    if p.status <> 'available' then raise exception 'PRODUCT_UNAVAILABLE:%', p.name; end if;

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

create or replace function public.get_order_public(p_order_number text, p_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'order_number', o.order_number, 'customer_name', o.customer_name, 'phone', o.phone,
    'governorate', o.governorate, 'city', o.city, 'address', o.address,
    'subtotal', o.subtotal, 'delivery_fee', o.delivery_fee, 'total', o.total,
    'status', o.status, 'created_at', o.created_at, 'payment_method', o.payment_method,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'product_name', i.product_name, 'weight_grams', i.weight_grams, 'unit_price', i.unit_price,
        'quantity', i.quantity, 'line_total', i.line_total, 'image_url', i.image_url,
        'bundle_contents', i.bundle_contents, 'original_unit_price', i.original_unit_price) order by i.id)
      from public.order_items i where i.order_id = o.id), '[]'::jsonb))
  from public.orders o where o.order_number = p_order_number and o.public_token = p_token;
$$;
