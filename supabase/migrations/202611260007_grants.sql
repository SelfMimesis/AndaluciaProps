-- Explicit service grants support projects with restricted default privileges.
grant usage on schema public to anon,authenticated,service_role;
grant select,insert,update on public.products,public.product_images,public.categories,public.product_categories,
 public.attributes,public.attribute_values,public.product_attributes,public.inventory,public.migration_records to service_role;
grant delete on public.product_images,public.product_categories,public.product_attributes to service_role;
grant select on public.rental_requests,public.customers to service_role;
grant select,update on public.notification_outbox to service_role;
revoke delete on public.products from authenticated;
