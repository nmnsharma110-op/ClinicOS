import { Patient, ClinicalRecord, ToothRecord, ToothConditionType } from '../types';
import { getSupabaseClient } from './supabase';
import { fdiToUniversal, isValidFdiTooth } from './dentalNotation';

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
    .select('*, patient_medical_history(medical_conditions, allergies, current_medications, medical_alerts, additional_notes, smoking_status, pre_medication_required, physician_name, physician_phone)')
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
      location_id: patient.assignedLocationId || null,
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


export const updateClinicPatientRecord = async (
  organisationId: string,
  patientId: string,
  patient: Patient
): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: patientRow, error: patientError } = await supabase.from('patients').update({
    first_name: patient.firstName.trim(),
    last_name: patient.lastName.trim(),
    date_of_birth: patient.dateOfBirth || null,
    gender: patient.gender,
    phone: patient.phone || null,
    email: patient.email || null,
    address: patient.address.street || null,
    city: patient.address.city || null,
    province: patient.address.province || null,
    postal_code: patient.address.postalCode || null,
    location_id: patient.assignedLocationId && patient.assignedLocationId !== 'all' ? patient.assignedLocationId : null,
    preferred_channel: patient.preferredChannel,
    preferred_contact_method: patient.preferredChannel === 'webchat' ? 'email' : patient.preferredChannel,
    emergency_contact: patient.emergencyContact,
    dental_history: patient.dentalHistory,
    insurance_details: patient.insurance,
    consents: patient.consents,
  }).eq('organisation_id', organisationId).eq('id', patientId).select('id').maybeSingle();
  if (patientError) throw patientError;
  if (!patientRow) throw new Error('Patient was not found in this clinic or you do not have permission to update it.');

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error('Please sign in again before updating medical history.');
  const historyPayload = {
    organisation_id: organisationId,
    patient_id: patientId,
    medical_conditions: patient.medicalHistory.conditions.join(', '),
    allergies: patient.medicalHistory.allergies.join(', '),
    current_medications: patient.medicalHistory.medications.join(', '),
    medical_alerts: patient.medicalHistory.smokingStatus,
    smoking_status: patient.medicalHistory.smokingStatus,
    pre_medication_required: patient.medicalHistory.preMedicationRequired,
    physician_name: patient.medicalHistory.physicianName || null,
    physician_phone: patient.medicalHistory.physicianPhone || null,
    recorded_by: userData.user.id,
  };
  const { error: historyError } = await supabase.from('patient_medical_history')
    .upsert(historyPayload, { onConflict: 'patient_id' });
  if (historyError) throw historyError;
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


import type { Appointment, AppointmentStatus, ClinicLocation, StaffMember } from '../types';

type DbAppointment = Record<string, any>;

const fromDbAppointmentStatus = (status: string): AppointmentStatus => ({
  scheduled: 'Scheduled',
  confirmed: 'Confirmed',
  checked_in: 'Checked in',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
}[status] as AppointmentStatus) || 'Scheduled';

const toDbAppointmentStatus = (status: AppointmentStatus): string => ({
  'Scheduled': 'scheduled',
  'Confirmed': 'confirmed',
  'Checked in': 'checked_in',
  'In progress': 'in_progress',
  'Completed': 'completed',
  'Cancelled': 'cancelled',
  'No-show': 'no_show',
}[status]);

export const listClinicLocations = async (organisationId: string): Promise<ClinicLocation[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('locations')
    .select('id,name,address,city,province,phone,timezone,is_active')
    .eq('organisation_id', organisationId).eq('is_active', true).order('name');
  if (error) throw error;
  return (data || []).map((row: any) => ({
    id: row.id, name: row.name, shortName: row.name, city: row.city || '',
    province: row.province || '', address: row.address || '', phone: row.phone || '',
    email: '', timezone: row.timezone || 'America/Toronto', operatories: ['Op 1', 'Op 2', 'Op 3'],
    taxRate: 0, taxName: 'Tax',
  }));
};

