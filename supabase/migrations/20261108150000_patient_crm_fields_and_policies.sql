-- ClinicOS patient CRM integration: persist fields already collected by the registration UI.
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
