import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './contexts/AuthContext';
import Header from './components/Header';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import OwnerRoute from './components/owner/OwnerRoute';
import OwnerLayout from './components/owner/OwnerLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DriverRegisterPage from './pages/auth/DriverRegisterPage';
import PublicOwnerRegisterPage from './pages/auth/OwnerRegisterPage';
import DashboardPage from './pages/DashboardPage';
import StationListPage from './pages/stations/StationListPage';
import StationDetailPage from './pages/stations/StationDetailPage';
import StationMapPage from './pages/stations/StationMapPage';
import VehicleListPage from './pages/vehicles/VehicleListPage';
import VehicleFormPage from './pages/vehicles/VehicleFormPage';
import BookingListPage from './pages/bookings/BookingListPage';
import SessionListPage from './pages/sessions/SessionListPage';
import ProfilePage from './pages/ProfilePage';
import PaymentListPage from './pages/payments/PaymentListPage';
import NotificationListPage from './pages/notifications/NotificationListPage';
import ReviewListPage from './pages/reviews/ReviewListPage';
import SupportPage from './pages/support/SupportPage';

import OwnerDashboardPage from './pages/owner/OwnerDashboardPage';
import OwnerStationsPage from './pages/owner/OwnerStationsPage';
import OwnerStationFormPage from './pages/owner/OwnerStationFormPage';
import OwnerStationDetailPage from './pages/owner/OwnerStationDetailPage';
import OwnerChargersPage from './pages/owner/OwnerChargersPage';
import OwnerLivePage from './pages/owner/OwnerLivePage';
import OwnerBookingsPage from './pages/owner/OwnerBookingsPage';
import OwnerSessionsPage from './pages/owner/OwnerSessionsPage';
import OwnerPricingPage from './pages/owner/OwnerPricingPage';
import OwnerSchedulePage from './pages/owner/OwnerSchedulePage';
import OwnerRevenuePage from './pages/owner/OwnerRevenuePage';
import OwnerPayoutsPage from './pages/owner/OwnerPayoutsPage';
import OwnerMaintenancePage from './pages/owner/OwnerMaintenancePage';
import OwnerStaffPage from './pages/owner/OwnerStaffPage';
import OwnerReviewsPage from './pages/owner/OwnerReviewsPage';
import OwnerReportsPage from './pages/owner/OwnerReportsPage';

import OwnerLoginPage from './pages/owner/auth/OwnerLoginPage';
import OwnerAuthRegisterPage from './pages/owner/auth/OwnerRegisterPage';
import OwnerOnboardingPage from './pages/owner/auth/OwnerOnboardingPage';
import OwnerPendingPage from './pages/owner/auth/OwnerPendingPage';

import AdminLayout from './components/admin/AdminLayout';
import AdminRoute from './components/admin/AdminRoute';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminOwnersPage from './pages/admin/AdminOwnersPage';
import AdminOwnerApplicationsPage from './pages/admin/AdminOwnerApplicationsPage';
import AdminStationsPage from './pages/admin/AdminStationsPage';
import AdminChargersPage from './pages/admin/AdminChargersPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminSessionsPage from './pages/admin/AdminSessionsPage';
import AdminPaymentsPage from './pages/admin/AdminPaymentsPage';
import AdminPayoutsPage from './pages/admin/AdminPayoutsPage';
import AdminMaintenancePage from './pages/admin/AdminMaintenancePage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

import LandingPage from './pages/landing/LandingPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

const CustomerShell = ({ children }) => (
  <div className="vw-customer-shell d-flex flex-column min-vh-100">
    <Header />
    <main className="vw-customer-main flex-grow-1">{children}</main>
    <Footer />
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Routes>
            {/* Landing page */}
            <Route path="/" element={<LandingPage />} />

            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/register/driver" element={<DriverRegisterPage />} />
            <Route path="/register/owner" element={<PublicOwnerRegisterPage />} />

            {/* Customer routes */}
            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><DashboardPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/stations" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><StationListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/stations/map" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><StationMapPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/stations/:id" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><StationDetailPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/vehicles" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><VehicleListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/vehicles/new" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><VehicleFormPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/vehicles/:id/edit" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><VehicleFormPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/bookings" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><BookingListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/sessions" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><SessionListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/payments" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><PaymentListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><NotificationListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/reviews" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><ReviewListPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/support" element={<ProtectedRoute allowedRoles={['customer']}><CustomerShell><SupportPage /></CustomerShell></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><CustomerShell><ProfilePage /></CustomerShell></ProtectedRoute>} />

            {/* Owner auth routes */}
            <Route path="/owner/login" element={<OwnerLoginPage />} />
            <Route path="/owner/register" element={<OwnerAuthRegisterPage />} />
            <Route path="/owner/onboarding" element={<ProtectedRoute allowedRoles={['station_owner']}><OwnerOnboardingPage /></ProtectedRoute>} />
            <Route path="/owner/pending" element={<ProtectedRoute allowedRoles={['station_owner']}><OwnerPendingPage /></ProtectedRoute>} />

            {/* Owner routes */}
            <Route path="/owner" element={<OwnerRoute><OwnerLayout /></OwnerRoute>}>
              <Route index element={<OwnerDashboardPage />} />
              <Route path="stations" element={<OwnerStationsPage />} />
              <Route path="stations/new" element={<OwnerStationFormPage />} />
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
            </Route>

            {/* Admin routes */}
            <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
              <Route index element={<AdminDashboardPage />} />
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
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<div className="container py-5 text-center"><h1>404</h1><p>Page not found</p></div>} />
          </Routes>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}
