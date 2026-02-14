import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useAppContext } from './src/contexts/AppContext';
import { OrgProvider } from './src/contexts/OrgContext';
import AppLayout from './src/components/AppLayout';
import DashboardPage from './src/pages/DashboardPage';
import SchedulePage from './src/pages/SchedulePage';
import TradesPage from './src/pages/TradesPage';
import NotificationsPage from './src/pages/NotificationsPage';
import RTOPage from './src/pages/RTOPage';
import PickXPage from './src/pages/PickXPage';
import SettingsPage from './src/pages/SettingsPage';
import EmployeeSettingsPage from './src/pages/EmployeeSettingsPage';
import ImportPage from './src/pages/ImportPage';
import AccessDeniedPage from './src/pages/AccessDeniedPage';

/** Route guard: renders children only if the current user is a supervisor */
function SupervisorRoute({ children }: { children: React.ReactNode }) {
  const { isSupervisor } = useAppContext();
  return isSupervisor ? <>{children}</> : <AccessDeniedPage />;
}

const App: React.FC = () => (
  <AppProvider>
    <OrgProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="trades" element={<TradesPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="rto" element={<RTOPage />} />
          <Route path="pickx" element={<PickXPage />} />
          <Route path="my-settings" element={<EmployeeSettingsPage />} />
          <Route path="settings" element={<SupervisorRoute><SettingsPage /></SupervisorRoute>} />
          <Route path="import" element={<SupervisorRoute><ImportPage /></SupervisorRoute>} />
        </Route>
      </Routes>
    </OrgProvider>
  </AppProvider>
);

export default App;
