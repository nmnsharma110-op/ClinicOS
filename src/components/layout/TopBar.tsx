import React, { useState } from 'react';
import { ChevronDown, LogOut, ShieldCheck } from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { getSupabaseClient } from '../../lib/supabase';

const titles: Record<string, string> = {
  dashboard: 'Workforce overview',
  assistant: 'AI assistant',
  agents: 'AI agents',
  tasks: 'Tasks & approvals',
  automation: 'Automations',
  integrations: 'Integrations',
  analytics: 'Performance',
  settings: 'Workspace settings',
};

export const TopBar: React.FC = () => {
  const { activePage, currentStaff } = useClinic();
  const [menuOpen, setMenuOpen] = useState(false);
  const title = titles[activePage] || 'ClinicOS';

  const signOut = async () => {
    const client = getSupabaseClient();
    if (client) await client.auth.signOut();
    setMenuOpen(false);
  };

  const initials = (currentStaff?.name || 'Clinic user')
    .split(' ')
    .map((part: string) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 backdrop-blur md:px-8">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-slate-900">{title}</div>
        <div className="mt-0.5 text-[11px] text-slate-500">AI workforce for your existing dental software</div>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          <span className="text-[11px] font-medium text-amber-800">PMS not connected</span>
        </div>
        <div className="hidden items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500 md:flex">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Approval mode
        </div>
        <div className="relative border-l border-slate-200 pl-3">
          <button type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">{initials}</div>
            <div className="hidden min-w-0 text-left sm:block">
              <div className="max-w-[130px] truncate text-xs font-semibold text-slate-800">{currentStaff?.name || 'Workspace user'}</div>
              <div className="text-[10px] text-slate-500">Workspace member</div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>
          {menuOpen && <div className="absolute right-0 top-12 z-30 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"><button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"><LogOut className="h-4 w-4 text-slate-400" /> Sign out</button></div>}
        </div>
      </div>
    </header>
  );
};
