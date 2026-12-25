import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminSessions } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconBattery, IconClock, IconPayment, IconSession, IconStation, IconUser } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState, Modal, StatusBadge } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--vw-success)' },
  { value: 'completed', label: 'Completed', color: 'var(--vw-muted)' },
  { value: 'failed', label: 'Failed', color: 'var(--vw-danger)' },
  { value: 'cancelled', label: 'Cancelled', color: 'var(--vw-muted)' },
];

const formatDate = (value) => (
  value
    ? new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    : '-'
);

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;
const formatEnergy = (value) => `${Number(value || 0).toFixed(2)} kWh`;
const formatDuration = (value, tr) => (value ? tr('{n} min', { n: Number(value) }) : '-');

export default function AdminSessionsPage() {
  const {t, tf, dir, lang, tl} = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [detailId, setDetailId] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'sessions', statusFilter],
    queryFn: () => getAdminSessions({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then((r) => r.data),
  });

  const sessions = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Charging Sessions
          <span className="vw-map-count">{data?.count ?? sessions.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTERS}
            placeholder={t('All statuses')}
            searchable={false}
          />
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : sessions.length === 0 ? (
        <EmptyState title={t('No sessions found')} description={t('No charging sessions match your filters.')} />
      ) : (
        <>
          <div className="vw-session-mobile-list" aria-label={t('Admin charging sessions')}>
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
                      <h2>{tl(s.station_name) || 'Charging station'}</h2>
                      <p>{s.connector_type || t('Connector')} - #{s.id}</p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                <div className="vw-session-detail-list">
                  <span><IconUser size={15} /> {s.driver_email || t('Unknown driver')}</span>
                  <span><IconStation size={15} /> {tl(s.station_name) || 'No station'}</span>
                  <span><IconClock size={15} /> {formatDate(s.start_time, lang)} to {formatDate(s.end_time, lang)}</span>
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
                    <span>{t('Cost')}</span>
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
                  <th>{t('Connector')}</th>
                  <th>{t('Start')}</th>
                  <th>{t('End')}</th>
                  <th>{t('Status')}</th>
                  <th>{t('Energy (kWh)')}</th>
                  <th>{t('Duration')}</th>
                  <th>{t('Cost')}</th>
                  <th></th>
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
                    <div className="vw-user-cell">
                      <span className="vw-station-tile">{(tl(s.station_name) || '?').charAt(0).toUpperCase()}</span>
                      <div className="vw-user-cell-text">
                        <strong>{tl(s.station_name)}</strong>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('Connector')}>
                    <span className={`vw-conn-chip t-${String(s.connector_type || '').toLowerCase().replace(/\s+/g, '')}`}>
                      {s.connector_type}
                    </span>
                  </td>
                  <td data-label={t('Start')}>{formatDate(s.start_time, lang)}</td>
                  <td data-label={t('End')}>{formatDate(s.end_time, lang)}</td>
                  <td data-label={t('Status')}>
                    <span className={`vw-st-pill ss-${s.status}`}>
                      <i />
                      {t(STATUS_FILTERS.find((f) => f.value === s.status)?.label || s.status)}
                    </span>
                  </td>
                  <td data-label={t('Energy (kWh)')}>
                    {s.energy_delivered_kwh
                      ? <span className="vw-power-value"><strong>{Number(s.energy_delivered_kwh).toFixed(2)}</strong> kWh</span>
                      : <span className="vw-text-muted">—</span>}
                  </td>
                  <td data-label={t('Duration')}>{formatDuration(s.duration_minutes, tf)}</td>
                  <td data-label={t('Cost')}>{formatMoney(s.total_cost)}</td>
                  <td data-label="">
                      <button className="vw-btn vw-btn-sm vw-btn-outline" onClick={() => setDetailId(s.id)}>
                        {t('Details')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <SessionDetailModal
        session={sessions.find((s) => s.id === detailId) || null}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}

function SessionDetailModal({ session, onClose }) {
  const {t, tf, lang, tl} = useUi();
  if (!session) return null;

  const rows = [
    [t('Session ID'), `#${session.id}`],
    [t('Status'), session.status],
    [t('Driver'), session.driver_email || '-'],
    [t('Station'), `${tl(session.station_name)} (#${session.station})`],
    [t('Connector'), `${session.connector_type || '-'} (#${session.connector})`],
    [t('Vehicle'), session.vehicle ? `#${session.vehicle}` : 'Not specified'],
    [t('Booking'), session.booking ? `#${session.booking}` : 'Walk-in'],
    [t('Start'), formatDate(session.start_time, lang)],
    [t('End'), formatDate(session.end_time, lang)],
    [t('Duration'), formatDuration(session.duration_minutes, tf)],
    [t('Energy Delivered'), formatEnergy(session.energy_delivered_kwh)],
    [t('Session Fee'), formatMoney(session.session_fee)],
    [t('Idle Fee'), formatMoney(session.idle_fee)],
    [t('Total Cost'), formatMoney(session.total_cost)],
  ];

  return (
    <Modal open={Boolean(session)} onClose={onClose} labelledBy="admin-session-detail-title" size="lg">
        <div className="vw-modal-header">
          <h3 id="admin-session-detail-title" className="vw-modal-title">{tf('Charging Session #{n}', { n: session.id })}</h3>
          <StatusBadge status={session.status} />
        </div>
        <div className="vw-detail-grid">
          {rows.map(([label, value]) => (
            <div key={label} className="vw-detail-item">
              <span className="vw-detail-label">{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('Close')}</button>
        </div>
    </Modal>
  );
}
