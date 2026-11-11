/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Core Reactive Store & Context Provider
 */

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { listClinicTreatmentPlans, createClinicTreatmentPlan as persistTreatmentPlan, updateClinicTreatmentPlanStatus, addClinicTreatmentPlanItem, listClinicInvoices, createClinicInvoice as persistInvoice, recordClinicInvoicePayment } from '../lib/billingService';
import { listClinicConversations, sendClinicMessage, setClinicConversationTakeover, createClinicConversation } from '../lib/communicationsService';
import { ensureClinicAIWorkspace, listClinicAIWorkspace, setClinicAIAgentStatus, setClinicWorkflowStatus, recordClinicAITestRun } from '../lib/aiOperationsService';
import { createClinicPatient, listClinicPatients, updateClinicPatientRecord, listClinicLocations, listClinicStaff, listClinicAppointments, createClinicAppointment, updateClinicAppointment as persistClinicAppointment, updateClinicAppointmentStatus as persistClinicAppointmentStatus, listClinicClinicalRecords, createClinicClinicalRecord, signClinicClinicalRecord, listClinicToothRecords, saveClinicToothRecord } from '../lib/patientService';
import {
  ClinicLocation,
  StaffMember,
  Patient,
  Appointment,
  AppointmentStatus,
  ToothRecord,
  ToothConditionType,
  ToothSurface,
  ClinicalRecord,
  TreatmentPlan,
  TreatmentStatus,
  TreatmentProcedureItem,
  Invoice,
  PaymentTransaction,
  Conversation,
  MessageItem,
  AIAgent,
  WorkflowAutomation,
  AuditLogItem,
} from '../types';
import {
  SEED_LOCATIONS,
  SEED_STAFF,
  SEED_PATIENTS,
  SEED_APPOINTMENTS,
  INITIAL_TOOTH_RECORDS,
  SEED_CLINICAL_RECORDS,
  SEED_TREATMENT_PLANS,
  SEED_INVOICES,
  SEED_CONVERSATIONS,
  SEED_AGENTS,
  SEED_WORKFLOWS,
  SEED_AUDIT_LOGS,
} from '../data/seedData';

export type NavigationPage =
  | 'dashboard'
  | 'patients'
  | 'appointments'
  | 'clinical-records'
  | 'treatment-plans'
  | 'communications'
  | 'billing'
  | 'staff'
  | 'ai-workforce'
  | 'automation'
  | 'analytics'
  | 'settings'
  | 'agents'
  | 'assistant'
  | 'tasks'
  | 'integrations';

interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

interface ClinicContextType {
  // Navigation & Location
  activePage: NavigationPage;
  setActivePage: (page: NavigationPage) => void;
  selectedLocationId: string;
  setSelectedLocationId: (id: string) => void;
  locations: ClinicLocation[];
  currentLocation: ClinicLocation | null;

  // Active User Profile
  currentStaff: StaffMember;
  setCurrentStaffId: (id: string) => void;
  staffList: StaffMember[];

  // Patient Subsystem
  patients: Patient[];
  patientsLoading: boolean;
  filteredPatients: Patient[];
  selectedPatientId: string | null;
  setSelectedPatientId: (id: string | null) => void;
  activePatient: Patient | null;
  patientSearchQuery: string;
  setPatientSearchQuery: (query: string) => void;
  registerPatient: (patient: Omit<Patient, 'id' | 'chartNumber' | 'registeredDate' | 'outstandingBalanceCad'>) => Promise<Patient>;
  updatePatient: (patientId: string, updates: Partial<Patient>) => Promise<void>;
  patientProfileTab: string;
  setPatientProfileTab: (tab: string) => void;

  // Appointments Subsystem
  appointments: Appointment[];
  filteredAppointments: Appointment[];
  createAppointment: (appt: Omit<Appointment, 'id'>) => Promise<Appointment>;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => Promise<void>;
  updateAppointment: (id: string, updates: Partial<Appointment>) => Promise<void>;
  cancelAppointment: (id: string, reason?: string) => Promise<void>;

  // Odontogram & Clinical Records
  toothRecords: Record<string, ToothRecord[]>;
  toothSystem: 'fdi' | 'universal';
  setToothSystem: (system: 'fdi' | 'universal') => void;
  updateToothCondition: (
    patientId: string,
    toothFdi: number,
    condition: ToothConditionType,
    surfaces: ToothSurface[],
    material?: string,
    notes?: string
  ) => Promise<void>;
  toothRecordsLoading: boolean;
  clinicalRecords: ClinicalRecord[];
  clinicalRecordsLoading: boolean;
  addClinicalRecord: (record: Omit<ClinicalRecord, 'id' | 'isSigned'>) => Promise<ClinicalRecord>;
  signClinicalRecord: (recordId: string, doctorName: string) => Promise<void>;

