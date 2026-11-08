/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Top Navigation Bar with Location Selector & Global Search
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  Search,
  Bell,
  HelpCircle,
  Plus,
  User,
  ChevronDown,
  X,
  CalendarPlus,
  UserPlus,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';

export const TopBar: React.FC = () => {
  const {
    activePage,
    locations,
    selectedLocationId,
    setSelectedLocationId,
    currentStaff,
    staffList,
    setCurrentStaffId,
    patients,
    setSelectedPatientId,
    setActivePage,
    setPatientProfileTab,
    setIsHelpOpen,
    isNotificationsOpen,
    setIsNotificationsOpen,
    agents,
    setIsBookApptOpen,
    setIsNewPatientOpen,
  } = useClinic();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [staffDropdownOpen, setStaffDropdownOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchDropdownRef = useRef<HTMLDivElement>(null);

  // Close search dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchDropdownRef.current &&
        !searchDropdownRef.current.contains(e.target as Node) &&
        !searchInputRef.current?.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter patients for global search popup
  const searchResults = searchTerm.trim()
    ? patients.filter(
        (p) =>
          p.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.chartNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.phone.includes(searchTerm)
      )
    : [];

  const handleSelectPatient = (patientId: string) => {
    setSelectedPatientId(patientId);
    setPatientProfileTab('overview');
    setActivePage('patients');
    setSearchOpen(false);
    setSearchTerm('');
  };

  // Human approval pending items
  const allPendingApprovals = agents.flatMap((a) =>
    a.pendingApprovals.map((pa) => ({ ...pa, agentName: a.name }))
  );

  const getPageTitle = () => {
    switch (activePage) {
      case 'dashboard':
        return 'Executive Practice Dashboard';
      case 'patients':
        return 'Patient Relationship Management (CRM)';
      case 'appointments':
        return 'Appointment Scheduling & Operatories';
      case 'clinical-records':
        return 'Clinical Records & Odontogram';
      case 'treatment-plans':
        return 'Treatment Planning & Case Acceptance';
      case 'communications':
        return 'Unified Patient Communications';
      case 'billing':
        return 'Billing, Invoices & Claims';
      case 'staff':
        return 'Staff Roster & Practice Privileges';
      case 'ai-workforce':
        return 'AI Workforce Command Centre';
      case 'automation':
        return 'Workflow Automation Engine';
      case 'analytics':
        return 'Practice Intelligence & Benchmarks';
      case 'settings':
        return 'Practice Configuration & Canadian Fee Guide';
      default:
        return 'ClinicOS';
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shadow-xs">
      {/* Zone 1: Location Selector & Current View Title */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="relative">
          <button
            onClick={() => setLocationDropdownOpen(!locationDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/80 text-xs font-semibold text-slate-800 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span className="truncate max-w-[170px]">
              {selectedLocationId === 'all'
                ? 'All Canadian Locations (2)'
                : locations.find((l) => l.id === selectedLocationId)?.name || 'Select Clinic'}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-500" />
          </button>

          {locationDropdownOpen && (
            <div className="absolute left-0 mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50 animate-in fade-in slide-in-from-top-1">
              <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-slate-400 border-b border-slate-100">
                Clinic Location Filter
              </div>
              <button
                onClick={() => {
                  setSelectedLocationId('all');
                  setLocationDropdownOpen(false);
                }}
                className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                  selectedLocationId === 'all' ? 'text-blue-600 font-semibold bg-blue-50/50' : 'text-slate-700'
                }`}
              >
                <span>All Locations (Consolidated View)</span>
                {selectedLocationId === 'all' && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
              </button>
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  onClick={() => {
                    setSelectedLocationId(loc.id);
                    setLocationDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                    selectedLocationId === loc.id ? 'text-blue-600 font-semibold bg-blue-50/50' : 'text-slate-700'
                  }`}
                >
                  <div>
                    <div className="font-medium text-slate-800">{loc.name}</div>
                    <div className="text-[11px] text-slate-400">{loc.city}, {loc.province} · {loc.operatories.length} chairs</div>
                  </div>
                  {selectedLocationId === loc.id && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="hidden lg:flex items-center text-xs text-slate-400">
          <span className="font-semibold text-slate-800">{getPageTitle()}</span>
        </div>
      </div>

      {/* Zone 2: Global Patient Search Bar */}
      <div className="relative flex-1 max-w-md mx-2">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            placeholder="Search patient name, chart number, or phone..."
            className="w-full bg-slate-50 hover:bg-slate-100/70 focus:bg-white pl-9 pr-8 py-1.5 text-xs text-slate-800 placeholder-slate-400 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSearchOpen(false);
              }}
              className="absolute right-2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Global Search Popover */}
        {searchOpen && searchTerm.trim() && (
          <div
            ref={searchDropdownRef}
            className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50 max-h-80 overflow-y-auto animate-in fade-in"
          >
            <div className="p-2 border-b border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Patient Search Results</span>
              <span>{searchResults.length} matching</span>
            </div>
            {searchResults.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No patient found matching &ldquo;{searchTerm}&rdquo;
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {searchResults.map((patient) => (
                  <button
                    key={patient.id}
                    onClick={() => handleSelectPatient(patient.id)}
                    className="w-full text-left p-3 hover:bg-slate-50 transition-colors flex items-center justify-between group"
                  >
                    <div>
                      <div className="font-semibold text-xs text-slate-800 group-hover:text-blue-600 flex items-center gap-2">
                        {patient.firstName} {patient.lastName}
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1 py-0.5 rounded">
                          {patient.chartNumber}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {patient.phone} · {patient.address.city}, {patient.address.province}
                      </div>
                    </div>
                    <div className="text-right text-[11px]">
                      <span className="text-blue-600 font-medium group-hover:underline flex items-center gap-1">
                        Open Chart <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Zone 3: Actions, Notifications, Help & Staff Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Quick Action: New Appointment */}
        <button
          onClick={() => setIsBookApptOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors shrink-0"
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Book Appt</span>
        </button>

        {/* Quick Action: Register Patient */}
        <button
          onClick={() => setIsNewPatientOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline">New Patient</span>
        </button>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors relative"
            title="Operational Notifications"
          >
            <Bell className="w-4 h-4" />
            {allPendingApprovals.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-white" />
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-900">Notifications & Approvals</span>
                <span className="text-[11px] font-mono text-amber-600 font-semibold">
                  {allPendingApprovals.length} pending
                </span>
              </div>
              <div className="py-2 space-y-2 max-h-64 overflow-y-auto">
                {allPendingApprovals.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    All clear. No pending human approvals required.
                  </p>
                ) : (
                  allPendingApprovals.map((pa) => (
                    <div
                      key={pa.id}
                      className="p-2.5 rounded-lg bg-amber-50/60 border border-amber-200/70 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-semibold text-slate-900">
                        <span>{pa.summary}</span>
                        <span className="text-[10px] text-amber-700">{pa.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{pa.details}</p>
                      <div className="pt-1 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400">Agent: {pa.agentName}</span>
                        <button
                          onClick={() => {
                            setActivePage('ai-workforce');
                            setIsNotificationsOpen(false);
                          }}
                          className="text-[11px] font-semibold text-blue-600 hover:underline"
                        >
                          Review in AI Workforce
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Help Modal Trigger */}
        <button
          onClick={() => setIsHelpOpen(true)}
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          title="ClinicOS Practice Help & Guide"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Staff Profile Switcher */}
        <div className="relative border-l border-slate-200 pl-2.5">
          <button
            onClick={() => setStaffDropdownOpen(!staffDropdownOpen)}
            className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {currentStaff.name.charAt(3) || 'D'}
            </div>
            <div className="hidden xl:block text-left">
              <div className="text-xs font-semibold text-slate-800 leading-tight">
                {currentStaff.name}
              </div>
              <div className="text-[10px] text-slate-500">{currentStaff.role}</div>
            </div>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {staffDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50 animate-in fade-in">
              <div className="px-3 py-1.5 border-b border-slate-100">
                <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                  Switch Active Role (Demo)
                </div>
                <div className="text-xs font-semibold text-slate-800 mt-0.5">{currentStaff.name}</div>
                <div className="text-[11px] text-slate-500">{currentStaff.title}</div>
              </div>
              <div className="py-1 max-h-56 overflow-y-auto">
                {staffList.map((staff) => (
                  <button
                    key={staff.id}
                    onClick={() => {
                      setCurrentStaffId(staff.id);
                      setStaffDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors ${
                      currentStaff.id === staff.id ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-700'
                    }`}
                  >
                    <div>
                      <div className="font-medium">{staff.name}</div>
                      <div className="text-[10px] text-slate-400">{staff.role}</div>
                    </div>
                    {currentStaff.id === staff.id && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded font-medium">
                        Active
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
