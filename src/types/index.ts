/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS TypeScript Domain Definitions
 */

export type ClinicLocationId = 'loc-toronto' | 'loc-vancouver' | 'all';

export interface ClinicLocation {
  id: string;
  name: string;
  shortName: string;
  city: string;
  province: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  operatories: string[];
  taxRate: number; // e.g., 0.13 for ON HST, 0.05 for BC GST
  taxName: string; // 'HST' or 'GST'
}

export type StaffRole =
  | 'Org Administrator'
  | 'Clinic Manager'
  | 'Dentist'
  | 'Hygienist'
  | 'Receptionist'
  | 'Billing Administrator';

export interface StaffMember {
  id: string;
  name: string;
  title: string;
  role: StaffRole;
  licenseNumber?: string;
  email: string;
  phone: string;
  assignedLocationId: string;
  avatarUrl?: string;
  active: boolean;
  schedule: {
    days: string[];
    hours: string;
  };
  permissions: {
    canSignClinicalNotes: boolean;
    canPrescribe: boolean;
    canModifyBilling: boolean;
    canManageStaff: boolean;
    canAccessAIWorkforce: boolean;
  };
}

export type CommunicationChannel = 'sms' | 'whatsapp' | 'email' | 'webchat';

export interface Patient {
  id: string;
  chartNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: 'Female' | 'Male' | 'Other' | 'Prefer not to say';
  phone: string;
  email: string;
  address: {
    street: string;
    city: string;
    province: string;
    postalCode: string;
  };
  assignedLocationId: string;
  preferredChannel: CommunicationChannel;
  status: 'Active' | 'Inactive' | 'Archived' | 'New Patient';
  registeredDate: string;
  lastVisit?: string;
  nextVisit?: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
  };
  medicalHistory: {
    conditions: string[];
    allergies: string[];
    medications: string[];
    smokingStatus: 'Not provided' | 'Non-smoker' | 'Former smoker' | 'Smoker';
    preMedicationRequired: boolean;
    physicianName: string;
    physicianPhone: string;
  };
  dentalHistory: {
    primaryConcern: string;
    previousDentist: string;
    lastCleaningDate?: string;
    flossingFrequency: string;
    brushingFrequency: string;
    anxietyLevel: 'None' | 'Mild' | 'Moderate' | 'Severe';
  };
  insurance: {
    provider: string; // e.g. Sun Life, Manulife, Canada Life
    policyNumber: string;
    certificateNumber: string;
    coveragePercentage: number;
    annualMaxCad: number;
    usedAmountCad: number;
    primaryCardholder: string;
  };
  consents: {
    treatmentConsent: boolean;
    electronicCommConsent: boolean;
    insuranceAssignmentConsent: boolean;
    lastUpdated: string;
  };
  outstandingBalanceCad: number;
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'Checked in'
  | 'In progress'
  | 'Completed'
  | 'Cancelled'
  | 'No-show';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  practitionerId: string;
  practitionerName: string;
  locationId: string;
  operatory: string;
  serviceType: string;
  procedureCode: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMinutes: number;
  status: AppointmentStatus;
  feeCad: number;
  notes?: string;
  checkedInTime?: string;
}

export type ToothConditionType =
  | 'healthy'
  | 'decay'
  | 'restoration'
  | 'crown'
  | 'root_canal'
  | 'missing'
  | 'implant'
  | 'impacted';

export type ToothSurface = 'mesial' | 'distal' | 'occlusal' | 'buccal' | 'lingual';

export interface ToothRecord {
  toothNumberFdi: number; // 11-48 adult, 51-85 primary
  toothNumberUniversal: string; // 1-32 adult, A-T primary
  isPrimary: boolean;
  quadrant: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  condition: ToothConditionType;
  surfaces: ToothSurface[];
  material?: string; // Composite, Amalgam, Ceramic, Gold, Titanium
  pocketDepthMm?: {
    mesial: number;
    mid: number;
    distal: number;
  };
  mobility?: 0 | 1 | 2 | 3;
  notes?: string;
  lastUpdated?: string;
}

