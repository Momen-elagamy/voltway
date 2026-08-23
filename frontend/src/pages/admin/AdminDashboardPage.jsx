import { useQuery } from '@tanstack/react-query';
import client from '../../api/client';
import {
  getAdminStations, getAdminSessions,
  getAdminPayments, getAdminPayouts, getAdminMaintenance,
} from '../../api/admin';
import { PageHeader, StatCard } from '../../components/ui';
import { IconStation, IconUser, IconCharger, IconSession, IconPayment, IconPayout, IconMaintenance } from '../../components/icons';

export default function AdminDashboardPage() {
  const { data: applications } = useQuery({
    queryKey: ['admin', 'dashboard', 'applications'],
    queryFn: () => client.get('/auth/admin/owner-applications/').then(r => r.data),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin', 'dashboard', 'users'],
    queryFn: () => client.get('/auth/admin/users/').then(r => r.data),
  });

  const { data: stationsData } = useQuery({
    queryKey: ['admin', 'dashboard', 'stations'],
    queryFn: () => getAdminStations({}).then(r => r.data),
  });

  const { data: pendingStations } = useQuery({
    queryKey: ['admin', 'dashboard', 'pending-stations'],
    queryFn: () => getAdminStations({ status: 'pending_review' }).then(r => r.data),
  });

  const { data: connectorsData } = useQuery({
    queryKey: ['admin', 'dashboard', 'connectors'],
    queryFn: () => client.get('/stations/admin/connectors/').then(r => r.data),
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

  return (
    <div className="vw-page-container">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Monitor platform health, reviews, payments, and operational queues from one workspace."
      />

      <div className="vw-stats-grid">
        <StatCard label="Pending Applications" value={applications?.count || 0} icon={<IconUser size={20} />} />
        <StatCard label="Pending Stations" value={pendingStations?.count || 0} icon={<IconStation size={20} />} />
        <StatCard label="Total Users" value={usersData?.count || 0} icon={<IconUser size={20} />} />
        <StatCard label="Total Stations" value={stationsData?.count || 0} icon={<IconStation size={20} />} />
        <StatCard label="Total Chargers" value={totalChargers} icon={<IconCharger size={20} />} />
        <StatCard label="Active Sessions" value={activeSessions?.count || 0} icon={<IconSession size={20} />} />
        <StatCard label="Revenue" value={`$${totalRevenue.toFixed(2)}`} icon={<IconPayment size={20} />} />
        <StatCard label="Pending Payouts" value={pendingPayouts?.count || 0} icon={<IconPayout size={20} />} />
        <StatCard label="Open Tickets" value={openTickets?.count || 0} icon={<IconMaintenance size={20} />} />
      </div>

      <div className="vw-two-column-grid">
        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">Pending Owner Applications</h3>
          </div>
          <div className="vw-card-body">
            <p className="vw-text-muted">
              {applications?.count > 0
                ? `${applications.count} application(s) awaiting review.`
                : 'No pending applications.'}
            </p>
          </div>
        </div>

        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">Pending Station Reviews</h3>
          </div>
          <div className="vw-card-body">
            <p className="vw-text-muted">
              {pendingStations?.count > 0
                ? `${pendingStations.count} station(s) awaiting approval.`
                : 'No pending stations.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
