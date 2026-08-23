import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getRevenueSummary, getRevenueDetail, getRevenueByStation } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconRevenue } from '../../components/icons';

export default function OwnerRevenuePage() {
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
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title"><IconRevenue size={20} /> Revenue</h1>
      </div>

      <div className="vw-stats-grid" style={{ marginBottom: 24 }}>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Total Revenue</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(summary?.total_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Platform Fees</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-text-muted)' }}>${Number(summary?.platform_fees || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Net Revenue</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(summary?.net_revenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
        </div>
      </div>

      <div className="vw-card" style={{ marginBottom: 24 }}>
        <div className="vw-card-header">
          <div className="vw-page-header-row">
            <h3 className="vw-card-title">Revenue Trend</h3>
            <div style={{ display: 'flex', gap: 4 }}>
              {['daily', 'weekly', 'monthly'].map((p) => (
                <button key={p} className={`vw-btn vw-btn-sm ${period === p ? 'vw-btn-primary' : 'vw-btn-outline'}`} onClick={() => setPeriod(p)}>{p}</button>
              ))}
            </div>
          </div>
        </div>
        <div className="vw-card-body">
          {detailLoading ? <LoadingState /> : detail?.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 200 }}>
              {detail.map((point, i) => {
                const maxRev = Math.max(...detail.map((d) => Number(d.revenue)));
                const height = maxRev > 0 ? (Number(point.revenue) / maxRev) * 180 : 0;
                return (
                  <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--vw-text-muted)', marginBottom: 4 }}>${Number(point.revenue).toFixed(0)}</div>
                    <div style={{ width: '100%', height: Math.max(height, 4), borderRadius: '4px 4px 0 0', backgroundColor: 'var(--vw-primary)', opacity: 0.8 }} />
                    <div style={{ fontSize: '0.65rem', color: 'var(--vw-text-muted)', marginTop: 4 }}>{(point.date || point.period || '').slice(-5)}</div>
                  </div>
                );
              })}
            </div>
          ) : <EmptyState title="No data" />}
        </div>
      </div>

      {byStation?.length > 0 && (
        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title">By Station</h3>
          </div>
          <div className="vw-card-body">
            {byStation.map((s) => (
              <div key={s.station_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--vw-border)' }}>
                <span>{s.station_name}</span>
                <span style={{ fontWeight: 600 }}>${Number(s.revenue).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
