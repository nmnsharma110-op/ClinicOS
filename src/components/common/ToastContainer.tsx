/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Global Toast Notification Center
 */

import React from 'react';
import { useClinic } from '../../context/ClinicContext';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useClinic();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none select-none">
      {toasts.map((toast) => {
        let Icon = Info;
        let colorClasses = 'bg-slate-900 text-white border-slate-700';

        if (toast.type === 'success') {
          Icon = CheckCircle2;
          colorClasses = 'bg-slate-900 text-white border-slate-800';
        } else if (toast.type === 'warning') {
          Icon = AlertTriangle;
          colorClasses = 'bg-amber-950 text-white border-amber-800';
        } else if (toast.type === 'error') {
          Icon = XCircle;
          colorClasses = 'bg-red-950 text-white border-red-800';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-xl border shadow-xl flex items-start gap-3 text-xs animate-in slide-in-from-bottom-2 fade-in ${colorClasses}`}
          >
            <Icon className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-0.5">
              <div className="font-bold">{toast.title}</div>
              {toast.description && (
                <div className="text-slate-300 text-[11px] leading-snug">{toast.description}</div>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
