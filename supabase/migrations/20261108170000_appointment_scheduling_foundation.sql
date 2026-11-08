-- ClinicOS appointment scheduling foundation
-- Adds scheduling metadata, tenant-consistent practitioner validation and overlap protection.
create extension if not exists btree_gist;

alter table public.appointments
  drop constraint if exists appointments_status_check,
  add constraint appointments_status_check
    check (status = any (array['scheduled','confirmed','checked_in','in_progress','completed','cancelled','no_show']));

alter table public.appointments
  add column if not exists operatory text not null default 'Unassigned',
  add column if not exists service_description text,
  add column if not exists procedure_code text,
  add column if not exists fee_cad numeric(12,2) not null default 0,
  add column if not exists duration_minutes integer,
  add column if not exists notes text;

alter table public.appointments
  drop constraint if exists appointments_fee_cad_nonnegative,
  add constraint appointments_fee_cad_nonnegative check (fee_cad >= 0),
  drop constraint if exists appointments_duration_positive,
  add constraint appointments_duration_positive check (duration_minutes is null or duration_minutes > 0);

-- Ensure practitioners are members of the same clinic. Existing appointment rows
-- with legacy practitioner IDs are not rewritten; new writes must use auth user UUIDs.
create or replace function public.appointment_practitioner_belongs_to_org(
  target_org uuid,
  target_practitioner uuid
) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select target_practitioner is null or exists (
    select 1
    from public.organisation_members m
    where m.organisation_id = target_org
      and m.user_id = target_practitioner
      and m.role in ('owner','admin','dentist','staff')
  );
$$;

revoke all on function public.appointment_practitioner_belongs_to_org(uuid,uuid) from public, anon;
grant execute on function public.appointment_practitioner_belongs_to_org(uuid,uuid) to authenticated;

drop policy if exists "Members can create organisation appointments" on public.appointments;
create policy "Members can create organisation appointments"
on public.appointments for insert to authenticated
with check (
  public.is_org_member(organisation_id)
  and created_by = auth.uid()
  and public.appointment_practitioner_belongs_to_org(organisation_id, practitioner_id)
  and exists (select 1 from public.locations l where l.id = location_id and l.organisation_id = appointments.organisation_id and l.is_active)
  and exists (select 1 from public.patients p where p.id = patient_id and p.organisation_id = appointments.organisation_id)
);

drop policy if exists "Members can update organisation appointments" on public.appointments;
create policy "Members can update organisation appointments"
on public.appointments for update to authenticated
using (public.is_org_member(organisation_id))
with check (
  public.is_org_member(organisation_id)
  and public.appointment_practitioner_belongs_to_org(organisation_id, practitioner_id)
  and exists (select 1 from public.locations l where l.id = location_id and l.organisation_id = appointments.organisation_id and l.is_active)
  and exists (select 1 from public.patients p where p.id = patient_id and p.organisation_id = appointments.organisation_id)
);

-- PostgreSQL exclusion constraints prevent overlapping active bookings.
-- Existing overlaps, if any, must be resolved before these constraints can be added.
alter table public.appointments
  add constraint appointments_practitioner_no_overlap
  exclude using gist (
    organisation_id with =,
    practitioner_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (practitioner_id is not null and status not in ('cancelled','no_show'));

alter table public.appointments
  add constraint appointments_operatory_no_overlap
  exclude using gist (
    organisation_id with =,
    location_id with =,
    operatory with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (status not in ('cancelled','no_show'));

create index if not exists appointments_org_start_at_idx
  on public.appointments (organisation_id, start_at);
create index if not exists appointments_org_location_start_at_idx
  on public.appointments (organisation_id, location_id, start_at);

-- Every existing clinic needs a real location before appointments can be booked.
insert into public.locations (organisation_id, name, timezone)
select o.id, o.name || ' - Main Clinic', 'America/Toronto'
from public.organisations o
where not exists (
  select 1 from public.locations l
  where l.organisation_id = o.id
);
