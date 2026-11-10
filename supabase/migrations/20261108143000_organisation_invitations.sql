-- ClinicOS: secure, one-time organisation invitations.
-- The raw token is returned once to the inviter; only its SHA-256 digest is stored.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.organisation_invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'dentist', 'receptionist', 'staff')),
  token_hash bytea not null unique,
  invited_by uuid not null references auth.users(id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists organisation_invitations_org_created_idx
  on public.organisation_invitations (organisation_id, created_at desc);
create index if not exists organisation_invitations_email_idx
  on public.organisation_invitations (lower(email));

alter table public.organisation_invitations enable row level security;
revoke all on public.organisation_invitations from anon, authenticated;

create or replace function public.create_organisation_invitation(
  p_organisation_id uuid,
  p_email text,
  p_role text default 'staff'
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_email text := lower(trim(p_email));
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if not public.is_org_admin(p_organisation_id) then
    raise exception 'Only clinic owners and administrators can invite staff';
  end if;
  if v_email = '' or position('@' in v_email) < 2 then
    raise exception 'Enter a valid email address';
  end if;
  if p_role not in ('admin', 'dentist', 'receptionist', 'staff') then
    raise exception 'Invalid invitation role';
  end if;
  if p_role = 'admin' and not exists (
    select 1 from public.organisation_members m
    where m.organisation_id = p_organisation_id
      and m.user_id = auth.uid() and m.role = 'owner'
  ) then
    raise exception 'Only the clinic owner can invite an administrator';
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.organisation_invitations
    (organisation_id, email, role, token_hash, invited_by, expires_at)
  values
    (p_organisation_id, v_email, p_role,
     extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'),
     auth.uid(), now() + interval '7 days');

  return v_token;
end;
$$;

create or replace function public.accept_organisation_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invite public.organisation_invitations%rowtype;
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'Sign in before accepting a clinic invitation';
  end if;
  v_email := lower(coalesce(auth.jwt() ->> 'email', ''));
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invitation link is invalid or expired';
  end if;

  select * into v_invite
  from public.organisation_invitations i
  where i.token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
  for update;

  if not found or v_invite.accepted_at is not null or v_invite.expires_at <= now() then
    raise exception 'Invitation link is invalid, expired, or already used';
  end if;
  if v_email = '' or v_email <> lower(v_invite.email) then
    raise exception 'Sign in with the email address that received this invitation';
  end if;

  insert into public.organisation_members (organisation_id, user_id, role)
  values (v_invite.organisation_id, auth.uid(), v_invite.role)
  on conflict (organisation_id, user_id) do nothing;

  update public.organisation_invitations
  set accepted_at = now()
  where id = v_invite.id;

  return v_invite.organisation_id;
end;
$$;

revoke all on function public.create_organisation_invitation(uuid, text, text) from public, anon;
revoke all on function public.accept_organisation_invitation(text) from public, anon;
grant execute on function public.create_organisation_invitation(uuid, text, text) to authenticated;
grant execute on function public.accept_organisation_invitation(text) to authenticated;
