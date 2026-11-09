-- Persist treatment plans, invoices, line items and payments with clinic-scoped validation.
ALTER TABLE public.treatment_plans
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'Routine',
  ADD COLUMN IF NOT EXISTS practitioner_id uuid,
  ADD COLUMN IF NOT EXISTS presented_date date,
  ADD COLUMN IF NOT EXISTS approved_date date,
  ADD COLUMN IF NOT EXISTS patient_approved boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notes text;

ALTER TABLE public.treatment_plan_items
  ADD COLUMN IF NOT EXISTS procedure_code text,
  ADD COLUMN IF NOT EXISTS tooth_label text,
  ADD COLUMN IF NOT EXISTS surfaces text,
  ADD COLUMN IF NOT EXISTS estimated_insurance numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS patient_estimate numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS phase integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS assigned_practitioner_id uuid;

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS location_id uuid REFERENCES public.locations(id),
  ADD COLUMN IF NOT EXISTS amount_paid numeric(12,2) NOT NULL DEFAULT 0;

ALTER TABLE public.invoice_items
  ADD COLUMN IF NOT EXISTS procedure_code text,
  ADD COLUMN IF NOT EXISTS tax_amount numeric(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS tooth_label text;

CREATE INDEX IF NOT EXISTS treatment_plans_org_patient_created_idx
  ON public.treatment_plans(organisation_id, patient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS invoices_org_date_idx
  ON public.invoices(organisation_id, invoice_date DESC);
CREATE INDEX IF NOT EXISTS payments_org_invoice_date_idx
  ON public.payments(organisation_id, invoice_id, payment_date DESC);

CREATE OR REPLACE FUNCTION public.create_treatment_plan_record(
  p_organisation_id uuid, p_patient_id uuid, p_plan jsonb, p_items jsonb DEFAULT '[]'::jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_plan public.treatment_plans%ROWTYPE; v_item jsonb;
BEGIN
  IF NOT public.is_org_clinical_user(p_organisation_id) THEN RAISE EXCEPTION 'Clinical access required'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patients WHERE id=p_patient_id AND organisation_id=p_organisation_id) THEN
    RAISE EXCEPTION 'Patient does not belong to this clinic';
  END IF;
  INSERT INTO public.treatment_plans(organisation_id,patient_id,plan_name,description,status,estimated_total,priority,practitioner_id,presented_date,approved_date,patient_approved,notes)
  VALUES(p_organisation_id,p_patient_id,COALESCE(p_plan->>'title','Treatment plan'),p_plan->>'description',
    CASE COALESCE(p_plan->>'status','Draft') WHEN 'Presented' THEN 'proposed' WHEN 'Awaiting approval' THEN 'proposed' WHEN 'Approved' THEN 'accepted' WHEN 'In progress' THEN 'in_progress' WHEN 'Completed' THEN 'completed' WHEN 'Declined' THEN 'cancelled' ELSE 'draft' END,
    COALESCE((p_plan->>'totalFeeCad')::numeric,0),COALESCE(p_plan->>'priority','Routine'),NULLIF(p_plan->>'practitionerId','')::uuid,
    NULLIF(p_plan->>'presentedDate','')::date,NULLIF(p_plan->>'approvedDate','')::date,COALESCE((p_plan->>'patientApproved')::boolean,false),p_plan->>'notes')
  RETURNING * INTO v_plan;
  FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_items,'[]'::jsonb)) LOOP
    INSERT INTO public.treatment_plan_items(organisation_id,treatment_plan_id,tooth_number,tooth_label,procedure_name,description,quantity,unit_price,status,procedure_code,surfaces,estimated_insurance,patient_estimate,phase,assigned_practitioner_id)
    VALUES(p_organisation_id,v_plan.id,NULLIF(v_item->>'tooth','')::integer,v_item->>'tooth',COALESCE(v_item->>'description','Procedure'),v_item->>'description',
      1,COALESCE((v_item->>'feeCad')::numeric,0),
      CASE COALESCE(v_item->>'status','Pending') WHEN 'Completed' THEN 'completed' WHEN 'Declined' THEN 'cancelled' ELSE 'proposed' END,
      v_item->>'code',v_item->>'surfaces',COALESCE((v_item->>'estimatedInsuranceCad')::numeric,0),COALESCE((v_item->>'patientCad')::numeric,0),
      COALESCE((v_item->>'phase')::integer,1),NULLIF(v_item->>'assignedPractitionerId','')::uuid);
  END LOOP;
  RETURN jsonb_build_object('id',v_plan.id,'created_at',v_plan.created_at);
