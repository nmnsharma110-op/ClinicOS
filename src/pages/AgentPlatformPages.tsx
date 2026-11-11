import React, { useState } from 'react';
import {
  Activity, ArrowUpRight, Bot, Check, CheckCircle2, Clock3, Command,
  ExternalLink, Headphones, Link2, MessageSquare, Mic, Pause, Play,
  Plus, RefreshCw, ShieldCheck, Sparkles, Workflow, X,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

const agents = [
  { id: 'recall', name: 'Patient Recall Agent', role: 'Patient reactivation', description: 'Find potentially overdue patients, prepare approved outreach and coordinate recall follow-up.', status: 'First agent', icon: RefreshCw },
  { id: 'appointment', name: 'Appointment Agent', role: 'Scheduling coordination', description: 'Handle booking requests, rescheduling, cancellations and appointment confirmations.', status: 'Planned', icon: Clock3 },
  { id: 'frontdesk', name: 'Front Desk Agent', role: 'Patient enquiries', description: 'Respond to routine enquiries, collect information and route requests to clinic staff.', status: 'Planned', icon: Headphones },
  { id: 'billing', name: 'Billing & Insurance Agent', role: 'Financial administration', description: 'Assist with invoice questions, payment follow-ups and insurance administration.', status: 'Planned', icon: CheckCircle2 },
  { id: 'treatment', name: 'Treatment Follow-up Agent', role: 'Treatment coordination', description: 'Follow up on clinic-approved treatment plans and coordinate next administrative steps.', status: 'Planned', icon: MessageSquare },
  { id: 'operations', name: 'Clinic Operations Agent', role: 'Operational support', description: 'Summarise outstanding work, flag operational bottlenecks and prepare reports.', status: 'Planned', icon: Activity },
];

const Panel: React.FC<{ title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }> = ({ title, description, children, action }) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-sm font-semibold text-slate-900">{title}</h2>{description && <p className="mt-1 text-xs text-slate-500">{description}</p>}</div>
      {action}
    </div>
    {children}
  </section>
);

const PageHeader: React.FC<{ eyebrow: string; title: string; description: string; action?: React.ReactNode }> = ({ eyebrow, title, description, action }) => (
  <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
    <div>
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">{eyebrow}</div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-950 md:text-[28px]">{title}</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-slate-500">{description}</p>
    </div>
    {action}
  </div>
);

const EmptyState: React.FC<{ icon: React.ElementType; title: string; description: string }> = ({ icon: Icon, title, description }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm"><Icon className="h-5 w-5" /></div>
    <div className="text-sm font-semibold text-slate-800">{title}</div>
    <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">{description}</p>
  </div>
);