export const listClinicStaff = async (organisationId: string): Promise<StaffMember[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: memberships, error } = await supabase.from('organisation_members')
    .select('user_id,role').eq('organisation_id', organisationId);
  if (error) throw error;
  const ids = (memberships || []).map((m: any) => m.user_id);
  if (!ids.length) return [];
  const { data: profiles, error: profileError } = await supabase.from('profiles')
    .select('id,full_name,email,phone').in('id', ids);
  if (profileError) throw profileError;
  const profileById = new Map((profiles || []).map((p: any) => [p.id, p]));
  return (memberships || []).filter((m: any) => ['owner','admin','dentist','staff'].includes(m.role))
    .map((m: any) => {
      const p: any = profileById.get(m.user_id) || {};
      const role = m.role === 'dentist' ? 'Dentist' : m.role === 'receptionist' ? 'Receptionist' : m.role === 'admin' || m.role === 'owner' ? 'Org Administrator' : 'Clinic Manager';
      return {
        id: m.user_id, name: p.full_name || p.email || 'Clinic team member', title: role,
        role, email: p.email || '', phone: p.phone || '', assignedLocationId: 'all',
        active: true, schedule: { days: [], hours: 'Not configured' },
        permissions: { canSignClinicalNotes: m.role === 'dentist', canPrescribe: m.role === 'dentist',
          canModifyBilling: ['owner','admin'].includes(m.role), canManageStaff: ['owner','admin'].includes(m.role),
          canAccessAIWorkforce: ['owner','admin'].includes(m.role) },
      } as StaffMember;
    });
};

export const listClinicAppointments = async (organisationId: string): Promise<Appointment[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('appointments').select('*')
    .eq('organisation_id', organisationId).order('start_at', { ascending: true });
  if (error) throw error;
  const rows = (data || []) as DbAppointment[];
  if (!rows.length) return [];
  const { data: clinicLocations, error: locationsError } = await supabase.from('locations')
    .select('id,timezone').eq('organisation_id', organisationId);
  if (locationsError) throw locationsError;
  const timezoneByLocation = new Map((clinicLocations || []).map((location: any) => [location.id, location.timezone || 'America/Toronto']));
  const patientIds = [...new Set(rows.map(r => r.patient_id))];
  const practitionerIds = [...new Set(rows.map(r => r.practitioner_id).filter(Boolean))];
  const [{ data: patients, error: patientError }, { data: profiles, error: profileError }] = await Promise.all([
    supabase.from('patients').select('id,first_name,last_name,phone').in('id', patientIds),
    practitionerIds.length ? supabase.from('profiles').select('id,full_name').in('id', practitionerIds) : Promise.resolve({ data: [], error: null } as any),
  ]);
  if (patientError) throw patientError;
  if (profileError) throw profileError;
  const patientMap = new Map((patients || []).map((p: any) => [p.id, p]));
  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
  return rows.map(row => {
    const patient: any = patientMap.get(row.patient_id) || {};
    const practitioner: any = profileMap.get(row.practitioner_id) || {};
    const start = new Date(row.start_at), end = new Date(row.end_at);
    const timeZone = timezoneByLocation.get(row.location_id) || 'America/Toronto';
    const clinicDateTime = (value: Date) => {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(value).filter(part => part.type !== 'literal');
      const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
      return { date: `${values.year}-${values.month}-${values.day}`, time: `${values.hour}:${values.minute}` };
    };
    const localStart = clinicDateTime(start), localEnd = clinicDateTime(end);
    const date = localStart.date;
    const startTime = localStart.time;
    const endTime = localEnd.time;
    return {
      id: row.id, patientId: row.patient_id,
      patientName: [patient.first_name, patient.last_name].filter(Boolean).join(' ') || 'Patient',
      patientPhone: patient.phone || '', practitionerId: row.practitioner_id || '',
      practitionerName: practitioner.full_name || 'Unassigned', locationId: row.location_id,
      operatory: row.operatory || 'Unassigned', serviceType: row.service_description || row.appointment_type || 'Appointment',
      procedureCode: row.procedure_code || '', date: date || start.toISOString().slice(0,10),
      startTime: startTime || start.toISOString().slice(11,16), endTime: endTime || end.toISOString().slice(11,16),
      durationMinutes: row.duration_minutes || Math.round((end.getTime()-start.getTime())/60000),
      status: fromDbAppointmentStatus(row.status), feeCad: Number(row.fee_cad || 0), notes: row.notes || '',
    };
  });
};

const clinicWallTimeToUtc = (date: string, time: string, timeZone: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match || !clock) throw new Error('Enter a valid appointment date and time.');
  const desired = {
    year: Number(match[1]), month: Number(match[2]), day: Number(match[3]),
    hour: Number(clock[1]), minute: Number(clock[2]),
  };
  if (desired.hour > 23 || desired.minute > 59) throw new Error('Enter a valid appointment time.');
  const targetUtc = Date.UTC(desired.year, desired.month - 1, desired.day, desired.hour, desired.minute);
  let candidate = targetUtc;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  for (let attempt = 0; attempt < 3; attempt++) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(candidate))
      .filter(part => part.type !== 'literal').map(part => [part.type, Number(part.value)])) as Record<string, number>;
    const represented = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    const difference = targetUtc - represented;
    if (difference === 0) return new Date(candidate);
    candidate += difference;
  }
  throw new Error('That local time does not exist in the clinic timezone because of a daylight-saving change. Choose another time.');
};

