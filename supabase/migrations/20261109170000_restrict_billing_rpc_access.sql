-- Restrict billing SECURITY DEFINER RPCs to signed-in users.
revoke all on function public.add_treatment_plan_item(uuid,uuid,jsonb) from public, anon;
revoke all on function public.create_invoice_record(uuid,uuid,jsonb,jsonb) from public, anon;
revoke all on function public.create_treatment_plan_record(uuid,uuid,jsonb,jsonb) from public, anon;
revoke all on function public.record_invoice_payment(uuid,uuid,numeric,text,timestamptz,text) from public, anon;
revoke all on function public.update_treatment_plan_status(uuid,uuid,text,boolean) from public, anon;
grant execute on function public.add_treatment_plan_item(uuid,uuid,jsonb) to authenticated;
grant execute on function public.create_invoice_record(uuid,uuid,jsonb,jsonb) to authenticated;
grant execute on function public.create_treatment_plan_record(uuid,uuid,jsonb,jsonb) to authenticated;
grant execute on function public.record_invoice_payment(uuid,uuid,numeric,text,timestamptz,text) to authenticated;
grant execute on function public.update_treatment_plan_status(uuid,uuid,text,boolean) to authenticated;