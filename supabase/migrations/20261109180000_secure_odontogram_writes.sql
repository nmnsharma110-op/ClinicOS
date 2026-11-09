-- Save odontogram entries through a clinic-scoped SECURITY DEFINER RPC.
-- The client intentionally has no direct INSERT policy on dental_chart_entries.
create or replace function public.save_dental_chart_entry(
  p_organisation_id uuid,
  p_patient_id uuid,
  p_tooth_number integer,
  p_surfaces text[],
  p_finding_type text,
  p_description text
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare created_id uuid;
begin
  if auth.uid() is null or not public.is_org_clinical_user(p_organisation_id) then
    raise exception 'You do not have permission to update this odontogram.';
  end if;

  if p_tooth_number not in (
    11,12,13,14,15,16,17,18,
    21,22,23,24,25,26,27,28,
    31,32,33,34,35,36,37,38,
    41,42,43,44,45,46,47,48,
    51,52,53,54,55,61,62,63,64,65,
    71,72,73,74,75,81,82,83,84,85
  ) then
    raise exception 'Invalid FDI tooth number.';
  end if;

  if not exists (
    select 1 from public.patients p
    where p.id = p_patient_id and p.organisation_id = p_organisation_id
  ) then
    raise exception 'Patient does not belong to this clinic.';
  end if;

  if p_finding_type not in ('healthy','cavity','filling','crown','missing','implant','root_canal','fracture','extraction_needed','other') then
    raise exception 'Invalid dental finding type.';
  end if;

  if exists (
    select 1 from unnest(coalesce(p_surfaces, '{}'::text[])) surface
    where surface not in ('occlusal','mesial','distal','buccal','lingual')
  ) then
    raise exception 'Invalid dental surface.';
  end if;

  insert into public.dental_chart_entries (
    organisation_id, patient_id, tooth_number, surfaces, finding_type, description, recorded_by
  ) values (
    p_organisation_id, p_patient_id, p_tooth_number, coalesce(p_surfaces, '{}'::text[]),
    p_finding_type, p_description, auth.uid()
  ) returning id into created_id;

  return created_id;
end;
$$;

revoke all on function public.save_dental_chart_entry(uuid,uuid,integer,text[],text,text) from public, anon;
grant execute on function public.save_dental_chart_entry(uuid,uuid,integer,text[],text,text) to authenticated;
