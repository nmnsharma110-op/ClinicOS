import { Invoice, InvoiceItem, PaymentTransaction, TreatmentPlan, TreatmentProcedureItem, TreatmentStatus } from '../types';
import { getSupabaseClient } from './supabase';

const treatmentStatusToDb = (status: TreatmentStatus) => ({
  Draft: 'draft', Presented: 'proposed', 'Awaiting approval': 'proposed',
  Approved: 'accepted', 'In progress': 'in_progress', Completed: 'completed', Declined: 'cancelled',
}[status] || 'draft');

const treatmentStatusFromDb = (status: string): TreatmentStatus => {
  const labels: Record<string, TreatmentStatus> = { draft: 'Draft', proposed: 'Presented', accepted: 'Approved', in_progress: 'In progress', completed: 'Completed', cancelled: 'Declined' };
  return labels[status] || 'Draft';
};

const invoiceStatusFromDb = (status: string, paid: number, total: number): Invoice['status'] =>
  total > 0 && paid >= total ? 'Paid' : paid > 0 ? 'Partial' : status === 'overdue' ? 'Overdue' : 'Pending';

const mapProcedure = (row: any): TreatmentProcedureItem => ({
  id: row.id, tooth: row.tooth_label || (row.tooth_number ? String(row.tooth_number) : undefined),
  surfaces: row.surfaces || undefined, code: row.procedure_code || '',
  description: row.description || row.procedure_name || '', feeCad: Number(row.unit_price || 0),
  estimatedInsuranceCad: Number(row.estimated_insurance || 0), patientCad: Number(row.patient_estimate || 0),
  phase: Number(row.phase || 1),
  status: row.status === 'completed' ? 'Completed' : row.status === 'cancelled' ? 'Declined' : 'Pending',
  assignedPractitionerId: row.assigned_practitioner_id || '',
});

export const listClinicTreatmentPlans = async (organisationId: string): Promise<TreatmentPlan[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('treatment_plans').select('*, treatment_plan_items(*)')
    .eq('organisation_id', organisationId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row: any) => {
    const procedures = (row.treatment_plan_items || []).map(mapProcedure);
    const totalFeeCad = procedures.reduce((sum: number, item: TreatmentProcedureItem) => sum + item.feeCad, 0);
    const insuranceEstimatedCad = procedures.reduce((sum: number, item: TreatmentProcedureItem) => sum + item.estimatedInsuranceCad, 0);
    return {
      id: row.id, patientId: row.patient_id, title: row.plan_name, createdAt: (row.created_at || '').slice(0, 10),
      practitionerId: row.practitioner_id || '', status: treatmentStatusFromDb(row.status),
      priority: row.priority || 'Routine', procedures, totalFeeCad: procedures.length ? totalFeeCad : Number(row.estimated_total || 0),
      insuranceEstimatedCad, patientEstimatedCad: totalFeeCad - insuranceEstimatedCad,
      presentedDate: row.presented_date || undefined, approvedDate: row.approved_date || undefined,
      patientApproved: Boolean(row.patient_approved), notes: row.notes || undefined,
    };
  });
};

export const createClinicTreatmentPlan = async (organisationId: string, plan: Omit<TreatmentPlan, 'id' | 'createdAt'>): Promise<TreatmentPlan> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('create_treatment_plan_record', {
    p_organisation_id: organisationId, p_patient_id: plan.patientId,
    p_plan: { title: plan.title, status: plan.status, priority: plan.priority, practitionerId: plan.practitionerId,
      presentedDate: plan.presentedDate || null, approvedDate: plan.approvedDate || null,
      patientApproved: plan.patientApproved, totalFeeCad: plan.totalFeeCad, notes: plan.notes || null },
    p_items: plan.procedures || [],
  });
  if (error) throw error;
  return { ...plan, id: data.id, createdAt: (data.created_at || new Date().toISOString()).slice(0, 10) };
};

export const updateClinicTreatmentPlanStatus = async (organisationId: string, id: string, status: TreatmentStatus, patientApproved?: boolean): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('update_treatment_plan_status', {
    p_organisation_id: organisationId, p_plan_id: id, p_status: status, p_patient_approved: patientApproved ?? null,
  });
  if (error) throw error;
};

