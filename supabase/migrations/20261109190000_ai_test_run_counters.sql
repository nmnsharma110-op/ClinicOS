-- Keep persisted counters aligned with recorded test runs.
create or replace function public.record_clinic_ai_test_run(p_organisation_id uuid,p_operation_type text,p_target_key text,p_summary text,p_details jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare event_id uuid;
begin
 if auth.uid() is null or not public.is_org_admin(p_organisation_id) then raise exception 'Only clinic administrators can run AI workspace tests.'; end if;
 if p_operation_type='agent_test' then
  update public.clinic_ai_agents set last_active=now(),total_tasks_executed=total_tasks_executed+1,updated_at=now()
   where organisation_id=p_organisation_id and code=p_target_key;
  if not found then raise exception 'AI agent was not found.'; end if;
  insert into public.clinic_ai_operation_events(organisation_id,operation_type,agent_code,summary,details)
   values(p_organisation_id,'agent_test',p_target_key,p_summary,coalesce(p_details,'{}'::jsonb)) returning id into event_id;
 elsif p_operation_type='workflow_test' then
  update public.clinic_workflow_automations set execution_count=execution_count+1,last_run='Test run recorded',updated_at=now()
   where organisation_id=p_organisation_id and workflow_key=p_target_key;
  if not found then raise exception 'Workflow was not found.'; end if;
  insert into public.clinic_ai_operation_events(organisation_id,operation_type,workflow_key,summary,details)
   values(p_organisation_id,'workflow_test',p_target_key,p_summary,coalesce(p_details,'{}'::jsonb)) returning id into event_id;
 else raise exception 'Unsupported test operation.'; end if;
 return event_id;
end; $$;
revoke all on function public.record_clinic_ai_test_run(uuid,text,text,text,jsonb) from public,anon;
grant execute on function public.record_clinic_ai_test_run(uuid,text,text,text,jsonb) to authenticated;