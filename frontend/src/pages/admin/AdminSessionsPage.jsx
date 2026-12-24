import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminSessions } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconBattery, IconClock, IconPayment, IconSession, IconStation, IconUser } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState, Modal, StatusBadge } from '../../components/ui';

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
const formatDuration = (value) => (value ? `${Number(value)} min` : '-');

export default function AdminSessionsPage() {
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
    <div className="vw-page-container">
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
            placeholder="All statuses"
            searchable={false}
          />
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message="Couldn't load data." onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : sessions.length === 0 ? (
        <EmptyState title="No sessions found" description="No charging sessions match your filters." />
      ) : (
        <>
          <div className="vw-session-mobile-list" aria-label="Admin charging sessions">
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
                      <h2>{s.station_name || 'Charging station'}</h2>
                      <p>{s.connector_type || 'Connector'} - #{s.id}</p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                <div className="vw-session-detail-list">
                  <span><IconUser size={15} /> {s.driver_email || 'Unknown driver'}</span>
                  <span><IconStation size={15} /> {s.station_name || 'No station'}</span>
                  <span><IconClock size={15} /> {formatDate(s.start_time)} to {formatDate(s.end_time)}</span>
                </div>

                <div className="vw-session-metrics">
                  <div className="vw-session-metric">
                    <IconBattery size={16} />
                    <span>Energy</span>
                    <strong>{formatEnergy(s.energy_delivered_kwh)}</strong>
                  </div>
                  <div className="vw-session-metric">
                    <IconClock size={16} />
                    <span>Duration</span>
                    <strong>{formatDuration(s.duration_minutes)}</strong>
                  </div>
                  <div className="vw-session-metric">
                    <IconPayment size={16} />
                    <span>Cost</span>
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
                  <th>ID</th>
                  <th>Driver</th>
                  <th>Station</th>
                  <th>Connector</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Status</th>
                  <th>Energy (kWh)</th>
                  <th>Duration</th>
                  <th>Cost</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                  <td data-label="ID" className="vw-text-muted">#{s.id}</td>
                  <td data-label="Driver">
                    <span className="vw-owner-cell" title={s.driver_email}>{s.driver_email}</span>
                  </td>
                  <td data-label="Station">
                    <div className="vw-user-cell">
                      <span className="vw-station-tile">{(s.station_name || '?').charAt(0).toUpperCase()}</span>
                      <div className="vw-user-cell-text">
                        <strong>{s.station_name}</strong>
                      </div>
                    </div>
                  </td>
                  <td data-label="Connector">
                    <span className={`vw-conn-chip t-${String(s.connector_type || '').toLowerCase().replace(/\s+/g, '')}`}>
                      {s.connector_type}
                    </span>
                  </td>
                  <td data-label="Start">{formatDate(s.start_time)}</td>
                  <td data-label="End">{formatDate(s.end_time)}</td>
                  <td data-label="Status">
                    <span className={`vw-st-pill ss-${s.status}`}>
                      <i />
                      {(STATUS_FILTERS.find((f) => f.value === s.status)?.label) || s.status}
                    </span>
                  </td>
                  <td data-label="Energy (kWh)">
                    {s.energy_delivered_kwh
                      ? <span className="vw-power-value"><strong>{Number(s.energy_delivered_kwh).toFixed(2)}</strong> kWh</span>
                      : <span className="vw-text-muted">—</span>}
                  </td>
                  <td data-label="Duration">{formatDuration(s.duration_minutes)}</td>
                  <td data-label="Cost">{formatMoney(s.total_cost)}</td>
                  <td data-label="">
                      <button className="vw-btn vw-btn-sm vw-btn-outline" onClick={() => setDetailId(s.id)}>
                        Details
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
  if (!session) return null;

  const rows = [
    ['Session ID', `#${session.id}`],
    ['Status', session.status],
    ['Driver', session.driver_email || '-'],
    ['Station', `${session.station_name} (#${session.station})`],
    ['Connector', `${session.connector_type || '-'} (#${session.connector})`],
    ['Vehicle', session.vehicle ? `#${session.vehicle}` : 'Not specified'],
    ['Booking', session.booking ? `#${session.booking}` : 'Walk-in'],
    ['Start', formatDate(session.start_time)],
    ['End', formatDate(session.end_time)],
    ['Duration', formatDuration(session.duration_minutes)],
    ['Energy Delivered', formatEnergy(session.energy_delivered_kwh)],
    ['Session Fee', formatMoney(session.session_fee)],
    ['Idle Fee', formatMoney(session.idle_fee)],
    ['Total Cost', formatMoney(session.total_cost)],
  ];

  return (
    <Modal open={Boolean(session)} onClose={onClose} labelledBy="admin-session-detail-title" size="lg">
        <div className="vw-modal-header">
          <h3 id="admin-session-detail-title" className="vw-modal-title">Charging Session #{session.id}</h3>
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
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>Close</button>
        </div>
    </Modal>
  );
}
