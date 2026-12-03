-- Explicit privileges for the Data API roles. RLS policies (0001) still decide which ROWS each role can touch.
grant usage on schema public to anon, authenticated;

grant select on public.categories, public.products, public.product_images, public.product_weight_options,
  public.site_settings, public.homepage_sections, public.banners, public.reviews, public.delivery_zones
  to anon, authenticated;

grant insert, update, delete on public.categories, public.products, public.product_images, public.product_weight_options,
  public.site_settings, public.homepage_sections, public.banners, public.reviews, public.delivery_zones
  to authenticated;

-- Orders: no direct anon access at all (orders are created only through place_order()).
revoke all on public.orders, public.order_items, public.admin_users from anon;
grant select, update, delete on public.orders to authenticated;
grant select, delete on public.order_items to authenticated;
grant select on public.admin_users to authenticated;

grant execute on function public.is_admin() to anon, authenticated;
