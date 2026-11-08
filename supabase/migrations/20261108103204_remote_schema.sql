SET local check_function_bodies = off;

CREATE TABLE "public"."appointment_services" (
  "id"               uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"  uuid                     NOT NULL,
  "name"             text                     NOT NULL,
  "description"      text,
  "duration_minutes" integer                  NOT NULL DEFAULT 30,
  "price"            numeric(10,2),
  "currency"         text                     NOT NULL DEFAULT 'CAD'::text,
  "is_active"        boolean                  NOT NULL DEFAULT true,
  "created_at"       timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"       timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "appointment_services_duration_minutes_check" CHECK ((duration_minutes > 0)),
  CONSTRAINT "appointment_services_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "appointment_services_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."appointment_services"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."appointments" (
  "id"               uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"  uuid                     NOT NULL,
  "location_id"      uuid                     NOT NULL,
  "patient_id"       uuid                     NOT NULL,
  "practitioner_id"  uuid,
  "appointment_type" text                     NOT NULL DEFAULT 'general'::text,
  "start_at"         timestamp with time zone NOT NULL,
  "end_at"           timestamp with time zone NOT NULL,
  "status"           text                     NOT NULL DEFAULT 'scheduled'::text,
  "created_by"       uuid,
  "created_at"       timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"       timestamp with time zone NOT NULL DEFAULT now(),
  "service_id"       uuid,
  CONSTRAINT "appointments_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "appointments_pkey" PRIMARY KEY (id),
  CONSTRAINT "appointments_status_check"
    CHECK ((status = ANY (ARRAY['scheduled'::text, 'confirmed'::text, 'checked_in'::text, 'completed'::text, 'cancelled'::text, 'no_show'::text]))),
  CONSTRAINT "valid_appointment_time" CHECK ((end_at > start_at))
);

ALTER TABLE "public"."appointments"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."audit_logs" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "user_id"         uuid,
  "action"          text                     NOT NULL,
  "resource_type"   text                     NOT NULL,
  "resource_id"     uuid,
  "details"         jsonb                    NOT NULL DEFAULT '{}'::jsonb,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."audit_logs"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."clinical_notes" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"   uuid                     NOT NULL,
  "patient_id"        uuid                     NOT NULL,
  "appointment_id"    uuid,
  "note_type"         text                     NOT NULL DEFAULT 'consultation'::text,
  "chief_complaint"   text,
  "examination_notes" text,
  "diagnosis_notes"   text,
  "treatment_notes"   text,
  "follow_up_notes"   text,
  "is_signed"         boolean                  NOT NULL DEFAULT false,
  "signed_at"         timestamp with time zone,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"        timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "clinical_notes_note_type_check"
    CHECK ((note_type = ANY (ARRAY['consultation'::text, 'examination'::text, 'procedure'::text, 'follow_up'::text, 'emergency'::text, 'other'::text]))),
  CONSTRAINT "clinical_notes_pkey" PRIMARY KEY (id),
  "recorded_by"       uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."clinical_notes"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."dental_chart_entries" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "patient_id"      uuid                     NOT NULL,
  "tooth_number"    integer                  NOT NULL,
  "surfaces"        text[]                   DEFAULT '{}'::text[],
  "finding_type"    text                     NOT NULL,
  "description"     text,
  "recorded_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "dental_chart_entries_finding_type_check"
    CHECK
    ((finding_type = ANY (ARRAY['healthy'::text, 'cavity'::text, 'filling'::text, 'crown'::text, 'missing'::text, 'implant'::text, 'root_canal'::text, 'fracture'::text,
    'extraction_needed'::text, 'other'::text]))),
  CONSTRAINT "dental_chart_entries_pkey" PRIMARY KEY (id),
  CONSTRAINT "dental_chart_entries_tooth_number_check" CHECK (((tooth_number >= 1) AND (tooth_number <= 32))),
  "recorded_by"     uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."dental_chart_entries"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."diagnoses" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "patient_id"      uuid                     NOT NULL,
  "tooth_number"    integer,
  "diagnosis_name"  text                     NOT NULL,
  "diagnosis_code"  text,
  "description"     text,
  "status"          text                     NOT NULL DEFAULT 'active'::text,
  "diagnosed_at"    timestamp with time zone NOT NULL DEFAULT now(),
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "diagnoses_pkey" PRIMARY KEY (id),
  CONSTRAINT "diagnoses_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'resolved'::text, 'monitoring'::text]))),
  CONSTRAINT "diagnoses_tooth_number_check" CHECK (((tooth_number >= 1) AND (tooth_number <= 32))),
  "diagnosed_by"    uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."diagnoses"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."insurance_claims" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"      uuid                     NOT NULL,
  "invoice_id"           uuid                     NOT NULL,
  "insurance_policy_id"  uuid                     NOT NULL,
  "claim_number"         text,
  "claim_amount"         numeric(12,2)            NOT NULL,
  "approved_amount"      numeric(12,2),
  "status"               text                     NOT NULL DEFAULT 'draft'::text,
  "submitted_at"         timestamp with time zone,
  "response_received_at" timestamp with time zone,
  "insurer_response"     text,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "insurance_claims_approved_amount_check" CHECK (((approved_amount IS NULL) OR (approved_amount >= (0)::numeric))),
  CONSTRAINT "insurance_claims_check" CHECK (((approved_amount IS NULL) OR (approved_amount <= claim_amount))),
  CONSTRAINT "insurance_claims_claim_amount_check" CHECK ((claim_amount >= (0)::numeric)),
  CONSTRAINT "insurance_claims_pkey" PRIMARY KEY (id),
  CONSTRAINT "insurance_claims_status_check"
    CHECK ((status = ANY (ARRAY['draft'::text, 'submitted'::text, 'under_review'::text, 'approved'::text, 'partially_approved'::text, 'rejected'::text, 'paid'::text]))),
  "created_by"           uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."insurance_claims"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."invoice_items" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "invoice_id"      uuid                     NOT NULL,
  "service_id"      uuid,
  "description"     text                     NOT NULL,
  "quantity"        integer                  NOT NULL DEFAULT 1,
  "unit_price"      numeric(12,2)            NOT NULL,
  "line_total"      numeric(14,2)            GENERATED ALWAYS AS (((quantity)::numeric * unit_price)) STORED,
  "tooth_number"    integer,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "invoice_items_pkey" PRIMARY KEY (id),
  CONSTRAINT "invoice_items_quantity_check" CHECK ((quantity > 0)),
  CONSTRAINT "invoice_items_tooth_number_check" CHECK (((tooth_number >= 1) AND (tooth_number <= 32))),
  CONSTRAINT "invoice_items_unit_price_check" CHECK ((unit_price >= (0)::numeric))
);

