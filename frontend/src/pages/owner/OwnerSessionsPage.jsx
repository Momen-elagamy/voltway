import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOwnerSessions } from '../../api/owner';

import SelectMenu from '../../components/SelectMenu';
import { IconBattery, IconClock, IconPayment, IconSession, IconUser } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--vw-success)' },
  { value: 'completed', label: 'Completed', color: 'var(--vw-muted)' },
  { value: 'failed', label: 'Failed', color: 'var(--vw-danger)' },
];

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;
const formatEnergy = (value) => `${Number(value || 0).toFixed(2)} kWh`;
const formatDuration = (value, tr) => tr('{n} min', { n: Number(value || 0) });

export default function OwnerSessionsPage() {
  const {t, tf, dir, tl} = useUi();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'sessions', status, page],
    queryFn: () => getOwnerSessions({ status: status || undefined, page }).then((r) => r.data),
  });

  const sessions = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconSession size={20} /> Charging Sessions
            <span className="vw-map-count">{data?.count ?? sessions.length}</span>
          </h1>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <div style={{ minWidth: 190 }}>
          <SelectMenu
            value={status}
            onChange={(v) => { setStatus(v); setPage(1); }}
            options={STATUS_FILTERS}
            placeholder={t('All statuses')}
            searchable={false}
          />
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : sessions.length === 0 ? (
        <div className="vw-card">
          <EmptyState title={t('No sessions found')} />
        </div>
      ) : (
        <>
          <div className="vw-live-summary" style={{ marginBottom: 16 }}>
            <div className="vw-live-summary-item">
              <i style={{ background: 'var(--vw-primary)' }} />
              <strong>{sessions.length}</strong>
              <span>{t('Sessions')}</span>
            </div>
            <div className="vw-live-summary-item">
              <i style={{ background: 'var(--vw-success)' }} />
              <strong>${sessions.reduce((sum, s) => sum + Number(s.total_cost || 0), 0).toFixed(2)}</strong>
              <span>{t('Revenue')}</span>
            </div>
            <div className="vw-live-summary-item">
              <i style={{ background: 'var(--vw-warning)' }} />
              <strong>{sessions.reduce((sum, s) => sum + Number(s.energy_delivered_kwh || 0), 0).toFixed(1)} kWh</strong>
              <span>{t('Energy')}</span>
            </div>
          </div>

          <div className="vw-session-mobile-list" aria-label={t('Owner charging sessions')}>
            {sessions.map((s, index) => (
              <article
                className={`vw-session-card vw-session-card-${s.status || 'default'}`}
                key={s.id}
                style={{ '--vw-card-index': index }}
              >
                <div className="vw-session-card-head">
                  <div className="vw-session-card-title">
                    <span className="vw-session-card-icon"><IconSession size={18} /></span>
                    <div>
                      <h2>{tf('Session #{n}', { n: s.id })}</h2>
                      <p>{s.driver_email || t('Unknown driver')}</p>
                    </div>
                  </div>
                  <span className={`vw-st-pill ss-${s.status}`}><i />{t(STATUS_FILTERS.find((f) => f.value === s.status)?.label || s.status)}</span>
                </div>

                <div className="vw-session-driver">
                  <IconUser size={15} />
                  <span>{s.driver_email || t('Unknown driver')}</span>
                </div>

                <div className="vw-session-metrics">
                  <div className="vw-session-metric">
                    <IconBattery size={16} />
                    <span>{t('Energy')}</span>
                    <strong>{formatEnergy(s.energy_delivered_kwh)}</strong>
                  </div>
                  <div className="vw-session-metric">
                    <IconClock size={16} />
                    <span>{t('Duration')}</span>
                    <strong>{formatDuration(s.duration_minutes, tf)}</strong>
                  </div>
                  <div className="vw-session-metric">
                    <IconPayment size={16} />
                    <span>{t('Revenue')}</span>
                    <strong>{formatMoney(s.total_cost)}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="vw-table-wrap">
            <table className="vw-table">
              <thead>
                <tr>
                  <th>{t('ID')}</th>
                  <th>{t('Driver')}</th>
                  <th>{t('Station')}</th>
                  <th>{t('Charger')}</th>
                  <th>{t('Start')}</th>
                  <th>{t('Energy')}</th>
                  <th>{t('Duration')}</th>
                  <th>{t('Revenue')}</th>
                  <th>{t('Status')}</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td data-label={t('ID')} className="vw-text-muted">#{s.id}</td>
                    <td data-label={t('Driver')}>
                      <span className="vw-owner-cell" title={s.driver_email}>{s.driver_email}</span>
                    </td>
                    <td data-label={t('Station')}>
                      {tl(s.station_name) ? (
                        <div className="vw-user-cell">
                          <span className="vw-station-tile">{(tl(s.station_name) || '?').charAt(0).toUpperCase()}</span>
                          <div className="vw-user-cell-text">
                            <strong>{tl(s.station_name)}</strong>
                          </div>
                        </div>
                      ) : '—'}
                    </td>
                    <td data-label={t('Charger')}>
                      <span className={`vw-conn-chip t-${String(s.connector_type || '').toLowerCase().replace(/\s+/g, '')}`}>
                        {s.connector_type || '—'}
                      </span>
                    </td>
                    <td data-label={t('Start')}>
                      {s.start_time
                        ? new Date(s.start_time).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : '—'}
                    </td>
                    <td data-label={t('Energy')}>
                      {Number(s.energy_delivered_kwh) > 0
                        ? <span className="vw-power-value"><strong>{Number(s.energy_delivered_kwh).toFixed(2)}</strong> kWh</span>
                        : <span className="vw-text-muted">—</span>}
                    </td>
                    <td data-label={t('Duration')}>{formatDuration(s.duration_minutes, tf)}</td>
                    <td data-label={t('Revenue')}>
                      {Number(s.total_cost) > 0
                        ? <span className="vw-price-value">{formatMoney(s.total_cost)}</span>
                        : <span className="vw-text-muted">—</span>}
                    </td>
                    <td data-label={t('Status')}><span className={`vw-st-pill ss-${s.status}`}><i />{t(STATUS_FILTERS.find((f) => f.value === s.status)?.label || s.status)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data?.count > 20 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
              <button className="vw-btn vw-btn-outline vw-btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('Previous')}</button>
              <span style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)', alignSelf: 'center' }}>{tf('Page {n}', { n: page })}</span>
              <button className="vw-btn vw-btn-outline vw-btn-sm" disabled={!data.next} onClick={() => setPage(page + 1)}>{t('Next')}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
