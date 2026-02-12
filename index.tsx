import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { ToastProvider } from './src/components/Toast';
import ErrorBoundary from './src/components/ErrorBoundary';
import LoadingSpinner from './src/components/LoadingSpinner';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './src/styles/app.css';

// Lazy-loaded pages
const LandingPage = lazy(() => import('./src/pages/LandingPage'));
const PricingPage = lazy(() => import('./src/pages/PricingPage'));
const SignupPage = lazy(() => import('./src/pages/SignupPage'));
const CheckoutPage = lazy(() => import('./src/pages/CheckoutPage'));
const OnboardingPage = lazy(() => import('./src/pages/OnboardingPage'));
const LoginPage = lazy(() => import('./src/pages/LoginPage'));
const App = lazy(() => import('./App'));

// React Query client with sensible defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
      refetchOnWindowFocus: true,
    },
    mutations: {
      retry: 1,
    },
  },
});

function AuthGate() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner fullscreen message="Initializing..." />;
  }

  return (
    <Suspense fallback={<LoadingSpinner fullscreen />}>
      <Routes>
        {/* Public routes — accessible without authentication */}
        <Route path="/" element={isAuthenticated ? <Navigate to="/schedule" replace /> : <LandingPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/signup" element={isAuthenticated ? <Navigate to="/schedule" replace /> : <SignupPage />} />
        <Route path="/login" element={isAuthenticated ? <Navigate to="/schedule" replace /> : <LoginPage />} />

        {/* Auth-required routes */}
        <Route path="/checkout" element={isAuthenticated ? <CheckoutPage /> : <Navigate to="/signup" replace />} />
        <Route path="/onboarding" element={isAuthenticated ? <OnboardingPage /> : <Navigate to="/signup" replace />} />
        <Route path="/*" element={isAuthenticated ? <App /> : <Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <AuthGate />
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