ALTER TABLE "public"."invoice_items"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."invoices" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "patient_id"      uuid                     NOT NULL,
  "appointment_id"  uuid,
  "invoice_number"  text                     NOT NULL,
  "invoice_date"    date                     NOT NULL DEFAULT CURRENT_DATE,
  "due_date"        date,
  "status"          text                     NOT NULL DEFAULT 'draft'::text,
  "subtotal"        numeric(12,2)            NOT NULL DEFAULT 0,
  "tax_amount"      numeric(12,2)            NOT NULL DEFAULT 0,
  "discount_amount" numeric(12,2)            NOT NULL DEFAULT 0,
  "total_amount"    numeric(12,2)            GENERATED ALWAYS AS (((subtotal + tax_amount) - discount_amount)) STORED,
  "currency"        text                     NOT NULL DEFAULT 'CAD'::text,
  "notes"           text,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "invoices_check1" CHECK (((due_date IS NULL) OR (due_date >= invoice_date))),
  CONSTRAINT "invoices_check" CHECK ((discount_amount <= (subtotal + tax_amount))),
  CONSTRAINT "invoices_discount_amount_check" CHECK ((discount_amount >= (0)::numeric)),
  CONSTRAINT "invoices_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "invoices_organisation_id_invoice_number_key" UNIQUE (organisation_id, invoice_number),
  CONSTRAINT "invoices_pkey" PRIMARY KEY (id),
  CONSTRAINT "invoices_status_check" CHECK ((status = ANY (ARRAY['draft'::text, 'issued'::text, 'partially_paid'::text, 'paid'::text, 'overdue'::text, 'void'::text]))),
  CONSTRAINT "invoices_subtotal_check" CHECK ((subtotal >= (0)::numeric)),
  CONSTRAINT "invoices_tax_amount_check" CHECK ((tax_amount >= (0)::numeric)),
  "created_by"      uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."invoices"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."locations" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "name"            text                     NOT NULL,
  "address"         text,
  "city"            text,
  "province"        text,
  "postal_code"     text,
  "phone"           text,
  "timezone"        text                     NOT NULL DEFAULT 'America/Toronto'::text,
  "is_active"       boolean                  NOT NULL DEFAULT true,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "locations_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "locations_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."locations"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."organisation_members" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "user_id"         uuid                     NOT NULL,
  "role"            text                     NOT NULL DEFAULT 'staff'::text,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "organisation_members_organisation_id_user_id_key" UNIQUE (organisation_id, user_id),
  CONSTRAINT "organisation_members_pkey" PRIMARY KEY (id),
  CONSTRAINT "organisation_members_role_check" CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'dentist'::text, 'receptionist'::text, 'staff'::text])))
);

