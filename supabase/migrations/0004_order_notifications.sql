-- New-order notifications: Web Push to admin devices + Realtime for an open dashboard.
create extension if not exists pg_net with schema extensions;

-- Devices (browsers) that admins enabled notifications on
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
create policy push_subs_admin_all on public.push_subscriptions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.push_subscriptions to authenticated;
-- the notify-new-order edge function runs as service_role
grant usage on schema public to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select on public.orders, public.order_items to service_role;

-- Private config (not exposed through the API): edge function URL + shared secret
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_config (key text primary key, value text not null);
-- Values are inserted outside of git:
--   insert into private.app_config values
--     ('notify_url', 'https://<ref>.supabase.co/functions/v1/notify-new-order'),
--     ('notify_secret', '<random secret, same as the NOTIFY_SECRET function secret>');

create or replace function private.send_order_push(p_order_id uuid, p_test boolean default false)
returns void language plpgsql security definer set search_path = public, private, extensions as $$
declare v_url text; v_secret text;
begin
  select value into v_url from private.app_config where key = 'notify_url';
  select value into v_secret from private.app_config where key = 'notify_secret';
  if v_url is null or v_secret is null then return; end if;
  -- async HTTP call: never blocks or fails the order
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('order_id', p_order_id, 'test', p_test),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    timeout_milliseconds := 10000
  );
end $$;

-- place_order() inserts the order with total 0, then sets the real total: fire once at that moment.
create or replace function private.on_order_completed()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  perform private.send_order_push(new.id, false);
  return new;
end $$;

drop trigger if exists orders_notify on public.orders;
create trigger orders_notify after update of total on public.orders
  for each row when (old.total = 0 and new.total > 0)
  execute function private.on_order_completed();

-- Admin "send test notification" button
create or replace function public.send_test_push()
returns boolean language plpgsql security definer set search_path = public, private as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  perform private.send_order_push(null, true);
  return true;
end $$;
revoke execute on function public.send_test_push() from public, anon;
grant execute on function public.send_test_push() to authenticated;

-- Realtime: lets an open admin dashboard hear new orders instantly (RLS still limits it to admins)
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;
