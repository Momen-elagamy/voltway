import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getCustomerDashboard } from '../api/admin';
import { getStations } from '../api/stations';
import { getVehicles } from '../api/vehicles';
import { getPayments } from '../api/payments';
import { getNotifications } from '../api/notifications';
import { useAuth } from '../contexts/AuthContext';
import StationCard from '../components/StationCard';
import { EmptyState, LoadingState, StatCard, StatusBadge } from '../components/ui';
import { IconBooking, IconMapPin, IconPayment, IconReview, IconShield, IconVehicle, IconZap } from '../components/icons';

const formatNumber = (value, fallback = '-') => {
  if (value === null || value === undefined || value === '') return fallback;
  return value;
};

export default function DashboardPage() {
  const { user } = useAuth();

  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ['customer', 'dashboard'],
    queryFn: () => getCustomerDashboard().then((r) => r.data),
  });

  const { data: stationsData, isLoading: stationsLoading } = useQuery({
    queryKey: ['stations', { page_size: 4 }],
    queryFn: () => getStations({ page_size: 4 }).then((r) => r.data),
  });

  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles'],
    queryFn: () => getVehicles().then((r) => r.data),
  });

  const { data: paymentsData } = useQuery({
    queryKey: ['payments', 'dashboard'],
    queryFn: () => getPayments({ page_size: 3 }).then((r) => r.data),
  });

  const { data: notificationsData } = useQuery({
    queryKey: ['notifications', 'dashboard'],
    queryFn: () => getNotifications({ page_size: 4 }).then((r) => r.data),
  });

  const stations = stationsData?.results || [];
  const payments = paymentsData?.results || [];
  const notifications = notificationsData?.results || [];
  const unreadNotifications = notifications.filter((item) => !item.is_read).length;
  const firstName = user?.first_name || user?.email?.split('@')[0] || 'Driver';
  const energy = dashboardData?.total_energy_kwh;
  const spent = dashboardData?.total_spent;

  return (
    <div className="vw-page-container vw-dashboard-page">
      <section className="vw-dashboard-hero">
        <div className="vw-dashboard-hero-copy">
          <p className="vw-dashboard-eyebrow">Driver dashboard</p>
          <h1>Welcome back, {firstName}</h1>
          <p>Track your charging activity, manage vehicles, and jump back into nearby stations from one clean workspace.</p>
        </div>

        <div className="vw-dashboard-actions">
          <Link to="/stations/map" className="vw-btn vw-btn-primary">Open Map</Link>
          <Link to="/vehicles" className="vw-btn vw-btn-ghost">My Vehicles</Link>
          <Link to="/support" className="vw-btn vw-btn-ghost">Get Support</Link>
        </div>
      </section>

      <section className="vw-dashboard-stats" aria-label="Charging summary">
        <StatCard
          label="Stations Visited"
          value={dashboardLoading ? '-' : formatNumber(dashboardData?.stations_visited)}
          icon={<IconMapPin size={18} />}
          subtitle="Unique charging stops"
        />
        <StatCard
          label="Energy Used"
          value={dashboardLoading || !energy ? '-' : `${parseFloat(energy).toFixed(1)} kWh`}
          icon={<IconZap size={18} />}
          subtitle="Total session energy"
        />
        <StatCard
          label="Total Spent"
          value={dashboardLoading || !spent ? '-' : `$${parseFloat(spent).toFixed(2)}`}
          icon={<IconPayment size={18} />}
          subtitle="Charging payments"
        />
        <StatCard
          label="My Vehicles"
          value={dashboardLoading ? '-' : formatNumber(dashboardData?.vehicle_count ?? vehiclesData?.count)}
          icon={<IconVehicle size={18} />}
          subtitle="Saved EV profiles"
        />
      </section>

      <section className="vw-quick-actions" aria-label="Quick actions">
        <Link to="/stations" className="vw-action-tile">
          <IconMapPin size={20} />
          <span>Find a Station</span>
        </Link>
        <Link to="/bookings" className="vw-action-tile">
          <IconBooking size={20} />
          <span>Manage Bookings</span>
        </Link>
        <Link to="/payments" className="vw-action-tile">
          <IconPayment size={20} />
          <span>View Payments</span>
        </Link>
        <Link to="/reviews" className="vw-action-tile">
          <IconReview size={20} />
          <span>Write a Review</span>
        </Link>
        <Link to="/support" className="vw-action-tile">
          <IconShield size={20} />
          <span>Open Support</span>
        </Link>
      </section>

      <section className="vw-dashboard-grid">
        <div className="vw-dashboard-panel vw-dashboard-main-panel">
          <div className="vw-dashboard-section-head">
            <div>
              <p className="vw-dashboard-eyebrow">Nearby network</p>
              <h2>Recent Stations</h2>
            </div>
            <Link to="/stations" className="vw-btn vw-btn-ghost vw-btn-sm">View all</Link>
          </div>

          {stationsLoading ? (
            <LoadingState />
          ) : stations.length === 0 ? (
            <EmptyState
              title="No charging stations found yet."
              description="Browse the network to find available chargers near you."
              action={<Link to="/stations" className="vw-btn vw-btn-primary">Browse Stations</Link>}
            />
          ) : (
            <div className="vw-dashboard-station-grid">
              {stations.map((station) => (
                <StationCard key={station.id} station={station} />
              ))}
            </div>
          )}
        </div>

        <aside className="vw-dashboard-panel vw-dashboard-side-panel">
          <div className="vw-dashboard-section-head">
            <div>
              <p className="vw-dashboard-eyebrow">Account pulse</p>
              <h2>Recent updates</h2>
            </div>
            {unreadNotifications > 0 && <span className="vw-count-pill">{unreadNotifications} new</span>}
          </div>

          <div className="vw-dashboard-mini-list">
            {notifications.length === 0 ? (
              <>
                <span>Check live availability</span>
                <span>Save your preferred EV</span>
                <span>Review station details</span>
              </>
            ) : notifications.map((item) => (
              <Link key={item.id} to="/notifications" className={item.is_read ? '' : 'is-unread'}>
                <strong>{item.title}</strong>
                <small>{item.message}</small>
              </Link>
            ))}
          </div>

          <div className="vw-dashboard-payment-strip">
            <div className="vw-dashboard-section-head">
              <div>
                <p className="vw-dashboard-eyebrow">Latest payments</p>
                <h2>Billing</h2>
              </div>
              <Link to="/payments" className="vw-link-muted">All</Link>
            </div>
            {payments.length === 0 ? (
              <p>No payments yet.</p>
            ) : payments.map((payment) => (
              <div key={payment.id} className="vw-payment-row">
                <span>${Number(payment.amount).toFixed(2)}</span>
                <StatusBadge status={payment.status} />
              </div>
            ))}
          </div>
        </aside>
      </section>
    </div>
  );
}
