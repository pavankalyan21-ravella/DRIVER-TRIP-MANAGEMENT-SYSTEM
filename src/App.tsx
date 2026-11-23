import React from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { LoginPage } from './components/auth/LoginPage';
import { DispatcherDashboard } from './components/dispatcher/DispatcherDashboard';
import { DriverDashboard } from './components/driver/DriverDashboard';
import { FleetReports } from './components/fleet/FleetReports';
import { AppShell } from './components/layout/AppShell';
import { ScheduleTimeline } from './components/shared/ScheduleTimeline';
import { ConfirmDialog } from './components/ui/ConfirmDialog';
import { ToastContainer } from './components/ui/ToastContainer';
import { AppProvider, useApp } from './context/AppContext';

const MainRouter: React.FC = () => {
  const { currentUser, activePage } = useApp();

  if (!currentUser) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'admin-drivers':
        return <AdminDashboard section="drivers" />;
      case 'admin-vehicles':
        return <AdminDashboard section="vehicles" />;
      case 'admin-users':
        return <AdminDashboard section="users" />;
      case 'admin-locations':
        return <AdminDashboard section="locations" />;
      case 'dispatch-dashboard':
        return <DispatcherDashboard mode="overview" />;
      case 'dispatch-trips':
        return <DispatcherDashboard mode="trips" />;
      case 'driver-dashboard':
        return <DriverDashboard mode="active" />;
      case 'driver-history':
        return <DriverDashboard mode="history" />;
      case 'fleet-reports':
        return <FleetReports mode="analytics" />;
      case 'fleet-trips':
        return <FleetReports mode="logs" />;
      case 'schedule-timeline':
        return <ScheduleTimeline />;
      default:
        return null;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
};

export default function App() {
  return (
    <AppProvider>
      <MainRouter />
      <ToastContainer />
      <ConfirmDialog />
    </AppProvider>
  );
}
