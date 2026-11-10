/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Appointment Management & Multi-View Calendar
 */

import React, { useState } from 'react';
import {
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  Filter,
  Clock,
  User,
  Stethoscope,
  MapPin,
  CheckCircle,
  XCircle,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { AppointmentStatus } from '../types';

export const AppointmentsPage: React.FC = () => {
  const {
    filteredAppointments,
    updateAppointmentStatus,
    staffList,
    locations,
    selectedLocationId,
    setIsBookApptOpen,
    setSelectedPatientId,
    setPatientProfileTab,
    setActivePage,
    showToast,
  } = useClinic();

  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>('day');
  const [selectedPractitionerId, setSelectedPractitionerId] = useState<string>('all');
  const [currentDate, setCurrentDate] = useState(() => new Date().toLocaleDateString('en-CA'));
  const selectedDate = new Date(`${currentDate}T12:00:00`);
  const selectedDayLabel = selectedDate.toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const shiftCalendarDate = (days: number) => {
    const next = new Date(`${currentDate}T12:00:00`);
    next.setDate(next.getDate() + days);
    setCurrentDate(next.toLocaleDateString('en-CA'));
  }

  // Practitioners filter
  const displayedAppointments = filteredAppointments.filter((a) => {
    return (
      selectedPractitionerId === 'all' || a.practitionerId === selectedPractitionerId
    );
  });

  // Operatories for the active location or consolidated
  const dayAppointments = displayedAppointments.filter((appointment) => appointment.date === currentDate);
  const activeLocObj = locations.find((l) => l.id === selectedLocationId);
  const operatories = activeLocObj
    ? activeLocObj.operatories
    : ['Op 1 - Restorative', 'Op 2 - Hygiene Suite', 'Op 3 - Surgical', 'Op 4 - Consultation'];

  const handleStatusChange = async (appointmentId: string, status: AppointmentStatus) => {
    try { await updateAppointmentStatus(appointmentId, status); }
    catch (error) { showToast('error', 'Status could not be updated', error instanceof Error ? error.message : 'Please try again.'); }
  };

  const handlePatientClick = (patientId: string) => {
    setSelectedPatientId(patientId);
    setPatientProfileTab('overview');
    setActivePage('patients');
  };

  const getStatusBadge = (status: AppointmentStatus) => {
    switch (status) {
      case 'Checked in':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'In progress':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Confirmed':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Completed':
        return 'bg-slate-200 text-slate-800 border-slate-300';
      case 'Cancelled':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'No-show':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>Scheduling Command</span>
            <span>·</span>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Previous day" onClick={() => shiftCalendarDate(-1)} className="p-1 rounded hover:bg-slate-100"><ChevronLeft className="w-3.5 h-3.5" /></button>
              <span>{selectedDayLabel}</span>
              <button type="button" aria-label="Next day" onClick={() => shiftCalendarDate(1)} className="p-1 rounded hover:bg-slate-100"><ChevronRight className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => setCurrentDate(new Date().toLocaleDateString('en-CA'))} className="ml-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50">Today</button>
            </div>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Appointment Management & Calendar
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Day / Week / Month View Switcher */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-medium">
            <button
              onClick={() => setCalendarView('day')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                calendarView === 'day'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Day View (Chairs)
            </button>
            <button
              onClick={() => setCalendarView('week')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                calendarView === 'week'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Week View
            </button>
            <button
              onClick={() => setCalendarView('month')}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                calendarView === 'month'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Month View
            </button>
          </div>

          {/* Book Appointment CTA */}
          <button
            onClick={() => setIsBookApptOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-700">Practitioner Filter:</span>
            <select
              value={selectedPractitionerId}
              onChange={(e) => setSelectedPractitionerId(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-800"
            >
              <option value="all">All Practitioners (Dentists & Hygienists)</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          <span className="font-semibold text-slate-800">
            {displayedAppointments.length} Appointments Displayed
          </span>
        </div>
      </div>

      {/* View 1: Day View with Operatory Chair Columns */}
      {calendarView === 'day' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs overflow-x-auto">
          <div className="min-w-[800px]">
            <div className="grid grid-cols-4 gap-4 pb-3 border-b border-slate-200">
              {operatories.map((op) => (
                <div key={op} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-center">
                  <div className="font-bold text-xs text-slate-900">{op}</div>
                  <div className="text-[10.5px] text-slate-500">Operatory Active · Ontario Standard</div>
                </div>
              ))}
            </div>

            {/* Operatory Content Columns */}
            <div className="grid grid-cols-4 gap-4 pt-4 min-h-[500px]">
              {operatories.map((op) => {
                const chairAppts = dayAppointments.filter((a) => a.operatory === op && (selectedLocationId === 'all' || a.locationId === selectedLocationId));
                return (
                  <div key={op} className="space-y-3 bg-slate-50/50 p-2 rounded-xl border border-dashed border-slate-200">
                    {chairAppts.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs">
                        Operatory available
                      </div>
                    ) : (
                      chairAppts.map((appt) => (
                        <div
                          key={appt.id}
                          className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs hover:border-blue-400 transition-all text-xs space-y-2 group"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                              {appt.startTime} - {appt.endTime}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${getStatusBadge(
                                appt.status
                              )}`}
                            >
                              {appt.status}
                            </span>
                          </div>

                          <div>
                            <button
                              onClick={() => handlePatientClick(appt.patientId)}
                              className="font-bold text-slate-900 hover:text-blue-600 hover:underline block text-left"
                            >
                              {appt.patientName}
                            </button>
                            <div className="text-[11px] text-slate-600 mt-0.5">{appt.serviceType}</div>
                          </div>

                          <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-100 pt-2">
                            <span>{appt.practitionerName}</span>
                            <span className="font-mono font-semibold text-slate-700">
                              ${appt.feeCad.toFixed(2)}
                            </span>
                          </div>

                          {/* Quick Status Action Controls */}
                          <div className="flex items-center gap-1.5 pt-1">
                            <select
                              value={appt.status}
                              onChange={(e) =>
                                void handleStatusChange(appt.id, e.target.value as AppointmentStatus)
                              }
                              className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-700 font-medium"
                            >
                              <option value="Scheduled">Scheduled</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Checked in">Checked in</option>
                              <option value="In progress">In progress</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                              <option value="No-show">No-show</option>
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* View 2: Week / Month Summary Table */}
      {(calendarView === 'week' || calendarView === 'month') && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Practitioner</th>
                  <th className="py-3 px-4">Operatory</th>
                  <th className="py-3 px-4">Service & CDA Code</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fee (CAD)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedAppointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-slate-800">
                      {appt.date} · {appt.startTime}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <button
                        onClick={() => handlePatientClick(appt.patientId)}
                        className="hover:text-blue-600 hover:underline"
                      >
                        {appt.patientName}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{appt.practitionerName}</td>
                    <td className="py-3 px-4 text-slate-500">{appt.operatory}</td>
                    <td className="py-3 px-4 text-slate-800">
                      <div>{appt.serviceType}</div>
                      <span className="text-[10px] text-slate-400 font-mono">CDA #{appt.procedureCode}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{appt.durationMinutes}m</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${getStatusBadge(
                          appt.status
                        )}`}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                      ${appt.feeCad.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
