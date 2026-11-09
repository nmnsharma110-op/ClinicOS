/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Treatment Planning & Canadian Fee Estimates
 */

import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  CheckCircle,
  Clock,
  Printer,
  ChevronRight,
  DollarSign,
  Shield,
  FileCheck,
  Check,
  X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { TreatmentStatus, TreatmentProcedureItem } from '../types';

export const TreatmentPlansPage: React.FC = () => {
  const {
    treatmentPlans,
    createTreatmentPlan,
    updateTreatmentStatus,
    addProcedureToPlan,
    patients,
    staffList,
    showToast,
  } = useClinic();

  const [selectedPlanId, setSelectedPlanId] = useState<string>(treatmentPlans[0]?.id || '');
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [isAddingProcedure, setIsAddingProcedure] = useState(false);

  // New Plan form state
  const [newPlanPatientId, setNewPlanPatientId] = useState(patients[0]?.id || 'pat-1');
  const [newPlanTitle, setNewPlanTitle] = useState('');
  const [newPlanPriority, setNewPlanPriority] = useState<'Routine' | 'Elective' | 'Urgent'>('Routine');

  useEffect(() => {
    if (patients.length && !patients.some(patient => patient.id === newPlanPatientId)) setNewPlanPatientId(patients[0].id);
  }, [patients, newPlanPatientId]);

  // New Procedure form state
  const [procTooth, setProcTooth] = useState('16');
  const [procCode, setProcCode] = useState('23112');
  const [procDesc, setProcDesc] = useState('Permanent Tooth Composite Restoration - 2 surfaces');
  const [procFee, setProcFee] = useState(385.00);
  const [procInsEst, setProcInsEst] = useState(308.00);

  const activePlan = treatmentPlans.find((tp) => tp.id === selectedPlanId) || treatmentPlans[0];
  const planPatient = patients.find((p) => p.id === activePlan?.patientId);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanTitle) return;

    try {
    const created = await createTreatmentPlan({
      patientId: newPlanPatientId,
      title: newPlanTitle,
      practitionerId: staffList[0]?.id || 'staff-1',
      status: 'Presented',
      priority: newPlanPriority,
      procedures: [],
      totalFeeCad: 0,
      insuranceEstimatedCad: 0,
      patientEstimatedCad: 0,
      patientApproved: false,
      presentedDate: new Date().toISOString().split('T')[0],
    });

    setIsCreatingPlan(false);
    setSelectedPlanId(created.id);
    setNewPlanTitle('');
    } catch (error) { showToast('error', 'Could not create treatment plan', error instanceof Error ? error.message : 'Please try again.'); }
  };

  const handleAddProcedure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePlan) return;

    try {
    await addProcedureToPlan(activePlan.id, {
      tooth: procTooth,
      code: procCode,
      description: procDesc,
      feeCad: Number(procFee),
      estimatedInsuranceCad: Number(procInsEst),
      patientCad: Number(procFee) - Number(procInsEst),
      phase: 1,
      status: 'Pending',
      assignedPractitionerId: staffList[0]?.id || 'staff-1',
    });

    setIsAddingProcedure(false);
    } catch (error) { showToast('error', 'Could not add procedure', error instanceof Error ? error.message : 'Please try again.'); }
  };

  const handlePrintEstimate = () => {
    showToast('info', 'Print Estimate Generated', 'Opening Canadian dental estimate summary preview.');
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Treatment Planning & Canadian Fee Estimates
          </h2>
          <p className="text-xs text-slate-500">
            Case presentations, CDAnet insurance co-pay splits, and patient acceptance tracking.
          </p>
        </div>

        <button
          disabled={!patients.length}
          onClick={() => setIsCreatingPlan(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Treatment Plan</span>
        </button>
      </div>

      {/* New Plan Modal / Drawer */}
      {isCreatingPlan && (
        <form
          onSubmit={handleCreatePlan}
          className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm space-y-4 text-xs animate-in fade-in"
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 font-bold text-slate-900">
            <span>Create New Treatment Plan</span>
            <button onClick={() => setIsCreatingPlan(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Patient *</label>
              <select
                value={newPlanPatientId}
                onChange={(e) => setNewPlanPatientId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
              >
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.firstName} {p.lastName} · {p.chartNumber}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Plan Title *</label>
              <input
                type="text"
                value={newPlanTitle}
                onChange={(e) => setNewPlanTitle(e.target.value)}
                placeholder="e.g. Quadrant 1 Restorative Rehabilitation"
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Clinical Priority</label>
              <select
                value={newPlanPriority}
                onChange={(e) => setNewPlanPriority(e.target.value as any)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-800"
              >
                <option value="Routine">Routine</option>
                <option value="Elective">Elective Aesthetic</option>
                <option value="Urgent">Urgent / Acute</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreatingPlan(false)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
            >
              Create Plan
            </button>
          </div>
        </form>
      )}

      {/* Main Grid: Left List & Right Detail Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left List of Treatment Plans */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
          <div className="text-xs font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
            <span>Practice Plans</span>
            <span className="text-slate-400 font-normal">{treatmentPlans.length} records</span>
          </div>

          <div className="space-y-2 text-xs">
            {treatmentPlans.map((tp) => {
              const pat = patients.find((p) => p.id === tp.patientId);
              const isSelected = activePlan?.id === tp.id;
              return (
                <div
                  key={tp.id}
                  onClick={() => setSelectedPlanId(tp.id)}
                  className={`p-3 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-500 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between font-semibold text-slate-900 mb-1">
                    <span className="truncate">{tp.title}</span>
                    <span className="text-[10px] text-blue-600 shrink-0 font-medium">{tp.status}</span>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Patient: {pat?.firstName} {pat?.lastName}
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 mt-2 font-mono">
                    <span>{tp.procedures.length} procedures</span>
                    <span className="font-bold text-slate-800">${tp.totalFeeCad.toFixed(2)} CAD</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Detail: Full Treatment Plan & Estimate Sheet */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6 text-xs">
          {activePlan ? (
            <>
              {/* Plan Header & Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{activePlan.title}</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                      {activePlan.status}
                    </span>
                  </div>
                  <div className="text-slate-500 text-xs mt-1">
                    Patient: <strong>{planPatient?.firstName} {planPatient?.lastName}</strong> ({planPatient?.chartNumber}) · Created {activePlan.createdAt}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrintEstimate}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Estimate</span>
                  </button>

                  {!activePlan.patientApproved ? (
                    <button
                      onClick={() => void updateTreatmentStatus(activePlan.id, 'Approved', true).catch(error => showToast('error', 'Could not update plan', error instanceof Error ? error.message : 'Please try again.'))}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Record Patient Approval</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg font-semibold text-[11px]">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Patient Approved</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Patient Insurance Estimate Summary Card */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-500 block">Total Canadian Fee Guide</span>
                  <span className="text-lg font-bold font-mono text-slate-900">
                    ${activePlan.totalFeeCad.toFixed(2)} CAD
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">
                    Est. Carrier Remittance ({planPatient?.insurance.provider})
                  </span>
                  <span className="text-lg font-bold font-mono text-emerald-600">
                    ${activePlan.insuranceEstimatedCad.toFixed(2)} CAD
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Estimated Patient Co-payment</span>
                  <span className="text-lg font-bold font-mono text-blue-700">
                    ${activePlan.patientEstimatedCad.toFixed(2)} CAD
                  </span>
                </div>
              </div>

              {/* Procedures List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-xs">Included Clinical Procedures</h4>
                  <button
                    onClick={() => setIsAddingProcedure(!isAddingProcedure)}
                    className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Procedure</span>
                  </button>
                </div>

                {/* Add Procedure Form Inline */}
                {isAddingProcedure && (
                  <form
                    onSubmit={handleAddProcedure}
                    className="p-3 bg-blue-50/50 border border-blue-200 rounded-lg space-y-3 animate-in fade-in"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">Tooth #</label>
                        <input
                          type="text"
                          value={procTooth}
                          onChange={(e) => setProcTooth(e.target.value)}
                          placeholder="e.g. 16 or All"
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">CDA Code</label>
                        <input
                          type="text"
                          value={procCode}
                          onChange={(e) => setProcCode(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-slate-800 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">Total Fee CAD</label>
                        <input
                          type="number"
                          step="0.01"
                          value={procFee}
                          onChange={(e) => setProcFee(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-slate-800 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700">Est. Insurance</label>
                        <input
                          type="number"
                          step="0.01"
                          value={procInsEst}
                          onChange={(e) => setProcInsEst(Number(e.target.value))}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-slate-800 font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700">Description</label>
                      <input
                        type="text"
                        value={procDesc}
                        onChange={(e) => setProcDesc(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-slate-800"
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingProcedure(false)}
                        className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 rounded"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700"
                      >
                        Append Procedure
                      </button>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                        <th className="py-2.5 px-3">Tooth</th>
                        <th className="py-2.5 px-3">CDA Code</th>
                        <th className="py-2.5 px-3">Description</th>
                        <th className="py-2.5 px-3 text-right">Fee</th>
                        <th className="py-2.5 px-3 text-right">Insurance</th>
                        <th className="py-2.5 px-3 text-right">Patient</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activePlan.procedures.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-6 text-center text-slate-400">
                            No procedures added to this treatment plan yet. Click &quot;Add Procedure&quot; above.
                          </td>
                        </tr>
                      ) : (
                        activePlan.procedures.map((proc) => (
                          <tr key={proc.id} className="hover:bg-slate-50">
                            <td className="py-2.5 px-3 font-mono font-semibold">{proc.tooth || 'Full Arch'}</td>
                            <td className="py-2.5 px-3 font-mono text-slate-600">{proc.code}</td>
                            <td className="py-2.5 px-3 text-slate-800 font-medium">{proc.description}</td>
                            <td className="py-2.5 px-3 text-right font-mono">${proc.feeCad.toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right font-mono text-emerald-600">
                              ${proc.estimatedInsuranceCad.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                              ${proc.patientCad.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700 font-medium">
                                {proc.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Status Selector */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="font-semibold text-slate-700">Change Plan Lifecycle Status:</span>
                <select
                  value={activePlan.status}
                  onChange={(e) => void updateTreatmentStatus(activePlan.id, e.target.value as TreatmentStatus).catch(error => showToast('error', 'Could not update plan', error instanceof Error ? error.message : 'Please try again.'))}
                  className="bg-slate-50 border border-slate-200 rounded-md px-3 py-1.5 text-slate-800 font-medium"
                >
                  <option value="Draft">Draft</option>
                  <option value="Presented">Presented to Patient</option>
                  <option value="Awaiting approval">Awaiting Approval</option>
                  <option value="Approved">Approved</option>
                  <option value="In progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Declined">Declined</option>
                </select>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">Select or create a treatment plan.</div>
          )}
        </div>
      </div>
    </div>
  );
};
