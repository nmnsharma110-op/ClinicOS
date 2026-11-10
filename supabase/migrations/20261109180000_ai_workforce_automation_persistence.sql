-- Persistent AI agent configuration and workflow control plane.
-- Stores configuration and test-run audit events only. No model execution, scheduler, or external messaging.
create table if not exists public.clinic_ai_agents (
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 code text not null, name text not null, role text not null, description text not null default '',
 status text not null default 'paused' check(status in ('active','idle','paused')),
 autonomy_level text not null default 'Monitoring Only' check(autonomy_level in ('Autonomous','Human in the Loop','Monitoring Only')),
 allowed_tools jsonb not null default '[]'::jsonb, requires_approval_for jsonb not null default '[]'::jsonb,
 total_tasks_executed integer not null default 0 check(total_tasks_executed>=0), last_active timestamptz,
 pending_approvals jsonb not null default '[]'::jsonb, recent_activity jsonb not null default '[]'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organisation_id,code)
);
alter table public.clinic_ai_agents enable row level security;
drop policy if exists "Members can view clinic AI agents" on public.clinic_ai_agents;
create policy "Members can view clinic AI agents" on public.clinic_ai_agents for select to authenticated using(public.is_org_member(organisation_id));
drop policy if exists "Admins can manage clinic AI agents" on public.clinic_ai_agents;
create policy "Admins can manage clinic AI agents" on public.clinic_ai_agents for all to authenticated using(public.is_org_admin(organisation_id)) with check(public.is_org_admin(organisation_id));

create table if not exists public.clinic_workflow_automations (
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 workflow_key text not null, title text not null, trigger_description text not null default '',
 conditions text not null default '', action_description text not null default '', delay_text text not null default '',
 requires_approval boolean not null default false, status text not null default 'paused' check(status in ('active','paused')),
 execution_count integer not null default 0 check(execution_count>=0), last_run text not null default 'Never',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(organisation_id,workflow_key)
);
alter table public.clinic_workflow_automations enable row level security;
drop policy if exists "Members can view clinic workflows" on public.clinic_workflow_automations;
create policy "Members can view clinic workflows" on public.clinic_workflow_automations for select to authenticated using(public.is_org_member(organisation_id));
drop policy if exists "Admins can manage clinic workflows" on public.clinic_workflow_automations;
create policy "Admins can manage clinic workflows" on public.clinic_workflow_automations for all to authenticated using(public.is_org_admin(organisation_id)) with check(public.is_org_admin(organisation_id));

create table if not exists public.clinic_ai_operation_events (
 id uuid primary key default gen_random_uuid(), organisation_id uuid not null references public.organisations(id) on delete cascade,
 operation_type text not null check(operation_type in ('agent_test','workflow_test','approval_decision')),
 agent_code text, workflow_key text, status text not null default 'recorded', summary text not null,
 details jsonb not null default '{}'::jsonb, performed_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 constraint clinic_ai_operation_events_target_check check(
  (operation_type='agent_test' and agent_code is not null and workflow_key is null)
  or (operation_type='workflow_test' and workflow_key is not null and agent_code is null)
  or operation_type='approval_decision')
);
alter table public.clinic_ai_operation_events enable row level security;
drop policy if exists "Members can view AI operation events" on public.clinic_ai_operation_events;
create policy "Members can view AI operation events" on public.clinic_ai_operation_events for select to authenticated using(public.is_org_member(organisation_id));
create index if not exists clinic_ai_operation_events_org_created_idx on public.clinic_ai_operation_events(organisation_id,created_at desc);

