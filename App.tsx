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
import EquipmentPage from './src/pages/EquipmentPage';
import MeetingsPage from './src/pages/MeetingsPage';
import TimeLogPage from './src/pages/TimeLogPage';
import DeptSchoolPage from './src/pages/DeptSchoolPage';
import BulletinPage from './src/pages/BulletinPage';
import SocialLoungePage from './src/pages/SocialLoungePage';
import ResourcesPage from './src/pages/ResourcesPage';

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
          <Route path="equipment" element={<EquipmentPage />} />
          <Route path="bulletin" element={<BulletinPage />} />
          <Route path="resources" element={<ResourcesPage />} />
          <Route path="lounge" element={<SocialLoungePage />} />
          <Route path="meetings" element={<MeetingsPage />} />
          <Route path="timelog" element={<TimeLogPage />} />
          <Route path="breaks" element={<Navigate to="/timelog" replace />} />
          <Route path="school" element={<SupervisorRoute><DeptSchoolPage /></SupervisorRoute>} />
          <Route path="my-settings" element={<EmployeeSettingsPage />} />
          <Route path="settings" element={<SupervisorRoute><SettingsPage /></SupervisorRoute>} />
          <Route path="import" element={<SupervisorRoute><ImportPage /></SupervisorRoute>} />
        </Route>
      </Routes>
    </OrgProvider>
  </AppProvider>
);

export default App;
