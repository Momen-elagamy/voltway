import { useQuery } from '@tanstack/react-query';
import {
  getAdminStations, getAdminSessions,
  getAdminPayments, getAdminPayouts,
} from '../../api/admin';
import { StatCard } from '../../components/ui';
import { IconStation, IconSession, IconPayment, IconPayout } from '../../components/icons';
import { PageHeader } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

export default function AdminReportsPage() {
  const { t, tf, dir, lang } = useUi();
  const { data: stationsData } = useQuery({
    queryKey: ['admin', 'reports', 'stations'],
    queryFn: () => getAdminStations({}).then(r => r.data),
  });

  const { data: completedSessions } = useQuery({
    queryKey: ['admin', 'reports', 'completed-sessions'],
    queryFn: () => getAdminSessions({ status: 'completed' }).then(r => r.data),
  });

  const { data: completedPayments } = useQuery({
    queryKey: ['admin', 'reports', 'completed-payments'],
    queryFn: () => getAdminPayments({ status: 'completed' }).then(r => r.data),
  });

  const { data: completedPayouts } = useQuery({
    queryKey: ['admin', 'reports', 'completed-payouts'],
    queryFn: () => getAdminPayouts({ status: 'completed' }).then(r => r.data),
  });

  const stations = stationsData?.results || [];
  const sessions = completedSessions?.results || [];
  const payments = completedPayments?.results || [];
  const payouts = completedPayouts?.results || [];

  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalPlatformFees = payments.reduce((sum, p) => sum + Number(p.platform_fee), 0);
  const totalPayouts = payouts.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalEnergy = sessions.reduce((sum, s) => sum + Number(s.energy_delivered_kwh || 0), 0);

  return (
    <div className="vw-page-container" dir={dir}>
      <PageHeader
        title={t('Reports')}
        subtitle={t('Revenue, energy, and network performance at a glance.')}
      />

      <div className="vw-stats-grid" style={{ marginBottom: 24 }}>
        <StatCard label={t('Total Stations')} value={stationsData?.count || 0} icon={<IconStation size={20} />} />
        <StatCard label={t('Completed Sessions')} value={completedSessions?.count || 0} icon={<IconSession size={20} />} />
        <StatCard label={t('Total Revenue')} value={`$${totalRevenue.toFixed(2)}`} icon={<IconPayment size={20} />} />
        <StatCard label={t('Platform Fees')} value={`$${totalPlatformFees.toFixed(2)}`} icon={<IconPayment size={20} />} />
        <StatCard label={t('Total Payouts')} value={`$${totalPayouts.toFixed(2)}`} icon={<IconPayout size={20} />} />
        <StatCard label={t('Energy Delivered')} value={`${totalEnergy.toFixed(1)} kWh`} icon={<IconStation size={20} />} />
      </div>

      <div className="vw-reports-grid">
        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">{t('Revenue Summary')}</h3>
          </div>
          <div className="vw-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--vw-border)' }}>
              <span className="vw-text-muted">{t('Total Revenue')}</span>
              <span className="vw-text-primary">${totalRevenue.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--vw-border)' }}>
              <span className="vw-text-muted">{t('Platform Fees')}</span>
              <span className="vw-text-primary">${totalPlatformFees.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span className="vw-text-muted">{t('Owner Payouts')}</span>
              <span className="vw-text-primary">${totalPayouts.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">{t('Platform Overview')}</h3>
          </div>
          <div className="vw-card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--vw-border)' }}>
              <span className="vw-text-muted">{t('Active Stations')}</span>
              <span className="vw-text-primary">{stations.filter(s => s.status === 'active').length}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--vw-border)' }}>
              <span className="vw-text-muted">{t('Total Sessions')}</span>
              <span className="vw-text-primary">{completedSessions?.count || 0}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
              <span className="vw-text-muted">{t('Energy Delivered')}</span>
              <span className="vw-text-primary">{totalEnergy.toFixed(1)} kWh</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
