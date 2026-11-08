/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Executive Practice Dashboard
 */

import React, { useState } from 'react';
import {
  CalendarDays,
  UserCheck,
  UserPlus,
  CalendarX,
  DollarSign,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronRight,
  TrendingUp,
  Activity,
  CheckCircle2,
  ArrowUpRight,
  Stethoscope,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export const DashboardPage: React.FC = () => {
  const {
    filteredAppointments,
    updateAppointmentStatus,
    filteredPatients,
    invoices,
    agents,
    approveAgentAction,
    setActivePage,
    setSelectedPatientId,
    setPatientProfileTab,
    selectedLocationId,
    locations,
    showToast,
  } = useClinic();

  const [aiSummaryGenerating, setAiSummaryGenerating] = useState(false);
  const [aiSummaryText, setAiSummaryText] = useState(
    'Morning Clinic Brief: Chair utilization is currently at 91% across operational operatories. 2 recall patients are confirmed for afternoon scaling. All 4 urgent insurance pre-determinations have been verified via CDAnet. 1 emergency bonding slot reserved in Toronto Op 3 for Dr. Beaulieu.'
  );

  // Dynamic calculations from demo data
  const todayDate = '2026-11-03';
  const todayAppts = filteredAppointments.filter((a) => a.date === todayDate);

  const checkedInCount = todayAppts.filter(
    (a) => a.status === 'Checked in' || a.status === 'In progress'
  ).length;

  const cancelledCount = todayAppts.filter(
    (a) => a.status === 'Cancelled' || a.status === 'No-show'
  ).length;

  const newPatientsCount = filteredPatients.filter(
    (p) => p.status === 'New Patient'
  ).length;

  const totalMonthlyRev = invoices.reduce((acc, inv) => acc + inv.totalCad, 0);
  const totalOutstanding = invoices.reduce((acc, inv) => acc + inv.balanceCad, 0);

  // Pending agent approvals
  const pendingApprovals = agents.flatMap((a) =>
    a.pendingApprovals.map((pa) => ({ ...pa, agentId: a.id, agentName: a.name }))
  );

  const handleGenerateSummary = () => {
    setAiSummaryGenerating(true);
    setTimeout(() => {
      setAiSummaryText(
        `Updated Executive Brief (${new Date().toLocaleTimeString()}): ` +
          `Toronto & Vancouver clinics report strong patient retention (+14% Q3). ` +
          `${todayAppts.length} appointments today with ${checkedInCount} active chairs. ` +
          `Outstanding CAD balance is $${totalOutstanding.toFixed(2)}, with 0 collection disputes. ` +
          `Hygiene recall automation achieved 88% confirmation rate for upcoming weeks.`
      );
      setAiSummaryGenerating(false);
      showToast('success', 'Operations Brief Generated', 'AI Workforce analyzed multi-location telemetry.');
    }, 600);
  };

  const handlePatientClick = (patientId: string) => {
    setSelectedPatientId(patientId);
    setPatientProfileTab('overview');
    setActivePage('patients');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Top Welcome Banner with AI Operations Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Practice Overview · Canada
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-xs text-slate-500">
              {selectedLocationId === 'all'
                ? 'All Canadian Practices (Toronto & Vancouver)'
                : locations.find((l) => l.id === selectedLocationId)?.name}
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Clinic Operations Command
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Real-time chair scheduling, CDAnet insurance tracking, and autonomous AI operational workforce.
          </p>
        </div>

        {/* AI Briefing Button */}
        <button
          onClick={handleGenerateSummary}
          disabled={aiSummaryGenerating}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200/60 transition-all shrink-0 shadow-xs"
        >
          <Sparkles className={`w-3.5 h-3.5 text-blue-600 ${aiSummaryGenerating ? 'animate-spin' : ''}`} />
          <span>{aiSummaryGenerating ? 'Analyzing Metrics...' : 'Generate AI Operations Brief'}</span>
        </button>
      </div>

      {/* AI Operations Briefing Banner */}
      <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-400 shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="flex-1 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-blue-300 tracking-wide uppercase text-[10.5px]">
              AI Workforce Intelligence Brief
            </span>
            <span className="text-[10px] text-slate-400">Live Canadian Production Telemetry</span>
          </div>
          <p className="text-slate-200 leading-relaxed font-sans">{aiSummaryText}</p>
        </div>
      </div>

      {/* KPI Cards Row (6 metrics derived from demo data) */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Today's Appointments */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-medium">Today&apos;s Appts</span>
            <CalendarDays className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {todayAppts.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Scheduled for today</div>
        </div>

        {/* Checked-In Patients */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-medium">Checked-in</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {checkedInCount}
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-1">In clinic right now</div>
        </div>

        {/* New Patients */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-medium">New Patients</span>
            <UserPlus className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {newPatientsCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Intake this month</div>
        </div>

        {/* Cancellations */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-medium">Cancellations</span>
            <CalendarX className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {cancelledCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Auto-waitlist active</div>
        </div>

        {/* Monthly Revenue CAD */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-medium">Monthly Billed</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 font-mono tabular-nums">
            ${totalMonthlyRev.toLocaleString('en-CA', { minimumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">CAD Production</div>
        </div>

        {/* Outstanding Balances */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-medium">Outstanding</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900 font-mono tabular-nums">
            ${totalOutstanding.toLocaleString('en-CA', { minimumFractionDigits: 0 })}
          </div>
          <div className="text-[11px] text-amber-600 font-medium mt-1">Pending claims / copay</div>
        </div>
      </div>

      {/* Main Grid: Today's Schedule & Side Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Today's Appointment Schedule */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Today&apos;s Operatory Schedule</h3>
              <p className="text-xs text-slate-500">Live chair progression & clinical services</p>
            </div>
            <button
              onClick={() => setActivePage('appointments')}
              className="text-xs text-blue-600 font-semibold hover:underline flex items-center gap-1"
            >
              Full Calendar <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {todayAppts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No appointments booked for today in this location.
              </p>
            ) : (
              todayAppts.map((appt) => (
                <div
                  key={appt.id}
                  className="p-3.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                        {appt.startTime} - {appt.endTime}
                      </span>
                      <button
                        onClick={() => handlePatientClick(appt.patientId)}
                        className="font-bold text-slate-900 hover:text-blue-600 hover:underline"
                      >
                        {appt.patientName}
                      </button>
                      <span className="text-slate-400">·</span>
                      <span className="text-[11px] text-slate-500">{appt.operatory}</span>
                    </div>

                    <div className="text-slate-600 flex items-center gap-2">
                      <span>{appt.serviceType}</span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500">
                        ${appt.feeCad.toFixed(2)} CAD
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Stethoscope className="w-3 h-3 text-slate-400" />
                      <span>{appt.practitionerName}</span>
                    </div>
                  </div>

                  {/* Status & Quick Action Controls */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md ${
                        appt.status === 'In progress'
                          ? 'bg-blue-100 text-blue-700'
                          : appt.status === 'Checked in'
                          ? 'bg-emerald-100 text-emerald-700'
                          : appt.status === 'Completed'
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {appt.status}
                    </span>

                    {appt.status === 'Scheduled' && (
                      <button
                        onClick={() => updateAppointmentStatus(appt.id, 'Checked in')}
                        className="px-2.5 py-1 text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-md transition-colors"
                      >
                        Check In
                      </button>
                    )}
                    {appt.status === 'Checked in' && (
                      <button
                        onClick={() => updateAppointmentStatus(appt.id, 'In progress')}
                        className="px-2.5 py-1 text-[11px] font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
                      >
                        Start
                      </button>
                    )}
                    {appt.status === 'In progress' && (
                      <button
                        onClick={() => updateAppointmentStatus(appt.id, 'Completed')}
                        className="px-2.5 py-1 text-[11px] font-medium bg-slate-800 hover:bg-slate-900 text-white rounded-md transition-colors"
                      >
                        Complete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Pending AI Approvals & Revenue Category Breakdown */}
        <div className="space-y-6">
          {/* Pending AI Workforce Approvals Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Human Approval Queue</h3>
                <p className="text-xs text-slate-500">Autonomous agents awaiting review</p>
              </div>
              <span className="text-xs font-mono font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                {pendingApprovals.length} pending
              </span>
            </div>

            <div className="space-y-2.5">
              {pendingApprovals.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1.5" />
                  All autonomous operations verified.
                </div>
              ) : (
                pendingApprovals.map((pa) => (
                  <div
                    key={pa.id}
                    className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{pa.summary}</span>
                      <span className="text-[10px] text-slate-400">{pa.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{pa.details}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400">Agent: {pa.agentName}</span>
                      <button
                        onClick={() => approveAgentAction(pa.agentId, pa.id)}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded transition-colors"
                      >
                        Approve
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Revenue Production Breakdown */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="pb-3 mb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Clinical Revenue by Category</h3>
              <p className="text-xs text-slate-500">Ontario ODA & BC BCDA distribution</p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>Crown, Bridge & Prosthetics</span>
                  <span className="font-mono font-semibold">$1,450.00 CAD (42%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full" style={{ width: '42%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>Direct Composite Restorations</span>
                  <span className="font-mono font-semibold">$1,020.00 CAD (30%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-full rounded-full" style={{ width: '30%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>Preventive Hygiene & Perio</span>
                  <span className="font-mono font-semibold">$685.00 CAD (20%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full" style={{ width: '20%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-slate-700 mb-1">
                  <span>Diagnostic & Radiography</span>
                  <span className="font-mono font-semibold">$280.00 CAD (8%)</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: '8%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
