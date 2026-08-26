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

const SEVERITY_VARIANT = { critical: 'danger', high: 'warning', medium: 'info' };

export default function AdminOperationsPage() {
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['admin-operations'],
    queryFn: () => getAdminOperations().then((r) => r.data),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  if (isError) {
    return (
      <div className="vw-page-container">
        <PageHeader title="Operations Center" subtitle="Live network health and open issues." />
        <ErrorState message="Could not load operations data." onRetry={() => refetch()} />
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="vw-page-container">
        <PageHeader title="Operations Center" subtitle="Live network health and open issues." />
        <LoadingState text="Gathering network status…" />
      </div>
    );
  }

  const chargers = data.chargers;
  const alerts = data.alerts || [];

  return (
    <div className="vw-page-container">
      <PageHeader
        title="Operations Center"
        subtitle="Real-time view of the entire charging network."
        actions={
          <>
            <span className="vw-hero-count">Updated {formatDateTime(dataUpdatedAt ? new Date(dataUpdatedAt) : data.generated_at)}</span>
            <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => refetch()}>
              Refresh
            </button>
          </>
        }
      />

      <section className="vw-dashboard-stats" aria-label="Network health summary">
        <StatCard
          label="Network Health"
          value={`${data.network_health}%`}
          icon={<IconZap size={18} />}
          subtitle={`${chargers.online} of ${chargers.total} chargers online`}
          countUp
        />
        <StatCard
          label="Active Sessions"
          value={String(data.sessions.active)}
          icon={<IconSession size={18} />}
          subtitle={`${data.sessions.completed_24h} completed / ${data.sessions.failed_24h} failed in 24h`}
          countUp
        />
        <StatCard
          label="Open Maintenance"
          value={String(data.maintenance.open_total)}
          icon={<IconCharger size={18} />}
          subtitle={`${data.maintenance.by_priority.critical} critical · ${data.maintenance.by_priority.high} high`}
          countUp
        />
        <StatCard
          label="Payment Failures (24h)"
          value={String(data.payments.failures_24h)}
          icon={<IconPayment size={18} />}
          subtitle={`Volume: $${data.payments.failure_volume_24h}`}
          countUp
        />
      </section>

      <div className="vw-ops-grid">
        <div className="vw-card">
          <div className="vw-card-body">
            <h3 className="vw-panel-title">Charger Status</h3>
            <ul className="vw-ops-list">
              <li><span className="vw-dot vw-dot-success" aria-hidden="true" /> Available <strong>{chargers.available}</strong></li>
              <li><span className="vw-dot vw-dot-warning" aria-hidden="true" /> Charging <strong>{chargers.charging}</strong></li>
              <li><span className="vw-dot vw-dot-danger" aria-hidden="true" /> Faulted / maintenance <strong>{chargers.faulted}</strong></li>
              <li><span className="vw-dot vw-dot-muted" aria-hidden="true" /> Offline <strong>{chargers.offline}</strong></li>
            </ul>

            <hr className="vw-divider" />

            <h3 className="vw-panel-title">Station Availability</h3>
            <ul className="vw-ops-list">
              <li><IconStation size={14} /> Active stations <strong>{data.stations.active}</strong></li>
              <li><IconStation size={14} /> In maintenance <strong>{data.stations.maintenance}</strong></li>
              <li><IconStation size={14} /> Inactive <strong>{data.stations.inactive}</strong></li>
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
            <h3 className="vw-panel-title">Work Queue</h3>
            <ul className="vw-ops-list">
              <li>
                <Link to="/admin/disputes"><IconShield size={14} /> Open disputes <strong>{data.disputes.open}</strong> &rarr;</Link>
              </li>
              <li>
                <Link to="/admin/owners/applications">
                  Owner applications pending <strong>{data.approvals.owner_applications_pending}</strong> &rarr;
                </Link>
              </li>
              <li>
                <Link to="/admin/bookings">
                  <IconBooking size={14} /> Conflicting bookings <strong>{data.bookings.conflicting_connectors}</strong> connectors &rarr;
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
            <p className="vw-form-hint" style={{ margin: 0 }}>No active alerts. The network looks healthy.</p>
          ) : (
            <ul className="vw-alerts-feed">
              {alerts.map((alert, index) => (
                <li key={`${alert.kind}-${index}`} className="vw-alert-row">
                  <Badge variant={SEVERITY_VARIANT[alert.severity] || 'default'}>{alert.severity}</Badge>
                  <div className="vw-alert-row-body">
                    <strong>{alert.title}</strong>
                    <span className="vw-cell-subtitle">{alert.detail} · {formatDateTime(alert.created_at)}</span>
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
