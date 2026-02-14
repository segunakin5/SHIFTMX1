/**
 * Integration Test Harness
 *
 * Provides `renderWithProviders()` that wraps components in the same
 * provider tree as the real app — QueryClient, MemoryRouter, Toast,
 * AuthProvider, AppProvider, OrgProvider — with all API calls mocked.
 *
 * Usage:
 *   import { renderApp } from './harness';
 *   renderApp('/notifications');
 */
import React, { type ReactElement } from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../../components/Toast';
import { AuthProvider } from '../../contexts/AuthContext';
import { AppProvider } from '../../contexts/AppContext';
import { OrgProvider } from '../../contexts/OrgContext';
import AppLayout from '../../components/AppLayout';

/* ── Fresh QueryClient per test (no retries, no refetch) ─────── */

export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

/* ── Render a standalone component with partial provider tree ── */

export interface RenderOptions {
  route?: string;
  queryClient?: QueryClient;
}

/**
 * Wrap `ui` in QueryClientProvider + MemoryRouter + ToastProvider + AuthProvider.
 * Does NOT include AppProvider/OrgProvider — use this for auth-only pages
 * (Login, Signup, Landing, Pricing).
 */
export function renderWithAuth(
  ui: ReactElement,
  { route = '/', queryClient }: RenderOptions = {},
): RenderResult {
  const qc = queryClient ?? createTestQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthProvider>
            {ui}
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/**
 * Wrap `ui` in the FULL provider tree — same as the production app.
 * Use this for any authenticated page that reads from AppContext.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/dashboard', queryClient }: RenderOptions = {},
): RenderResult {
  const qc = queryClient ?? createTestQueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthProvider>
            <AppProvider>
              <OrgProvider>
                {ui}
              </OrgProvider>
            </AppProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/**
 * Render the full App component at a given route — this includes
 * AppLayout, routing, and the sidebar/toolbar chrome.
 */
export function renderApp(
  route: string,
  { queryClient }: Omit<RenderOptions, 'route'> = {},
): RenderResult {
  const qc = queryClient ?? createTestQueryClient();

  // Import pages inline to avoid circular deps
  const DashboardPage = React.lazy(() => import('../../pages/DashboardPage'));
  const SchedulePage = React.lazy(() => import('../../pages/SchedulePage'));
  const TradesPage = React.lazy(() => import('../../pages/TradesPage'));
  const NotificationsPage = React.lazy(() => import('../../pages/NotificationsPage'));
  const RTOPage = React.lazy(() => import('../../pages/RTOPage'));
  const PickXPage = React.lazy(() => import('../../pages/PickXPage'));
  const SettingsPage = React.lazy(() => import('../../pages/SettingsPage'));
  const EmployeeSettingsPage = React.lazy(() => import('../../pages/EmployeeSettingsPage'));
  const ImportPage = React.lazy(() => import('../../pages/ImportPage'));
  const AccessDeniedPage = React.lazy(() => import('../../pages/AccessDeniedPage'));

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthProvider>
            <AppProvider>
              <OrgProvider>
                <React.Suspense fallback={<div>Loading...</div>}>
                  <Routes>
                    <Route element={<AppLayout />}>
                      <Route path="dashboard" element={<DashboardPage />} />
                      <Route path="schedule" element={<SchedulePage />} />
                      <Route path="trades" element={<TradesPage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="rto" element={<RTOPage />} />
                      <Route path="pickx" element={<PickXPage />} />
                      <Route path="settings" element={<SettingsPage />} />
                      <Route path="my-settings" element={<EmployeeSettingsPage />} />
                      <Route path="import" element={<ImportPage />} />
                      <Route path="access-denied" element={<AccessDeniedPage />} />
                    </Route>
                  </Routes>
                </React.Suspense>
              </OrgProvider>
            </AppProvider>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