export const OverviewPage: React.FC = () => {
  const { setActivePage } = useClinic();
  return (
    <div className="animate-in fade-in">
      <PageHeader eyebrow="ClinicOS / Overview" title="Your AI workforce, at a glance." description="Connect the dental software your clinic already uses, then delegate administrative work to specialised AI agents." action={<button onClick={() => setActivePage('integrations')} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"><Link2 className="h-4 w-4" /> Connect software</button>} />
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Connected systems', value: '0', note: 'Connect your practice software', icon: Link2 },
          { label: 'Agents running', value: '0', note: 'No agents executing tasks', icon: Bot },
          { label: 'Awaiting approval', value: '0', note: 'No pending actions', icon: ShieldCheck },
        ].map(item => <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{item.label}</span><item.icon className="h-4 w-4 text-slate-400" /></div><div className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{item.value}</div><div className="mt-1 text-[11px] text-slate-500">{item.note}</div></div>)}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        <Panel title="Your AI workforce" description="Specialised agents share one secure runtime and connector layer." action={<button onClick={() => setActivePage('agents')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">View agents <ArrowUpRight className="ml-1 inline h-3.5 w-3.5" /></button>}>
          <div className="grid gap-3 sm:grid-cols-2">
            {agents.slice(0, 4).map((agent, index) => <div key={agent.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><agent.icon className="h-4 w-4" /></div><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${index === 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{agent.status}</span></div><div className="mt-3 text-sm font-semibold text-slate-900">{agent.name}</div><div className="mt-1 text-[11px] text-slate-500">{agent.role}</div></div>)}
          </div>
        </Panel>
        <Panel title="Getting started" description="A safe path from connection to first completed task.">
          <ol className="space-y-4">
            {[
              ['Connect Open Dental', 'Authorise access to your existing PMS.'],
              ['Configure Patient Recall', 'Set clinic rules and approved communication channels.'],
              ['Review proposed work', 'Staff approve actions before they execute.'],
            ].map(([title, detail], index) => <li key={title} className="flex gap-3"><div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${index === 0 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{index + 1}</div><div><div className="text-xs font-semibold text-slate-800">{title}</div><p className="mt-1 text-[11px] leading-relaxed text-slate-500">{detail}</p></div></li>)}
          </ol>
        </Panel>
      </div>
      <div className="mt-5"><Panel title="System status" description="No live PMS or messaging connection has been configured yet."><div className="grid gap-3 sm:grid-cols-3"><div className="flex items-center gap-2 text-xs text-slate-600"><span className="h-2 w-2 rounded-full bg-amber-500" /> Open Dental · Not connected</div><div className="flex items-center gap-2 text-xs text-slate-600"><span className="h-2 w-2 rounded-full bg-slate-300" /> Messaging · Not configured</div><div className="flex items-center gap-2 text-xs text-slate-600"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Approval policy · Enabled</div></div></Panel></div>
    </div>
  );
};

export const AgentsPage: React.FC = () => (
  <div className="animate-in fade-in">
    <PageHeader eyebrow="Workforce" title="AI agents" description="Each agent has a defined responsibility, tools, permissions and approval policy. Agents remain inactive until their integrations and safeguards are configured." />
    <div className="grid gap-4 lg:grid-cols-2">
      {agents.map((agent, index) => <section key={agent.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><agent.icon className="h-5 w-5" /></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${index === 0 ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{agent.status}</span></div><h2 className="mt-4 text-sm font-semibold text-slate-900">{agent.name}</h2><div className="mt-1 text-xs font-medium text-indigo-600">{agent.role}</div><p className="mt-3 min-h-10 text-xs leading-relaxed text-slate-500">{agent.description}</p><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-500"><span>{index === 0 ? 'Open Dental integration required' : 'Available in a later release'}</span><span className="inline-flex items-center gap-1"><Pause className="h-3 w-3" /> Inactive</span></div></section>)}
    </div>
  </div>
);

export const AssistantPage: React.FC = () => {
  const [input, setInput] = useState('');
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-4xl flex-col animate-in fade-in">
      <div className="flex-1 py-10 text-center"><div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-200"><Sparkles className="h-7 w-7" /></div><div className="text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600">ClinicOS assistant</div><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">What should your AI workforce handle?</h1><p className="mx-auto mt-3 max-w-xl text-sm text-slate-500">Give instructions by text or voice. The assistant will route work to the right agent and request approval before external actions.</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"><textarea value={input} onChange={event => setInput(event.target.value)} disabled placeholder="The agent runtime will be connected in the next implementation phase..." rows={3} className="w-full resize-none bg-transparent p-2 text-sm outline-none placeholder:text-slate-400 disabled:cursor-not-allowed" /><div className="flex items-center justify-between border-t border-slate-100 pt-3"><div className="flex items-center gap-2 text-[11px] text-slate-400"><Mic className="h-4 w-4" /> Voice input planned</div><button disabled className="rounded-xl bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-500">Runtime not connected</button></div></div>
      <p className="mt-3 text-center text-[10px] text-slate-400">No commands are executed in this foundation build.</p>
    </div>
  );
};

export const TasksPage: React.FC = () => (
  <div className="animate-in fade-in"><PageHeader eyebrow="Governance" title="Tasks & approvals" description="Review proposed actions, approve exact changes and inspect execution outcomes. Every approval will be tied to a specific action payload." /><Panel title="Approval queue" description="Nothing is awaiting review because the agent execution runtime has not been connected."><EmptyState icon={ShieldCheck} title="No pending approvals" description="When an agent proposes an external action, it will appear here with the patient reference, exact action, reason and expiry." /></Panel><div className="mt-5"><Panel title="Execution history" description="A durable history of completed, failed and cancelled tasks."><EmptyState icon={ListTodoIcon} title="No executions yet" description="Agent runs will appear here after the first integration and runtime are enabled." /></Panel></div></div>
);

function ListTodoIcon(props: React.ComponentProps<typeof CheckCircle2>) { return <CheckCircle2 {...props} />; }

export const AutomationsPage: React.FC = () => (
  <div className="animate-in fade-in"><PageHeader eyebrow="Workflows" title="Automations" description="Configure scheduled and event-triggered work that invokes agents with explicit limits and approval rules." /><Panel title="Workflow library" description="Automations are paused by default and cannot execute until their required connector and agent are configured."><EmptyState icon={Workflow} title="No automations configured" description="The first planned workflow is a daily Patient Recall review after the Open Dental connector is verified." /></Panel></div>
);

export const IntegrationsPage: React.FC = () => (
  <div className="animate-in fade-in"><PageHeader eyebrow="Connections" title="Integrations" description="Connect the practice management and communication systems your clinic already uses. Credentials are stored server-side and never sent to AI models." /><div className="grid gap-4 lg:grid-cols-2"><Panel title="Practice management" description="Your existing dental software remains the source of truth."><div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4"><div className="flex items-center justify-between"><div><div className="text-sm font-semibold text-slate-900">Open Dental</div><div className="mt-1 text-[11px] text-slate-500">First supported connector · REST API</div></div><span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-semibold text-amber-800">Not connected</span></div><p className="mt-3 text-xs leading-relaxed text-slate-600">Connection requires an authorised Open Dental API setup, clinic-controlled credentials and a verified test connection.</p><div className="mt-4 flex flex-wrap gap-2"><a href="https://www.opendental.com/site/apispecification.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">API documentation <ExternalLink className="h-3 w-3" /></a></div></div><div className="mt-3 rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">Dentrix and ClearDent are future connector candidates. Availability depends on vendor approval and supported API access.</div></Panel><Panel title="Communication providers" description="Messaging integrations will be configured separately from the PMS connector."><EmptyState icon={MessageSquare} title="No provider connected" description="Email is the planned first channel. SMS and WhatsApp will be added after consent, delivery and opt-out handling are implemented." /></Panel></div></div>
);

export const PerformancePage: React.FC = () => (
  <div className="animate-in fade-in"><PageHeader eyebrow="Observability" title="Performance" description="Measure real work completed, reliability, human review, time saved and AI operating cost. No estimated metrics are shown as actual results." /><div className="grid gap-4 md:grid-cols-3">{['Completed tasks','Success rate','AI usage cost'].map(label => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs text-slate-500">{label}</div><div className="mt-3 text-2xl font-semibold text-slate-900">—</div><div className="mt-1 text-[10px] text-slate-400">Available after runtime activation</div></div>)}</div><div className="mt-5"><Panel title="Execution reliability" description="Failures, retries, latency and connector health."><EmptyState icon={Activity} title="No execution data yet" description="Performance reporting will populate from verified agent execution and integration events." /></Panel></div></div>
);

export const AgentSettingsPage: React.FC = () => (
  <div className="animate-in fade-in"><PageHeader eyebrow="Configuration" title="Workspace settings" description="Manage clinic identity, agent permissions, security and operational defaults." /><div className="grid gap-4 lg:grid-cols-2"><Panel title="Execution policy" description="Default safety configuration for all agents."><div className="space-y-3"><div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-600" /><div><div className="text-xs font-semibold text-slate-800">Human approval required</div><p className="mt-1 text-[11px] text-slate-500">External actions require explicit staff approval in the initial release.</p></div></div><div className="flex items-start gap-3"><Check className="mt-0.5 h-4 w-4 text-emerald-600" /><div><div className="text-xs font-semibold text-slate-800">Least-privilege access</div><p className="mt-1 text-[11px] text-slate-500">Connectors receive only the permissions needed for enabled workflows.</p></div></div><div className="flex items-start gap-3"><Pause className="mt-0.5 h-4 w-4 text-amber-600" /><div><div className="text-xs font-semibold text-slate-800">Agents paused until configured</div><p className="mt-1 text-[11px] text-slate-500">No agent runs automatically in this foundation build.</p></div></div></div></Panel><Panel title="Workspace configuration" description="Clinic and staff settings will be connected to the authenticated organisation."><EmptyState icon={Settings2Icon} title="Configuration not yet available" description="Organisation-specific settings will be added with the connector and permission-management implementation." /></Panel></div></div>
);

function Settings2Icon(props: React.ComponentProps<typeof ShieldCheck>) { return <ShieldCheck {...props} />; }