ALTER TABLE "public"."organisation_members"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."organisations" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "name"       text                     NOT NULL,
  "country"    text                     NOT NULL DEFAULT 'Canada'::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "organisations_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."organisations"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."patient_insurance_policies" (
  "id"                     uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"        uuid                     NOT NULL,
  "patient_id"             uuid                     NOT NULL,
  "provider_name"          text                     NOT NULL,
  "policy_number"          text                     NOT NULL,
  "group_number"           text,
  "policy_holder_name"     text,
  "relationship_to_holder" text,
  "coverage_percentage"    numeric(5,2),
  "annual_maximum"         numeric(12,2),
  "effective_date"         date,
  "expiry_date"            date,
  "is_active"              boolean                  NOT NULL DEFAULT true,
  "created_at"             timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"             timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "patient_insurance_policies_annual_maximum_check" CHECK (((annual_maximum IS NULL) OR (annual_maximum >= (0)::numeric))),
  CONSTRAINT "patient_insurance_policies_check" CHECK (((expiry_date IS NULL) OR (effective_date IS NULL) OR (expiry_date >= effective_date))),
  CONSTRAINT "patient_insurance_policies_coverage_percentage_check"
    CHECK (((coverage_percentage IS NULL) OR ((coverage_percentage >= (0)::numeric) AND (coverage_percentage <= (100)::numeric)))),
  CONSTRAINT "patient_insurance_policies_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "patient_insurance_policies_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."patient_insurance_policies"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."patient_medical_history" (
  "id"                  uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "patient_id"          uuid                     NOT NULL,
  "organisation_id"     uuid                     NOT NULL,
  "medical_conditions"  text,
  "allergies"           text,
  "current_medications" text,
  "medical_alerts"      text,
  "additional_notes"    text,
  "recorded_by"         uuid,
  "created_at"          timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"          timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "patient_medical_history_patient_id_key" UNIQUE (patient_id),
  CONSTRAINT "patient_medical_history_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."patient_medical_history"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."patients" (
  "id"                       uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"          uuid                     NOT NULL,
  "location_id"              uuid,
  "first_name"               text                     NOT NULL,
  "last_name"                text                     NOT NULL,
  "date_of_birth"            date,
  "email"                    text,
  "phone"                    text,
  "address"                  text,
  "city"                     text,
  "province"                 text,
  "postal_code"              text,
  "preferred_contact_method" text,
  "status"                   text                     NOT NULL DEFAULT 'active'::text,
  "created_by"               uuid,
  "created_at"               timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"               timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "patients_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "patients_pkey" PRIMARY KEY (id),
  CONSTRAINT "patients_preferred_contact_method_check" CHECK ((preferred_contact_method = ANY (ARRAY['email'::text, 'phone'::text, 'sms'::text, 'whatsapp'::text]))),
  CONSTRAINT "patients_status_check" CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text])))
);

