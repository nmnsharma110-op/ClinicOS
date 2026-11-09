-- Persist clinical encounter notes and FDI odontogram history safely.
create extension if not exists pgcrypto;

alter table public.clinical_notes
  add column if not exists location_id uuid references public.locations(id),
  add column if not exists practitioner_id uuid references auth.users(id),
  add column if not exists practitioner_name text,
  add column if not exists subjective_notes text,
  add column if not exists objective_findings text,
  add column if not exists assessment_diagnoses text[] not null default '{}',
  add column if not exists treatment_provided text,
  add column if not exists signed_by uuid references auth.users(id),
  add column if not exists signer_name text,
  add column if not exists signature_hash text;

alter table public.dental_chart_entries
  drop constraint if exists dental_chart_entries_tooth_number_check,
  add constraint dental_chart_entries_fdi_tooth_number_check
    check ((tooth_number between 11 and 48) or (tooth_number between 51 and 85));

create index if not exists clinical_notes_org_patient_created_idx
  on public.clinical_notes (organisation_id, patient_id, created_at desc);
create index if not exists dental_chart_entries_org_patient_tooth_idx
  on public.dental_chart_entries (organisation_id, patient_id, tooth_number, recorded_at desc);

drop policy if exists "Clinic members can view clinical notes" on public.clinical_notes;
create policy "Clinic members can view clinical notes"
  on public.clinical_notes for select to authenticated
  using (public.is_org_member(organisation_id));

drop policy if exists "Clinic members can view dental chart entries" on public.dental_chart_entries;
create policy "Clinic members can view dental chart entries"
  on public.dental_chart_entries for select to authenticated
  using (public.is_org_member(organisation_id));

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
  if not exists (
    select 1 from public.patients p
    where p.id = p_patient_id and p.organisation_id = p_organisation_id
  ) then raise exception 'Patient does not belong to this clinic.'; end if;
  if p_location_id is not null and not exists (
    select 1 from public.locations l
    where l.id = p_location_id and l.organisation_id = p_organisation_id
  ) then raise exception 'Location does not belong to this clinic.'; end if;

  insert into public.clinical_notes (
    organisation_id, patient_id, location_id, appointment_id, note_type, chief_complaint,
    examination_notes, diagnosis_notes, treatment_notes, practitioner_id,
    practitioner_name, subjective_notes, objective_findings,
    assessment_diagnoses, treatment_provided, recorded_by
  ) values (
    p_organisation_id, p_patient_id, p_location_id, p_appointment_id, 'consultation', p_chief_complaint,
    concat_ws(E'\n', nullif(p_subjective_notes,''), nullif(p_objective_findings,'')),
    array_to_string(coalesce(p_assessment_diagnoses,'{}'::text[]), E'\n'),
    p_treatment_provided, auth.uid(), nullif(p_practitioner_name,''),
    p_subjective_notes, p_objective_findings,
    coalesce(p_assessment_diagnoses,'{}'::text[]), p_treatment_provided, auth.uid()
  ) returning * into created_note;
  return created_note;
end;
$$;

create or replace function public.sign_clinical_note(p_note_id uuid)
returns public.clinical_notes
language plpgsql
security definer
set search_path = ''
as $$
declare target public.clinical_notes;
declare signer text;
begin
  select * into target from public.clinical_notes where id = p_note_id for update;
  if not found then raise exception 'Clinical note not found.'; end if;
  if auth.uid() is null or not public.is_org_clinical_user(target.organisation_id) then
    raise exception 'You do not have permission to sign this clinical note.';
  end if;
  if target.is_signed then raise exception 'This clinical note is already signed and locked.'; end if;
  if not exists (
    select 1 from public.organisation_members m
    where m.organisation_id = target.organisation_id
      and m.user_id = auth.uid() and m.role = 'dentist'
  ) then raise exception 'Only an authorised dentist or clinic administrator can sign this note.'; end if;
  select coalesce(p.full_name, p.email, 'Authorised clinician') into signer
  from public.profiles p where p.id = auth.uid();
  update public.clinical_notes
  set is_signed = true, signed_at = now(), signed_by = auth.uid(),
      signer_name = signer,
      signature_hash = encode(extensions.digest(
        convert_to(concat_ws('|', id::text, organisation_id::text, patient_id::text,
          chief_complaint, subjective_notes, objective_findings,
          array_to_string(assessment_diagnoses, E'\n'), treatment_provided,
          auth.uid()::text, clock_timestamp()::text), 'UTF8'), 'sha256'), 'hex'),
      updated_at = now()
  where id = p_note_id returning * into target;
  return target;
end;
$$;

revoke all on function public.create_clinical_note(uuid,uuid,uuid,text,text,text,text,text[],text,uuid) from public, anon;
revoke all on function public.sign_clinical_note(uuid) from public, anon;
grant execute on function public.create_clinical_note(uuid,uuid,uuid,text,text,text,text,text[],text,uuid) to authenticated;
grant execute on function public.sign_clinical_note(uuid) to authenticated;

create or replace function public.prevent_signed_clinical_note_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_signed then
    raise exception 'Signed clinical notes are immutable. Add an amendment instead.';
  end if;
  return new;
end;
$$;

drop trigger if exists clinical_notes_signed_immutable on public.clinical_notes;
create trigger clinical_notes_signed_immutable
before update or delete on public.clinical_notes
for each row execute function public.prevent_signed_clinical_note_mutation();
