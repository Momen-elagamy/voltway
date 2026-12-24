import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRevenueSummary, getRevenueDetail, getRevenueByStation } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconRevenue } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

function RevenueTrendChart({ detail }) {
  const { t, tf } = useUi();
  const maxRev = Math.max(...detail.map((d) => Number(d.revenue)), 0);

  return (
    <div>
      <div className="vw-rev-chart-scroll">
        <div className="vw-rev-chart" role="img" aria-label={t('Revenue trend chart')}>
          {detail.map((point, i) => {
            const revenue = Number(point.revenue);
            const height = maxRev > 0 ? (revenue / maxRev) * 180 : 0;
            const label = (point.date || point.period || '').slice(-5);
            return (
              <div
                key={point.date || point.period || i}
                className="vw-rev-chart-col"
                title={`$${revenue.toFixed(2)}`}
              >
                <span className="vw-rev-chart-value">${revenue.toFixed(0)}</span>
                <div className="vw-rev-chart-bar" style={{ height: Math.max(height, 4) }} aria-hidden="true" />
                <span className="vw-rev-chart-date">{label}</span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="vw-rev-chart-hint">{t('Swipe to view all days')}</p>
    </div>
  );
}

export default function OwnerRevenuePage() {
  const { t, tf, dir, lang } = useUi();
  const [period, setPeriod] = useState('daily');

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['owner', 'revenue-summary'],
    queryFn: () => getRevenueSummary().then((r) => r.data),
  });

  const { data: detail, isLoading: detailLoading } = useQuery({
    queryKey: ['owner', 'revenue-detail', period],
    queryFn: () => getRevenueDetail(period).then((r) => r.data),
  });

  const { data: byStation } = useQuery({
    queryKey: ['owner', 'revenue-by-station'],
    queryFn: () => getRevenueByStation().then((r) => r.data),
  });

  if (summaryLoading) return <LoadingState />;

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconRevenue size={20} /> {t('Revenue')}
            <span className="vw-map-count">{tf('{n} stations', { n: byStation?.length || 0 })}</span>
          </h1>
        </div>
      </div>

      <div className="vw-stats-grid" style={{ marginBottom: 24 }}>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">{t('Total Revenue')}</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(summary?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">{t('Platform Fees')}</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-text-muted)' }}>${Number(summary?.platform_fees || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">{t('Net Revenue')}</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(summary?.net_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
      </div>

      <div className="vw-card" style={{ marginBottom: 24 }}>
        <div className="vw-card-header">
          <div className="vw-page-header-row" style={{ justifyContent: 'space-between' }}>
            <h3 className="vw-card-title">{t('Revenue Trend')}</h3>
            <div className="vw-segmented">
              {['daily', 'weekly', 'monthly'].map((p) => (
                <button key={p} type="button" className={period === p ? 'is-active' : ''} onClick={() => setPeriod(p)}>{p}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="vw-card-body">
          {detailLoading ? <LoadingState /> : detail?.length > 0 ? (
            <RevenueTrendChart detail={detail} />
          ) : <EmptyState title={t('No data')} />}
        </div>
      </div>

      {byStation?.length > 0 && (
        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">{t('By Station')}</h3>
          </div>
          <div className="vw-card-body">
            {[...byStation]
              .sort((a, b) => Number(b.revenue) - Number(a.revenue))
              .map((s) => {
                const maxRev = Math.max(...byStation.map((x) => Number(x.revenue))) || 1;
                const pct = (Number(s.revenue) / maxRev) * 100;
                return (
                  <div key={s.station_id} className="vw-rev-station-row">
                    <div className="vw-rev-station-info">
                      <span className="vw-station-tile">{(s.station_name || '?').charAt(0).toUpperCase()}</span>
                      <div className="vw-user-cell-text">
                        <strong>{s.station_name}</strong>
                        <div className="vw-rev-bar"><i style={{ width: `${pct}%` }} /></div>
                      </div>
                    </div>
                    <span className="vw-price-value">${Number(s.revenue).toFixed(2)}</span>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