ALTER TABLE "public"."patients"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."payments" (
  "id"                    uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"       uuid                     NOT NULL,
  "invoice_id"            uuid                     NOT NULL,
  "amount"                numeric(12,2)            NOT NULL,
  "payment_method"        text                     NOT NULL,
  "payment_status"        text                     NOT NULL DEFAULT 'completed'::text,
  "transaction_reference" text,
  "payment_date"          timestamp with time zone NOT NULL DEFAULT now(),
  "notes"                 text,
  "created_at"            timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "payments_amount_check" CHECK ((amount > (0)::numeric)),
  CONSTRAINT "payments_payment_method_check"
    CHECK ((payment_method = ANY (ARRAY['cash'::text, 'card'::text, 'e_transfer'::text, 'cheque'::text, 'insurance'::text, 'other'::text]))),
  CONSTRAINT "payments_payment_status_check" CHECK ((payment_status = ANY (ARRAY['pending'::text, 'completed'::text, 'failed'::text, 'refunded'::text]))),
  CONSTRAINT "payments_pkey" PRIMARY KEY (id),
  "recorded_by"           uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."payments"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."practitioner_schedules" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "location_id"     uuid                     NOT NULL,
  "practitioner_id" uuid                     NOT NULL,
  "day_of_week"     integer                  NOT NULL,
  "start_time"      time without time zone   NOT NULL,
  "end_time"        time without time zone   NOT NULL,
  "break_start"     time without time zone,
  "break_end"       time without time zone,
  "is_available"    boolean                  NOT NULL DEFAULT true,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "practitioner_schedules_check1" CHECK ((((break_start IS NULL) AND (break_end IS NULL)) OR ((break_start IS NOT NULL) AND (break_end IS
    NOT NULL) AND (break_end > break_start) AND (break_start >= start_time) AND (break_end <= end_time)))),
  CONSTRAINT "practitioner_schedules_check" CHECK ((end_time > start_time)),
  CONSTRAINT "practitioner_schedules_day_of_week_check" CHECK (((day_of_week >= 0) AND (day_of_week <= 6))),
  CONSTRAINT "practitioner_schedules_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."practitioner_schedules"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."profiles" (
  "id"         uuid                     NOT NULL,
  "full_name"  text,
  "email"      text,
  "phone"      text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."treatment_plan_items" (
  "id"                uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id"   uuid                     NOT NULL,
  "treatment_plan_id" uuid                     NOT NULL,
  "service_id"        uuid,
  "tooth_number"      integer,
  "procedure_name"    text                     NOT NULL,
  "description"       text,
  "quantity"          integer                  NOT NULL DEFAULT 1,
  "unit_price"        numeric(12,2)            NOT NULL DEFAULT 0,
  "status"            text                     NOT NULL DEFAULT 'proposed'::text,
  "completed_at"      timestamp with time zone,
  "created_at"        timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"        timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "treatment_plan_items_pkey" PRIMARY KEY (id),
  CONSTRAINT "treatment_plan_items_quantity_check" CHECK ((quantity > 0)),
  CONSTRAINT "treatment_plan_items_status_check" CHECK ((status = ANY (ARRAY['proposed'::text, 'accepted'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text]))),
  CONSTRAINT "treatment_plan_items_tooth_number_check" CHECK (((tooth_number >= 1) AND (tooth_number <= 32))),
  CONSTRAINT "treatment_plan_items_unit_price_check" CHECK ((unit_price >= (0)::numeric))
);

ALTER TABLE "public"."treatment_plan_items"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."treatment_plans" (
  "id"              uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "organisation_id" uuid                     NOT NULL,
  "patient_id"      uuid                     NOT NULL,
  "plan_name"       text                     NOT NULL,
  "description"     text,
  "status"          text                     NOT NULL DEFAULT 'draft'::text,
  "estimated_total" numeric(12,2)            NOT NULL DEFAULT 0,
  "currency"        text                     NOT NULL DEFAULT 'CAD'::text,
  "accepted_at"     timestamp with time zone,
  "created_at"      timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"      timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "treatment_plans_estimated_total_check" CHECK ((estimated_total >= (0)::numeric)),
  CONSTRAINT "treatment_plans_id_organisation_id_key" UNIQUE (id, organisation_id),
  CONSTRAINT "treatment_plans_pkey" PRIMARY KEY (id),
  CONSTRAINT "treatment_plans_status_check"
    CHECK ((status = ANY (ARRAY['draft'::text, 'proposed'::text, 'accepted'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text]))),
  "created_by"      uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."treatment_plans"
  ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.create_organisation (
  p_name text
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
    new_org_id uuid;
    current_user_id uuid := auth.uid();
begin
    if current_user_id is null then
        raise exception 'Authentication required';
    end if;

    if p_name is null or length(trim(p_name)) = 0 then
        raise exception 'Organisation name is required';
    end if;

    insert into public.organisations (name)
    values (trim(p_name))
    returning id into new_org_id;

    insert into public.organisation_members (
        organisation_id, user_id, role
    )
    values (
        new_org_id, current_user_id, 'owner'
    );

    return new_org_id;
end;
$function$;

REVOKE ALL ON FUNCTION "public"."create_organisation"(text) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.is_org_admin (
  target_org uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
    select exists (
        select 1
        from public.organisation_members m
        where m.organisation_id = target_org
          and m.user_id = (select auth.uid())
          and m.role in ('owner', 'admin')
    );
$function$;

REVOKE ALL ON FUNCTION "public"."is_org_admin"(uuid) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.is_org_billing_user (
  target_org uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.organisation_members m
        WHERE m.organisation_id = target_org
          AND m.user_id = (SELECT auth.uid())
          AND m.role IN ('owner', 'admin', 'receptionist')
    );
$function$;

REVOKE ALL ON FUNCTION "public"."is_org_billing_user"(uuid) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.is_org_clinical_user (
  target_org uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.organisation_members m
        WHERE m.organisation_id = target_org
          AND m.user_id = (SELECT auth.uid())
          AND m.role IN ('owner', 'admin', 'dentist')
    );
$function$;

REVOKE ALL ON FUNCTION "public"."is_org_clinical_user"(uuid) FROM PUBLIC, "anon";

CREATE OR REPLACE FUNCTION public.is_org_member (
  target_org uuid
)
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
    select exists (
        select 1
        from public.organisation_members m
        where m.organisation_id = target_org
          and m.user_id = (select auth.uid())
    );
$function$;

REVOKE ALL ON FUNCTION "public"."is_org_member"(uuid) FROM PUBLIC, "anon";

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_practitioner_id_fkey" FOREIGN KEY (practitioner_id) REFERENCES auth.users(id);

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_service_org_fk" FOREIGN KEY (service_id, organisation_id) REFERENCES public.appointment_services(id, organisation_id);

ALTER TABLE "public"."audit_logs"
  ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE "public"."clinical_notes"
  ADD CONSTRAINT "clinical_notes_appointment_id_fkey" FOREIGN KEY (appointment_id) REFERENCES public.appointments(id) ON DELETE SET NULL;

ALTER TABLE "public"."invoice_items"
  ADD CONSTRAINT "invoice_items_service_id_organisation_id_fkey" FOREIGN KEY (service_id, organisation_id) REFERENCES public.appointment_services(id, organisation_id);

ALTER TABLE "public"."invoices"
  ADD CONSTRAINT "invoices_appointment_id_organisation_id_fkey" FOREIGN KEY (appointment_id, organisation_id) REFERENCES public.appointments(id, organisation_id);

ALTER TABLE "public"."insurance_claims"
  ADD CONSTRAINT "insurance_claims_invoice_id_organisation_id_fkey" FOREIGN KEY (invoice_id, organisation_id) REFERENCES public.invoices(id, organisation_id);

ALTER TABLE "public"."invoice_items"
  ADD CONSTRAINT "invoice_items_invoice_id_organisation_id_fkey" FOREIGN KEY (invoice_id, organisation_id) REFERENCES public.invoices(id, organisation_id) ON DELETE CASCADE;

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_location_id_fkey" FOREIGN KEY (location_id) REFERENCES public.locations(id);

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_practitioner_membership_fk" FOREIGN KEY (organisation_id, practitioner_id) REFERENCES public.organisation_members(organisation_id, user_id);

ALTER TABLE "public"."organisation_members"
  ADD CONSTRAINT "organisation_members_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."appointment_services"
  ADD CONSTRAINT "appointment_services_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."audit_logs"
  ADD CONSTRAINT "audit_logs_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."clinical_notes"
  ADD CONSTRAINT "clinical_notes_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."dental_chart_entries"
  ADD CONSTRAINT "dental_chart_entries_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."diagnoses"
  ADD CONSTRAINT "diagnoses_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."insurance_claims"
  ADD CONSTRAINT "insurance_claims_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."invoice_items"
  ADD CONSTRAINT "invoice_items_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."invoices"
  ADD CONSTRAINT "invoices_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."locations"
  ADD CONSTRAINT "locations_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."organisation_members"
  ADD CONSTRAINT "organisation_members_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."insurance_claims"
  ADD CONSTRAINT "insurance_claims_insurance_policy_id_organisation_id_fkey" FOREIGN KEY (insurance_policy_id, organisation_id)
    REFERENCES public.patient_insurance_policies(id, organisation_id);

ALTER TABLE "public"."patient_insurance_policies"
  ADD CONSTRAINT "patient_insurance_policies_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."patient_medical_history"
  ADD CONSTRAINT "patient_medical_history_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."patient_medical_history"
  ADD CONSTRAINT "patient_medical_history_recorded_by_fkey" FOREIGN KEY (recorded_by) REFERENCES auth.users(id);

ALTER TABLE "public"."patients"
  ADD CONSTRAINT "patients_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

ALTER TABLE "public"."clinical_notes"
  ADD CONSTRAINT "clinical_notes_patient_id_organisation_id_fkey" FOREIGN KEY (patient_id, organisation_id) REFERENCES public.patients(id, organisation_id) ON DELETE CASCADE;

ALTER TABLE "public"."dental_chart_entries"
  ADD CONSTRAINT "dental_chart_entries_patient_id_organisation_id_fkey" FOREIGN KEY (patient_id, organisation_id) REFERENCES public.patients(id, organisation_id) ON DELETE CASCADE;

ALTER TABLE "public"."diagnoses"
  ADD CONSTRAINT "diagnoses_patient_id_organisation_id_fkey" FOREIGN KEY (patient_id, organisation_id) REFERENCES public.patients(id, organisation_id) ON DELETE CASCADE;

ALTER TABLE "public"."invoices"
  ADD CONSTRAINT "invoices_patient_id_organisation_id_fkey" FOREIGN KEY (patient_id, organisation_id) REFERENCES public.patients(id, organisation_id);

ALTER TABLE "public"."patient_insurance_policies"
  ADD CONSTRAINT "patient_insurance_policies_patient_id_organisation_id_fkey" FOREIGN KEY (patient_id, organisation_id) REFERENCES public.patients(id, organisation_id)
    ON DELETE CASCADE;

ALTER TABLE "public"."patients"
  ADD CONSTRAINT "patients_location_id_fkey" FOREIGN KEY (location_id) REFERENCES public.locations(id) ON DELETE SET NULL;

ALTER TABLE "public"."patients"
  ADD CONSTRAINT "patients_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."appointments"
  ADD CONSTRAINT "appointments_patient_id_fkey" FOREIGN KEY (patient_id) REFERENCES public.patients(id);

ALTER TABLE "public"."patient_medical_history"
  ADD CONSTRAINT "patient_medical_history_patient_id_fkey" FOREIGN KEY (patient_id) REFERENCES public.patients(id) ON DELETE CASCADE;

ALTER TABLE "public"."payments"
  ADD CONSTRAINT "payments_invoice_id_organisation_id_fkey" FOREIGN KEY (invoice_id, organisation_id) REFERENCES public.invoices(id, organisation_id);

ALTER TABLE "public"."payments"
  ADD CONSTRAINT "payments_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."practitioner_schedules"
  ADD CONSTRAINT "practitioner_schedules_location_id_organisation_id_fkey" FOREIGN KEY (location_id, organisation_id) REFERENCES public.locations(id, organisation_id);

ALTER TABLE "public"."practitioner_schedules"
  ADD CONSTRAINT "practitioner_schedules_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."practitioner_schedules"
  ADD CONSTRAINT "practitioner_schedules_practitioner_id_fkey" FOREIGN KEY (practitioner_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE "public"."treatment_plan_items"
  ADD CONSTRAINT "treatment_plan_items_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."treatment_plan_items"
  ADD CONSTRAINT "treatment_plan_items_service_id_organisation_id_fkey" FOREIGN KEY (service_id, organisation_id) REFERENCES public.appointment_services(id, organisation_id);

ALTER TABLE "public"."treatment_plan_items"
  ADD CONSTRAINT "treatment_plan_items_treatment_plan_id_organisation_id_fkey" FOREIGN KEY (treatment_plan_id, organisation_id)
    REFERENCES public.treatment_plans(id, organisation_id) ON DELETE CASCADE;

ALTER TABLE "public"."treatment_plans"
  ADD CONSTRAINT "treatment_plans_organisation_id_fkey" FOREIGN KEY (organisation_id) REFERENCES public.organisations(id) ON DELETE CASCADE;

ALTER TABLE "public"."treatment_plans"
  ADD CONSTRAINT "treatment_plans_patient_id_organisation_id_fkey" FOREIGN KEY (patient_id, organisation_id) REFERENCES public.patients(id, organisation_id) ON DELETE CASCADE;

CREATE INDEX idx_audit_logs_org_created ON public.audit_logs USING btree (organisation_id, created_at DESC);

CREATE INDEX idx_clinical_notes_patient ON public.clinical_notes USING btree (organisation_id, patient_id);

CREATE INDEX idx_dental_chart_patient ON public.dental_chart_entries USING btree (organisation_id, patient_id);

CREATE INDEX idx_diagnoses_patient ON public.diagnoses USING btree (organisation_id, patient_id);

CREATE INDEX idx_insurance_claims_invoice ON public.insurance_claims USING btree (organisation_id, invoice_id);

CREATE INDEX idx_insurance_policies_patient ON public.patient_insurance_policies USING btree (organisation_id, patient_id);

CREATE INDEX idx_invoice_items_invoice ON public.invoice_items USING btree (organisation_id, invoice_id);

CREATE INDEX idx_invoices_patient ON public.invoices USING btree (organisation_id, patient_id);

CREATE INDEX idx_invoices_status ON public.invoices USING btree (organisation_id, status);

CREATE INDEX idx_locations_org ON public.locations USING btree (organisation_id);

CREATE INDEX idx_org_members_user ON public.organisation_members USING btree (user_id);

CREATE INDEX idx_payments_invoice ON public.payments USING btree (organisation_id, invoice_id);

CREATE INDEX idx_schedules_practitioner ON public.practitioner_schedules USING btree (organisation_id, practitioner_id, day_of_week);

CREATE INDEX idx_services_org ON public.appointment_services USING btree (organisation_id);

CREATE INDEX idx_treatment_items_plan ON public.treatment_plan_items USING btree (organisation_id, treatment_plan_id);

CREATE INDEX idx_treatment_plans_patient ON public.treatment_plans USING btree (organisation_id, patient_id);

CREATE POLICY "Admins can manage appointment services" ON "public"."appointment_services"
  FOR ALL
  TO "authenticated"
  USING (public.is_org_admin(organisation_id))
  WITH CHECK (public.is_org_admin(organisation_id));

CREATE POLICY "Members can view appointment services" ON "public"."appointment_services"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_member(organisation_id));

CREATE POLICY "Members can create organisation appointments" ON "public"."appointments"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_member(organisation_id) AND (EXISTS ( SELECT 1
   FROM public.locations l
  WHERE ((l.id = appointments.location_id) AND (l.organisation_id = appointments.organisation_id)))) AND (EXISTS ( SELECT 1
   FROM public.patients p
  WHERE ((p.id = appointments.patient_id) AND (p.organisation_id = appointments.organisation_id))))));

CREATE POLICY "Members can update organisation appointments" ON "public"."appointments"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_member(organisation_id))
  WITH CHECK ((public.is_org_member(organisation_id) AND (EXISTS ( SELECT 1
   FROM public.locations l
  WHERE ((l.id = appointments.location_id) AND (l.organisation_id = appointments.organisation_id)))) AND (EXISTS ( SELECT 1
   FROM public.patients p
  WHERE ((p.id = appointments.patient_id) AND (p.organisation_id = appointments.organisation_id))))));

CREATE POLICY "Members can view organisation appointments" ON "public"."appointments"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_member(organisation_id));

