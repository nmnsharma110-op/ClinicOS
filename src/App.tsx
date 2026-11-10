/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS — Complete AI-Powered Dental Practice Management Platform
 */

import React from 'react';
import { ClinicProvider, useClinic } from './context/ClinicContext';
import { AuthGate } from './components/auth/AuthGate';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { DashboardPage } from './pages/DashboardPage';
import { PatientsPage } from './pages/PatientsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { ClinicalRecordsPage } from './pages/ClinicalRecordsPage';
import { TreatmentPlansPage } from './pages/TreatmentPlansPage';
import { CommunicationsPage } from './pages/CommunicationsPage';
import { BillingPage } from './pages/BillingPage';
import { StaffPage } from './pages/StaffPage';
import { AIWorkforcePage } from './pages/AIWorkforcePage';
import { AutomationPage } from './pages/AutomationPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { BookAppointmentModal } from './components/modals/BookAppointmentModal';
import { RegisterPatientModal } from './components/modals/RegisterPatientModal';
import { HelpModal } from './components/modals/HelpModal';
import { ToastContainer } from './components/common/ToastContainer';

const MainAppContent: React.FC = () => {
  const { activePage } = useClinic();

  const renderActivePage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'patients':
        return <PatientsPage />;
      case 'appointments':
        return <AppointmentsPage />;
      case 'clinical-records':
        return <ClinicalRecordsPage />;
      case 'treatment-plans':
        return <TreatmentPlansPage />;
      case 'communications':
        return <CommunicationsPage />;
      case 'billing':
        return <BillingPage />;
      case 'staff':
        return <StaffPage />;
      case 'ai-workforce':
        return <AIWorkforcePage />;
      case 'automation':
        return <AutomationPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Persistent Left Sidebar */}
      <Sidebar />

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Persistent Top Bar */}
        <TopBar />

        {/* Dynamic Page Content Viewport */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 max-w-7xl w-full mx-auto">
          {renderActivePage()}
        </main>
      </div>

      {/* Modals & Feedback Notifications */}
      <BookAppointmentModal />
      <RegisterPatientModal />
      <HelpModal />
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