create or replace function public.ensure_clinic_ai_workspace(p_organisation_id uuid,p_agents jsonb,p_workflows jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare item jsonb;
begin
 if auth.uid() is null or not public.is_org_member(p_organisation_id) then raise exception 'You are not a member of this clinic.'; end if;
 for item in select value from jsonb_array_elements(coalesce(p_agents,'[]'::jsonb)) loop
  insert into public.clinic_ai_agents(organisation_id,code,name,role,description,status,autonomy_level,allowed_tools,requires_approval_for,total_tasks_executed,last_active,pending_approvals,recent_activity)
  values(p_organisation_id,item->>'code',item->>'name',coalesce(item->>'role',''),coalesce(item->>'description',''),coalesce(item->>'status','paused'),coalesce(item->>'autonomyLevel','Monitoring Only'),coalesce(item->'allowedTools','[]'::jsonb),coalesce(item->'requiresApprovalFor','[]'::jsonb),0,null,'[]'::jsonb,'[]'::jsonb)
  on conflict(organisation_id,code) do nothing;
 end loop;
 for item in select value from jsonb_array_elements(coalesce(p_workflows,'[]'::jsonb)) loop
  insert into public.clinic_workflow_automations(organisation_id,workflow_key,title,trigger_description,conditions,action_description,delay_text,requires_approval,status,execution_count,last_run)
  values(p_organisation_id,item->>'id',item->>'title',coalesce(item->>'trigger',''),coalesce(item->>'conditions',''),coalesce(item->>'action',''),coalesce(item->>'delayText',''),coalesce((item->>'requiresApproval')::boolean,false),coalesce(item->>'status','paused'),0,'Never')
  on conflict(organisation_id,workflow_key) do nothing;
 end loop;
end; $$;

create or replace function public.set_clinic_ai_agent_status(p_organisation_id uuid,p_agent_code text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_org_admin(p_organisation_id) then raise exception 'Only clinic administrators can change AI agent settings.'; end if;
 if p_status not in('active','idle','paused') then raise exception 'Invalid agent status.'; end if;
 update public.clinic_ai_agents set status=p_status,updated_at=now() where organisation_id=p_organisation_id and code=p_agent_code;
 if not found then raise exception 'AI agent was not found.'; end if;
end; $$;

create or replace function public.set_clinic_workflow_status(p_organisation_id uuid,p_workflow_key text,p_status text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_org_admin(p_organisation_id) then raise exception 'Only clinic administrators can change workflow settings.'; end if;
 if p_status not in('active','paused') then raise exception 'Invalid workflow status.'; end if;
 update public.clinic_workflow_automations set status=p_status,updated_at=now() where organisation_id=p_organisation_id and workflow_key=p_workflow_key;
 if not found then raise exception 'Workflow was not found.'; end if;
end; $$;

create or replace function public.record_clinic_ai_test_run(p_organisation_id uuid,p_operation_type text,p_target_key text,p_summary text,p_details jsonb default '{}'::jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare event_id uuid;
begin
 if auth.uid() is null or not public.is_org_admin(p_organisation_id) then raise exception 'Only clinic administrators can run AI workspace tests.'; end if;
 if p_operation_type='agent_test' then
  update public.clinic_ai_agents set last_active=now(),updated_at=now() where organisation_id=p_organisation_id and code=p_target_key;
  if not found then raise exception 'AI agent was not found.'; end if;
  insert into public.clinic_ai_operation_events(organisation_id,operation_type,agent_code,summary,details) values(p_organisation_id,'agent_test',p_target_key,p_summary,coalesce(p_details,'{}'::jsonb)) returning id into event_id;
 elsif p_operation_type='workflow_test' then
  update public.clinic_workflow_automations set last_run='Test run recorded',updated_at=now() where organisation_id=p_organisation_id and workflow_key=p_target_key;
  if not found then raise exception 'Workflow was not found.'; end if;
  insert into public.clinic_ai_operation_events(organisation_id,operation_type,workflow_key,summary,details) values(p_organisation_id,'workflow_test',p_target_key,p_summary,coalesce(p_details,'{}'::jsonb)) returning id into event_id;
 else raise exception 'Unsupported test operation.'; end if;
 return event_id;
end; $$;

revoke all on function public.ensure_clinic_ai_workspace(uuid,jsonb,jsonb) from public,anon;
revoke all on function public.set_clinic_ai_agent_status(uuid,text,text) from public,anon;
revoke all on function public.set_clinic_workflow_status(uuid,text,text) from public,anon;
revoke all on function public.record_clinic_ai_test_run(uuid,text,text,text,jsonb) from public,anon;
grant execute on function public.ensure_clinic_ai_workspace(uuid,jsonb,jsonb) to authenticated;
grant execute on function public.set_clinic_ai_agent_status(uuid,text,text) to authenticated;
grant execute on function public.set_clinic_workflow_status(uuid,text,text) to authenticated;
grant execute on function public.record_clinic_ai_test_run(uuid,text,text,text,jsonb) to authenticated;