CREATE POLICY "Admins can view organisation audit logs" ON "public"."audit_logs"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_admin(organisation_id));

CREATE POLICY "Clinical users can update clinical notes" ON "public"."clinical_notes"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id))
  WITH CHECK (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can view clinical notes" ON "public"."clinical_notes"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can update dental charts" ON "public"."dental_chart_entries"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id))
  WITH CHECK (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can view dental charts" ON "public"."dental_chart_entries"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can update diagnoses" ON "public"."diagnoses"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id))
  WITH CHECK (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can view diagnoses" ON "public"."diagnoses"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Billing users can update insurance claims" ON "public"."insurance_claims"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id))
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can view insurance claims" ON "public"."insurance_claims"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can create invoice items" ON "public"."invoice_items"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can update invoice items" ON "public"."invoice_items"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id))
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can view invoice items" ON "public"."invoice_items"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can update invoices" ON "public"."invoices"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id))
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can view invoices" ON "public"."invoices"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id));

CREATE POLICY "Admins can create clinic locations" ON "public"."locations"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (public.is_org_admin(organisation_id));

CREATE POLICY "Admins can delete clinic locations" ON "public"."locations"
  FOR DELETE
  TO "authenticated"
  USING (public.is_org_admin(organisation_id));

CREATE POLICY "Admins can update clinic locations" ON "public"."locations"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_admin(organisation_id))
  WITH CHECK (public.is_org_admin(organisation_id));

