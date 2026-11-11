import React from 'react';
import {
  Activity, Bot, Cable, CheckCheck, ChevronRight, Command,
  LayoutDashboard, ListTodo, Settings2, Workflow,
} from 'lucide-react';
import { useClinic, NavigationPage } from '../../context/ClinicContext';

type NavItem = { id: NavigationPage; label: string; icon: React.ElementType; detail?: string };

const primary: NavItem[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'assistant', label: 'Assistant', icon: Command, detail: 'Chat & voice' },
  { id: 'agents', label: 'AI agents', icon: Bot },
  { id: 'tasks', label: 'Tasks & approvals', icon: CheckCheck },
];

const workspace: NavItem[] = [
  { id: 'automation', label: 'Automations', icon: Workflow },
  { id: 'integrations', label: 'Integrations', icon: Cable },
  { id: 'analytics', label: 'Performance', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export const Sidebar: React.FC = () => {
  const { activePage, setActivePage } = useClinic();

  const renderItems = (items: NavItem[]) => items.map(({ id, label, icon: Icon, detail }) => {
    const active = activePage === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setActivePage(id)}
        aria-current={active ? 'page' : undefined}
        className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${active ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-950/20' : 'text-slate-300 hover:bg-slate-900 hover:text-white'}`}
      >
        <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{label}</span>
          {detail && <span className={`block text-[10px] ${active ? 'text-indigo-100' : 'text-slate-500'}`}>{detail}</span>}
        </span>
        {active && <ChevronRight className="h-4 w-4 opacity-80" />}
      </button>
    );
  });

  return (
    <aside className="flex min-h-screen w-[250px] shrink-0 flex-col border-r border-slate-800 bg-[#0b1020] text-slate-200">
      <div className="flex h-[72px] items-center gap-3 border-b border-slate-800 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-950/40">
          <Bot className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[16px] font-bold tracking-tight text-white">ClinicOS</div>
          <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">AI workforce</div>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <section className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Workspace</div>
          {renderItems(primary)}
        </section>
        <section className="space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Manage</div>
          {renderItems(workspace)}
        </section>
      </nav>

      <div className="m-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-slate-200">
          <Activity className="h-3.5 w-3.5 text-emerald-400" /> Safe execution mode
        </div>
        <p className="text-[10px] leading-relaxed text-slate-500">External actions require staff approval. Agents remain inactive until connected and configured.</p>
      </div>
      <div className="border-t border-slate-800 px-5 py-4 text-[10px] text-slate-500">ClinicOS · AI operations layer</div>
    </aside>
  );
};
