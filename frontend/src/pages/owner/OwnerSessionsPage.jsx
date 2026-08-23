import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOwnerSessions } from '../../api/owner';
import { LoadingState, EmptyState, StatusBadge } from '../../components/ui';
import { IconBattery, IconClock, IconPayment, IconSession, IconUser } from '../../components/icons';

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;
const formatEnergy = (value) => `${Number(value || 0).toFixed(2)} kWh`;
const formatDuration = (value) => `${Number(value || 0)} min`;

export default function OwnerSessionsPage() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'sessions', status, page],
    queryFn: () => getOwnerSessions({ status: status || undefined, page }).then((r) => r.data),
  });

  const sessions = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title"><IconSession size={20} /> Charging Sessions</h1>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['', 'in_progress', 'completed', 'failed'].map((s) => (
          <button key={s} className={`vw-btn vw-btn-sm ${status === s ? 'vw-btn-primary' : 'vw-btn-outline'}`} onClick={() => { setStatus(s); setPage(1); }}>
            {s ? s.replace('_', ' ') : 'All'}
          </button>
        ))}
      </div>

      {isLoading ? <LoadingState /> : sessions.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No sessions found" />
        </div>
      ) : (
        <>
          <div className="vw-session-mobile-list" aria-label="Owner charging sessions">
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
                      <h2>Session #{s.id}</h2>
                      <p>{s.connector_type || 'Charger'}</p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>

                <div className="vw-session-driver">
                  <IconUser size={15} />
                  <span>{s.driver_email || 'Unknown driver'}</span>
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
                    <span>Revenue</span>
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
                  <th>Charger</th>
                  <th>Energy</th>
                  <th>Duration</th>
                  <th>Revenue</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>#{s.id}</td>
                    <td>{s.driver_email}</td>
                    <td>{s.connector_type}</td>
                    <td>{formatEnergy(s.energy_delivered_kwh)}</td>
                    <td>{formatDuration(s.duration_minutes)}</td>
                    <td>{formatMoney(s.total_cost)}</td>
                    <td><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data?.count > 20 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
              <button className="vw-btn vw-btn-outline vw-btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)', alignSelf: 'center' }}>Page {page}</span>
              <button className="vw-btn vw-btn-outline vw-btn-sm" disabled={!data.next} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