CREATE POLICY "Members can view their clinic locations" ON "public"."locations"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_member(organisation_id));

CREATE POLICY "Users can view their own memberships" ON "public"."organisation_members"
  FOR SELECT
  TO "authenticated"
  USING (((user_id = ( SELECT auth.uid() AS uid)) OR public.is_org_admin(organisation_id)));

CREATE POLICY "Admins can update their organisations" ON "public"."organisations"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_admin(id))
  WITH CHECK (public.is_org_admin(id));

CREATE POLICY "Members can view their organisations" ON "public"."organisations"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_member(id));

CREATE POLICY "Billing users can create insurance policies" ON "public"."patient_insurance_policies"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can update insurance policies" ON "public"."patient_insurance_policies"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id))
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can view insurance policies" ON "public"."patient_insurance_policies"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id));

CREATE POLICY "Clinical staff can create medical history" ON "public"."patient_medical_history"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((EXISTS ( SELECT 1
   FROM public.organisation_members m
  WHERE
    ((m.organisation_id = patient_medical_history.organisation_id) AND (m.user_id = ( SELECT auth.uid() AS uid)) AND (m.role = ANY (ARRAY['owner'::text, 'admin'::text,
    'dentist'::text]))))) AND (EXISTS ( SELECT 1
   FROM public.patients p
  WHERE ((p.id = patient_medical_history.patient_id) AND (p.organisation_id = patient_medical_history.organisation_id))))));

