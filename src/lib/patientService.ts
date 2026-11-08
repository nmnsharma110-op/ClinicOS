import { Patient } from '../types';
import { getSupabaseClient } from './supabase';

type DbPatient = Record<string, any>;

const splitList = (value: unknown, fallback: string[] = []) =>
  typeof value === 'string' && value.trim()
    ? value.split(',').map(item => item.trim()).filter(Boolean)
    : fallback;

const toPatient = (row: DbPatient): Patient => {
  const history = Array.isArray(row.patient_medical_history)
    ? row.patient_medical_history[0]
    : row.patient_medical_history;
  const emergency = row.emergency_contact || {};
  const dental = row.dental_history || {};
  const insurance = row.insurance_details || {};
  const consents = row.consents || {};
  const status = row.status === 'active' ? 'Active' : row.status === 'inactive' ? 'Inactive' : row.status === 'archived' ? 'Archived' : 'New Patient';
  return {
    id: row.id,
    chartNumber: row.chart_number || `CL-${String(row.id).slice(0, 8).toUpperCase()}`,
    firstName: row.first_name || '',
    lastName: row.last_name || '',
    dateOfBirth: row.date_of_birth || '',
    gender: row.gender || 'Prefer not to say',
    phone: row.phone || '',
    email: row.email || '',
    address: {
      street: row.address || '',
      city: row.city || '',
      province: row.province || '',
      postalCode: row.postal_code || '',
    },
    assignedLocationId: row.location_id || 'all',
    preferredChannel: row.preferred_channel || row.preferred_contact_method || 'sms',
    status,
    registeredDate: (row.created_at || '').slice(0, 10),
    emergencyContact: {
      name: emergency.name || '',
      relationship: emergency.relationship || '',
      phone: emergency.phone || '',
    },
    medicalHistory: {
      conditions: splitList(history?.medical_conditions, ['None reported']),
      allergies: splitList(history?.allergies, ['NKDA']),
      medications: splitList(history?.current_medications, ['None']),
      smokingStatus: history?.smoking_status || history?.medical_alerts || 'Non-smoker',
      preMedicationRequired: Boolean(history?.pre_medication_required),
      physicianName: history?.physician_name || '',
      physicianPhone: history?.physician_phone || '',
    },
    dentalHistory: {
      primaryConcern: dental.primaryConcern || '',
      previousDentist: dental.previousDentist || '',
      lastCleaningDate: dental.lastCleaningDate,
      flossingFrequency: dental.flossingFrequency || '',
      brushingFrequency: dental.brushingFrequency || '',
      anxietyLevel: dental.anxietyLevel || 'None',
    },
    insurance: {
      provider: insurance.provider || 'Not provided',
      policyNumber: insurance.policyNumber || '',
      certificateNumber: insurance.certificateNumber || '',
      coveragePercentage: Number(insurance.coveragePercentage || 0),
      annualMaxCad: Number(insurance.annualMaxCad || 0),
      usedAmountCad: Number(insurance.usedAmountCad || 0),
      primaryCardholder: insurance.primaryCardholder || '',
    },
    consents: {
      treatmentConsent: Boolean(consents.treatmentConsent),
      electronicCommConsent: Boolean(consents.electronicCommConsent),
      insuranceAssignmentConsent: Boolean(consents.insuranceAssignmentConsent),
      lastUpdated: consents.lastUpdated || '',
    },
    outstandingBalanceCad: Number(row.outstanding_balance || 0),
    lastVisit: row.last_visit || undefined,
    nextVisit: row.next_visit || undefined,
  };
};

export const listClinicPatients = async (organisationId: string): Promise<Patient[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('patients')
    .select('*, patient_medical_history(medical_conditions, allergies, current_medications, medical_alerts, additional_notes)')
    .eq('organisation_id', organisationId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(toPatient);
};

export const createClinicPatient = async (
  organisationId: string,
  patient: Omit<Patient, 'id' | 'chartNumber' | 'registeredDate' | 'outstandingBalanceCad'>
): Promise<Patient> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const chartNumber = `CL-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const { data, error } = await supabase.rpc('create_patient_record', {
    p_patient: {
      organisation_id: organisationId,
      location_id: null,
      first_name: patient.firstName.trim(),
      last_name: patient.lastName.trim(),
      date_of_birth: patient.dateOfBirth || null,
      gender: patient.gender,
      email: patient.email || null,
      phone: patient.phone,
      address: patient.address.street,
      city: patient.address.city,
      province: patient.address.province,
      postal_code: patient.address.postalCode,
      preferred_contact_method: patient.preferredChannel === 'webchat' ? 'email' : patient.preferredChannel,
      preferred_channel: patient.preferredChannel,
      status: patient.status === 'Inactive' ? 'inactive' : patient.status === 'Archived' ? 'archived' : patient.status === 'Active' ? 'active' : 'new_patient',
      chart_number: chartNumber,
      emergency_contact: patient.emergencyContact,
      dental_history: patient.dentalHistory,
      insurance_details: patient.insurance,
      consents: patient.consents,
      outstanding_balance: 0,
    },
    p_medical_history: {
      medical_conditions: patient.medicalHistory.conditions.join(', '),
      allergies: patient.medicalHistory.allergies.join(', '),
      current_medications: patient.medicalHistory.medications.join(', '),
      medical_alerts: '',
      smoking_status: patient.medicalHistory.smokingStatus,
      pre_medication_required: patient.medicalHistory.preMedicationRequired,
      physician_name: patient.medicalHistory.physicianName,
      physician_phone: patient.medicalHistory.physicianPhone,
      additional_notes: '',
    },
  });
  if (error) throw error;
  return toPatient(data as DbPatient);
};


export const updateClinicPatientContact = async (
  organisationId: string,
  patientId: string,
  updates: Pick<Patient, 'phone' | 'email' | 'address'>
): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('patients')
    .update({
      phone: updates.phone || null,
      email: updates.email || null,
      address: updates.address.street || null,
      city: updates.address.city || null,
      province: updates.address.province || null,
      postal_code: updates.address.postalCode || null,
    })
    .eq('id', patientId)
    .eq('organisation_id', organisationId)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Patient was not found in this clinic or you do not have permission to update it.');
};
