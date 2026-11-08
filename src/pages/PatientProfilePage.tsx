/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Comprehensive 11-Tab Canadian Patient Profile
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  Heart,
  Stethoscope,
  FileHeart,
  Layers,
  FileSpreadsheet,
  Calendar,
  Receipt,
  MessageSquare,
  FileText,
  Phone,
  Mail,
  MapPin,
  Shield,
  Edit,
  Save,
  CheckCircle2,
  Clock,
  Printer,
  Plus,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { Odontogram } from '../components/clinical/Odontogram';

export const PatientProfilePage: React.FC = () => {
  const {
    activePatient,
    setSelectedPatientId,
    patientProfileTab,
    setPatientProfileTab,
    updatePatient,
    locations,
    appointments,
    clinicalRecords,
    treatmentPlans,
    invoices,
    conversations,
    signClinicalRecord,
    currentStaff,
    setIsBookApptOpen,
    showToast,
  } = useClinic();

  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editPhone, setEditPhone] = useState(activePatient?.phone || '');
  const [editEmail, setEditEmail] = useState(activePatient?.email || '');
  const [editStreet, setEditStreet] = useState(activePatient?.address.street || '');
  const [editCity, setEditCity] = useState(activePatient?.address.city || '');
  const [editPostal, setEditPostal] = useState(activePatient?.address.postalCode || '');

  if (!activePatient) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-slate-500 text-sm">No patient selected.</p>
        <button
          onClick={() => setSelectedPatientId(null)}
          className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold"
        >
          Return to Patient Directory
        </button>
      </div>
    );
  }

  const patientAppts = appointments.filter((a) => a.patientId === activePatient.id);
  const patientRecords = clinicalRecords.filter((cr) => cr.patientId === activePatient.id);
  const patientPlans = treatmentPlans.filter((tp) => tp.patientId === activePatient.id);
  const patientInvoices = invoices.filter((inv) => inv.patientId === activePatient.id);
  const patientConvs = conversations.filter((c) => c.patientId === activePatient.id);
  const assignedLoc = locations.find((l) => l.id === activePatient.assignedLocationId);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'personal', label: 'Personal Info', icon: User },
    { id: 'medical', label: 'Medical History', icon: Heart },
    { id: 'dental-history', label: 'Dental History', icon: Stethoscope },
    { id: 'clinical-records', label: 'Clinical Records', icon: FileHeart },
    { id: 'dental-chart', label: 'Dental Chart', icon: Layers },
    { id: 'treatment-plans', label: 'Treatment Plans', icon: FileSpreadsheet },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'billing', label: 'Billing & Ledger', icon: Receipt },
    { id: 'communications', label: 'Communications', icon: MessageSquare },
    { id: 'documents', label: 'Documents & Consents', icon: FileText },
  ];

  const handleSaveContact = async () => {
    try {
      await updatePatient(activePatient.id, {
      phone: editPhone,
      email: editEmail,
      address: {
        ...activePatient.address,
        street: editStreet,
        city: editCity,
        postalCode: editPostal,
      },
      });
      setIsEditingContact(false);
    } catch (error) {
      showToast('error', 'Changes could not be saved', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Back Button & Patient Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <button
            onClick={() => setSelectedPatientId(null)}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Patient Directory</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsBookApptOpen(true)}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center gap-1"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book Appointment</span>
            </button>
          </div>
        </div>

        {/* Patient Identity Banner */}
        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-sm">
              {activePatient.firstName.charAt(0)}
              {activePatient.lastName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">
                  {activePatient.firstName} {activePatient.lastName}
                </h2>
                <span className="font-mono text-xs text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md font-semibold">
                  {activePatient.chartNumber}
                </span>
                <span className="text-xs px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-semibold">
                  {activePatient.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-slate-500 mt-1">
                <span>DOB: {activePatient.dateOfBirth} ({activePatient.gender})</span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3" /> {activePatient.phone}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Mail className="w-3 h-3" /> {activePatient.email}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {assignedLoc?.shortName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-6 text-xs">
            <div>
              <div className="text-[11px] text-slate-400">Insurance Carrier</div>
              <div className="font-semibold text-slate-800">{activePatient.insurance.provider}</div>
              <div className="text-[10px] text-slate-500">
                Co-pay: {activePatient.insurance.coveragePercentage}% · Max: ${activePatient.insurance.annualMaxCad}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Balance Due</div>
              <div className="font-mono text-base font-bold text-slate-900">
                ${activePatient.outstandingBalanceCad.toFixed(2)} CAD
              </div>
            </div>
          </div>
        </div>

        {/* 11 Persistent Profile Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto mt-5 pt-3 border-t border-slate-100">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = patientProfileTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setPatientProfileTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Overview */}
      {patientProfileTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Medical Alerts Banner */}
            {activePatient.medicalHistory.allergies.length > 0 &&
              !activePatient.medicalHistory.allergies.includes('NKDA') && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-3">
                  <Heart className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Medical Alert: Critical Patient Allergies</span>
                    <p className="mt-0.5 text-red-700">
                      {activePatient.medicalHistory.allergies.join(', ')}
                    </p>
                  </div>
                </div>
              )}

            {/* Quick Odontogram Preview */}
            <Odontogram patientId={activePatient.id} />

            {/* Recent Clinical Visits */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Recent Clinical Notes</h3>
              <div className="space-y-3 text-xs">
                {patientRecords.length === 0 ? (
                  <p className="text-slate-500 py-3">No recorded clinical encounters yet.</p>
                ) : (
                  patientRecords.map((cr) => (
                    <div key={cr.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                      <div className="flex items-center justify-between font-semibold text-slate-900 mb-1">
                        <span>{cr.date} · {cr.chiefComplaint}</span>
                        {cr.isSigned ? (
                          <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded font-mono">
                            Signed
                          </span>
                        ) : (
                          <span className="text-[10px] text-amber-700 bg-amber-100 px-2 py-0.5 rounded font-mono">
                            Draft
                          </span>
                        )}
                      </div>
                      <p className="text-slate-600 leading-relaxed text-[11px]">{cr.objectiveFindings}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Key Details & Upcoming Appts */}
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-xs space-y-3">
              <h3 className="font-bold text-slate-900 pb-2 border-b border-slate-100">
                Key Patient Metrics
              </h3>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Registered Date</span>
                <span className="font-semibold text-slate-800">{activePatient.registeredDate}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Last Cleaning</span>
                <span className="font-semibold text-slate-800">
                  {activePatient.dentalHistory.lastCleaningDate || 'Not recorded'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Brushing & Flossing</span>
                <span className="font-semibold text-slate-800">
                  {activePatient.dentalHistory.brushingFrequency} · {activePatient.dentalHistory.flossingFrequency}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-500">Emergency Contact</span>
                <span className="font-semibold text-slate-800">
                  {activePatient.emergencyContact.name} ({activePatient.emergencyContact.relationship})
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Physician</span>
                <span className="font-semibold text-slate-800">
                  {activePatient.medicalHistory.physicianName}
                </span>
              </div>
            </div>

            {/* Upcoming Appointments */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs text-xs space-y-3">
              <h3 className="font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span>Appointments</span>
                <span className="text-slate-400 font-normal">{patientAppts.length} total</span>
              </h3>
              <div className="space-y-2">
                {patientAppts.map((a) => (
                  <div key={a.id} className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/50">
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{a.date} at {a.startTime}</span>
                      <span className="text-[10px] text-blue-600">{a.status}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{a.serviceType}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Personal Information */}
      {patientProfileTab === 'personal' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Personal & Demographic Information</h3>
              <p className="text-slate-500 text-xs">Primary contact details and Canadian residential address.</p>
            </div>
            {!isEditingContact ? (
              <button
                onClick={() => setIsEditingContact(true)}
                className="flex items-center gap-1 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit Contact</span>
              </button>
            ) : (
              <button
                onClick={handleSaveContact}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-slate-400 block mb-1">Full Legal Name</span>
              <span className="font-semibold text-slate-900">{activePatient.firstName} {activePatient.lastName}</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">Chart Number</span>
              <span className="font-mono font-semibold text-slate-900">{activePatient.chartNumber}</span>
            </div>
            <div>
              <span className="text-slate-400 block mb-1">Date of Birth & Gender</span>
              <span className="font-semibold text-slate-900">{activePatient.dateOfBirth} ({activePatient.gender})</span>
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Phone Number</span>
              {isEditingContact ? (
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-slate-900"
                />
              ) : (
                <span className="font-semibold text-slate-900">{activePatient.phone}</span>
              )}
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Email Address</span>
              {isEditingContact ? (
                <input
                  type="text"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-slate-900"
                />
              ) : (
                <span className="font-semibold text-slate-900">{activePatient.email}</span>
              )}
            </div>

            <div>
              <span className="text-slate-400 block mb-1">Preferred Communication</span>
              <span className="font-semibold text-slate-900 uppercase">{activePatient.preferredChannel}</span>
            </div>

            <div className="sm:col-span-2">
              <span className="text-slate-400 block mb-1">Street Address</span>
              {isEditingContact ? (
                <input
                  type="text"
                  value={editStreet}
                  onChange={(e) => setEditStreet(e.target.value)}
                  className="w-full border border-slate-200 rounded px-2 py-1 text-slate-900"
                />
              ) : (
                <span className="font-semibold text-slate-900">{activePatient.address.street}</span>
              )}
            </div>

            <div>
              <span className="text-slate-400 block mb-1">City, Province & Postal Code</span>
              {isEditingContact ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-1/2 border border-slate-200 rounded px-2 py-1 text-slate-900"
                  />
                  <input
                    type="text"
                    value={editPostal}
                    onChange={(e) => setEditPostal(e.target.value)}
                    className="w-1/2 border border-slate-200 rounded px-2 py-1 text-slate-900"
                  />
                </div>
              ) : (
                <span className="font-semibold text-slate-900">
                  {activePatient.address.city}, {activePatient.address.province} {activePatient.address.postalCode}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Medical History */}
      {patientProfileTab === 'medical' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Medical History & Safety Profile</h3>
            <p className="text-slate-500 text-xs">Required Canadian dental clinical intake alerts.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-900">Reported Systemic Conditions</h4>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {activePatient.medicalHistory.conditions.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-red-50/70 border border-red-200 space-y-3">
              <h4 className="font-bold text-red-950">Drug Allergies & Sensitivities</h4>
              <ul className="list-disc list-inside space-y-1 text-red-800">
                {activePatient.medicalHistory.allergies.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-900">Current Medications</h4>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                {activePatient.medicalHistory.medications.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h4 className="font-bold text-slate-900">Primary Physician</h4>
              <p className="text-slate-700 font-medium">{activePatient.medicalHistory.physicianName}</p>
              <p className="text-slate-500">{activePatient.medicalHistory.physicianPhone}</p>
              <div className="pt-2 text-[11px] text-slate-600">
                Pre-medication required:{' '}
                <span className="font-semibold text-slate-900">
                  {activePatient.medicalHistory.preMedicationRequired ? 'YES (Prophylactic Antibiotics)' : 'No'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Dental History */}
      {patientProfileTab === 'dental-history' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Dental Background & Hygiene Habit History</h3>
            <p className="text-slate-500 text-xs">Patient-reported concerns and preventive oral habits.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px]">Chief Dental Concern</span>
              <p className="text-slate-800 font-medium leading-relaxed">
                {activePatient.dentalHistory.primaryConcern}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px]">Previous Dental Clinic</span>
              <p className="text-slate-800 font-medium leading-relaxed">
                {activePatient.dentalHistory.previousDentist}
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px]">Oral Hygiene Frequency</span>
              <p className="text-slate-800">
                Brushing: <strong>{activePatient.dentalHistory.brushingFrequency}</strong>
              </p>
              <p className="text-slate-800">
                Flossing: <strong>{activePatient.dentalHistory.flossingFrequency}</strong>
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <span className="text-slate-400 font-semibold uppercase text-[10px]">Dental Anxiety Level</span>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded font-semibold text-xs">
                  {activePatient.dentalHistory.anxietyLevel}
                </span>
                <span className="text-slate-500">
                  {activePatient.dentalHistory.anxietyLevel === 'None'
                    ? 'Comfortable with routine care'
                    : 'Gentle pacing recommended'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Clinical Records */}
      {patientProfileTab === 'clinical-records' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Clinical Examination Records</h3>
              <p className="text-slate-500 text-xs">
                Encounters authored by qualified Canadian dentists. Signed notes are immutable.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {patientRecords.map((cr) => (
              <div key={cr.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div>
                    <span className="font-bold text-slate-900 text-xs">{cr.date} · Encounter Record</span>
                    <span className="text-slate-400 ml-2">Attending: {cr.practitionerName}</span>
                  </div>
                  <div>
                    {cr.isSigned ? (
                      <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded font-semibold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Digitally Signed</span>
                      </div>
                    ) : (
                      <button
                        onClick={() => signClinicalRecord(cr.id, currentStaff.name)}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold text-[11px]"
                      >
                        Sign & Lock Note
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10.5px]">CHIEF COMPLAINT</span>
                    <p className="text-slate-800 font-medium">{cr.chiefComplaint}</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10.5px]">DIAGNOSES</span>
                    <ul className="list-disc list-inside text-slate-700">
                      {cr.assessmentDiagnoses.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block text-[10.5px]">SUBJECTIVE & OBJECTIVE NOTES</span>
                  <p className="text-slate-700 leading-relaxed mt-0.5">{cr.subjectiveNotes}</p>
                  <p className="text-slate-700 leading-relaxed mt-1">{cr.objectiveFindings}</p>
                </div>

                {cr.isSigned && (
                  <div className="pt-2 border-t border-slate-200 text-[10.5px] font-mono text-slate-400 flex items-center justify-between">
                    <span>Signed by: {cr.signedBy} at {cr.signedAt}</span>
                    <span>Hash: {cr.digitalSignatureHash?.substring(0, 24)}...</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: Dental Chart (Odontogram) */}
      {patientProfileTab === 'dental-chart' && (
        <div className="space-y-4">
          <Odontogram patientId={activePatient.id} />
        </div>
      )}

      {/* Tab 7: Treatment Plans */}
      {patientProfileTab === 'treatment-plans' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Treatment Plans & Procedure Estimates</h3>
              <p className="text-slate-500 text-xs">Multi-phase restorative plans with patient acceptance tracking.</p>
            </div>
          </div>

          <div className="space-y-4">
            {patientPlans.map((plan) => (
              <div key={plan.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <div>
                    <span className="font-bold text-slate-900 text-sm">{plan.title}</span>
                    <span className="text-slate-400 ml-2">Created: {plan.createdAt}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-blue-100 text-blue-800 font-semibold">
                    {plan.status}
                  </span>
                </div>

                {/* Procedure Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 text-[11px]">
                        <th className="py-2">Tooth</th>
                        <th className="py-2">CDA Code</th>
                        <th className="py-2">Procedure Description</th>
                        <th className="py-2 text-right">Fee (CAD)</th>
                        <th className="py-2 text-right">Est. Insurance</th>
                        <th className="py-2 text-right">Patient Portion</th>
                        <th className="py-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {plan.procedures.map((proc) => (
                        <tr key={proc.id}>
                          <td className="py-2 font-mono font-semibold">{proc.tooth || 'Arch'}</td>
                          <td className="py-2 font-mono text-slate-600">{proc.code}</td>
                          <td className="py-2 text-slate-800">{proc.description}</td>
                          <td className="py-2 text-right font-mono">${proc.feeCad.toFixed(2)}</td>
                          <td className="py-2 text-right font-mono text-emerald-600">${proc.estimatedInsuranceCad.toFixed(2)}</td>
                          <td className="py-2 text-right font-mono font-semibold text-slate-900">${proc.patientCad.toFixed(2)}</td>
                          <td className="py-2 text-center">
                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-200 text-slate-700">
                              {proc.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-xs">
                  <span>Total Estimated Case: ${plan.totalFeeCad.toFixed(2)} CAD</span>
                  <span className="text-blue-700">Estimated Patient Co-pay: ${plan.patientEstimatedCad.toFixed(2)} CAD</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 8: Appointments */}
      {patientProfileTab === 'appointments' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Appointment History & Upcoming Visits</h3>
              <p className="text-slate-500 text-xs">Full history of clinical chair bookings.</p>
            </div>
            <button
              onClick={() => setIsBookApptOpen(true)}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Book New Visit
            </button>
          </div>

          <div className="space-y-2">
            {patientAppts.map((a) => (
              <div key={a.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">
                    {a.date} at {a.startTime} · {a.serviceType}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {a.practitionerName} · {a.operatory}
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-mono font-semibold text-slate-800">${a.feeCad.toFixed(2)} CAD</span>
                  <div className="text-[10px] text-blue-600 font-semibold">{a.status}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 9: Billing & Invoices */}
      {patientProfileTab === 'billing' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Patient Billing & CDAnet Claims Ledger</h3>
              <p className="text-slate-500 text-xs">Invoices, co-payments, and insurance assignments.</p>
            </div>
          </div>

          <div className="space-y-3">
            {patientInvoices.map((inv) => (
              <div key={inv.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between font-semibold">
                  <span className="font-mono text-slate-900">{inv.invoiceNumber}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] ${
                    inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {inv.status}
                  </span>
                </div>
                <div className="text-slate-600">
                  Issue Date: {inv.issueDate} · Due Date: {inv.dueDate}
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-mono">
                  <span>Total: ${inv.totalCad.toFixed(2)} CAD</span>
                  <span>Paid: ${inv.amountPaidCad.toFixed(2)} CAD</span>
                  <span className="font-bold text-blue-700">Balance: ${inv.balanceCad.toFixed(2)} CAD</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 10: Communications */}
      {patientProfileTab === 'communications' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Patient Messages & AI Reminders</h3>
            <p className="text-slate-500 text-xs">Simulated multi-channel log (SMS, WhatsApp, Email, Web Chat).</p>
          </div>

          <div className="space-y-3">
            {patientConvs.map((conv) => (
              <div key={conv.id} className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-3">
                <div className="flex justify-between font-semibold text-slate-800">
                  <span className="uppercase text-blue-600">{conv.channel} Conversation</span>
                  <span className="text-[11px] text-slate-400">{conv.lastMessageTime}</span>
                </div>
                <div className="space-y-2">
                  {conv.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-lg max-w-lg ${
                        m.sender === 'patient'
                          ? 'bg-white border border-slate-200 text-slate-800 ml-auto'
                          : 'bg-blue-600 text-white mr-auto'
                      }`}
                    >
                      <div className="text-[10px] opacity-75 mb-0.5">{m.senderName}</div>
                      <div>{m.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 11: Documents & Consents */}
      {patientProfileTab === 'documents' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs text-xs space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Signed Consents & Clinical Documents</h3>
            <p className="text-slate-500 text-xs">Provincial dental compliance and electronic authorizations.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-emerald-50/50 space-y-2">
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>General Treatment Consent</span>
              </div>
              <p className="text-slate-600 text-[11px]">
                Signed electronically on intake. Status: <strong>Active</strong>.
              </p>
              <div className="text-[10px] text-slate-400 font-mono">Last verified: {activePatient.consents.lastUpdated}</div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-emerald-50/50 space-y-2">
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Electronic Communication</span>
              </div>
              <p className="text-slate-600 text-[11px]">
                Authorized SMS & Email appointment reminders and recalls.
              </p>
              <div className="text-[10px] text-slate-400 font-mono">Channel: {activePatient.preferredChannel.toUpperCase()}</div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-emerald-50/50 space-y-2">
              <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>CDAnet Insurance Assignment</span>
              </div>
              <p className="text-slate-600 text-[11px]">
                Direct insurance remittance consent authorized for carrier claims.
              </p>
              <div className="text-[10px] text-slate-400 font-mono">Provider: {activePatient.insurance.provider}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
