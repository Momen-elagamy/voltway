import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import OwnerRoute from './components/owner/OwnerRoute';
import OwnerLayout from './components/owner/OwnerLayout';
import ErrorBoundary from './components/ErrorBoundary';
import { UiProvider } from './lib/ui/UiContext';
import { ToastProvider } from './components/Toast';
import { LoadingState } from './components/ui';

// Landing + auth (small, eager)
const LandingPage = lazy(() => import('./pages/landing/LandingPage'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterChoicePage = lazy(() => import('./pages/auth/RegisterChoicePage'));
const DriverRegisterPage = lazy(() => import('./pages/auth/DriverRegisterPage'));
const PublicOwnerRegisterPage = lazy(() => import('./pages/auth/OwnerRegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage'));

// Customer area
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const StationListPage = lazy(() => import('./pages/stations/StationListPage'));
const StationDetailPage = lazy(() => import('./pages/stations/StationDetailPage'));
const StationMapPage = lazy(() => import('./pages/stations/StationMapPage'));
const VehicleListPage = lazy(() => import('./pages/vehicles/VehicleListPage'));
const VehicleFormPage = lazy(() => import('./pages/vehicles/VehicleFormPage'));
const BookingListPage = lazy(() => import('./pages/bookings/BookingListPage'));
const SessionListPage = lazy(() => import('./pages/sessions/SessionListPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const PaymentListPage = lazy(() => import('./pages/payments/PaymentListPage'));
const NotificationListPage = lazy(() => import('./pages/notifications/NotificationListPage'));
const ReviewListPage = lazy(() => import('./pages/reviews/ReviewListPage'));
const SupportPage = lazy(() => import('./pages/support/SupportPage'));

// Owner area
const OwnerDashboardPage = lazy(() => import('./pages/owner/OwnerDashboardPage'));
const OwnerStationsPage = lazy(() => import('./pages/owner/OwnerStationsPage'));
const OwnerStationFormPage = lazy(() => import('./pages/owner/OwnerStationFormPage'));
const OwnerStationDetailPage = lazy(() => import('./pages/owner/OwnerStationDetailPage'));
const OwnerChargersPage = lazy(() => import('./pages/owner/OwnerChargersPage'));
const OwnerLivePage = lazy(() => import('./pages/owner/OwnerLivePage'));
const OwnerBookingsPage = lazy(() => import('./pages/owner/OwnerBookingsPage'));
const OwnerSessionsPage = lazy(() => import('./pages/owner/OwnerSessionsPage'));
const OwnerPricingPage = lazy(() => import('./pages/owner/OwnerPricingPage'));
const OwnerSchedulePage = lazy(() => import('./pages/owner/OwnerSchedulePage'));
const OwnerRevenuePage = lazy(() => import('./pages/owner/OwnerRevenuePage'));
const OwnerPayoutsPage = lazy(() => import('./pages/owner/OwnerPayoutsPage'));
const OwnerMaintenancePage = lazy(() => import('./pages/owner/OwnerMaintenancePage'));
const OwnerStaffPage = lazy(() => import('./pages/owner/OwnerStaffPage'));
const OwnerReviewsPage = lazy(() => import('./pages/owner/OwnerReviewsPage'));
const OwnerReportsPage = lazy(() => import('./pages/owner/OwnerReportsPage'));

const OwnerOnboardingPage = lazy(() => import('./pages/owner/auth/OwnerOnboardingPage'));
const OwnerPendingPage = lazy(() => import('./pages/owner/auth/OwnerPendingPage'));

// Admin area
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminRoute = lazy(() => import('./components/admin/AdminRoute'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminOperationsPage = lazy(() => import('./pages/admin/AdminOperationsPage'));
const AdminNetworkPage = lazy(() => import('./pages/admin/AdminNetworkPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminOwnersPage = lazy(() => import('./pages/admin/AdminOwnersPage'));
const AdminOwnerApplicationsPage = lazy(() => import('./pages/admin/AdminOwnerApplicationsPage'));
const AdminStationsPage = lazy(() => import('./pages/admin/AdminStationsPage'));
const AdminChargersPage = lazy(() => import('./pages/admin/AdminChargersPage'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'));
const AdminSessionsPage = lazy(() => import('./pages/admin/AdminSessionsPage'));
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'));
const AdminPayoutsPage = lazy(() => import('./pages/admin/AdminPayoutsPage'));
const AdminMaintenancePage = lazy(() => import('./pages/admin/AdminMaintenancePage'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const AdminDisputesPage = lazy(() => import('./pages/admin/AdminDisputesPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'));
const AdminNotificationCenterPage = lazy(() => import('./pages/admin/AdminNotificationCenterPage'));
const WorkspaceProfilePage = lazy(() => import('./pages/WorkspaceProfilePage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

// Error pages (already statically imported by guards/boundary; keep static
// to avoid an ineffective dynamic-import chunk warning).
import { ForbiddenPage, NotFoundPage, ServerErrorPage, OfflineGate } from './components/ErrorPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function RouteFallback() {
  return (
    <div className="vw-route-fallback" role="status" aria-live="polite">
      <LoadingState text="Loading..." />
    </div>
  );
}

const CustomerShell = ({ children }) => (
  <div className="vw-customer-shell d-flex flex-column min-vh-100">
    <Header />
    <main className="vw-customer-main flex-grow-1">{children}</main>
    <Footer />
  </div>
);

export default function App() {
  return (
    <UiProvider>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
          <ErrorBoundary>
            <OfflineGate>
            <Suspense fallback={<RouteFallback />}>
            <Routes>
              {/* Landing page */}
              <Route path="/" element={<LandingPage />} />

              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              {/* /register is the account-type chooser (driver/owner) */}
              <Route path="/register" element={<RegisterChoicePage />} />
              <Route path="/register/driver" element={<DriverRegisterPage />} />
              <Route path="/register/owner" element={<PublicOwnerRegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              {/* Customer routes */}
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><DashboardPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/stations" element={<ProtectedRoute allowedRoles={['customer', 'station_owner', 'admin']}><CustomerShell><StationListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/stations/map" element={<ProtectedRoute allowedRoles={['customer', 'station_owner', 'admin']}><CustomerShell><StationMapPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/stations/:id" element={<ProtectedRoute allowedRoles={['customer', 'station_owner', 'admin']}><CustomerShell><StationDetailPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/vehicles" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><VehicleListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/vehicles/new" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><VehicleFormPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/vehicles/:id/edit" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><VehicleFormPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/bookings" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><BookingListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/sessions" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><SessionListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/payments" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><PaymentListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><NotificationListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/reviews" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><ReviewListPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/support" element={<ProtectedRoute allowedRoles={['customer', 'station_owner']}><CustomerShell><SupportPage /></CustomerShell></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><CustomerShell><ProfilePage /></CustomerShell></ProtectedRoute>} />

              {/* Owner auth routes (/register/owner aliases the public owner form) */}
              <Route path="/owner/register" element={<PublicOwnerRegisterPage />} />
              <Route path="/owner/onboarding" element={<ProtectedRoute allowedRoles={['station_owner']}><OwnerOnboardingPage /></ProtectedRoute>} />
              <Route path="/owner/pending" element={<ProtectedRoute allowedRoles={['station_owner']}><OwnerPendingPage /></ProtectedRoute>} />

              {/* Owner routes */}
              <Route path="/owner" element={<OwnerRoute><OwnerLayout /></OwnerRoute>}>
                <Route index element={<OwnerDashboardPage />} />
                <Route path="stations" element={<OwnerStationsPage />} />
                <Route path="stations/new" element={<OwnerStationFormPage />} />
                <Route path="stations/:id/edit" element={<OwnerStationFormPage />} />
                <Route path="stations/:id" element={<OwnerStationDetailPage />} />
                <Route path="stations/:id/chargers" element={<OwnerChargersPage />} />
                <Route path="chargers" element={<OwnerChargersPage />} />
                <Route path="live" element={<OwnerLivePage />} />
                <Route path="bookings" element={<OwnerBookingsPage />} />
                <Route path="sessions" element={<OwnerSessionsPage />} />
                <Route path="pricing" element={<OwnerPricingPage />} />
                <Route path="schedule" element={<OwnerSchedulePage />} />
                <Route path="revenue" element={<OwnerRevenuePage />} />
                <Route path="payouts" element={<OwnerPayoutsPage />} />
                <Route path="maintenance" element={<OwnerMaintenancePage />} />
                <Route path="staff" element={<OwnerStaffPage />} />
                <Route path="reviews" element={<OwnerReviewsPage />} />
                <Route path="reports" element={<OwnerReportsPage />} />
                <Route path="support" element={<SupportPage />} />
                <Route path="notifications" element={<NotificationListPage />} />
                <Route path="profile" element={<WorkspaceProfilePage />} />
              </Route>

              {/* Admin routes */}
              <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="operations" element={<AdminOperationsPage />} />
                <Route path="network" element={<AdminNetworkPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="owners" element={<AdminOwnersPage />} />
                <Route path="owners/applications" element={<AdminOwnerApplicationsPage />} />
                <Route path="stations" element={<AdminStationsPage />} />
                <Route path="stations/:id" element={<AdminStationsPage />} />
                <Route path="chargers" element={<AdminChargersPage />} />
                <Route path="bookings" element={<AdminBookingsPage />} />
                <Route path="sessions" element={<AdminSessionsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="payouts" element={<AdminPayoutsPage />} />
                <Route path="maintenance" element={<AdminMaintenancePage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="disputes" element={<AdminDisputesPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                        <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="profile" element={<WorkspaceProfilePage />} />
                <Route path="notifications" element={<AdminNotificationCenterPage />} />
              </Route>

              {/* Error pages */}
              <Route path="/403" element={<ForbiddenPage />} />
              <Route path="/500" element={<ServerErrorPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
            </OfflineGate>
          </ErrorBoundary>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
    </UiProvider>
  );
}
