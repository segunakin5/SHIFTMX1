import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './src/contexts/AppContext';
import AppLayout from './src/components/AppLayout';
import DashboardPage from './src/pages/DashboardPage';
import SchedulePage from './src/pages/SchedulePage';
import TradesPage from './src/pages/TradesPage';
import NotificationsPage from './src/pages/NotificationsPage';
import RTOPage from './src/pages/RTOPage';
import PickXPage from './src/pages/PickXPage';
import SettingsPage from './src/pages/SettingsPage';

const App: React.FC = () => (
  <AppProvider>
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="schedule" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="trades" element={<TradesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="rto" element={<RTOPage />} />
        <Route path="pickx" element={<PickXPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  </AppProvider>
);

export default App;
