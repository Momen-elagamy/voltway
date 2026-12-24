import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getDashboard, getRevenueChart, getChargerStatusSummary } from '../../api/owner';
import { LoadingState, ErrorState, StatCard } from '../../components/ui';
import { Reveal, CountUp } from '../../lib/motion';
import { EASE } from '../../lib/motionPresets';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { IconRevenue, IconZap, IconReview } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_ROWS = [
  { key: 'available', label: 'Available', color: 'var(--vw-primary)' },
  { key: 'charging', label: 'Charging', color: 'var(--vw-warning)' },
  { key: 'offline', label: 'Offline', color: '#9a9ea6' },
  { key: 'maintenance', label: 'Maintenance', color: 'var(--vw-danger)' },
];

export default function OwnerDashboardPage() {
  const { t, tf, dir, lang } = useUi();
  const { user } = useAuth();
  const firstName = user?.first_name || user?.email?.split('@')[0] || t('Owner');

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats,
  } = useQuery({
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

  if (statsError) {
    return (
      <div className="vw-page-container" dir={dir}>
        <ErrorState message={t('Couldn\'t load your dashboard.')} onRetry={() => refetchStats()} />
      </div>
    );
  }

  if (statsLoading) return <LoadingState />;

  const chartData = (chart || []).map((point) => ({
    name: point.day?.slice(0, 3) || point.date?.slice(5),
    revenue: Number(point.revenue),
  }));

  const chargerTotal = chargerStatus
    ? STATUS_ROWS.reduce((sum, row) => sum + Number(chargerStatus[row.key] || 0), 0)
    : 0;

  return (
    <div className="vw-page-container">
      <Reveal>
        <section className="vw-dashboard-hero">
          <div className="vw-dashboard-hero-copy">
            <p className="vw-dashboard-eyebrow">{t('Owner workspace')}</p>
            <h1>{tf('Welcome back, {name}', { name: firstName })}</h1>
            <p>
              {tf('Lifetime revenue of {amount} across {count} chargers.', {
                amount: `$${Number(stats?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
                count: stats?.total_connectors || 0,
              })}
            </p>
          </div>

          <div className="vw-dashboard-actions">
            <Link to="/owner/stations" className="vw-btn vw-btn-primary">{t('My Stations')}</Link>
            <Link to="/owner/reports" className="vw-btn vw-btn-ghost">{t('Reports')}</Link>
            <Link to="/owner/pricing" className="vw-btn vw-btn-ghost">{t('Pricing')}</Link>
          </div>
        </section>
      </Reveal>

      <div className="vw-stats-grid">
        <StatCard
          label={t('Revenue')}
          countUp
          value={`$${Number(stats?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          icon={<IconRevenue size={18} />}
        />
        <StatCard label={t('Sessions')} countUp value={stats?.total_sessions || 0} icon={<IconZap size={18} />} />
        <StatCard
          label={t('Active Chargers')}
          value={`${stats?.active_connectors || 0} / ${stats?.total_connectors || 0}`}
          icon={<IconZap size={18} />}
        />
        <StatCard
          label={t('Occupancy')}
          value={<CountUp suffix="%" value={stats?.occupancy || 0} />}
        />
        <StatCard
          label={t('Average Rating')}
          countUp
          decimals={2}
          value={stats?.average_rating > 0 ? String(stats.average_rating) : '-'}
          icon={<IconReview size={18} />}
        />
      </div>

      <div className="vw-two-column-grid">
        <Reveal className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">{t('Revenue (7 days)')}</h3>
          </div>
          <div className="vw-card-body">
            {chartLoading ? (
              <LoadingState />
            ) : chartData.length > 0 && chartData.some((d) => d.revenue > 0) ? (
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
                  <defs>
                    <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--vw-primary)" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="var(--vw-primary)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--vw-border)" vertical={false} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--vw-muted)' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--vw-muted)' }} />
                  <Tooltip
                    formatter={(value) => [`$${Number(value).toFixed(2)}`, t('Revenue')]}
                    contentStyle={{ borderRadius: 10, border: '1px solid var(--vw-border)', boxShadow: 'var(--vw-shadow-sm)' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="var(--vw-primary)" strokeWidth={2} fill="url(#revenueGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="vw-empty-state">{t('No revenue data yet')}</div>
            )}
          </div>
        </Reveal>

        <Reveal className="vw-card" delay={0.08}>
          <div className="vw-card-header">
            <h3 className="vw-card-title">{t('Charger Status')}</h3>
          </div>
          <div className="vw-card-body">
            {chargerStatus ? (
              <>
                {chargerTotal > 0 && (
                  <div className="vw-charger-bar" aria-hidden="true">
                    {STATUS_ROWS.map((row) => {
                      const count = Number(chargerStatus[row.key] || 0);
                      if (!count) return null;
                      return (
                        <motion.span
                          key={row.key}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.5, ease: EASE }}
                          style={{
                            flexGrow: count,
                            background: row.color,
                            transformOrigin: 'left',
                          }}
                        />
                      );
                    })}
                  </div>
                )}
                <div className="vw-status-list">
                  {STATUS_ROWS.map((row) => (
                    <StatusRow
                      key={row.key}
                      label={row.label}
                      color={row.color}
                      count={
                        <CountUp
                          value={Number(chargerStatus[row.key] || 0)}
                        />
                      }
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="vw-empty-state">{t('No chargers')}</div>
            )}
          </div>
        </Reveal>
      </div>
    </div>
  );
}

function StatusRow({ label, count, color }) {
  const { t } = useUi();
  return (
    <div className="vw-status-row">
      <div className="vw-status-row-label">
        <div className="vw-status-row-dot" style={{ backgroundColor: color }} />
        <span>{t(label)}</span>
      </div>
      <span className="vw-status-row-count">{count}</span>
    </div>
  );
}
