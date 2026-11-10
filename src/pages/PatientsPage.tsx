/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Patient CRM Directory
 */

import React, { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  UserPlus,
  ArrowUpDown,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  Shield,
  AlertCircle,
  FileText,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { PatientProfilePage } from './PatientProfilePage';

export const PatientsPage: React.FC = () => {
  const {
    filteredPatients,
    patientsLoading,
    selectedPatientId,
    setSelectedPatientId,
    setPatientProfileTab,
    setIsNewPatientOpen,
    locations,
    selectedLocationId,
  } = useClinic();

  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'New Patient' | 'Inactive'>('All');
  const [sortField, setSortField] = useState<'name' | 'lastVisit' | 'chart'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [localSearch, setLocalSearch] = useState('');

  // If a patient is selected, render their full 11-tab profile!
  if (selectedPatientId) {
    return <PatientProfilePage />;
  }

  // Filter by status & local search
  const displayedPatients = filteredPatients
    .filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const q = localSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.firstName.toLowerCase().includes(q) ||
        p.lastName.toLowerCase().includes(q) ||
        p.chartNumber.toLowerCase().includes(q) ||
        p.phone.includes(q);
      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => {
      if (sortField === 'name') {
        const nameA = `${a.lastName} ${a.firstName}`;
        const nameB = `${b.lastName} ${b.firstName}`;
        return sortAsc ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      }
      if (sortField === 'chart') {
        return sortAsc
          ? a.chartNumber.localeCompare(b.chartNumber)
          : b.chartNumber.localeCompare(a.chartNumber);
      }
      // last visit
      const dateA = a.lastVisit || '';
      const dateB = b.lastVisit || '';
      return sortAsc ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
    });

  const handleOpenPatient = (id: string, tab: string = 'overview') => {
    setSelectedPatientId(id);
    setPatientProfileTab(tab);
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Patient Directory (CRM)</h2>
          <p className="text-xs text-slate-500">
            Canadian patient profiles, medical alerts, dental histories, and provincial insurance carriers.
          </p>
        </div>
        <button
          onClick={() => setIsNewPatientOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Patient</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search by patient name, chart number, or phone..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        {/* Status Filter Segmented Control */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          {(['All', 'Active', 'New Patient', 'Inactive'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Sort Controls */}
        <div className="flex items-center gap-2 text-slate-500">
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>Sort:</span>
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-md px-2 py-1 text-slate-700 font-medium"
          >
            <option value="name">Patient Name</option>
            <option value="chart">Chart Number</option>
            <option value="lastVisit">Last Visit Date</option>
          </select>
          <button
            onClick={() => setSortAsc(!sortAsc)}
            className="p-1 rounded hover:bg-slate-100 text-slate-700 font-bold"
            title="Toggle sort direction"
          >
            {sortAsc ? '↑' : '↓'}
          </button>
        </div>
      </div>

      {/* Patient Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Chart #</th>
                <th className="py-3 px-4">Patient Name</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Clinic Location</th>
                <th className="py-3 px-4">Insurance Provider</th>
                <th className="py-3 px-4">Last Visit</th>
                <th className="py-3 px-4">Next Visit</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Balance</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patientsLoading ? (
                <tr><td colSpan={10} className="py-8 text-center text-slate-500">Loading clinic patient records…</td></tr>
              ) : displayedPatients.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-slate-500">
                    No patients found matching your search and filter criteria.
                  </td>
                </tr>
              ) : (
                displayedPatients.map((patient) => {
                  const loc = locations.find((l) => l.id === patient.assignedLocationId);
                  const hasAllergyAlert =
                    patient.medicalHistory.allergies.length > 0 &&
                    !patient.medicalHistory.allergies.includes('NKDA');

                  return (
                    <tr
                      key={patient.id}
                      onClick={() => handleOpenPatient(patient.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700">
                        {patient.chartNumber}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 group-hover:text-blue-600 flex items-center gap-1.5">
                          <span>
                            {patient.firstName} {patient.lastName}
                          </span>
                          {hasAllergyAlert && (
                            <span title="Critical Medical / Drug Allergy Alert">
                              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          DOB: {patient.dateOfBirth} · {patient.gender}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        <div>{patient.phone}</div>
                        <div className="text-[11px] text-slate-400">{patient.email}</div>
                      </td>

                      <td className="py-3 px-4 text-slate-700">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{loc?.shortName || 'Toronto'}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{patient.insurance.provider}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {patient.insurance.policyNumber}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-600 font-mono">
                        {patient.lastVisit || '—'}
                      </td>

                      <td className="py-3 px-4 font-mono font-medium text-blue-600">
                        {patient.nextVisit || 'None booked'}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            patient.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : patient.status === 'New Patient'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {patient.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-800">
                        ${patient.outstandingBalanceCad.toFixed(2)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenPatient(patient.id);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Open Chart"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {displayedPatients.length} Canadian patient records</span>
          <span>Click any row to open full 11-tab clinical profile</span>
        </div>
      </div>
    </div>
  );
};
