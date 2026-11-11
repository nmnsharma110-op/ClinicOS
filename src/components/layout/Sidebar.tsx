/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Persistent Vertical Navigation Sidebar
 */

import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileHeart,
  FileSpreadsheet,
  MessageSquare,
  Receipt,
  UserCheck,
  Bot,
  Cpu,
  BarChart3,
  Settings,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useClinic, NavigationPage } from '../../context/ClinicContext';

interface NavItem {
  id: NavigationPage;
  label: string;
  icon: React.ElementType;
  badge?: number | string;
}

export const Sidebar: React.FC = () => {
  const { activePage, setActivePage, agents, conversations } = useClinic();

  // Calculate badges
  const pendingApprovalsCount = agents.reduce(
    (acc, agent) => acc + agent.pendingApprovals.length,
    0
  );

  const unreadMessagesCount = conversations.reduce(
    (acc, conv) => acc + conv.unreadCount,
    0
  );

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'patients', label: 'Patients', icon: Users },
    { id: 'appointments', label: 'Appointments', icon: CalendarDays },
    { id: 'clinical-records', label: 'Clinical Records', icon: FileHeart },
    { id: 'treatment-plans', label: 'Treatment Plans', icon: FileSpreadsheet },
    {
      id: 'communications',
      label: 'Communications',
      icon: MessageSquare,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    { id: 'billing', label: 'Billing & Ledger', icon: Receipt },
    { id: 'staff', label: 'Staff Management', icon: UserCheck },
    {
      id: 'ai-workforce',
      label: 'Patient Recall Agent',
      icon: Bot,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
    { id: 'automation', label: 'Automation', icon: Cpu },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-slate-950 text-slate-300 flex flex-col shrink-0 border-r border-slate-800/80 min-h-screen select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-slate-800/80 gap-3">
        <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
          {/* Custom dental icon: refined crown / tooth glyph */}
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <path d="M12 2C8.5 2 6 4.5 6 8c0 3.2 1.4 6.8 2.5 10.5.5 1.7 1.7 2.5 3 2.5s2.5-.8 3-2.5C15.6 14.8 17 11.2 17 8c0-3.5-2.5-6-5-6zm-1.8 15.8C9.2 14.4 8 11.2 8 8c0-2.4 1.7-4 4-4s4 1.6 4 4c0 3.2-1.2 6.4-2.2 9.8-.3 1-.9 1.2-1.8 1.2s-1.5-.2-1.8-1.2z" />
          </svg>
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-white text-base tracking-tight font-display">
              ClinicOS
            </span>
            <span className="text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded bg-blue-900/60 text-blue-300 border border-blue-700/40">
              CA
            </span>
          </div>
          <span className="text-[11px] text-slate-400">Dental Practice OS</span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Core Operations
        </div>
        {navItems.slice(0, 7).map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                    isActive
                      ? 'bg-white text-blue-700'
                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="px-3 pt-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Autonomous & Intelligence
        </div>
        {navItems.slice(7).map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-all group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                    isActive
                      ? 'bg-white text-blue-700'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Canadian Dental Regulatory Guardrail Notice */}
      <div className="p-3 m-3 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] text-slate-400 flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
          <span>Dental Safety Standard</span>
        </div>
        <p className="leading-relaxed text-[10.5px]">
          Clinical diagnoses & prescriptions require licensed dentist digital sign-off.
        </p>
      </div>

      {/* Organization Info Footer */}
      <div className="px-4 py-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <div>
          <div className="text-white font-medium truncate text-[11.5px]">Aurora Dental Group</div>
          <div className="text-[10px] text-slate-400">Toronto · Vancouver</div>
        </div>
        <button
          onClick={() => setActivePage('settings')}
          className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors"
          title="Organisation Settings"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
