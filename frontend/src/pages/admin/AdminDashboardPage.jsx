import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  getAdminStations, getAdminSessions,
  getAdminPayments, getAdminPayouts, getAdminMaintenance,
  getAdminUsers, getAdminConnectors, getAdminOwnerApplications,
} from '../../api/admin';
import { PageHeader, StatCard, LoadingState, ErrorState } from '../../components/ui';
import { formatDate } from '../../lib/format';
import { usePageTitle } from '../../hooks/usePageTitle';
import {
  IconStation, IconUser, IconCharger, IconSession, IconPayment,
  IconPayout, IconMaintenance, IconBooking, IconReview, IconShield,
} from '../../components/icons';

const QUICK_LINKS = [
  { to: '/admin/users', label: 'Users', icon: IconUser },
  { to: '/admin/stations', label: 'Stations', icon: IconStation },
  { to: '/admin/sessions', label: 'Sessions', icon: IconSession },
  { to: '/admin/payments', label: 'Payments', icon: IconPayment },
  { to: '/admin/payouts', label: 'Payouts', icon: IconPayout },
  { to: '/admin/maintenance', label: 'Maintenance', icon: IconMaintenance },
  { to: '/admin/disputes', label: 'Disputes', icon: IconShield },
  { to: '/admin/reviews', label: 'Reviews', icon: IconReview },
];

export default function AdminDashboardPage() {
  usePageTitle('Admin dashboard');
  const { data: applications, isLoading: appsLoading, isError } = useQuery({
    queryKey: ['admin', 'dashboard', 'applications'],
    queryFn: () => getAdminOwnerApplications({ status: 'pending' }).then(r => r.data),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin', 'dashboard', 'users'],
    queryFn: () => getAdminUsers({}).then(r => r.data),
  });

  const { data: stationsData } = useQuery({
    queryKey: ['admin', 'dashboard', 'stations'],
    queryFn: () => getAdminStations({}).then(r => r.data),
  });

  const { data: pendingStationsData } = useQuery({
    queryKey: ['admin', 'dashboard', 'pending-stations'],
    queryFn: () => getAdminStations({ status: 'pending_review', page_size: 6 }).then(r => r.data),
  });

  const { data: connectorsData } = useQuery({
    queryKey: ['admin', 'dashboard', 'connectors'],
    queryFn: () => getAdminConnectors({}).then(r => r.data),
  });

  const { data: activeSessions } = useQuery({
    queryKey: ['admin', 'dashboard', 'active-sessions'],
    queryFn: () => getAdminSessions({ status: 'in_progress' }).then(r => r.data),
  });

  const { data: paymentsData } = useQuery({
    queryKey: ['admin', 'dashboard', 'payments'],
    queryFn: () => getAdminPayments({}).then(r => r.data),
  });

  const { data: pendingPayouts } = useQuery({
    queryKey: ['admin', 'dashboard', 'pending-payouts'],
    queryFn: () => getAdminPayouts({ status: 'requested' }).then(r => r.data),
  });

  const { data: openTickets } = useQuery({
    queryKey: ['admin', 'dashboard', 'open-tickets'],
    queryFn: () => getAdminMaintenance({ status: 'open' }).then(r => r.data),
  });

  const totalRevenue = paymentsData?.results
    ?.filter(p => p.status === 'completed')
    ?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;
  const totalChargers = Array.isArray(connectorsData) ? connectorsData.length : connectorsData?.count || 0;

  const applicationItems = applications?.results || [];
  const pendingStations = pendingStationsData?.results || [];

  return (
    <div className="vw-page-container">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Monitor platform health, reviews, payments, and operational queues from one workspace."
        actions={(
          <Link to="/admin/reports" className="vw-btn vw-btn-primary">
            View Reports
          </Link>
        )}
      />

      {isError ? (
        <ErrorState
          message="Couldn't load dashboard data."
          onRetry={() => window.location.reload()}
        />
      ) : appsLoading ? (
        <LoadingState />
      ) : (
      <>
      <h3 className="vw-admin-section-title">Needs attention</h3>
      <div className="vw-stats-grid">
        <StatCard
          label="Pending Applications"
          value={applications?.count || 0}
          icon={<IconUser size={20} />}
          subtitle="Owner sign-ups to review"
        />
        <StatCard
          label="Pending Stations"
          value={pendingStationsData?.count || 0}
          icon={<IconStation size={20} />}
          subtitle="Awaiting approval"
        />
        <StatCard
          label="Open Tickets"
          value={openTickets?.count || 0}
          icon={<IconMaintenance size={20} />}
          subtitle="Maintenance in queue"
        />
        <StatCard
          label="Pending Payouts"
          value={pendingPayouts?.count || 0}
          icon={<IconPayout size={20} />}
          subtitle="Requests to process"
        />
      </div>

      <div className="vw-admin-queues">
        <div className="vw-card vw-admin-queue-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">Latest owner applications</h3>
            <Link to="/admin/owners/applications" className="vw-link-muted">Review all</Link>
          </div>
          <div className="vw-card-body">
            {applicationItems.length === 0 ? (
              <p className="vw-text-muted">No pending applications.</p>
            ) : (
              applicationItems.slice(0, 5).map((app) => (
                <div key={app.id} className="vw-queue-row">
                  <span className="vw-queue-main">
                    <strong>{app.user_email}</strong>
                    <small>{app.business_name}</small>
                  </span>
                  <span className="vw-queue-date">{formatDate(app.created_at)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="vw-card vw-admin-queue-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">Stations awaiting approval</h3>
            <Link to="/admin/stations" className="vw-link-muted">Open stations</Link>
          </div>
          <div className="vw-card-body">
            {pendingStations.length === 0 ? (
              <p className="vw-text-muted">No pending stations.</p>
            ) : (
              pendingStations.slice(0, 5).map((st) => (
                <div key={st.id} className="vw-queue-row">
                  <span className="vw-queue-main">
                    <strong>{st.name}</strong>
                    <small>{st.city}</small>
                  </span>
                  <span className="vw-queue-date">{formatDate(st.created_at)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <h3 className="vw-admin-section-title">Network at a glance</h3>
      <div className="vw-stats-grid">
        <StatCard label="Total Users" value={usersData?.count || 0} icon={<IconUser size={20} />} />
        <StatCard label="Total Stations" value={stationsData?.count || 0} icon={<IconStation size={20} />} />
        <StatCard label="Total Chargers" value={totalChargers} icon={<IconCharger size={20} />} />
        <StatCard label="Active Sessions" value={activeSessions?.count || 0} icon={<IconSession size={20} />} />
        <StatCard label="Revenue" value={`$${totalRevenue.toFixed(2)}`} icon={<IconPayment size={20} />} />
      </div>

      <h3 className="vw-admin-section-title">Jump to</h3>
      <section className="vw-quick-actions" aria-label="Admin sections">
        {QUICK_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.to} to={item.to} className="vw-action-tile">
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <Link to="/admin/bookings" className="vw-action-tile">
          <IconBooking size={18} />
          <span>Bookings</span>
        </Link>
      </section>
      </>
      )}
    </div>
  );
}
