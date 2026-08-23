import { useQuery } from '@tanstack/react-query';
import { getDashboard, getRevenueChart, getChargerStatusSummary } from '../../api/owner';
import { LoadingState, PageHeader, StatCard } from '../../components/ui';
import { IconRevenue, IconZap, IconReview } from '../../components/icons';

export default function OwnerDashboardPage() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['owner', 'dashboard'],
    queryFn: () => getDashboard().then((r) => r.data),
  });

  const { data: chart, isLoading: chartLoading } = useQuery({
    queryKey: ['owner', 'revenue-chart'],
    queryFn: () => getRevenueChart(7).then((r) => r.data),
  });

  const { data: chargerStatus } = useQuery({
    queryKey: ['owner', 'charger-status'],
    queryFn: () => getChargerStatusSummary().then((r) => r.data),
  });

  if (statsLoading) return <LoadingState />;

  return (
    <div className="vw-page-container">
      <PageHeader
        title="Owner Dashboard"
        subtitle="Track station revenue, charger availability, occupancy, and guest feedback at a glance."
      />

      <div className="vw-stats-grid">
        <StatCard
          label="Revenue"
          value={`$${Number(stats?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          icon={<IconRevenue size={18} />}
        />
        <StatCard label="Sessions" value={stats?.total_sessions || 0} icon={<IconZap size={18} />} />
        <StatCard
          label="Active Chargers"
          value={`${stats?.active_connectors || 0} / ${stats?.total_connectors || 0}`}
          icon={<IconZap size={18} />}
        />
        <StatCard label="Occupancy" value={`${stats?.occupancy || 0}%`} />
        <StatCard
          label="Average Rating"
          value={stats?.average_rating > 0 ? stats.average_rating : '-'}
          icon={<IconReview size={18} />}
        />
      </div>

      <div className="vw-two-column-grid">
        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">Revenue (7 days)</h3>
          </div>
          <div className="vw-card-body">
            {chartLoading ? (
              <LoadingState />
            ) : chart?.length > 0 ? (
              <div className="vw-chart">
                {chart.map((point, i) => {
                  const maxRev = Math.max(...chart.map((c) => Number(c.revenue)));
                  const height = maxRev > 0 ? (Number(point.revenue) / maxRev) * 180 : 0;
                  return (
                    <div key={i} className="vw-chart-bar-wrap">
                      <div className="vw-chart-value">${Number(point.revenue).toFixed(0)}</div>
                      <div className="vw-chart-bar" style={{ height: Math.max(height, 4) }} />
                      <div className="vw-chart-label">
                        {point.day?.slice(0, 3) || point.date?.slice(5)}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="vw-empty-state">No revenue data yet</div>
            )}
          </div>
        </div>

        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">Charger Status</h3>
          </div>
          <div className="vw-card-body">
            {chargerStatus ? (
              <div className="vw-status-list">
                <StatusRow label="Available" count={chargerStatus.available} color="var(--vw-primary)" />
                <StatusRow label="Charging" count={chargerStatus.charging} color="var(--vw-warning)" />
                <StatusRow label="Offline" count={chargerStatus.offline} color="#999" />
                <StatusRow label="Maintenance" count={chargerStatus.maintenance} color="var(--vw-danger)" />
              </div>
            ) : (
              <div className="vw-empty-state">No chargers</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusRow({ label, count, color }) {
  return (
    <div className="vw-status-row">
      <div className="vw-status-row-label">
        <div className="vw-status-row-dot" style={{ backgroundColor: color }} />
        <span>{label}</span>
      </div>
      <span className="vw-status-row-count">{count}</span>
    </div>
  );
}