CREATE POLICY "Clinical staff can update medical history" ON "public"."patient_medical_history"
  FOR UPDATE
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.organisation_members m
  WHERE
    ((m.organisation_id = patient_medical_history.organisation_id) AND (m.user_id = ( SELECT auth.uid() AS uid)) AND (m.role = ANY (ARRAY['owner'::text, 'admin'::text,
    'dentist'::text]))))))
  WITH CHECK (((EXISTS ( SELECT 1
   FROM public.organisation_members m
  WHERE
    ((m.organisation_id = patient_medical_history.organisation_id) AND (m.user_id = ( SELECT auth.uid() AS uid)) AND (m.role = ANY (ARRAY['owner'::text, 'admin'::text,
    'dentist'::text]))))) AND (EXISTS ( SELECT 1
   FROM public.patients p
  WHERE ((p.id = patient_medical_history.patient_id) AND (p.organisation_id = patient_medical_history.organisation_id))))));

CREATE POLICY "Clinical staff can view medical history" ON "public"."patient_medical_history"
  FOR SELECT
  TO "authenticated"
  USING ((EXISTS ( SELECT 1
   FROM public.organisation_members m
  WHERE
    ((m.organisation_id = patient_medical_history.organisation_id) AND (m.user_id = ( SELECT auth.uid() AS uid)) AND (m.role = ANY (ARRAY['owner'::text, 'admin'::text,
    'dentist'::text]))))));

CREATE POLICY "Admins can delete organisation patients" ON "public"."patients"
  FOR DELETE
  TO "authenticated"
  USING (public.is_org_admin(organisation_id));

CREATE POLICY "Members can create organisation patients" ON "public"."patients"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_member(organisation_id) AND ((location_id IS NULL) OR (EXISTS ( SELECT 1
   FROM public.locations l
  WHERE ((l.id = patients.location_id) AND (l.organisation_id = patients.organisation_id)))))));

CREATE POLICY "Members can update organisation patients" ON "public"."patients"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_member(organisation_id))
  WITH CHECK ((public.is_org_member(organisation_id) AND ((location_id IS NULL) OR (EXISTS ( SELECT 1
   FROM public.locations l
  WHERE ((l.id = patients.location_id) AND (l.organisation_id = patients.organisation_id)))))));

CREATE POLICY "Members can view organisation patients" ON "public"."patients"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_member(organisation_id));

CREATE POLICY "Billing users can update payments" ON "public"."payments"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id))
  WITH CHECK (public.is_org_billing_user(organisation_id));

CREATE POLICY "Billing users can view payments" ON "public"."payments"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_billing_user(organisation_id));

CREATE POLICY "Admins can manage practitioner schedules" ON "public"."practitioner_schedules"
  FOR ALL
  TO "authenticated"
  USING (public.is_org_admin(organisation_id))
  WITH CHECK ((public.is_org_admin(organisation_id) AND (EXISTS ( SELECT 1
   FROM public.organisation_members m
  WHERE ((m.organisation_id = practitioner_schedules.organisation_id) AND (m.user_id = practitioner_schedules.practitioner_id) AND (m.role = 'dentist'::text))))));

CREATE POLICY "Members can view practitioner schedules" ON "public"."practitioner_schedules"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_member(organisation_id));

CREATE POLICY "Users can create their own profile" ON "public"."profiles"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can update their own profile" ON "public"."profiles"
  FOR UPDATE
  TO "authenticated"
  USING ((id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can view their own profile" ON "public"."profiles"
  FOR SELECT
  TO "authenticated"
  USING ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Clinical users can add treatment items" ON "public"."treatment_plan_items"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can update treatment items" ON "public"."treatment_plan_items"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id))
  WITH CHECK (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can view treatment items" ON "public"."treatment_plan_items"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can update treatment plans" ON "public"."treatment_plans"
  FOR UPDATE
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id))
  WITH CHECK (public.is_org_clinical_user(organisation_id));

