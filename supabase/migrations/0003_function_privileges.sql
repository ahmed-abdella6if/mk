-- Functions get EXECUTE for PUBLIC by default; restrict each one to exactly the roles that need it.
revoke execute on function public.admin_stats(int) from public, anon;
revoke execute on function public.claim_first_admin() from public, anon;
grant execute on function public.admin_stats(int) to authenticated;       -- also checks is_admin() inside
grant execute on function public.claim_first_admin() to authenticated;    -- only works while no admin exists

-- Intentionally public (each validates its own input / needs a secret token):
--   place_order(jsonb)            -> customers place orders; prices computed server-side
--   get_order_public(text, uuid)  -> confirmation page; requires the order's random token
--   is_admin(), admin_setup_open() -> booleans only, used by the admin login screen
