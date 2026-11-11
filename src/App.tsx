/**
 * ClinicOS AI Workforce application shell.
 * Existing PMS modules are intentionally removed from active navigation.
 * Legacy source files remain in the repository for safe rollback/reference.
 */
import React from 'react';
import { ClinicProvider, useClinic } from './context/ClinicContext';
import { AuthGate } from './components/auth/AuthGate';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import {
  OverviewPage,
  AgentsPage,
  AssistantPage,
  TasksPage,
  AutomationsPage,
  IntegrationsPage,
  PerformancePage,
  AgentSettingsPage,
} from './pages/AgentPlatformPages';
import { ToastContainer } from './components/common/ToastContainer';

const MainAppContent: React.FC = () => {
  const { activePage } = useClinic();

  const renderPage = () => {
    switch (activePage) {
      case 'agents': return <AgentsPage />;
      case 'assistant': return <AssistantPage />;
      case 'tasks': return <TasksPage />;
      case 'automation': return <AutomationsPage />;
      case 'integrations': return <IntegrationsPage />;
      case 'analytics': return <PerformancePage />;
      case 'settings': return <AgentSettingsPage />;
      case 'dashboard':
      default: return <OverviewPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="mx-auto w-full max-w-[1600px] flex-1 overflow-y-auto p-5 md:p-8">
          {renderPage()}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AuthGate>
      <ClinicProvider>
        <MainAppContent />
      </ClinicProvider>
    </AuthGate>
  );
}
