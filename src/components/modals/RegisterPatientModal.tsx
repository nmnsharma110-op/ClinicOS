/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS {saving ? 'Saving…' : 'Register Patient'} Modal
 */

import React, { useState } from 'react';
import { X, User, Heart, Shield, FileText, CheckCircle2 } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { CommunicationChannel } from '../../types';

export const RegisterPatientModal: React.FC = () => {
  const {
    isNewPatientOpen,
    setIsNewPatientOpen,
    locations,
    selectedLocationId,
    registerPatient,
    setSelectedPatientId,
    setActivePage,
  } = useClinic();

  const defaultLoc = selectedLocationId === 'all' ? 'loc-toronto' : selectedLocationId;

  // Personal Information
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1990-01-01');
  const [gender, setGender] = useState<'Female' | 'Male' | 'Other' | 'Prefer not to say'>('Female');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('Toronto');
  const [province, setProvince] = useState('ON');
  const [postalCode, setPostalCode] = useState('');
  const [assignedLocationId, setAssignedLocationId] = useState(defaultLoc);
  const [preferredChannel, setPreferredChannel] = useState<CommunicationChannel>('sms');

  // Emergency Contact
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRelation, setEmergencyRelation] = useState('Spouse');
  const [emergencyPhone, setEmergencyPhone] = useState('');

  // Medical History
  const [medicalConditions, setMedicalConditions] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medications, setMedications] = useState('');
  const [smokingStatus, setSmokingStatus] = useState<'Non-smoker' | 'Former smoker' | 'Smoker'>('Non-smoker');
  const [preMedication, setPreMedication] = useState(false);
  const [physicianName, setPhysicianName] = useState('');
  const [physicianPhone, setPhysicianPhone] = useState('');

  // Dental History
  const [primaryConcern, setPrimaryConcern] = useState('');
  const [previousDentist, setPreviousDentist] = useState('');
  const [anxietyLevel, setAnxietyLevel] = useState<'None' | 'Mild' | 'Moderate' | 'Severe'>('None');

  // Canadian Insurance
  const [insuranceProvider, setInsuranceProvider] = useState('Sun Life Financial Canada');
  const [policyNumber, setPolicyNumber] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [coveragePercentage, setCoveragePercentage] = useState(80);
  const [annualMaxCad, setAnnualMaxCad] = useState(2000);

  // Consents
  const [treatmentConsent, setTreatmentConsent] = useState(true);
  const [electronicCommConsent, setElectronicCommConsent] = useState(true);
  const [insuranceAssignmentConsent, setInsuranceAssignmentConsent] = useState(true);

  if (!isNewPatientOpen) return null;

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !phone) return;

    setSaving(true);
    setSaveError('');
    try {
    const newPat = await registerPatient({
      firstName,
      lastName,
      dateOfBirth,
      gender,
      phone,
      email: email || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.ca`,
      address: {
        street: street || '100 University Ave',
        city: city || 'Toronto',
        province: province || 'ON',
        postalCode: postalCode || 'M5J 2H7',
      },
      assignedLocationId,
      preferredChannel,
      status: 'New Patient',
      emergencyContact: {
        name: emergencyName || 'Emergency Contact',
        relationship: emergencyRelation,
        phone: emergencyPhone || phone,
      },
      medicalHistory: {
        conditions: medicalConditions ? medicalConditions.split(',').map((s) => s.trim()) : ['None reported'],
        allergies: allergies ? allergies.split(',').map((s) => s.trim()) : ['NKDA'],
        medications: medications ? medications.split(',').map((s) => s.trim()) : ['None'],
        smokingStatus,
        preMedicationRequired: preMedication,
        physicianName: physicianName || 'Dr. Family Physician, MD',
        physicianPhone: physicianPhone || '(416) 555-0100',
      },
      dentalHistory: {
        primaryConcern: primaryConcern || 'Comprehensive initial dental examination & hygiene prophylaxis.',
        previousDentist: previousDentist || 'N/A',
        flossingFrequency: '3-4 times per week',
        brushingFrequency: 'Twice daily',
        anxietyLevel,
      },
      insurance: {
        provider: insuranceProvider,
        policyNumber: policyNumber || `POL-${Math.floor(10000 + Math.random() * 90000)}`,
        certificateNumber: certificateNumber || `CERT-${Math.floor(100000 + Math.random() * 900000)}`,
        coveragePercentage,
        annualMaxCad,
        usedAmountCad: 0,
        primaryCardholder: `${firstName} ${lastName}`,
      },
      consents: {
        treatmentConsent,
        electronicCommConsent,
        insuranceAssignmentConsent,
        lastUpdated: new Date().toISOString().split('T')[0],
      },
    });

    setIsNewPatientOpen(false);
    setSelectedPatientId(newPat.id);
    setActivePage('patients');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Patient could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden animate-in zoom-in-95">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div>
            <h3 className="text-base font-bold text-slate-900">Register New Patient</h3>
            <p className="text-xs text-slate-500">
              Canadian dental practice registration with medical alerts and CDAnet insurance fields.
            </p>
          </div>
          <button
            onClick={() => setIsNewPatientOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto text-xs">
          {saveError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">{saveError}</div>}
          {/* Section 1: Demographics */}
          <div>
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-1.5 text-xs pb-1 border-b border-slate-100">
              <User className="w-4 h-4 text-blue-600" />
              <span>Demographic & Contact Details</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">First Name *</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Liam"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Last Name *</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. MacLeod"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as any)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(416) 555-0199"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="liam@example.ca"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Street Address</label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="350 Bay Street, Suite 400"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Postal Code</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="M5H 2S6"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 uppercase"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Clinic</label>
                <select
                  value={assignedLocationId}
                  onChange={(e) => setAssignedLocationId(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Preferred Channel</label>
                <select
                  value={preferredChannel}
                  onChange={(e) => setPreferredChannel(e.target.value as any)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800 capitalize"
                >
                  <option value="sms">SMS Text</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="webchat">Web Chat</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Medical History & Alerts */}
          <div>
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-1.5 text-xs pb-1 border-b border-slate-100">
              <Heart className="w-4 h-4 text-red-600" />
              <span>Medical History & Drug Allergies</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Medical Conditions</label>
                <input
                  type="text"
                  value={medicalConditions}
                  onChange={(e) => setMedicalConditions(e.target.value)}
                  placeholder="e.g. Hypertension, Diabetes"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Allergies (Critical)</label>
                <input
                  type="text"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  placeholder="e.g. Penicillin, Latex, Codeine"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Current Medications</label>
                <input
                  type="text"
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  placeholder="e.g. Lisinopril 10mg"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Smoking Status</label>
                <select
                  value={smokingStatus}
                  onChange={(e) => setSmokingStatus(e.target.value as any)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  <option value="Non-smoker">Non-smoker</option>
                  <option value="Former smoker">Former smoker</option>
                  <option value="Smoker">Active Smoker</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Dental Anxiety</label>
                <select
                  value={anxietyLevel}
                  onChange={(e) => setAnxietyLevel(e.target.value as any)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  <option value="None">None</option>
                  <option value="Mild">Mild</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Severe">Severe (Sedation requested)</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-5">
                <input
                  type="checkbox"
                  id="premed"
                  checked={preMedication}
                  onChange={(e) => setPreMedication(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="premed" className="font-semibold text-slate-700 cursor-pointer">
                  Pre-medication required (e.g. Amoxicillin 2g)
                </label>
              </div>
            </div>
          </div>

          {/* Section 3: Canadian Dental Insurance */}
          <div>
            <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-1.5 text-xs pb-1 border-b border-slate-100">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Canadian Dental Insurance (CDAnet Direct Assignment)</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Carrier Provider</label>
                <select
                  value={insuranceProvider}
                  onChange={(e) => setInsuranceProvider(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                >
                  <option value="Sun Life Financial Canada">Sun Life Financial Canada</option>
                  <option value="Manulife Financial">Manulife Financial</option>
                  <option value="Canada Life (Great-West)">Canada Life (Great-West)</option>
                  <option value="Green Shield Canada">Green Shield Canada</option>
                  <option value="Pacific Blue Cross">Pacific Blue Cross (BC)</option>
                  <option value="Desjardins Insurance">Desjardins Insurance</option>
                  <option value="Self-Pay (No Insurance)">Self-Pay (No Insurance)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Policy / Group #</label>
                <input
                  type="text"
                  value={policyNumber}
                  onChange={(e) => setPolicyNumber(e.target.value)}
                  placeholder="SL-10294"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Certificate / ID #</label>
                <input
                  type="text"
                  value={certificateNumber}
                  onChange={(e) => setCertificateNumber(e.target.value)}
                  placeholder="8829103"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Consents */}
          <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
            <h4 className="font-semibold text-slate-900 text-xs">Patient Consents & Acknowledgments</h4>
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={treatmentConsent}
                  onChange={(e) => setTreatmentConsent(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-slate-700 text-[11px]">
                  General Consent for Dental Examination, Diagnostics, & Treatment
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={electronicCommConsent}
                  onChange={(e) => setElectronicCommConsent(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-slate-700 text-[11px]">
                  Consent for Electronic Communication (SMS / Email appointment reminders)
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={insuranceAssignmentConsent}
                  onChange={(e) => setInsuranceAssignmentConsent(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-slate-700 text-[11px]">
                  Assignment of Insurance Benefits directly to clinic (CDAnet EDI)
                </span>
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsNewPatientOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? "Saving patient…" : "Register Patient Chart"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
