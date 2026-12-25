import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  getAdminOperations,
} from '../../api/admin';
import {
  Badge, ErrorState, LoadingState, PageHeader, StatCard,
} from '../../components/ui';
import { formatDateTime } from '../../lib/format';
import {
  IconAlertTriangle, IconBooking, IconCharger, IconPayment, IconSession,
  IconShield, IconStation, IconZap,
} from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const SEVERITY_VARIANT = { critical: 'danger', high: 'warning', medium: 'info' };

export default function AdminOperationsPage() {
  const {t, tf, dir, lang, tl} = useUi();
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['admin-operations'],
    queryFn: () => getAdminOperations().then((r) => r.data),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  if (isError) {
    return (
      <div className="vw-page-container" dir={dir}>
        <PageHeader title={t('Operations Center')} subtitle={t('Live network health and open issues.')} />
        <ErrorState message={t('Could not load operations data.')} onRetry={() => refetch()} />
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="vw-page-container">
        <PageHeader title={t('Operations Center')} subtitle={t('Live network health and open issues.')} />
        <LoadingState text="Gathering network status…" />
      </div>
    );
  }

  const chargers = data.chargers;
  const alerts = data.alerts || [];

  return (
    <div className="vw-page-container">
      <PageHeader
        title={t('Operations Center')}
        subtitle={t('Real-time view of the entire charging network.')}
        actions={
          <>
            <span className="vw-hero-count">{tf('Updated {time}', { time: formatDateTime(dataUpdatedAt ? new Date(dataUpdatedAt) : data.generated_at, lang) })}</span>
            <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => refetch()}>
              {t('Refresh')}
            </button>
          </>
        }
      />

      <section className="vw-dashboard-stats" aria-label={t('Network health summary')}>
        <StatCard
          label={t('Network Health')}
          value={`${data.network_health}%`}
          icon={<IconZap size={18} />}
          subtitle={tf('{online} of {total} chargers online', { online: chargers.online, total: chargers.total })}
          countUp
        />
        <StatCard
          label={t('Active Sessions')}
          value={String(data.sessions.active)}
          icon={<IconSession size={18} />}
          subtitle={tf('{completed} completed / {failed} failed in 24h', { completed: data.sessions.completed_24h, failed: data.sessions.failed_24h })}
          countUp
        />
        <StatCard
          label={t('Open Maintenance')}
          value={String(data.maintenance.open_total)}
          icon={<IconCharger size={18} />}
          subtitle={tf('{critical} critical · {high} high', { critical: data.maintenance.by_priority.critical, high: data.maintenance.by_priority.high })}
          countUp
        />
        <StatCard
          label={t('Payment Failures (24h)')}
          value={String(data.payments.failures_24h)}
          icon={<IconPayment size={18} />}
          subtitle={tf('Failed volume: {amount}', { amount: `$${data.payments.failure_volume_24h}` })}
          countUp
        />
      </section>

      <div className="vw-ops-grid">
        <div className="vw-card">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">{t('Charger Status')}</h3>
            <ul className="vw-ops-list">
              <li><span className="vw-dot vw-dot-success" aria-hidden="true" /> {t('Available')} <strong>{chargers.available}</strong></li>
              <li><span className="vw-dot vw-dot-warning" aria-hidden="true" /> {t('Charging')} <strong>{chargers.charging}</strong></li>
              <li><span className="vw-dot vw-dot-danger" aria-hidden="true" /> {t('Faulted / maintenance')} <strong>{chargers.faulted}</strong></li>
              <li><span className="vw-dot vw-dot-muted" aria-hidden="true" /> {t('Offline')} <strong>{chargers.offline}</strong></li>
            </ul>

            <hr className="vw-divider" />

            <h3 className="vw-panel-title">{t('Station Availability')}</h3>
            <ul className="vw-ops-list">
              <li><IconStation size={14} /> {t('Active stations')} <strong>{data.stations.active}</strong></li>
              <li><IconStation size={14} /> {t('In maintenance')} <strong>{data.stations.maintenance}</strong></li>
              <li><IconStation size={14} /> {t('Inactive')} <strong>{data.stations.inactive}</strong></li>
              <li>
                <Link to="/admin/stations?status=pending_review">
                  Pending review <strong>{data.stations.pending_review}</strong> &rarr;
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="vw-card">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">{t('Work Queue')}</h3>
            <ul className="vw-ops-list">
              <li>
                <Link to="/admin/disputes"><IconShield size={14} /> {t('Open disputes')} <strong>{data.disputes.open}</strong> &rarr;</Link>
              </li>
              <li>
                <Link to="/admin/owners/applications">
                  Owner applications pending <strong>{data.approvals.owner_applications_pending}</strong> &rarr;
                </Link>
              </li>
              <li>
                <Link to="/admin/bookings">
                  <IconBooking size={14} /> {t('Conflicting bookings')} <strong>{data.bookings.conflicting_connectors}</strong> connectors &rarr;
                </Link>
              </li>
              <li>
                <Link to="/admin/maintenance">
                  Critical tickets <strong>{data.maintenance.by_priority.critical}</strong> &rarr;
                </Link>
              </li>
              <li>
                <Link to="/admin/payments">
                  Failed payments <strong>{data.payments.failures_24h}</strong> &rarr;
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="vw-card">
        <div className="vw-card-body">
          <h3 className="vw-panel-title">
            <IconAlertTriangle size={16} /> Critical Alerts
          </h3>
          {alerts.length === 0 ? (
            <p className="vw-form-hint" style={{ margin: 0 }}>{t('No active alerts. The network looks healthy.')}</p>
          ) : (
            <ul className="vw-alerts-feed">
              {alerts.map((alert, index) => (
                <li key={`${alert.kind}-${index}`} className="vw-alert-row">
                  <Badge variant={SEVERITY_VARIANT[alert.severity] || 'default'}>{alert.severity}</Badge>
                  <div className="vw-alert-row-body">
                    <strong>{tl(alert.title)}</strong>
                    <span className="vw-cell-subtitle">{alert.detail} · {formatDateTime(alert.created_at, lang)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
