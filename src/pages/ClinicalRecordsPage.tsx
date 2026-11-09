/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Clinical Records & Odontogram Interface
 */

import React, { useEffect, useState } from 'react';
import {
  FileHeart,
  ShieldCheck,
  Plus,
  CheckCircle2,
  Lock,
  Sparkles,
  Layers,
  Camera,
  AlertTriangle,
  User,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { Odontogram } from '../components/clinical/Odontogram';

export const ClinicalRecordsPage: React.FC = () => {
  const {
    patients,
    clinicalRecords,
    clinicalRecordsLoading,
    addClinicalRecord,
    signClinicalRecord,
    currentStaff,
    selectedLocationId,
    locations,
    showToast,
  } = useClinic();

  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id || 'pat-1');
  const [isDraftingNewNote, setIsDraftingNewNote] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [signingRecordId, setSigningRecordId] = useState<string | null>(null);

  // New Note Form State
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [subjectiveNotes, setSubjectiveNotes] = useState('');
  const [objectiveFindings, setObjectiveFindings] = useState('');
  const [diagnosesText, setDiagnosesText] = useState('');
  const [treatmentProvided, setTreatmentProvided] = useState('');

  const activePatient = patients.find((p) => p.id === selectedPatientId) || patients[0];

  useEffect(() => {
    if (patients.length && !patients.some(patient => patient.id === selectedPatientId)) {
      setSelectedPatientId(patients[0].id);
    }
  }, [patients, selectedPatientId]);
  const patientRecords = clinicalRecords.filter((cr) => cr.patientId === activePatient?.id);

  const handleSignNote = async (recordId: string) => {
    setSigningRecordId(recordId);
    try { await signClinicalRecord(recordId, currentStaff.name); }
    catch (error) { showToast('error', 'Clinical note was not signed', error instanceof Error ? error.message : 'Check dentist permissions and try again.'); }
    finally { setSigningRecordId(null); }
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chiefComplaint || !objectiveFindings) return;

    if (!activePatient) return;
    setIsSavingNote(true);
    try {
      await addClinicalRecord({
        patientId: activePatient.id,
        locationId: activePatient.assignedLocationId,
        practitionerId: currentStaff.id,
        practitionerName: currentStaff.name,
        date: new Date().toISOString().split('T')[0],
        chiefComplaint,
        subjectiveNotes,
        objectiveFindings,
        assessmentDiagnoses: diagnosesText
          ? diagnosesText.split('\n').map((d) => d.trim()).filter(Boolean)
          : ['Dental clinical examination completed'],
        treatmentProvided,
      });
      setIsDraftingNewNote(false);
    } catch (error) {
      showToast('error', 'Clinical note was not saved', error instanceof Error ? error.message : 'Check your clinic access and try again.');
      return;
    } finally {
      setIsSavingNote(false);
    }
    setChiefComplaint('');
    setSubjectiveNotes('');
    setObjectiveFindings('');
    setDiagnosesText('');
    setTreatmentProvided('');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-blue-600 font-semibold uppercase tracking-wider mb-1">
            <span>RCDSO & CDSBC Standard Documentation</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Clinical Records & Odontogram Charting
          </h2>
          <p className="text-xs text-slate-500">
            Canadian dental charting, diagnostic findings, and immutable digitally-signed encounter notes.
          </p>
        </div>

        {/* Patient Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold text-slate-700">Patient Chart:</span>
          <select
            value={activePatient?.id || ''}
            onChange={(e) => setSelectedPatientId(e.target.value)}
            disabled={patients.length === 0}
            className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-semibold"
          >
            {patients.length === 0 && <option value="">{clinicalRecordsLoading ? 'Loading patients…' : 'No patients registered'}</option>}
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName} · {p.chartNumber}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Canadian Healthcare Safety Banner */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-950 flex items-start gap-3 shadow-xs">
        <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold flex items-center gap-2">
            <span>Non-Diagnostic AI Safety Guardrail (Provincial Dental Regulations)</span>
          </div>
          <p className="text-amber-900 text-[11.5px] leading-relaxed">
            All clinical diagnoses, tooth pathology classifications, treatment recommendations, and pharmacotherapy prescriptions must be directly entered and signed by a licensed dental surgeon (DDS/DMD). AI workforce agents are prohibited from altering signed records or dispensing diagnoses.
          </p>
        </div>
      </div>

      {/* Interactive Odontogram Component */}
      {activePatient ? <Odontogram patientId={activePatient.id} /> : <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-500">Select or register a patient to open the clinical chart.</div>}

      {/* Clinical Notes & Diagnostic Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900">Encounter Notes & Diagnoses</h3>
            <p className="text-xs text-slate-500">
              {activePatient ? `Charted history for ${activePatient.firstName} ${activePatient.lastName} (${activePatient.chartNumber})` : 'Select a patient to view clinical history'}
            </p>
          </div>

          {!isDraftingNewNote && activePatient && (
            <button
              onClick={() => setIsDraftingNewNote(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Draft New Clinical Note</span>
            </button>
          )}
        </div>

        {/* Draft New Note Form */}
        {isDraftingNewNote && activePatient && (
          <form onSubmit={handleSaveDraft} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4 text-xs animate-in fade-in">
            <div className="flex items-center justify-between font-bold text-slate-900 border-b border-slate-200 pb-2">
              <span>New Clinical Encounter Draft</span>
              <span className="text-[11px] text-slate-500">Author: {currentStaff.name}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Chief Complaint *</label>
                <input
                  type="text"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="e.g. Sensitivity to cold upper right molar"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Diagnoses (1 per line)</label>
                <input
                  type="text"
                  value={diagnosesText}
                  onChange={(e) => setDiagnosesText(e.target.value)}
                  placeholder="e.g. K02.52 Dentine caries tooth #16"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Subjective Examination Notes</label>
              <textarea
                value={subjectiveNotes}
                onChange={(e) => setSubjectiveNotes(e.target.value)}
                rows={2}
                placeholder="Patient symptoms, pain level, onset..."
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Objective Clinical Findings *</label>
              <textarea
                value={objectiveFindings}
                onChange={(e) => setObjectiveFindings(e.target.value)}
                rows={2}
                placeholder="Percussion, cold test results, mobility, pocket depth..."
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Treatment Provided & Plan</label>
              <textarea
                value={treatmentProvided}
                onChange={(e) => setTreatmentProvided(e.target.value)}
                rows={2}
                placeholder="Local anesthetic, composite resin bonded, occlusal checked..."
                className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsDraftingNewNote(false)}
                className="px-3 py-1.5 border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingNote}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
              >
                {isSavingNote ? 'Saving…' : 'Save as Draft'}
              </button>
            </div>
          </form>
        )}

        {/* Existing Notes Feed */}
        <div className="space-y-4">
          {clinicalRecordsLoading ? <p className="text-slate-500 py-6 text-center text-xs">Loading clinical records…</p> : patientRecords.length === 0 ? (
            <p className="text-slate-500 py-6 text-center text-xs">
              No clinical notes charted for this patient yet. Click &quot;Draft New Clinical Note&quot; to begin.
            </p>
          ) : (
            patientRecords.map((cr) => (
              <div
                key={cr.id}
                className="p-5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between pb-2 border-b border-slate-200 gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{cr.date}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-600 font-medium">Attending: {cr.practitionerName}</span>
                  </div>

                  <div>
                    {cr.isSigned ? (
                      <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-md font-semibold text-[11px]">
                        <Lock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Digitally Signed & Locked</span>
                      </div>
                    ) : currentStaff.role === 'Dentist' ? (
                      <button
                        onClick={() => handleSignNote(cr.id)}
                        disabled={signingRecordId === cr.id}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold text-[11px] shadow-xs flex items-center gap-1"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Sign & Lock Note (Dentist Sign-off)</span>
                      </button>
                    ) : <span className="text-[11px] text-slate-500">Awaiting dentist sign-off</span>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 bg-white rounded-lg border border-slate-200/80 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Chief Complaint</span>
                    <p className="text-slate-800 font-semibold">{cr.chiefComplaint}</p>
                  </div>
                  <div className="p-3 bg-white rounded-lg border border-slate-200/80 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Diagnoses</span>
                    <ul className="list-disc list-inside text-slate-800 font-medium">
                      {cr.assessmentDiagnoses.map((d, i) => (
                        <li key={i}>{d}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="p-3.5 bg-white rounded-lg border border-slate-200/80 space-y-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400">Subjective & Objective Notes</span>
                    <p className="text-slate-700 mt-1 leading-relaxed">{cr.subjectiveNotes}</p>
                    <p className="text-slate-700 mt-1 leading-relaxed">{cr.objectiveFindings}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Treatment Provided</span>
                    <p className="text-slate-800 font-medium mt-0.5">{cr.treatmentProvided}</p>
                  </div>
                </div>

                {/* Digital Signature Audit Stamp */}
                {cr.isSigned && (
                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between text-[11px] font-mono text-slate-500">
                    <span>Signer: {cr.signedBy}</span>
                    <span>Timestamp: {cr.signedAt}</span>
                    <span className="text-[10px] text-slate-400">SHA256: {cr.digitalSignatureHash}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
