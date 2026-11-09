create or replace function public.review_clinic_ai_proposal(p_organisation_id uuid,p_proposal_id uuid,p_decision text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_org_admin(p_organisation_id) then
  raise exception 'Only clinic owners and administrators can review AI proposals.';
 end if;
 if p_decision not in ('approved','rejected') then raise exception 'Invalid review decision.'; end if;
 update public.clinic_ai_agent_proposals
 set status=p_decision,reviewed_by=auth.uid(),reviewed_at=now()
 where organisation_id=p_organisation_id and id=p_proposal_id and status='pending_review';
 if not found then raise exception 'Pending AI proposal was not found.'; end if;
end; $$;
revoke all on function public.review_clinic_ai_proposal(uuid,uuid,text) from public,anon;
grant execute on function public.review_clinic_ai_proposal(uuid,uuid,text) to authenticated;
