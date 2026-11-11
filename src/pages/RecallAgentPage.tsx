import React, { useMemo, useState } from 'react';
import { useClinic } from '../context/ClinicContext';
import { Patient } from '../types';

const DEFAULT_RECALL_MONTHS = 6;

type RecallCandidate = {
  patient: Patient;
  dueDate: Date;
  overdueDays: number;
};

const parseDate = (value?: string): Date | null => {
  if (!value) return null;
  const parsed = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
};

const buildReminder = (patient: Patient) =>
  `Hello ${patient.firstName}, this is a reminder from your dental clinic that you may be due for a routine visit. Please contact our team if you would like to arrange an appointment. If you have already booked, please disregard this message. Reply or call the clinic if you have any questions.`;

export const RecallAgentPage: React.FC = () => {
  const { patients, patientsLoading, showToast } = useClinic();
  const [recallMonths, setRecallMonths] = useState(DEFAULT_RECALL_MONTHS);
  const [search, setSearch] = useState('');
  const [copiedPatientId, setCopiedPatientId] = useState<string | null>(null);

  const { candidates, excludedNoConsent, excludedNoHistory } = useMemo(() => {
    const today = new Date();
    const eligible: RecallCandidate[] = [];
    let noConsent = 0;
    let noHistory = 0;

    patients.forEach(patient => {
      if (patient.status !== 'Active') return;
      if (!patient.consents?.electronicCommConsent) {
        noConsent += 1;
        return;
      }
      const nextVisit = parseDate(patient.nextVisit);
      if (nextVisit && nextVisit >= today) return;

      const lastVisit = parseDate(patient.dentalHistory?.lastCleaningDate) || parseDate(patient.lastVisit);
      if (!lastVisit) {
        noHistory += 1;
        return;
      }

      const dueDate = addMonths(lastVisit, recallMonths);
      if (dueDate <= today) {
        eligible.push({
          patient,
          dueDate,
          overdueDays: Math.max(0, Math.floor((today.getTime() - dueDate.getTime()) / 86400000)),
        });
      }
    });

    eligible.sort((a, b) => b.overdueDays - a.overdueDays);
    return { candidates: eligible, excludedNoConsent: noConsent, excludedNoHistory: noHistory };
  }, [patients, recallMonths]);

  const visibleCandidates = candidates.filter(({ patient }) =>
    `${patient.firstName} ${patient.lastName} ${patient.phone}`.toLowerCase().includes(search.toLowerCase())
  );

  const copyReminder = async (patient: Patient) => {
    try {
      await navigator.clipboard.writeText(buildReminder(patient));
      setCopiedPatientId(patient.id);
      showToast('success', 'Reminder copied', 'Review and send it using the clinic-approved communication process.');
    } catch {
      showToast('error', 'Could not copy reminder', 'Your browser may block clipboard access.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">ClinicOS Agent 01</div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Patient Recall Agent</h1>
          <p className="mt-1 text-sm text-slate-500">Find patients who may be due for a routine visit and prepare reminders for staff review.</p>
        </div>
        <span className="inline-flex w-fit items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Draft mode · Nothing is sent</span>
      </header>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Patients to review</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{patientsLoading ? '—' : candidates.length}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Excluded · no communication consent</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{patientsLoading ? '—' : excludedNoConsent}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Excluded · no visit date</div>
          <div className="mt-1 text-3xl font-bold text-slate-900">{patientsLoading ? '—' : excludedNoHistory}</div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Recall criteria</h2>
            <p className="text-xs text-slate-500">An administrative filter only. The clinic must confirm the appropriate recall interval.</p>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            Due after
            <select value={recallMonths} onChange={event => setRecallMonths(Number(event.target.value))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value={3}>3 months</option>
              <option value={4}>4 months</option>
              <option value={6}>6 months</option>
              <option value={9}>9 months</option>
              <option value={12}>12 months</option>
            </select>
          </label>
        </div>
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search patient name or phone..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        {patientsLoading ? (
          <div className="py-10 text-center text-sm text-slate-500">Loading clinic patients…</div>
        ) : visibleCandidates.length === 0 ? (
          <div className="rounded-lg bg-slate-50 px-4 py-10 text-center">
            <div className="font-medium text-slate-800">No patients to review</div>
            <p className="mt-1 text-sm text-slate-500">{patients.length === 0 ? 'No patient records are currently available for this clinic.' : 'No eligible patients match these recall criteria.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="py-3 pr-3">Patient</th><th className="py-3 pr-3">Last visit used</th><th className="py-3 pr-3">Due date</th><th className="py-3 pr-3">Overdue</th><th className="py-3">Reminder</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleCandidates.map(({ patient, dueDate, overdueDays }) => {
                  const lastVisit = parseDate(patient.dentalHistory?.lastCleaningDate) || parseDate(patient.lastVisit);
                  return (
                    <tr key={patient.id}>
                      <td className="py-3 pr-3">
                        <div className="font-medium text-slate-900">{patient.firstName} {patient.lastName}</div>
                        <div className="text-xs text-slate-500">{patient.phone || patient.email || 'No contact details'}</div>
                      </td>
                      <td className="py-3 pr-3 text-slate-600">{lastVisit?.toLocaleDateString() || '—'}</td>
                      <td className="py-3 pr-3 text-slate-600">{dueDate.toLocaleDateString()}</td>
                      <td className="py-3 pr-3"><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">{overdueDays} days</span></td>
                      <td className="py-3"><button onClick={() => copyReminder(patient)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{copiedPatientId === patient.id ? 'Copied' : 'Copy draft'}</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="text-xs leading-relaxed text-slate-500">Safety: only active patients with recorded electronic-communication consent are included. Patients with a future appointment are excluded. This first version does not send messages, book appointments or make clinical decisions. Recall timing must be confirmed by the clinic.</p>
    </div>
  );
};