export const createClinicAppointment = async (organisationId: string, appointment: Omit<Appointment, 'id'>): Promise<Appointment> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error('Please sign in again before booking.');
  const { data: location, error: locationError } = await supabase.from('locations')
    .select('timezone').eq('id', appointment.locationId).eq('organisation_id', organisationId).single();
  if (locationError) throw locationError;
  const clinicTimeZone = location.timezone || 'America/Toronto';
  let startAt: Date, endAt: Date;
  try {
    startAt = clinicWallTimeToUtc(appointment.date, appointment.startTime, clinicTimeZone);
    endAt = clinicWallTimeToUtc(appointment.date, appointment.endTime, clinicTimeZone);
  } catch (error) {
    throw error instanceof Error ? error : new Error('Invalid clinic appointment time.');
  }
  if (endAt <= startAt) throw new Error('Appointment end time must be after its start time.');
  const payload = {
    organisation_id: organisationId, location_id: appointment.locationId,
    patient_id: appointment.patientId, practitioner_id: appointment.practitionerId || null,
    appointment_type: 'general', start_at: startAt.toISOString(), end_at: endAt.toISOString(),
    status: toDbAppointmentStatus(appointment.status), created_by: userData.user.id,
    operatory: appointment.operatory || 'Unassigned', service_description: appointment.serviceType,
    procedure_code: appointment.procedureCode || null, fee_cad: appointment.feeCad || 0,
    duration_minutes: appointment.durationMinutes, notes: appointment.notes || null,
  };
  const { data, error } = await supabase.from('appointments').insert(payload).select('id').single();
  if (error) {
    if (error.code === '23P01') throw new Error('This practitioner or operatory already has an overlapping appointment.');
    throw error;
  }
  return { ...appointment, id: data.id };
};

export const updateClinicAppointment = async (
  organisationId: string,
  appointment: Appointment
): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: location, error: locationError } = await supabase.from('locations')
    .select('timezone').eq('id', appointment.locationId).eq('organisation_id', organisationId).single();
  if (locationError) throw locationError;
  const timeZone = location.timezone || 'America/Toronto';
  const startAt = clinicWallTimeToUtc(appointment.date, appointment.startTime, timeZone);
  const endAt = clinicWallTimeToUtc(appointment.date, appointment.endTime, timeZone);
  if (endAt <= startAt) throw new Error('Appointment end time must be after its start time.');
  const { data, error } = await supabase.from('appointments').update({
    location_id: appointment.locationId,
    practitioner_id: appointment.practitionerId || null,
    start_at: startAt.toISOString(),
    end_at: endAt.toISOString(),
    operatory: appointment.operatory || 'Unassigned',
    service_description: appointment.serviceType,
    procedure_code: appointment.procedureCode || null,
    fee_cad: appointment.feeCad || 0,
    duration_minutes: appointment.durationMinutes,
    notes: appointment.notes || null,
  }).eq('organisation_id', organisationId).eq('id', appointment.id).select('id').maybeSingle();
  if (error) {
    if (error.code === '23P01') throw new Error('This practitioner or operatory already has an overlapping appointment.');
    throw error;
  }
  if (!data) throw new Error('Appointment not found in this clinic or permission denied.');
};

export const updateClinicAppointmentStatus = async (organisationId: string, appointmentId: string, status: AppointmentStatus): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('appointments').update({ status: toDbAppointmentStatus(status) })
    .eq('organisation_id', organisationId).eq('id', appointmentId).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Appointment not found in this clinic or permission denied.');
};


const conditionToFinding: Record<string, string> = {
  healthy: 'healthy', decay: 'cavity', restoration: 'filling', crown: 'crown',
  root_canal: 'root_canal', missing: 'missing', implant: 'implant', impacted: 'other',
};