CREATE POLICY "Clinical users can view treatment plans" ON "public"."treatment_plans"
  FOR SELECT
  TO "authenticated"
  USING (public.is_org_clinical_user(organisation_id));

GRANT EXECUTE ON FUNCTION "public"."create_organisation"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."create_organisation"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_organisation"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_organisation"(text) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_org_admin"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."is_org_admin"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_admin"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_admin"(uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_org_billing_user"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."is_org_billing_user"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_billing_user"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_billing_user"(uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_org_clinical_user"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."is_org_clinical_user"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_clinical_user"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_clinical_user"(uuid) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."is_org_member"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."is_org_member"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_member"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."is_org_member"(uuid) TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointment_services" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."appointment_services" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointment_services" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointment_services" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointments" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."appointments" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointments" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."appointments" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."audit_logs" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."audit_logs" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."audit_logs" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."audit_logs" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clinical_notes" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."clinical_notes" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clinical_notes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."clinical_notes" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."dental_chart_entries" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."dental_chart_entries" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."dental_chart_entries" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."dental_chart_entries" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."diagnoses" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."diagnoses" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."diagnoses" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."diagnoses" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."insurance_claims" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."insurance_claims" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."insurance_claims" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."insurance_claims" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."invoice_items" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."invoice_items" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."invoice_items" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."invoice_items" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."invoices" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."invoices" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."invoices" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."invoices" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."locations" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."locations" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."locations" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."locations" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organisation_members" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."organisation_members" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organisation_members" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organisation_members" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organisations" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."organisations" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organisations" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."organisations" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patient_insurance_policies" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."patient_insurance_policies" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patient_insurance_policies" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patient_insurance_policies" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patient_medical_history" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."patient_medical_history" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patient_medical_history" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patient_medical_history" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patients" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."patients" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patients" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."patients" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."payments" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."payments" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."payments" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."payments" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."practitioner_schedules" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."practitioner_schedules" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."practitioner_schedules" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."practitioner_schedules" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."treatment_plan_items" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."treatment_plan_items" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."treatment_plan_items" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."treatment_plan_items" TO "service_role";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."treatment_plans" TO "anon", "authenticated";

REVOKE ALL ON TABLE "public"."treatment_plans" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."treatment_plans" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."treatment_plans" TO "service_role";

ALTER TABLE "public"."clinical_notes"
  ADD CONSTRAINT "clinical_notes_recorded_by_fkey" FOREIGN KEY (recorded_by) REFERENCES auth.users(id);

CREATE POLICY "Clinical users can add clinical notes" ON "public"."clinical_notes"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_clinical_user(organisation_id) AND (recorded_by = ( SELECT auth.uid() AS uid))));

ALTER TABLE "public"."dental_chart_entries"
  ADD CONSTRAINT "dental_chart_entries_recorded_by_fkey" FOREIGN KEY (recorded_by) REFERENCES auth.users(id);

CREATE POLICY "Clinical users can add dental chart entries" ON "public"."dental_chart_entries"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_clinical_user(organisation_id) AND (recorded_by = ( SELECT auth.uid() AS uid))));

ALTER TABLE "public"."diagnoses"
  ADD CONSTRAINT "diagnoses_diagnosed_by_fkey" FOREIGN KEY (diagnosed_by) REFERENCES auth.users(id);

CREATE POLICY "Clinical users can add diagnoses" ON "public"."diagnoses"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_clinical_user(organisation_id) AND (diagnosed_by = ( SELECT auth.uid() AS uid))));

ALTER TABLE "public"."insurance_claims"
  ADD CONSTRAINT "insurance_claims_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

CREATE POLICY "Billing users can create insurance claims" ON "public"."insurance_claims"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_billing_user(organisation_id) AND (created_by = ( SELECT auth.uid() AS uid))));

ALTER TABLE "public"."invoices"
  ADD CONSTRAINT "invoices_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

CREATE POLICY "Billing users can create invoices" ON "public"."invoices"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_billing_user(organisation_id) AND (created_by = ( SELECT auth.uid() AS uid))));

ALTER TABLE "public"."payments"
  ADD CONSTRAINT "payments_recorded_by_fkey" FOREIGN KEY (recorded_by) REFERENCES auth.users(id);

CREATE POLICY "Billing users can record payments" ON "public"."payments"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_billing_user(organisation_id) AND (recorded_by = ( SELECT auth.uid() AS uid))));

ALTER TABLE "public"."treatment_plans"
  ADD CONSTRAINT "treatment_plans_created_by_fkey" FOREIGN KEY (created_by) REFERENCES auth.users(id);

CREATE POLICY "Clinical users can create treatment plans" ON "public"."treatment_plans"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((public.is_org_clinical_user(organisation_id) AND (created_by = ( SELECT auth.uid() AS uid))));

