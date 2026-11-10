-- This function is a trigger handler, not an API RPC.
-- Prevent anonymous or signed-in clients from invoking it directly.
revoke all on function public.ensure_default_clinic_location()
  from public, anon, authenticated;
grant execute on function public.ensure_default_clinic_location()
  to postgres;