END; $$;

CREATE OR REPLACE FUNCTION public.update_treatment_plan_status(
  p_organisation_id uuid,p_plan_id uuid,p_status text,p_patient_approved boolean DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_status text;
BEGIN
  IF NOT public.is_org_clinical_user(p_organisation_id) THEN RAISE EXCEPTION 'Clinical access required'; END IF;
  v_status := CASE p_status WHEN 'Presented' THEN 'proposed' WHEN 'Awaiting approval' THEN 'proposed' WHEN 'Approved' THEN 'accepted' WHEN 'In progress' THEN 'in_progress' WHEN 'Completed' THEN 'completed' WHEN 'Declined' THEN 'cancelled' ELSE 'draft' END;
  UPDATE public.treatment_plans SET status=v_status, patient_approved=COALESCE(p_patient_approved,patient_approved),
    approved_date=CASE WHEN p_patient_approved IS TRUE THEN CURRENT_DATE ELSE approved_date END, updated_at=now()
  WHERE id=p_plan_id AND organisation_id=p_organisation_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Treatment plan not found in this clinic'; END IF;
END; $$;

CREATE OR REPLACE FUNCTION public.add_treatment_plan_item(
  p_organisation_id uuid,p_plan_id uuid,p_item jsonb
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.is_org_clinical_user(p_organisation_id) THEN RAISE EXCEPTION 'Clinical access required'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.treatment_plans WHERE id=p_plan_id AND organisation_id=p_organisation_id) THEN RAISE EXCEPTION 'Treatment plan not found in this clinic'; END IF;
  INSERT INTO public.treatment_plan_items(organisation_id,treatment_plan_id,tooth_number,tooth_label,procedure_name,description,quantity,unit_price,status,procedure_code,surfaces,estimated_insurance,patient_estimate,phase,assigned_practitioner_id)
  VALUES(p_organisation_id,p_plan_id,NULLIF(p_item->>'tooth','')::integer,p_item->>'tooth',COALESCE(p_item->>'description','Procedure'),p_item->>'description',1,
    COALESCE((p_item->>'feeCad')::numeric,0),CASE COALESCE(p_item->>'status','Pending') WHEN 'Completed' THEN 'completed' WHEN 'Declined' THEN 'cancelled' ELSE 'proposed' END,
    p_item->>'code',p_item->>'surfaces',COALESCE((p_item->>'estimatedInsuranceCad')::numeric,0),COALESCE((p_item->>'patientCad')::numeric,0),
    COALESCE((p_item->>'phase')::integer,1),NULLIF(p_item->>'assignedPractitionerId','')::uuid)
  RETURNING id INTO v_id;
  UPDATE public.treatment_plans SET estimated_total=(SELECT COALESCE(SUM(unit_price*quantity),0) FROM public.treatment_plan_items WHERE treatment_plan_id=p_plan_id AND organisation_id=p_organisation_id),updated_at=now()
  WHERE id=p_plan_id AND organisation_id=p_organisation_id;
  RETURN v_id;
END; $$;

CREATE OR REPLACE FUNCTION public.create_invoice_record(
  p_organisation_id uuid,p_patient_id uuid,p_invoice jsonb,p_items jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_invoice public.invoices%ROWTYPE; v_item jsonb;
BEGIN
  IF NOT public.is_org_billing_user(p_organisation_id) THEN RAISE EXCEPTION 'Billing access required'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.patients WHERE id=p_patient_id AND organisation_id=p_organisation_id) THEN RAISE EXCEPTION 'Patient does not belong to this clinic'; END IF;
  IF NULLIF(p_invoice->>'locationId','') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.locations WHERE id=(p_invoice->>'locationId')::uuid AND organisation_id=p_organisation_id) THEN RAISE EXCEPTION 'Location does not belong to this clinic'; END IF;
  INSERT INTO public.invoices(organisation_id,patient_id,location_id,invoice_number,invoice_date,due_date,status,subtotal,tax_amount,notes)
  VALUES(p_organisation_id,p_patient_id,NULLIF(p_invoice->>'locationId','')::uuid,p_invoice->>'invoiceNumber',
    COALESCE(NULLIF(p_invoice->>'issueDate','')::date,CURRENT_DATE),NULLIF(p_invoice->>'dueDate','')::date,
    CASE COALESCE(p_invoice->>'status','Pending') WHEN 'Paid' THEN 'paid' WHEN 'Partial' THEN 'partially_paid' WHEN 'Overdue' THEN 'overdue' ELSE 'issued' END,
    COALESCE((p_invoice->>'subtotalCad')::numeric,0),COALESCE((p_invoice->>'taxCad')::numeric,0),p_invoice->>'notes')
  RETURNING * INTO v_invoice;
  FOR v_item IN SELECT value FROM jsonb_array_elements(COALESCE(p_items,'[]'::jsonb)) LOOP
    INSERT INTO public.invoice_items(organisation_id,invoice_id,description,quantity,unit_price,procedure_code,tooth_label,tax_amount)
    VALUES(p_organisation_id,v_invoice.id,COALESCE(v_item->>'description','Service'),GREATEST(COALESCE((v_item->>'quantity')::integer,1),1),
      COALESCE((v_item->>'unitPriceCad')::numeric,0),v_item->>'procedureCode',v_item->>'tooth',COALESCE((v_item->>'taxCad')::numeric,0));
  END LOOP;
  RETURN jsonb_build_object('id',v_invoice.id,'invoice_number',v_invoice.invoice_number,'created_at',v_invoice.created_at);