export const listClinicClinicalRecords = async (organisationId: string): Promise<ClinicalRecord[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('clinical_notes').select('*')
    .eq('organisation_id', organisationId).order('created_at', { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const practitionerIds = [...new Set(rows.map((row: any) => row.practitioner_id || row.recorded_by).filter(Boolean))];
  const { data: profiles, error: profilesError } = practitionerIds.length
    ? await supabase.from('profiles').select('id,full_name,email').in('id', practitionerIds)
    : { data: [], error: null } as any;
  if (profilesError) throw profilesError;
  const names = new Map((profiles || []).map((profile: any) => [profile.id, profile.full_name || profile.email || 'Clinic clinician']));
  return rows.map((row: any) => ({
    id: row.id, patientId: row.patient_id, locationId: row.location_id || '',
    practitionerId: row.practitioner_id || row.recorded_by || '',
    practitionerName: row.practitioner_name || names.get(row.practitioner_id || row.recorded_by) || 'Clinic clinician',
    date: (row.created_at || '').slice(0, 10), appointmentId: row.appointment_id || undefined,
    chiefComplaint: row.chief_complaint || '',
    subjectiveNotes: row.subjective_notes || '',
    objectiveFindings: row.objective_findings || row.examination_notes || '',
    assessmentDiagnoses: row.assessment_diagnoses?.length ? row.assessment_diagnoses : (row.diagnosis_notes || '').split('\n').filter(Boolean),
    treatmentProvided: row.treatment_provided || row.treatment_notes || '',
    isSigned: Boolean(row.is_signed), signedBy: row.signer_name || '',
    signedAt: row.signed_at || undefined, digitalSignatureHash: row.signature_hash ? `SHA256:${row.signature_hash}` : undefined,
  }));
};

export const createClinicClinicalRecord = async (
  organisationId: string, record: Omit<ClinicalRecord, 'id' | 'isSigned'>
): Promise<ClinicalRecord> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('create_clinical_note', {
    p_organisation_id: organisationId, p_patient_id: record.patientId,
    p_location_id: record.locationId && record.locationId !== 'all' ? record.locationId : null, p_practitioner_name: record.practitionerName,
    p_chief_complaint: record.chiefComplaint, p_subjective_notes: record.subjectiveNotes,
    p_objective_findings: record.objectiveFindings, p_assessment_diagnoses: record.assessmentDiagnoses,
    p_treatment_provided: record.treatmentProvided, p_appointment_id: record.appointmentId || null,
  });
  if (error) throw error;
  const row = data as any;
  return { ...record, id: row.id, isSigned: Boolean(row.is_signed), date: (row.created_at || '').slice(0, 10) };
};

export const signClinicClinicalRecord = async (recordId: string): Promise<ClinicalRecord> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('sign_clinical_note', { p_note_id: recordId });
  if (error) throw error;
  const row = data as any;
  return {
    id: row.id, patientId: row.patient_id, locationId: row.location_id || '',
    practitionerId: row.practitioner_id || row.recorded_by || '', practitionerName: row.practitioner_name || '',
    date: (row.created_at || '').slice(0, 10), chiefComplaint: row.chief_complaint || '',
    subjectiveNotes: row.subjective_notes || '', objectiveFindings: row.objective_findings || '',
    assessmentDiagnoses: row.assessment_diagnoses || [], treatmentProvided: row.treatment_provided || '',
    isSigned: true, signedBy: row.signer_name || '', signedAt: row.signed_at,
    digitalSignatureHash: row.signature_hash ? `SHA256:${row.signature_hash}` : undefined,
  };
};

export const listClinicToothRecords = async (organisationId: string): Promise<Record<string, ToothRecord[]>> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('dental_chart_entries').select('*')
    .eq('organisation_id', organisationId).order('recorded_at', { ascending: true });
  if (error) throw error;
  const latest = new Map<string, any>();
  (data || []).forEach((row: any) => {
    const fdiTooth = Number(row.tooth_number);
    if (isValidFdiTooth(fdiTooth)) latest.set(`${row.patient_id}:${fdiTooth}`, row);
  });
  const result: Record<string, ToothRecord[]> = {};
  latest.forEach((row: any) => {
    let detail: any = {};
    try { detail = row.description ? JSON.parse(row.description) : {}; } catch { detail = { notes: row.description || '' }; }
    const tooth = Number(row.tooth_number);
    const condition = detail.condition || ({ cavity:'decay', filling:'restoration' } as Record<string,string>)[row.finding_type] || row.finding_type;
    const record: ToothRecord = {
      toothNumberFdi: tooth, toothNumberUniversal: fdiToUniversal(tooth),
      isPrimary: tooth >= 51, quadrant: Math.floor(tooth / 10) as any,
      condition: condition as ToothConditionType, surfaces: row.surfaces || [],
      material: detail.material || undefined, notes: detail.notes || undefined,
      lastUpdated: row.recorded_at,
    };
    (result[row.patient_id] ||= []).push(record);
  });
  return result;
};

export const saveClinicToothRecord = async (
  organisationId: string, patientId: string, record: ToothRecord
): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) throw new Error('Please sign in again before updating the dental chart.');

  // Persist a dated chart entry directly. The deployed schema does not expose
  // the legacy save_dental_chart_entry RPC, so calling it made every save fail.
  const { error } = await supabase.from('dental_chart_entries').insert({
    organisation_id: organisationId,
    patient_id: patientId,
    tooth_number: record.toothNumberFdi,
    surfaces: record.surfaces,
    finding_type: conditionToFinding[record.condition] || 'other',
    description: JSON.stringify({ condition: record.condition, material: record.material || '', notes: record.notes || '' }),
    recorded_by: userData.user.id,
  });
  if (error) throw error;
};
