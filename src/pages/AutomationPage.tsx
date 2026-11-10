/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Workflow Automation Centre
 */

import React from 'react';
import {
  Cpu,
  Play,
  Pause,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export const AutomationPage: React.FC = () => {
  const { workflows, toggleWorkflowStatus, simulateWorkflowRun } = useClinic();

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            <span>Workflow Configuration</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Workflow Automation Centre
          </h2>
          <p className="text-xs text-slate-500">
            Configure future workflows and record test runs. Background triggers and external actions are not connected.
          </p>
        </div>
      </div>

      {/* Workflows List */}
      <div className="space-y-4">
        {workflows.map((wf) => {
          const isActive = wf.status === 'active';
          return (
            <div
              key={wf.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-slate-300 transition-all space-y-4 text-xs"
            >
              {/* Header row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    <Cpu className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{wf.title}</h3>
                    <div className="text-[11px] text-slate-400">
                      Test runs: {wf.executionCount} · Last run: {wf.lastRun}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleWorkflowStatus(wf.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {isActive ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                        <span>Active</span>
                      </>
                    ) : (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                        <span>Paused</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => simulateWorkflowRun(wf.id)}
                    className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                  >
                    <Sparkles className="w-3 h-3 text-blue-400" />
                    <span>Test Trigger</span>
                  </button>
                </div>
              </div>

              {/* Trigger -> Conditions -> Actions Flow Steps */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-600" /> Trigger Event
                  </span>
                  <p className="font-semibold text-slate-800">{wf.trigger}</p>
                  <p className="text-[11px] text-slate-500">Delay: {wf.delayText}</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Evaluation Conditions
                  </span>
                  <p className="text-slate-700 leading-snug">{wf.conditions}</p>
                </div>

                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-200 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-blue-800 flex items-center justify-between">
                    <span>Automated Action</span>
                    {wf.requiresApproval && (
                      <span className="text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded font-mono text-[9px]">
                        Requires Approval
                      </span>
                    )}
                  </span>
                  <p className="text-blue-950 font-medium leading-snug">{wf.action}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