  // Treatment Plans
  treatmentPlans: TreatmentPlan[];
  createTreatmentPlan: (plan: Omit<TreatmentPlan, 'id' | 'createdAt'>) => Promise<TreatmentPlan>;
  updateTreatmentStatus: (id: string, status: TreatmentStatus, patientApproved?: boolean) => Promise<void>;
  addProcedureToPlan: (planId: string, proc: Omit<TreatmentProcedureItem, 'id'>) => Promise<void>;

  // Invoices & Billing
  invoices: Invoice[];
  createInvoice: (invoice: Omit<Invoice, 'id' | 'invoiceNumber'>) => Promise<Invoice>;
  recordPayment: (invoiceId: string, payment: Omit<PaymentTransaction, 'id' | 'receiptNumber'>) => Promise<void>;

  // Communications
  conversations: Conversation[];
  createConversation: (patientId: string, channel: string) => Promise<string>;
  sendMessage: (conversationId: string, content: string, channel: string) => Promise<void>;
  toggleHumanTakeover: (conversationId: string) => Promise<void>;

  // AI Workforce Agents
  agents: AIAgent[];
  approveAgentAction: (agentId: string, approvalId: string) => Promise<void>;
  rejectAgentAction: (agentId: string, approvalId: string) => Promise<void>;
  toggleAgentStatus: (agentId: string) => Promise<void>;
  simulateAgentExecution: (agentId: string, promptAction?: string) => Promise<void>;

  // Automations
  workflows: WorkflowAutomation[];
  toggleWorkflowStatus: (id: string) => Promise<void>;
  simulateWorkflowRun: (id: string) => Promise<void>;

  // Audit Logs
  auditLogs: AuditLogItem[];
  addAuditLog: (action: string, category: AuditLogItem['category'], details: string) => void;

  // UI Modals & Notifications
  isHelpOpen: boolean;
  setIsHelpOpen: (open: boolean) => void;
  isNotificationsOpen: boolean;
  setIsNotificationsOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  showToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;

  // Quick Action Modals
  isBookApptOpen: boolean;
  setIsBookApptOpen: (open: boolean) => void;
  isNewPatientOpen: boolean;
  setIsNewPatientOpen: (open: boolean) => void;
}

