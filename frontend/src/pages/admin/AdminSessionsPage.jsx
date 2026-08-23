import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminSessions } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';
import { IconBattery, IconClock, IconPayment, IconSession, IconStation, IconUser } from '../../components/icons';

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

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'sessions', statusFilter],
    queryFn: () => getAdminSessions({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then((r) => r.data),
  });

  const sessions = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Charging Sessions</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : sessions.length === 0 ? (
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
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="vw-text-primary">#{s.id}</td>
                    <td className="vw-text-muted">{s.driver_email}</td>
                    <td>{s.station_name}</td>
                    <td>{s.connector_type}</td>
                    <td>{formatDate(s.start_time)}</td>
                    <td>{formatDate(s.end_time)}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>{formatEnergy(s.energy_delivered_kwh)}</td>
                    <td>{formatDuration(s.duration_minutes)}</td>
                    <td>{formatMoney(s.total_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
