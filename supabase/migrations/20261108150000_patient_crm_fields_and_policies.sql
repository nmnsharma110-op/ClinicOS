-- ClinicOS patient CRM integration: persist fields already collected by the registration UI.
alter table public.patient_medical_history
  add column if not exists smoking_status text,
  add column if not exists pre_medication_required boolean,
  add column if not exists physician_name text,
  add column if not exists physician_phone text;

alter table public.patients
  add column if not exists chart_number text,
  add column if not exists gender text,
  add column if not exists preferred_channel text,
  add column if not exists emergency_contact jsonb not null default '{}'::jsonb,
  add column if not exists dental_history jsonb not null default '{}'::jsonb,
  add column if not exists insurance_details jsonb not null default '{}'::jsonb,
  add column if not exists consents jsonb not null default '{}'::jsonb,
  add column if not exists outstanding_balance numeric(12,2) not null default 0;

alter table public.patients drop constraint if exists patients_status_check;
alter table public.patients add constraint patients_status_check
  check (status in ('active','inactive','new_patient','archived'));
alter table public.patients drop constraint if exists patients_preferred_contact_method_check;
alter table public.patients add constraint patients_preferred_contact_method_check
  check (preferred_contact_method is null or preferred_contact_method in ('email','phone','sms','whatsapp','webchat'));
alter table public.patients drop constraint if exists patients_outstanding_balance_check;
alter table public.patients add constraint patients_outstanding_balance_check
  check (outstanding_balance >= 0);

create unique index if not exists patients_org_chart_number_key
  on public.patients (organisation_id, chart_number)
  where chart_number is not null;

-- Prevent a user from claiming another user's identity when creating a patient.
drop policy if exists "Members can create organisation patients" on public.patients;
create policy "Members can create organisation patients" on public.patients
  for insert to authenticated
  with check (
    public.is_org_member(organisation_id)
    and created_by = (select auth.uid())
    and (location_id is null or exists (
      select 1 from public.locations l
      where l.id = patients.location_id
        and l.organisation_id = patients.organisation_id
    ))
  );

-- Medical history is separately protected and tied to the same organisation/patient.
drop policy if exists "Clinical staff can create medical history" on public.patient_medical_history;
drop policy if exists "Clinical staff can update medical history" on public.patient_medical_history;
drop policy if exists "Clinical staff can view medical history" on public.patient_medical_history;
drop policy if exists "Clinical users can view patient medical history" on public.patient_medical_history;
drop policy if exists "Clinical users can create patient medical history" on public.patient_medical_history;
drop policy if exists "Clinical users can update patient medical history" on public.patient_medical_history;

create policy "Clinical users can view patient medical history"
  on public.patient_medical_history for select to authenticated
  using (public.is_org_clinical_user(organisation_id));

create policy "Clinical users can create patient medical history"
  on public.patient_medical_history for insert to authenticated
  with check (
    public.is_org_clinical_user(organisation_id)
    and recorded_by = (select auth.uid())
    and exists (
      select 1 from public.patients p
      where p.id = patient_medical_history.patient_id
        and p.organisation_id = patient_medical_history.organisation_id
    )
  );

create policy "Clinical users can update patient medical history"
  on public.patient_medical_history for update to authenticated
  using (public.is_org_clinical_user(organisation_id))
  with check (
    public.is_org_clinical_user(organisation_id)
    and exists (
      select 1 from public.patients p
      where p.id = patient_medical_history.patient_id
        and p.organisation_id = patient_medical_history.organisation_id
    )
  );

-- Atomic patient + medical-history creation. No browser-side service credentials required.
create or replace function public.create_patient_record(p_patient jsonb, p_medical_history jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_patient public.patients%rowtype;
  v_org uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  v_org := nullif(p_patient ->> 'organisation_id', '')::uuid;
  if v_org is null or not public.is_org_clinical_user(v_org) then
    raise exception 'You do not have permission to register patients in this clinic';
  end if;
  if coalesce(p_patient ->> 'first_name', '') = '' or coalesce(p_patient ->> 'last_name', '') = '' then
    raise exception 'Patient first and last name are required';
  end if;

  insert into public.patients (
    organisation_id, location_id, first_name, last_name, date_of_birth, gender,
    email, phone, address, city, province, postal_code,
    preferred_contact_method, preferred_channel, status, chart_number,
    emergency_contact, dental_history, insurance_details, consents,
    outstanding_balance, created_by
  ) values (
    v_org, nullif(p_patient ->> 'location_id', '')::uuid,
    p_patient ->> 'first_name', p_patient ->> 'last_name',
    nullif(p_patient ->> 'date_of_birth', '')::date, p_patient ->> 'gender',
    nullif(p_patient ->> 'email', ''), nullif(p_patient ->> 'phone', ''),
    p_patient ->> 'address', p_patient ->> 'city', p_patient ->> 'province',
    p_patient ->> 'postal_code', p_patient ->> 'preferred_contact_method',
    p_patient ->> 'preferred_channel',
    coalesce(nullif(p_patient ->> 'status', ''), 'new_patient'),
    p_patient ->> 'chart_number',
    coalesce(p_patient -> 'emergency_contact', '{}'::jsonb),
    coalesce(p_patient -> 'dental_history', '{}'::jsonb),
    coalesce(p_patient -> 'insurance_details', '{}'::jsonb),
    coalesce(p_patient -> 'consents', '{}'::jsonb),
    coalesce(nullif(p_patient ->> 'outstanding_balance', '')::numeric, 0),
    auth.uid()
  ) returning * into v_patient;

  insert into public.patient_medical_history (
    patient_id, organisation_id, medical_conditions, allergies,
    current_medications, medical_alerts, additional_notes, recorded_by,
    smoking_status, pre_medication_required, physician_name, physician_phone
  ) values (
    v_patient.id, v_org,
    p_medical_history ->> 'medical_conditions',
    p_medical_history ->> 'allergies',
    p_medical_history ->> 'current_medications',
    p_medical_history ->> 'medical_alerts',
    p_medical_history ->> 'additional_notes',
    auth.uid(),
    p_medical_history ->> 'smoking_status',
    nullif(p_medical_history ->> 'pre_medication_required', '')::boolean,
    p_medical_history ->> 'physician_name',
    p_medical_history ->> 'physician_phone'
  );

  return to_jsonb(v_patient);
end;
$$;

revoke all on function public.create_patient_record(jsonb, jsonb) from public, anon;
grant execute on function public.create_patient_record(jsonb, jsonb) to authenticated;
