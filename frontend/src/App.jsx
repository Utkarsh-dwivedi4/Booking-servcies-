import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/common/ErrorBoundary';
import LoadingSkeleton from './components/common/LoadingSkeleton';
import ProtectedRoute from './routes/ProtectedRoute';
import AppShell from './components/layout/AppShell';
import LoginPage from './pages/auth/LoginPage';

const OverviewPage = lazy(() => import('./pages/dashboard/OverviewPage'));
const VehiclesPage = lazy(() => import('./pages/vehicles/VehiclesPage'));
const BookingsPage = lazy(() => import('./pages/bookings/BookingsPage'));
const MaintenancePage = lazy(() => import('./pages/maintenance/MaintenancePage'));
const CustomersPage = lazy(() => import('./pages/customers/CustomersPage'));
const AnalyticsPage = lazy(() => import('./pages/analytics/AnalyticsPage'));
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage'));
const SettingsPage = lazy(() => import('./pages/settings/SettingsPage'));

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <ErrorBoundary>
            <BrowserRouter>
              <Suspense
                fallback={
                  <div className="page-content">
                    <LoadingSkeleton rows={5} />
                  </div>
                }
              >
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route element={<ProtectedRoute />}>
                    <Route element={<AppShell />}>
                      <Route path="/" element={<OverviewPage />} />
                      <Route path="/vehicles" element={<VehiclesPage availabilityOnly={false} />} />
                      <Route path="/availability" element={<VehiclesPage availabilityOnly />} />
                      <Route path="/bookings" element={<BookingsPage operationsMode={false} />} />
                      <Route path="/operations" element={<BookingsPage operationsMode />} />
                      <Route path="/maintenance" element={<MaintenancePage />} />
                      <Route path="/customers" element={<CustomersPage />} />
                      <Route path="/analytics" element={<AnalyticsPage />} />
                      <Route path="/notifications" element={<NotificationsPage />} />
                      <Route path="/settings" element={<SettingsPage />} />
                    </Route>
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ErrorBoundary>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