export const addClinicTreatmentPlanItem = async (organisationId: string, planId: string, item: Omit<TreatmentProcedureItem, 'id'>): Promise<TreatmentProcedureItem> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('add_treatment_plan_item', {
    p_organisation_id: organisationId, p_plan_id: planId, p_item: item,
  });
  if (error) throw error;
  return { ...item, id: data };
};

export const listClinicInvoices = async (organisationId: string): Promise<Invoice[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: invoices, error } = await supabase.from('invoices').select('*, invoice_items(*), payments(*)')
    .eq('organisation_id', organisationId).order('invoice_date', { ascending: false });
  if (error) throw error;
  const patientIds = [...new Set((invoices || []).map((row: any) => row.patient_id))];
  const { data: patients, error: patientError } = patientIds.length
    ? await supabase.from('patients').select('id,first_name,last_name').eq('organisation_id', organisationId).in('id', patientIds)
    : { data: [], error: null } as any;
  if (patientError) throw patientError;
  const patientNames = new Map<string, string>((patients || []).map((p: any) => [p.id, `${p.first_name} ${p.last_name}`] as [string, string]));
  return (invoices || []).map((row: any) => {
    const items: InvoiceItem[] = (row.invoice_items || []).map((item: any) => ({
      id: item.id, procedureCode: item.procedure_code || '', description: item.description,
      tooth: item.tooth_label || undefined, quantity: Number(item.quantity || 1),
      unitPriceCad: Number(item.unit_price || 0), taxCad: Number(item.tax_amount || 0),
      totalCad: Number(item.line_total || 0) + Number(item.tax_amount || 0),
    }));
    const payments: PaymentTransaction[] = (row.payments || []).map((payment: any) => ({
      id: payment.id, date: (payment.payment_date || '').slice(0, 10), amountCad: Number(payment.amount || 0),
      method: payment.payment_method === 'card' ? 'Credit Card' : payment.payment_method === 'insurance' ? 'Insurance Direct' :
        payment.payment_method === 'cash' ? 'Cash' : payment.payment_method === 'cheque' ? 'Cheque' : 'Interac Debit',
      receiptNumber: `REC-${String(payment.id).slice(0, 8).toUpperCase()}`,
      recordedBy: 'Clinic staff', referenceNotes: payment.notes || undefined,
    }));
    const totalCad = Number(row.total_amount || 0), amountPaidCad = Number(row.amount_paid || 0);
    return {
      id: row.id, invoiceNumber: row.invoice_number, patientId: row.patient_id,
      patientName: patientNames.get(row.patient_id) || 'Patient', locationId: row.location_id || '',
      issueDate: row.invoice_date, dueDate: row.due_date || '', status: invoiceStatusFromDb(row.status, amountPaidCad, totalCad),
      items, subtotalCad: Number(row.subtotal || 0), taxCad: Number(row.tax_amount || 0), totalCad,
      amountPaidCad, balanceCad: Math.max(0, totalCad - amountPaidCad), payments,
      insuranceClaimSubmitted: false,
    };
  });
};

export const createClinicInvoice = async (organisationId: string, invoice: Omit<Invoice, 'id' | 'invoiceNumber'>, invoiceNumber: string): Promise<Invoice> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('create_invoice_record', {
    p_organisation_id: organisationId, p_patient_id: invoice.patientId,
    p_invoice: { invoiceNumber, locationId: invoice.locationId, issueDate: invoice.issueDate, dueDate: invoice.dueDate,
      status: invoice.status, subtotalCad: invoice.subtotalCad, taxCad: invoice.taxCad },
    p_items: invoice.items,
  });
  if (error) throw error;
  return { ...invoice, id: data.id, invoiceNumber: data.invoice_number };
};

export const recordClinicInvoicePayment = async (organisationId: string, invoiceId: string, payment: Omit<PaymentTransaction, 'id' | 'receiptNumber'>): Promise<PaymentTransaction> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('record_invoice_payment', {
    p_organisation_id: organisationId, p_invoice_id: invoiceId, p_amount: payment.amountCad,
    p_method: payment.method, p_payment_date: payment.date ? new Date(payment.date).toISOString() : new Date().toISOString(),
    p_notes: payment.referenceNotes || null,
  });
  if (error) throw error;
  return { ...payment, id: data.id, receiptNumber: `REC-${String(data.id).slice(0, 8).toUpperCase()}` };
};