END; $$;

CREATE OR REPLACE FUNCTION public.record_invoice_payment(
  p_organisation_id uuid,p_invoice_id uuid,p_amount numeric,p_method text,p_payment_date timestamptz,p_notes text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_invoice public.invoices%ROWTYPE; v_payment public.payments%ROWTYPE; v_method text; v_new_paid numeric;
BEGIN
  IF NOT public.is_org_billing_user(p_organisation_id) THEN RAISE EXCEPTION 'Billing access required'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Payment amount must be greater than zero'; END IF;
  v_method := CASE p_method WHEN 'Credit Card' THEN 'card' WHEN 'Interac Debit' THEN 'card' WHEN 'Insurance Direct' THEN 'insurance' WHEN 'Cash' THEN 'cash' WHEN 'Cheque' THEN 'cheque' ELSE 'other' END;
  SELECT * INTO v_invoice FROM public.invoices WHERE id=p_invoice_id AND organisation_id=p_organisation_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found in this clinic'; END IF;
  IF v_invoice.status='void' THEN RAISE EXCEPTION 'Cannot record payment against a void invoice'; END IF;
  IF p_amount > (v_invoice.total_amount-v_invoice.amount_paid) THEN RAISE EXCEPTION 'Payment exceeds the outstanding invoice balance'; END IF;
  INSERT INTO public.payments(organisation_id,invoice_id,amount,payment_method,payment_status,payment_date,notes)
  VALUES(p_organisation_id,p_invoice_id,p_amount,v_method,'completed',COALESCE(p_payment_date,now()),p_notes) RETURNING * INTO v_payment;
  v_new_paid := v_invoice.amount_paid + p_amount;
  UPDATE public.invoices SET amount_paid=v_new_paid,status=CASE WHEN v_new_paid >= v_invoice.total_amount THEN 'paid' ELSE 'partially_paid' END,updated_at=now()
  WHERE id=p_invoice_id AND organisation_id=p_organisation_id;
  RETURN jsonb_build_object('id',v_payment.id,'payment_date',v_payment.payment_date,'amount',v_payment.amount,'payment_method',v_payment.payment_method,'notes',v_payment.notes);
END; $$;

GRANT EXECUTE ON FUNCTION public.create_treatment_plan_record(uuid,uuid,jsonb,jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_treatment_plan_status(uuid,uuid,text,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.add_treatment_plan_item(uuid,uuid,jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_invoice_record(uuid,uuid,jsonb,jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_invoice_payment(uuid,uuid,numeric,text,timestamptz,text) TO authenticated;
