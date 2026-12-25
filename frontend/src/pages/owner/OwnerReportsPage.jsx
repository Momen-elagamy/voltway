import { useQuery } from '@tanstack/react-query';
import { getReport } from '../../api/owner';
import { IconReport, IconZap, IconRevenue } from '../../components/icons';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const REPORT_TYPES = [
  { value: 'revenue', label: 'Revenue Report', icon: <IconRevenue size={14} /> },
  { value: 'utilization', label: 'Utilization Report', icon: <IconZap size={14} /> },
  { value: 'maintenance', label: 'Maintenance Report', icon: <IconReport size={14} /> },
];

export default function OwnerReportsPage() {
  const {t, tf, dir, tl} = useUi();
  const [reportType, setReportType] = useState('revenue');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'report', reportType],
    queryFn: () => getReport(reportType).then((r) => r.data),
  });

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconReport size={20} /> {t('Reports')}
            <span className="vw-map-count">{REPORT_TYPES.find((r) => r.value === reportType)?.label}</span>
          </h1>
          <div className="vw-segmented">
            {REPORT_TYPES.map((rt) => (
              <button key={rt.value} type="button" className={reportType === rt.value ? 'is-active' : ''} onClick={() => setReportType(rt.value)}>
                {rt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : data ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <div className="vw-card">
            <div className="vw-card-body">
              <div className="vw-stat-label">{t('Total Sessions')}</div>
              <div className="vw-stat-value">{data.total_sessions}</div>
            </div>
          </div>
          <div className="vw-card">
            <div className="vw-card-body">
              <div className="vw-stat-label">{t('Total Energy')}</div>
              <div className="vw-stat-value">{data.total_energy_kwh} kWh</div>
            </div>
          </div>
          <div className="vw-card">
            <div className="vw-card-body">
              <div className="vw-stat-label">{t('Total Revenue')}</div>
              <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(data.total_revenue).toFixed(2)}</div>
            </div>
          </div>

          {data.by_station && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="vw-card">
                <div className="vw-card-header">
                  <h3 className="vw-card-title">{t('By Station')}</h3>
                </div>
                <div className="vw-card-body">
                  {data.by_station.map((s) => (
                    <div key={s.station_id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--vw-border)' }}>
                      <span>{tf('{name} ({n} sessions)', { name: tl(s.station_name), n: s.sessions })}</span>
                      <span style={{ fontWeight: 600 }}>${Number(s.revenue || 0).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {data.by_status && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div className="vw-card">
                <div className="vw-card-header">
                  <h3 className="vw-card-title">{t('By Status')}</h3>
                </div>
                <div className="vw-card-body">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
                    {Object.entries(data.by_status).map(([status, count]) => (
                      <div key={status}>
                        <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>{status}</div>
                        <div style={{ fontWeight: 600 }}>{count}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div style={{ gridColumn: '1 / -1' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>{tf('Generated at: {time}', { time: data.generated_at })}</div>
          </div>
        </div>
      ) : (
        <div className="vw-card">
          <EmptyState title={t('Select a report type')} />
        </div>
      )}
    </div>
  );
}