export interface ClinicalRecord {
  id: string;
  patientId: string;
  locationId: string;
  practitionerId: string;
  practitionerName: string;
  date: string;
  appointmentId?: string;
  chiefComplaint: string;
  subjectiveNotes: string;
  objectiveFindings: string;
  assessmentDiagnoses: string[];
  treatmentProvided: string;
  prescriptions?: string[];
  isSigned: boolean;
  signedBy?: string;
  signedAt?: string;
  digitalSignatureHash?: string;
  imagingAttachments?: {
    id: string;
    title: string;
    type: 'Bitewing X-Ray' | 'Panoramic' | 'Intraoral Photo' | 'CBCT 3D Scan';
    date: string;
    url?: string;
  }[];
}

export type TreatmentStatus =
  | 'Draft'
  | 'Presented'
  | 'Awaiting approval'
  | 'Approved'
  | 'In progress'
  | 'Completed'
  | 'Declined';

export interface TreatmentProcedureItem {
  id: string;
  tooth?: string;
  surfaces?: string;
  code: string; // Canadian CDA code e.g., 23111
  description: string;
  feeCad: number;
  estimatedInsuranceCad: number;
  patientCad: number;
  phase: number;
  status: 'Pending' | 'Completed' | 'Declined';
  assignedPractitionerId: string;
}

export interface TreatmentPlan {
  id: string;
  patientId: string;
  title: string;
  createdAt: string;
  practitionerId: string;
  status: TreatmentStatus;
  priority: 'Routine' | 'Elective' | 'Urgent';
  procedures: TreatmentProcedureItem[];
  totalFeeCad: number;
  insuranceEstimatedCad: number;
  patientEstimatedCad: number;
  presentedDate?: string;
  approvedDate?: string;
  patientApproved: boolean;
  notes?: string;
}

export type InvoiceStatus = 'Paid' | 'Pending' | 'Partial' | 'Overdue';

export interface InvoiceItem {
  id: string;
  procedureCode: string;
  description: string;
  tooth?: string;
  quantity: number;
  unitPriceCad: number;
  taxCad: number;
  totalCad: number;
}

export interface PaymentTransaction {
  id: string;
  date: string;
  amountCad: number;
  method: 'Credit Card' | 'Interac Debit' | 'Insurance Direct' | 'Cash' | 'Cheque';
  receiptNumber: string;
  recordedBy: string;
  referenceNotes?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  patientId: string;
  patientName: string;
  locationId: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItem[];
  subtotalCad: number;
  taxCad: number;
  totalCad: number;
  amountPaidCad: number;
  balanceCad: number;
  payments: PaymentTransaction[];
  insuranceClaimSubmitted: boolean;
  insuranceClaimStatus?: 'Accepted' | 'Pending EOB' | 'Rejected';
}

export interface MessageItem {
  id: string;
  conversationId: string;
  patientId: string;
  sender: 'patient' | 'clinic' | 'ai_agent';
  senderName: string;
  timestamp: string;
  content: string;
  channel: CommunicationChannel;
  deliveryStatus: 'sent' | 'delivered' | 'read';
}

export interface Conversation {
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  channel: CommunicationChannel;
  unreadCount: number;
  lastMessage: string;
  lastMessageTime: string;
  assignedStaffId?: string;
  humanTakeoverActive: boolean;
  status: 'Open' | 'Resolved' | 'Snoozed';
  messages: MessageItem[];
}

export interface AIAgent {
  id: string;
  code: string;
  name: string;
  role: string;
  description: string;
  status: 'active' | 'idle' | 'paused';
  autonomyLevel: 'Autonomous' | 'Human in the Loop' | 'Monitoring Only';
  allowedTools: string[];
  requiresApprovalFor: string[];
  totalTasksExecuted: number;
  lastActive: string;
  pendingApprovals: {
    id: string;
    timestamp: string;
    summary: string;
    actionType: string;
    details: string;
    patientName?: string;
  }[];
  recentActivity: {
    id: string;
    timestamp: string;
    action: string;
    status: 'success' | 'pending_approval' | 'system_alert';
    details: string;
  }[];
}

export interface WorkflowAutomation {
  id: string;
  title: string;
  trigger: string;
  conditions: string;
  action: string;
  delayText: string;
  requiresApproval: boolean;
  status: 'active' | 'paused';
  executionCount: number;
  lastRun: string;
}

export interface AuditLogItem {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  category: 'Clinical' | 'Billing' | 'Security' | 'AI Agent' | 'Patient CRM';
  details: string;
  locationId: string;
}
