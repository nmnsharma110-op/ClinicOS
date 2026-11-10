-- Complete appointment persistence fields and ensure every new clinic has a starter location.
alter table public.appointments
  add column if not exists operatory text,
  add column if not exists service_description text,
  add column if not exists procedure_code text,
  add column if not exists fee_cad numeric(12,2) not null default 0,
  add column if not exists duration_minutes integer,
  add column if not exists notes text;

create or replace function public.ensure_default_clinic_location()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.locations (organisation_id, name, timezone, is_active)
  select new.id, 'Main Clinic', 'America/Toronto', true
  where not exists (
    select 1 from public.locations l where l.organisation_id = new.id
  );
  return new;
end;
$$;

drop trigger if exists organisations_create_default_location on public.organisations;
create trigger organisations_create_default_location
after insert on public.organisations
for each row execute function public.ensure_default_clinic_location();

insert into public.locations (organisation_id, name, timezone, is_active)
select o.id, 'Main Clinic', 'America/Toronto', true
from public.organisations o
where not exists (select 1 from public.locations l where l.organisation_id = o.id);
