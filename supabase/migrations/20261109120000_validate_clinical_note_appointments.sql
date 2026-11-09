-- Ensure optional appointment references cannot cross patients, clinics, or locations.
create or replace function public.create_clinical_note(
  p_organisation_id uuid,
  p_patient_id uuid,
  p_location_id uuid,
  p_practitioner_name text,
  p_chief_complaint text,
  p_subjective_notes text,
  p_objective_findings text,
  p_assessment_diagnoses text[],
  p_treatment_provided text,
  p_appointment_id uuid default null
) returns public.clinical_notes
language plpgsql
security definer
set search_path = ''
as $$
declare created_note public.clinical_notes;
begin
  if auth.uid() is null or not public.is_org_clinical_user(p_organisation_id) then
    raise exception 'You do not have permission to create clinical notes.';
  end if;
  if not exists (select 1 from public.patients p where p.id = p_patient_id and p.organisation_id = p_organisation_id) then
    raise exception 'Patient does not belong to this clinic.';
  end if;
  if p_location_id is not null and not exists (select 1 from public.locations l where l.id = p_location_id and l.organisation_id = p_organisation_id) then
    raise exception 'Location does not belong to this clinic.';
  end if;
  if p_appointment_id is not null and not exists (
    select 1 from public.appointments a where a.id = p_appointment_id
      and a.organisation_id = p_organisation_id and a.patient_id = p_patient_id
      and (p_location_id is null or a.location_id = p_location_id)
  ) then raise exception 'Appointment must belong to this patient and clinic location.'; end if;
  insert into public.clinical_notes (
    organisation_id, patient_id, location_id, appointment_id, note_type, chief_complaint,
    examination_notes, diagnosis_notes, treatment_notes, practitioner_id,
    practitioner_name, subjective_notes, objective_findings, assessment_diagnoses,
    treatment_provided, recorded_by
  ) values (
    p_organisation_id, p_patient_id, p_location_id, p_appointment_id, 'consultation', p_chief_complaint,
    concat_ws(E'\\n', nullif(p_subjective_notes,''), nullif(p_objective_findings,'')),
    array_to_string(coalesce(p_assessment_diagnoses,'{}'::text[]), E'\\n'),
    p_treatment_provided, auth.uid(), nullif(p_practitioner_name,''), p_subjective_notes,
    p_objective_findings, coalesce(p_assessment_diagnoses,'{}'::text[]), p_treatment_provided, auth.uid()
  ) returning * into created_note;
  return created_note;
end;
$$;
revoke all on function public.create_clinical_note(uuid,uuid,uuid,text,text,text,text,text[],text,uuid) from public, anon;
grant execute on function public.create_clinical_note(uuid,uuid,uuid,text,text,text,text,text[],text,uuid) to authenticated;
