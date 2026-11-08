/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Practice Intelligence & Canadian Dental Benchmarks
 */

import React, { useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  Calendar,
  Users,
  CheckCircle2,
  ArrowUpRight,
  Filter,
  PieChart,
  MapPin,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export const AnalyticsPage: React.FC = () => {
  const { invoices, appointments, patients, staffList, locations } = useClinic();
  const [dateRange, setDateRange] = useState<'30d' | 'q3' | 'ytd'>('30d');

  const totalRev = invoices.reduce((acc, inv) => acc + inv.totalCad, 0);
  const totalOutstanding = invoices.reduce((acc, inv) => acc + inv.balanceCad, 0);
  const totalAppointments = appointments.length;

  const completedAppts = appointments.filter((a) => a.status === 'Completed').length;
  const cancelledAppts = appointments.filter((a) => a.status === 'Cancelled' || a.status === 'No-show').length;
  const cancellationRate = totalAppointments > 0 ? ((cancelledAppts / totalAppointments) * 100).toFixed(1) : '0';

  // Practitioners breakdown
  const dentists = staffList.filter((s) => s.role === 'Dentist');

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Practice Intelligence & Financial Analytics
          </h2>
          <p className="text-xs text-slate-500">
            Canadian dental group performance benchmarks, chair productivity, and case acceptance ratios.
          </p>
        </div>

        {/* Date Filter */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setDateRange('30d')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              dateRange === '30d'
                ? 'bg-white text-slate-900 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => setDateRange('q3')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              dateRange === 'q3'
                ? 'bg-white text-slate-900 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Q3 2026
          </button>
          <button
            onClick={() => setDateRange('ytd')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              dateRange === 'ytd'
                ? 'bg-white text-slate-900 font-semibold shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Year-to-Date
          </button>
        </div>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Gross Production Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900">
            ${totalRev.toLocaleString('en-CA', { minimumFractionDigits: 2 })} CAD
          </div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>+12.4% vs Canadian average</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Case Acceptance Rate</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900">78.5%</div>
          <div className="flex items-center gap-1 text-[11px] text-blue-600 font-medium mt-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Target: 75% met</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Hygiene Re-care Retention</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900">89.2%</div>
          <div className="text-[11px] text-slate-500 mt-1">6-month active recall compliance</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span>Cancellation & No-Show Rate</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-amber-600">{cancellationRate}%</div>
          <div className="text-[11px] text-slate-500 mt-1">Waitlist backfill mitigated 90%</div>
        </div>
      </div>

      {/* Multi-Location Comparison: Toronto vs Vancouver */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm">Multi-Location Branch Benchmarking</h3>
            <span className="text-slate-400 font-mono text-[11px]">Ontario vs British Columbia</span>
          </div>

          <div className="space-y-4">
            {locations.map((loc) => {
              const locInvoices = invoices.filter((i) => i.locationId === loc.id);
              const locTotal = locInvoices.reduce((acc, i) => acc + i.totalCad, 0);
              const locAppts = appointments.filter((a) => a.locationId === loc.id);
              return (
                <div key={loc.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between font-bold text-slate-900">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-blue-600" />
                      {loc.name}
                    </span>
                    <span className="font-mono text-blue-700">${locTotal.toFixed(2)} CAD</span>
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{loc.city}, {loc.province} · {loc.operatories.length} Chairs</span>
                    <span>{locAppts.length} appointments recorded</span>
                  </div>

                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden mt-1">
                    <div
                      className="bg-blue-600 h-full rounded-full"
                      style={{ width: `${Math.min(100, (locTotal / 2000) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Practitioner Productivity */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <div className="pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm">Attending Practitioner Productivity</h3>
            <p className="text-slate-500 text-[11px]">Production per chair hour & diagnostic acceptance</p>
          </div>

          <div className="space-y-3">
            {dentists.map((doc) => {
              const docAppts = appointments.filter((a) => a.practitionerId === doc.id);
              const docTotal = docAppts.reduce((acc, a) => acc + a.feeCad, 0);
              return (
                <div key={doc.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
                  <div className="flex justify-between font-semibold text-slate-900">
                    <span>{doc.name}</span>
                    <span className="font-mono text-slate-800">${docTotal.toFixed(2)} CAD</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>{doc.title}</span>
                    <span>{docAppts.length} scheduled visits</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