const ClinicContext = createContext<ClinicContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'clinicos_storage_v1';

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const organisationId = typeof window !== 'undefined' ? localStorage.getItem('clinicos_active_org') : null;
  // Navigation & Location
  const [activePage, setActivePage] = useState<NavigationPage>('dashboard');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('all');
  const [locations, setLocations] = useState<ClinicLocation[]>(SEED_LOCATIONS);

  // Staff
  const [staffList, setStaffList] = useState<StaffMember[]>(SEED_STAFF);
  const [currentStaffId, setCurrentStaffId] = useState<string>('staff-1');

  // Patients
  const [patients, setPatients] = useState<Patient[]>(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('clinicos_active_org')) return [];
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_patients`);
    return saved ? JSON.parse(saved) : SEED_PATIENTS;
  });
  const [patientsLoading, setPatientsLoading] = useState(Boolean(organisationId));
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [patientSearchQuery, setPatientSearchQuery] = useState<string>('');
  const [patientProfileTab, setPatientProfileTab] = useState<string>('overview');

  // Appointments
  const [appointments, setAppointments] = useState<Appointment[]>(() => organisationId ? [] : (() => { const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_appts`); return saved ? JSON.parse(saved) : SEED_APPOINTMENTS; })());

  // Odontogram & Clinical Records
  const [toothRecords, setToothRecords] = useState<Record<string, ToothRecord[]>>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_teeth`);
    return saved ? JSON.parse(saved) : INITIAL_TOOTH_RECORDS;
  });
  const [toothSystem, setToothSystem] = useState<'fdi' | 'universal'>('fdi');
  const [toothRecordsLoading, setToothRecordsLoading] = useState(Boolean(organisationId));

  const [clinicalRecords, setClinicalRecords] = useState<ClinicalRecord[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_clinical`);
    return saved ? JSON.parse(saved) : SEED_CLINICAL_RECORDS;
  });
  const [clinicalRecordsLoading, setClinicalRecordsLoading] = useState(Boolean(organisationId));

  // Treatment Plans
  const [treatmentPlans, setTreatmentPlans] = useState<TreatmentPlan[]>(() => {
    if (organisationId) return [];
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_treatment`);
    return saved ? JSON.parse(saved) : SEED_TREATMENT_PLANS;
  });

  // Invoices
  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    if (organisationId) return [];
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_invoices`);
    return saved ? JSON.parse(saved) : SEED_INVOICES;
  });

  // Communications
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    if (organisationId) return [];
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_convs`);
    return saved ? JSON.parse(saved) : SEED_CONVERSATIONS;
  });

  // AI Workforce
  const [agents, setAgents] = useState<AIAgent[]>(() => {
    if (organisationId) return [];
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_agents`);
    return saved ? JSON.parse(saved) : SEED_AGENTS;
  });

  // Automations
  const [workflows, setWorkflows] = useState<WorkflowAutomation[]>(() => {
    if (organisationId) return [];
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_workflows`);
    return saved ? JSON.parse(saved) : SEED_WORKFLOWS;
  });

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_logs`);
    return saved ? JSON.parse(saved) : SEED_AUDIT_LOGS;
  });

  // Modals & Popovers
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isBookApptOpen, setIsBookApptOpen] = useState(false);
  const [isNewPatientOpen, setIsNewPatientOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Real clinic workspaces load from Supabase. Demo mode alone uses localStorage seed data.
  useEffect(() => {
    let active = true;
    if (!organisationId) return;
    Promise.all([
      listClinicLocations(organisationId),
      listClinicStaff(organisationId),
      listClinicAppointments(organisationId),
    ]).then(([clinicLocations, clinicStaff, clinicAppointments]) => {
      if (!active) return;
      setLocations(clinicLocations);
      setStaffList(clinicStaff);
      setAppointments(clinicAppointments);
      setSelectedLocationId(clinicLocations[0]?.id || 'all');
      setCurrentStaffId(clinicStaff[0]?.id || '');
    }).catch(error => {
      if (active) showToast('error', 'Scheduling data could not be loaded', error instanceof Error ? error.message : 'Check clinic permissions.');
    });
    return () => { active = false; };
  }, [organisationId]);

  useEffect(() => {
    let active = true;
    if (!organisationId) { setClinicalRecordsLoading(false); setToothRecordsLoading(false); return; }
    setClinicalRecords([]);
    setClinicalRecordsLoading(true);
    setToothRecords({});
    setToothRecordsLoading(true);
    Promise.all([listClinicClinicalRecords(organisationId), listClinicToothRecords(organisationId)])
      .then(([notes, teeth]) => {
        if (!active) return;
        setClinicalRecords(notes);
        setToothRecords(teeth);
      })
      .catch(error => {
        if (active) showToast('error', 'Clinical records could not be loaded', error instanceof Error ? error.message : 'Check clinical permissions and database migration.');
      })
      .finally(() => {
        if (active) { setClinicalRecordsLoading(false); setToothRecordsLoading(false); }
      });
    return () => { active = false; };
  }, [organisationId]);

  useEffect(() => {
    let active = true;
    if (!organisationId) return;
    setTreatmentPlans([]);
    setInvoices([]);
    Promise.all([listClinicTreatmentPlans(organisationId), listClinicInvoices(organisationId)])
      .then(([plans, invoiceRows]) => {
        if (!active) return;
        setTreatmentPlans(plans);
        setInvoices(invoiceRows);
      })
      .catch(error => {
        if (active) showToast('error', 'Billing and treatment data could not be loaded', error instanceof Error ? error.message : 'Check database migration and clinic permissions.');
      });
    return () => { active = false; };
  }, [organisationId]);

  useEffect(() => {
    let active = true;
    if (!organisationId) return;
    setAgents([]);
    setWorkflows([]);
    const loadAIWorkspace = async () => {
      try {
        await ensureClinicAIWorkspace(organisationId, SEED_AGENTS, SEED_WORKFLOWS);
        const workspace = await listClinicAIWorkspace(organisationId);
        if (!active) return;
        setAgents(workspace.agents);
        setWorkflows(workspace.workflows);
      } catch (error) {
        if (active) showToast('error', 'AI workspace could not be loaded', error instanceof Error ? error.message : 'Check clinic permissions and AI workspace migration.');
      }
    };
    void loadAIWorkspace();
    return () => { active = false; };
  }, [organisationId]);

  useEffect(() => {
    let active = true;
    if (!organisationId) return;
    setConversations([]);
    listClinicConversations(organisationId)
      .then(rows => { if (active) setConversations(rows); })
      .catch(error => {
        if (active) showToast('error', 'Communications inbox could not be loaded', error instanceof Error ? error.message : 'Check the communications migration and clinic permissions.');
      });
    return () => { active = false; };
  }, [organisationId]);

  useEffect(() => {
    let active = true;
    if (!organisationId) { setPatientsLoading(false); return; }
    setPatients([]);
    setPatientsLoading(true);
    listClinicPatients(organisationId)
      .then(rows => { if (active) setPatients(rows); })
      .catch(error => {
        if (active) {
          setPatients([]);
          showToast('error', 'Patient records could not be loaded', error instanceof Error ? error.message : 'Check clinic access and database migration.');
        }
      })
      .finally(() => { if (active) setPatientsLoading(false); });
    return () => { active = false; };
  }, [organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_patients`, JSON.stringify(patients));
  }, [patients, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_appts`, JSON.stringify(appointments));
  }, [appointments, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_teeth`, JSON.stringify(toothRecords));
  }, [toothRecords, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_clinical`, JSON.stringify(clinicalRecords));
  }, [clinicalRecords, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_treatment`, JSON.stringify(treatmentPlans));
  }, [treatmentPlans, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_invoices`, JSON.stringify(invoices));
  }, [invoices, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_convs`, JSON.stringify(conversations));
  }, [conversations, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_agents`, JSON.stringify(agents));
  }, [agents, organisationId]);

  useEffect(() => {
    if (!organisationId) localStorage.setItem(`${LOCAL_STORAGE_KEY}_workflows`, JSON.stringify(workflows));
  }, [workflows, organisationId]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_logs`, JSON.stringify(auditLogs));
  }, [auditLogs]);

  // Toast Helpers
  const showToast = (type: ToastMessage['type'], title: string, description?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, title, description }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const addAuditLog = (action: string, category: AuditLogItem['category'], details: string) => {
    const currentLoc = selectedLocationId === 'all' ? 'loc-toronto' : selectedLocationId;
    const newLog: AuditLogItem = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19) + ' EST',
      user: currentStaff?.name || 'Dr. Julian Tremblay, DDS',
      role: currentStaff?.role || 'Dentist',
      action,
      category,
      details,
      locationId: currentLoc,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Current Staff & Location
  const currentStaff = useMemo(
    () => staffList.find((s) => s.id === currentStaffId) || staffList[0],
    [staffList, currentStaffId]
  );

  const currentLocation = useMemo(
    () => locations.find((l) => l.id === selectedLocationId) || null,
    [locations, selectedLocationId]
  );

  // Active Patient
  const activePatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  // Filtered Patients by Location and Search Query
  const filteredPatients = useMemo(() => {
    return patients.filter((patient) => {
      const matchesLocation =
        selectedLocationId === 'all' || patient.assignedLocationId === selectedLocationId;
      const query = patientSearchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        patient.firstName.toLowerCase().includes(query) ||
        patient.lastName.toLowerCase().includes(query) ||
        patient.chartNumber.toLowerCase().includes(query) ||
        patient.phone.includes(query) ||
        patient.email.toLowerCase().includes(query);
      return matchesLocation && matchesQuery;
    });
  }, [patients, selectedLocationId, patientSearchQuery]);

  // Filtered Appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appt) => {
      return selectedLocationId === 'all' || appt.locationId === selectedLocationId;
    });
  }, [appointments, selectedLocationId]);

  // Actions
  const registerPatient = async (
    patientData: Omit<Patient, 'id' | 'chartNumber' | 'registeredDate' | 'outstandingBalanceCad'>
  ): Promise<Patient> => {
    if (organisationId) {
      const newPatient = await createClinicPatient(organisationId, patientData);
      setPatients(prev => [newPatient, ...prev]);
      addAuditLog('New Patient Registered', 'Patient CRM', `Registered ${newPatient.firstName} ${newPatient.lastName} (${newPatient.chartNumber})`);
      showToast('success', 'Patient Registered', `${newPatient.firstName} ${newPatient.lastName} added to clinic database.`);
      return newPatient;
    }
    const prefix = patientData.assignedLocationId === 'loc-vancouver' ? 'BC' : 'ON';
    const randNum = Math.floor(10000 + Math.random() * 90000);
    const newPatient: Patient = {
      ...patientData,
      id: `pat-${Date.now()}`,
      chartNumber: `${prefix}-${randNum}`,
      registeredDate: new Date().toISOString().split('T')[0],
      outstandingBalanceCad: 0,
    };
    setPatients((prev) => [newPatient, ...prev]);
    addAuditLog('New Patient Registered', 'Patient CRM', `Registered ${newPatient.firstName} ${newPatient.lastName} (${newPatient.chartNumber})`);
    showToast('success', 'Patient Registered', `${newPatient.firstName} ${newPatient.lastName} added to clinic database.`);
    return newPatient;
  };

  const updatePatient = async (patientId: string, updates: Partial<Patient>) => {
    if (organisationId) {
      const current = patients.find((patient) => patient.id === patientId);
      if (!current) throw new Error('Patient not found in the active clinic.');
      const merged = { ...current, ...updates };
      await updateClinicPatientRecord(organisationId, patientId, merged);
    }
    setPatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, ...updates } : p))
    );
    addAuditLog('Patient Record Updated', 'Patient CRM', `Modified record for patient ID ${patientId}`);
    showToast('success', 'Patient Updated', 'Patient information successfully saved.');
  };

  const createAppointment = async (apptData: Omit<Appointment, 'id'>): Promise<Appointment> => {
    const newAppt = organisationId
      ? await createClinicAppointment(organisationId, apptData)
      : { ...apptData, id: `apt-${Date.now()}` };
    setAppointments((prev) => [newAppt, ...prev]);
    if (apptData.patientId && !organisationId) void updatePatient(apptData.patientId, { nextVisit: apptData.date });
    addAuditLog('Appointment Scheduled', 'Patient CRM', `Booked ${newAppt.serviceType} for ${newAppt.patientName} on ${newAppt.date} at ${newAppt.startTime}`);
    showToast('success', 'Appointment Scheduled', `${newAppt.patientName} booked for ${newAppt.date} at ${newAppt.startTime}`);
    return newAppt;
  };

  const updateAppointmentStatus = async (id: string, status: AppointmentStatus) => {
    if (organisationId) await persistClinicAppointmentStatus(organisationId, id, status);
    setAppointments((prev) => prev.map((a) => {
      if (a.id !== id) return a;
      return { ...a, status, ...(status === 'Checked in' && !a.checkedInTime ? { checkedInTime: new Date().toTimeString().substring(0, 5) } : {}) };
    }));
    addAuditLog('Appointment Status Changed', 'Patient CRM', `Updated appointment ${id} to ${status}`);
    showToast('info', 'Status Updated', `Appointment marked as ${status}`);
  };

  const updateAppointment = async (id: string, updates: Partial<Appointment>) => {
    const existing = appointments.find((appointment) => appointment.id === id);
    if (!existing) throw new Error('Appointment could not be found.');
    const updated = { ...existing, ...updates };
    if (organisationId) await persistClinicAppointment(organisationId, updated);
    setAppointments((prev) => prev.map((appointment) => appointment.id === id ? updated : appointment));
    addAuditLog('Appointment Rescheduled/Modified', 'Patient CRM', `Updated appointment ${id}`);
    showToast('success', 'Appointment Updated', 'Changes saved successfully.');
  };

  const cancelAppointment = async (id: string, reason?: string) => {
    await updateAppointmentStatus(id, 'Cancelled');
    addAuditLog('Appointment Cancelled', 'Patient CRM', `Cancelled appointment ${id}. Reason: ${reason || 'Patient request'}`);
    showToast('warning', 'Appointment Cancelled', 'Slot freed in calendar.');
  };

  const updateToothCondition = async (
    patientId: string,
    toothFdi: number,
    condition: ToothConditionType,
    surfaces: ToothSurface[],
    material?: string,
    notes?: string
  ) => {
    const isPrimary = toothFdi >= 51 && toothFdi <= 85;
    const updatedRecord: ToothRecord = {
      toothNumberFdi: toothFdi,
      toothNumberUniversal: toothFdi.toString(),
      isPrimary,
      quadrant: Math.floor(toothFdi / 10) as any,
      condition, surfaces, material, notes, lastUpdated: new Date().toISOString(),
    };
    if (organisationId) await saveClinicToothRecord(organisationId, patientId, updatedRecord);
    setToothRecords(prev => {
      const patientTeeth = prev[patientId] ? [...prev[patientId]] : [];
      const index = patientTeeth.findIndex(tooth => tooth.toothNumberFdi === toothFdi);
      if (index >= 0) patientTeeth[index] = updatedRecord;
      else patientTeeth.push(updatedRecord);
      return { ...prev, [patientId]: patientTeeth };
    });
    addAuditLog('Odontogram Chart Updated', 'Clinical', `Updated tooth #${toothFdi} to ${condition} (${surfaces.join(', ') || 'whole tooth'})`);
    showToast('success', 'Dental Chart Updated', `Tooth #${toothFdi} marked as ${condition}`);
  };

  const addClinicalRecord = async (recordData: Omit<ClinicalRecord, 'id' | 'isSigned'>): Promise<ClinicalRecord> => {
    const newRecord = organisationId
      ? await createClinicClinicalRecord(organisationId, recordData)
      : { ...recordData, id: `cr-${Date.now()}`, isSigned: false };
    setClinicalRecords(prev => [newRecord, ...prev.filter(record => record.id !== newRecord.id)]);
    addAuditLog('Clinical Draft Created', 'Clinical', `Draft note added for patient ${newRecord.patientId}`);
    showToast('info', 'Clinical Note Drafted', 'Saved as draft. Requires authorised dentist sign-off.');
    return newRecord;
  };

  const signClinicalRecord = async (recordId: string, doctorName: string) => {
    if (organisationId) {
      const signed = await signClinicClinicalRecord(recordId);
      setClinicalRecords(prev => prev.map(record => record.id === recordId ? signed : record));
      addAuditLog('Clinical Record Signed', 'Clinical', `Record ${recordId} signed by ${signed.signedBy || doctorName}`);
      showToast('success', 'Record Digitally Signed', 'The signed clinical note is locked against edits.');
      return;
    }
    const timestamp = new Date().toISOString();
    const hash = `SHA256:${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`;
    setClinicalRecords(prev => prev.map(record => record.id === recordId
      ? { ...record, isSigned: true, signedBy: doctorName, signedAt: timestamp, digitalSignatureHash: hash }
      : record));
    addAuditLog('Clinical Record Signed', 'Clinical', `Record ${recordId} locked and signed by ${doctorName}`);
    showToast('success', 'Record Digitally Signed', 'Record signed in demo mode.');
  };

  const createTreatmentPlan = async (planData: Omit<TreatmentPlan, 'id' | 'createdAt'>): Promise<TreatmentPlan> => {
    const newPlan = organisationId
      ? await persistTreatmentPlan(organisationId, planData)
      : { ...planData, id: 'tp-' + Date.now(), createdAt: new Date().toISOString().split('T')[0] };
    setTreatmentPlans(prev => [newPlan, ...prev]);
    addAuditLog('Treatment Plan Created', 'Clinical', 'Created "' + newPlan.title + '" for patient ' + newPlan.patientId);
    showToast('success', 'Treatment Plan Created', newPlan.title + ' is now in ' + newPlan.status + ' status.');
    return newPlan;
  };

  const updateTreatmentStatus = async (id: string, status: TreatmentStatus, patientApproved?: boolean): Promise<void> => {
    if (organisationId) await updateClinicTreatmentPlanStatus(organisationId, id, status, patientApproved);
    setTreatmentPlans(prev => prev.map(tp => tp.id === id ? {
      ...tp, status,
      ...(patientApproved !== undefined ? { patientApproved, approvedDate: new Date().toISOString().split('T')[0] } : {}),
    } : tp));
    addAuditLog('Treatment Plan Status Changed', 'Clinical', 'Plan ' + id + ' updated to ' + status);
    showToast('success', 'Plan Status Updated', 'Treatment plan is now marked as ' + status);
  };

  const addProcedureToPlan = async (planId: string, proc: Omit<TreatmentProcedureItem, 'id'>): Promise<void> => {
    const newProc = organisationId
      ? await addClinicTreatmentPlanItem(organisationId, planId, proc)
      : { ...proc, id: 'proc-' + Date.now() };
    setTreatmentPlans(prev => prev.map(tp => {
      if (tp.id !== planId) return tp;
      const updatedProcs = [...tp.procedures, newProc];
      const totalFee = updatedProcs.reduce((acc, item) => acc + item.feeCad, 0);
      const insurance = updatedProcs.reduce((acc, item) => acc + item.estimatedInsuranceCad, 0);
      return { ...tp, procedures: updatedProcs, totalFeeCad: totalFee, insuranceEstimatedCad: insurance, patientEstimatedCad: totalFee - insurance };
    }));
    showToast('success', 'Procedure Added', proc.description + ' added to plan.');
  };

  const createInvoice = async (invData: Omit<Invoice, 'id' | 'invoiceNumber'>): Promise<Invoice> => {
    const locPrefix = invData.locationId === 'loc-vancouver' ? 'BC' : 'ON';
    const invoiceNumber = 'INV-' + locPrefix + '-' + new Date().getFullYear() + '-' + Date.now().toString().slice(-6);
    const newInv = organisationId
      ? await persistInvoice(organisationId, invData, invoiceNumber)
      : { ...invData, id: 'inv-' + Date.now(), invoiceNumber };
    setInvoices(prev => [newInv, ...prev]);
    addAuditLog('Invoice Generated', 'Billing', 'Generated ' + newInv.invoiceNumber + ' for $' + newInv.totalCad.toFixed(2) + ' CAD');
    showToast('success', 'Invoice Generated', newInv.invoiceNumber + ' created.');
    return newInv;
  };

  const recordPayment = async (invoiceId: string, paymentData: Omit<PaymentTransaction, 'id' | 'receiptNumber'>): Promise<void> => {
    const invoice = invoices.find(item => item.id === invoiceId);
    if (!invoice) throw new Error('Invoice not found.');
    const newPayment = organisationId
      ? await recordClinicInvoicePayment(organisationId, invoiceId, paymentData)
      : { ...paymentData, id: 'pay-' + Date.now(), receiptNumber: 'REC-' + Date.now().toString().slice(-6) };
    setInvoices(prev => prev.map(inv => {
      if (inv.id !== invoiceId) return inv;
      const paid = inv.amountPaidCad + paymentData.amountCad;
      const balance = Math.max(0, inv.totalCad - paid);
      return { ...inv, amountPaidCad: paid, balanceCad: balance, status: balance <= 0 ? 'Paid' : 'Partial', payments: [...inv.payments, newPayment] };
    }));
    addAuditLog('Payment Recorded', 'Billing', 'Recorded $' + paymentData.amountCad.toFixed(2) + ' CAD via ' + paymentData.method + ' (Receipt ' + newPayment.receiptNumber + ')');
    showToast('success', 'Payment Recorded', 'Receipt #' + newPayment.receiptNumber + ' generated.');
  };

  const createConversation = async (patientId: string, channel: string): Promise<string> => {
    if (!organisationId) throw new Error('Create conversations from a connected clinic workspace.');
    const conversationId = await createClinicConversation(organisationId, patientId, channel);
    const refreshed = await listClinicConversations(organisationId);
    setConversations(refreshed);
    return conversationId;
  };

  const sendMessage = async (conversationId: string, content: string, channel: string) => {
    const conversation = conversations.find(conv => conv.id === conversationId);
    if (!conversation || !content.trim()) return;
    if (organisationId) {
      await sendClinicMessage(organisationId, conversationId, content.trim(), channel, currentStaff?.name || 'Clinic team');
      const refreshed = await listClinicConversations(organisationId);
      setConversations(refreshed);
    } else {
      const newMessage: MessageItem = {
        id: `msg-${Date.now()}`, conversationId, patientId: conversation.patientId,
        sender: 'clinic', senderName: currentStaff?.name || 'Clinic team',
        timestamp: new Date().toISOString(), channel: channel as any,
        deliveryStatus: 'sent', content: content.trim(),
      };
      setConversations(prev => prev.map(conv => conv.id === conversationId ? {
        ...conv, lastMessage: content.trim(), lastMessageTime: 'Just now',
        messages: [...conv.messages, newMessage],
      } : conv));
    }
    addAuditLog('Message Logged', 'Patient CRM', `Saved an internal ${channel.toUpperCase()} channel message in conversation ${conversationId}. External delivery is not configured.`);
    showToast('success', 'Message Saved', 'Stored in the ClinicOS inbox. No external SMS, WhatsApp, or email was sent.');
  };

  const toggleHumanTakeover = async (conversationId: string) => {
    const conversation = conversations.find(conv => conv.id === conversationId);
    if (!conversation) return;
    const nextVal = !conversation.humanTakeoverActive;
    try {
      if (organisationId) {
        await setClinicConversationTakeover(organisationId, conversationId, nextVal);
      }
      setConversations(prev => prev.map(conv => conv.id === conversationId ? { ...conv, humanTakeoverActive: nextVal } : conv));
      showToast('success', nextVal ? 'Human Takeover Activated' : 'AI Routing Restored',
        nextVal ? 'Automated responses are marked as paused for this conversation.' : 'AI routing is marked as restored. No live AI agent is connected yet.');
    } catch (error) {
      showToast('error', 'Could not update conversation routing', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const approveAgentAction = async (agentId: string, approvalId: string) => {
    if (organisationId) {
      showToast('info', 'Approval queue unavailable', 'Live approval execution is not connected yet. No external action was performed.');
      return;
    }
    setAgents(prev => prev.map(agent => agent.id !== agentId ? agent : ({
      ...agent,
      pendingApprovals: agent.pendingApprovals.filter(item => item.id !== approvalId),
      recentActivity: [{ id: `act-${Date.now()}`, timestamp: 'Just now', action: 'Approval recorded in demo', status: 'success', details: 'Demo approval only. No external action was executed.' }, ...agent.recentActivity],
    })));
    showToast('success', 'Demo approval recorded', 'No external action was executed.');
  };

  const rejectAgentAction = async (agentId: string, approvalId: string) => {
    if (organisationId) {
      showToast('info', 'Approval queue unavailable', 'Live approval records are not connected yet.');
      return;
    }
    setAgents(prev => prev.map(agent => agent.id !== agentId ? agent : ({
      ...agent, pendingApprovals: agent.pendingApprovals.filter(item => item.id !== approvalId),
    })));
    showToast('warning', 'Demo action dismissed', 'No live action was affected.');
  };

  const toggleAgentStatus = async (agentId: string) => {
    const target = agents.find(agent => agent.id === agentId);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'paused' : 'active';
    try {
      if (organisationId) await setClinicAIAgentStatus(organisationId, target.code, nextStatus);
      setAgents(prev => prev.map(agent => agent.id === agentId ? { ...agent, status: nextStatus } : agent));
      showToast('info', `${target.name} ${nextStatus === 'active' ? 'Resumed' : 'Paused'}`, 'Agent setting saved.');
    } catch (error) {
      showToast('error', 'Agent status was not saved', error instanceof Error ? error.message : 'Check administrator permissions.');
    }
  };

  const simulateAgentExecution = async (agentId: string, promptAction?: string) => {
    const target = agents.find(agent => agent.id === agentId);
    if (!target) return;
    const actionText = promptAction || `Test: ${target.allowedTools[0] || 'Agent capability'}`;
    try {
      if (organisationId) await recordClinicAITestRun(organisationId, 'agent_test', target.code, actionText, { mode: 'simulation' });
      setAgents(prev => prev.map(agent => agent.id !== agentId ? agent : ({
        ...agent, lastActive: 'Just now',
        totalTasksExecuted: organisationId ? agent.totalTasksExecuted + 1 : agent.totalTasksExecuted + 1,
        recentActivity: [{ id: `act-${Date.now()}`, timestamp: 'Just now', action: actionText, status: 'success', details: 'Test run recorded. No AI model or external tools were executed.' }, ...agent.recentActivity],
      })));
      addAuditLog('AI Agent Test Run', 'AI Agent', `${target.name}: ${actionText}. Test only; no external action.`);
      showToast('success', 'Agent test recorded', 'This was a logged simulation, not a live AI execution.');
    } catch (error) {
      showToast('error', 'Agent test could not be recorded', error instanceof Error ? error.message : 'Check administrator permissions.');
    }
  };

  const toggleWorkflowStatus = async (id: string) => {
    const target = workflows.find(workflow => workflow.id === id);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'paused' : 'active';
    try {
      if (organisationId) await setClinicWorkflowStatus(organisationId, id, nextStatus);
      setWorkflows(prev => prev.map(workflow => workflow.id === id ? { ...workflow, status: nextStatus } : workflow));
      showToast('info', 'Workflow status updated', 'Configuration saved. Background triggers are not running yet.');
    } catch (error) {
      showToast('error', 'Workflow status was not saved', error instanceof Error ? error.message : 'Check administrator permissions.');
    }
  };

  const simulateWorkflowRun = async (id: string) => {
    const target = workflows.find(workflow => workflow.id === id);
    if (!target) return;
    try {
      if (organisationId) await recordClinicAITestRun(organisationId, 'workflow_test', id, target.title, { mode: 'simulation' });
      setWorkflows(prev => prev.map(workflow => workflow.id === id ? {
        ...workflow, executionCount: workflow.executionCount + 1, lastRun: 'Test run recorded',
      } : workflow));
      addAuditLog('Workflow Test Run', 'AI Agent', `${target.title}. Test only; no automation trigger executed.`);
      showToast('success', 'Workflow test recorded', 'No messages, payments, or external actions were triggered.');
    } catch (error) {
      showToast('error', 'Workflow test could not be recorded', error instanceof Error ? error.message : 'Check administrator permissions.');
    }
  };

  return (
    <ClinicContext.Provider
      value={{
        activePage,
        setActivePage,
        selectedLocationId,
        setSelectedLocationId,
        locations,
        currentLocation,
        currentStaff,
        setCurrentStaffId,
        staffList,
        patients,
        patientsLoading,
        filteredPatients,
        selectedPatientId,
        setSelectedPatientId,
        activePatient,
        patientSearchQuery,
        setPatientSearchQuery,
        registerPatient,
        updatePatient,
        patientProfileTab,
        setPatientProfileTab,
        appointments,
        filteredAppointments,
        createAppointment,
        updateAppointmentStatus,
        updateAppointment,
        cancelAppointment,
        toothRecords,
        toothRecordsLoading,
        toothSystem,
        setToothSystem,
        updateToothCondition,
        clinicalRecords,
        clinicalRecordsLoading,
        addClinicalRecord,
        signClinicalRecord,
        treatmentPlans,
        createTreatmentPlan,
        updateTreatmentStatus,
        addProcedureToPlan,
        invoices,
        createInvoice,
        recordPayment,
        conversations,
        createConversation,
        sendMessage,
        toggleHumanTakeover,
        agents,
        approveAgentAction,
        rejectAgentAction,
        toggleAgentStatus,
        simulateAgentExecution,
        workflows,
        toggleWorkflowStatus,
        simulateWorkflowRun,
        auditLogs,
        addAuditLog,
        isHelpOpen,
        setIsHelpOpen,
        isNotificationsOpen,
        setIsNotificationsOpen,
        toasts,
        showToast,
        dismissToast,
        isBookApptOpen,
        setIsBookApptOpen,
        isNewPatientOpen,
        setIsNewPatientOpen,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
};

export const useClinic = () => {
  const context = useContext(ClinicContext);
  if (!context) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return context;
};
