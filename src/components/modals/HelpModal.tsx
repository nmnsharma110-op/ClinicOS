/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Practice Guide & System Architecture Modal
 */

import React from 'react';
import { X, ShieldCheck, Bot, FileText, CheckCircle, MapPin, Calculator } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';

export const HelpModal: React.FC = () => {
  const { isHelpOpen, setIsHelpOpen } = useClinic();

  if (!isHelpOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden animate-in zoom-in-95">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">
              OS
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">ClinicOS Practice Guide</h3>
              <p className="text-xs text-slate-500">
                Operating System documentation for Canadian dental clinics and multi-location networks.
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsHelpOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs text-slate-700">
          {/* Section 1: Multi-Location Architecture */}
          <div className="p-3.5 rounded-lg bg-blue-50/60 border border-blue-100 space-y-1.5">
            <h4 className="font-bold text-blue-950 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Multi-Location Canadian Network</span>
            </h4>
            <p className="leading-relaxed text-slate-600">
              ClinicOS supports multi-branch dental groups. Switch between <strong>Downtown Toronto Flagship (Ontario HST 13%)</strong> and <strong>Pacific Heights Dental (Vancouver BC GST 5%)</strong>, or view consolidated practice analytics via the top bar location selector.
            </p>
          </div>

          {/* Section 2: Clinical Records & Non-Diagnostic Guardrails */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Healthcare Safety & Clinical Signing</span>
            </h4>
            <p className="leading-relaxed text-slate-600">
              In accordance with Canadian provincial dental regulations (RCDSO Ontario, CDSBC British Columbia), clinical notes are authored as drafts and can only be locked and digitally signed by licensed dental surgeons (DDS/DMD). AI agents are strictly non-diagnostic and cannot modify signed clinical charts or prescribe pharmacotherapy.
            </p>
          </div>

          {/* Section 3: Dual Tooth Numbering System */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-amber-600" />
              <span>Interactive Odontogram Charting</span>
            </h4>
            <p className="leading-relaxed text-slate-600">
              Toggle dynamically between <strong>FDI World Dental Federation (ISO 3950)</strong> (11-48 adult / 51-85 primary) and <strong>Universal Numbering System</strong> (1-32 adult / A-T primary). Select individual teeth to inspect pathology and surface involvement (Mesial, Distal, Occlusal, Buccal, Lingual).
            </p>
          </div>

          {/* Section 4: AI Workforce Command Centre */}
          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-indigo-600" />
              <span>Autonomous AI Workforce & Human Approvals</span>
            </h4>
            <p className="leading-relaxed text-slate-600">
              8 specialized agents oversee reception, calendar optimization, patient post-op check-ins, CDAnet billing, and analytics. Tasks requiring human discretion (such as overbooking, emergency slot swaps, or collection letters) enter the Human-in-the-Loop review queue.
            </p>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
          <span className="text-slate-400">ClinicOS Enterprise v2.4 (Canada)</span>
          <button
            onClick={() => setIsHelpOpen(false)}
            className="px-4 py-1.5 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
