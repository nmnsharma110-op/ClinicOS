-- AI proposals are plans only. They never execute clinic actions.
create table if not exists public.clinic_ai_agent_proposals (
 id uuid primary key default gen_random_uuid(),
 organisation_id uuid not null references public.organisations(id) on delete cascade,
 agent_code text not null,
 requested_task text not null,
 proposal jsonb not null,
 status text not null default 'pending_review' check(status in ('pending_review','approved','rejected','expired')),
 model text not null,
 created_by uuid not null default auth.uid() references auth.users(id),
 reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.clinic_ai_agent_proposals enable row level security;
drop policy if exists "Members can view AI proposals" on public.clinic_ai_agent_proposals;
create policy "Members can view AI proposals" on public.clinic_ai_agent_proposals
 for select to authenticated using(public.is_org_member(organisation_id));
drop policy if exists "Admins can create AI proposals" on public.clinic_ai_agent_proposals;
create policy "Admins can create AI proposals" on public.clinic_ai_agent_proposals
 for insert to authenticated with check(public.is_org_admin(organisation_id) and created_by=auth.uid());
create index if not exists clinic_ai_agent_proposals_org_created_idx
 on public.clinic_ai_agent_proposals(organisation_id,created_at desc);
