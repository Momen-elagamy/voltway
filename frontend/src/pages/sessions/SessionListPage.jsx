import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { failSession, getSessions, stopSession } from '../../api/sessions';
import { LoadingState, EmptyState, ErrorState, Modal, PageHeader, StatusBadge } from '../../components/ui';
import { formatDateTime, formatMoney } from '../../lib/format';
import { IconBattery, IconCancel, IconCheck, IconClock, IconPayment, IconSession, IconZap } from '../../components/icons';

const formatEnergy = (value) => `${Number(value || 0).toFixed(2)} kWh`;
const formatDuration = (value) => `${Number(value || 0)} min`;

export default function SessionListPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [closingSession, setClosingSession] = useState(null);
  const [detailId, setDetailId] = useState(null);
  const [energyKwh, setEnergyKwh] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['sessions', page],
    queryFn: () => getSessions({ page }).then((r) => r.data),
  });

  const sessions = data?.results || [];

  const refreshSessions = () => {
    queryClient.invalidateQueries({ queryKey: ['sessions'] });
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
    queryClient.invalidateQueries({ queryKey: ['payments'] });
  };

  const stopMutation = useMutation({
    mutationFn: ({ id, energy }) => stopSession(id, energy),
    onSuccess: () => {
      setClosingSession(null);
      setEnergyKwh('');
      refreshSessions();
    },
  });

  const failMutation = useMutation({
    mutationFn: (id) => failSession(id, 'Stopped by driver'),
    onSuccess: refreshSessions,
  });

  return (
    <div className="vw-page-container">
      <PageHeader
        title={<><IconSession size={20} /> Charging Sessions</>}
        subtitle="Review live and completed charging activity with clear costs, timing, and session status."
      />

      {isError ? (
        <ErrorState message="We couldn't load your charging sessions." onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : sessions.length === 0 ? (
        <EmptyState title="You have no charging sessions yet." />
      ) : (
        <>
          <div className="vw-session-mobile-list" aria-label="Charging sessions">
            {sessions.map((s, index) => (
              <article
                className={`vw-session-card vw-session-card-${s.status || 'default'}`}
                key={s.id}
                style={{ '--vw-card-index': index }}
              >
                <div className="vw-session-card-head">
                  <div className="vw-session-card-title">
                    <span className="vw-session-card-icon"><IconZap size={18} /></span>
                    <div>
                      <h2>{s.station_name || 'Charging station'}</h2>
                      <p>{s.connector_type || 'Connector'} - #{s.id}</p>
                    </div>
                  </div>
                  <StatusBadge status={s.status} />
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

                <div className="vw-session-card-footer">
                  <span>{formatDateTime(s.start_time)}</span>
                  <div className="vw-row-actions">
                    {s.status === 'in_progress' ? (
                      <>
                        <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setClosingSession(s)}>
                          <IconCheck size={14} /> Stop
                        </button>
                        <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => failMutation.mutate(s.id)} disabled={failMutation.isPending}>
                          <IconCancel size={14} /> Fail
                        </button>
                      </>
                    ) : null}
                    <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setDetailId(s.id)}>
                      Details
                    </button>
                  </div>
                </div>
                {failMutation.isError && failMutation.variables === s.id && (
                  <div className="vw-alert vw-alert-danger" role="alert">Could not end this session.</div>
                )}
              </article>
            ))}
          </div>

          <div className="vw-table-wrap">
            <table className="vw-table">
              <thead>
                <tr>
                  <th>Station</th>
                  <th>Connector</th>
                  <th>Energy</th>
                  <th>Duration</th>
                  <th>Cost</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{s.station_name || '-'}</td>
                    <td>{s.connector_type}</td>
                    <td>{formatEnergy(s.energy_delivered_kwh)}</td>
                    <td>{formatDuration(s.duration_minutes)}</td>
                    <td>{formatMoney(s.total_cost)}</td>
                    <td>{formatDateTime(s.start_time)}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <div className="vw-row-actions">
                        {s.status === 'in_progress' ? (
                          <>
                            <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => setClosingSession(s)}>
                              <IconCheck size={14} /> Stop
                            </button>
                            <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => failMutation.mutate(s.id)} disabled={failMutation.isPending}>
                              <IconCancel size={14} /> Fail
                            </button>
                          </>
                        ) : null}
                        <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setDetailId(s.id)}>
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data?.count > 20 && (
            <div className="vw-pagination">
              <button className="vw-btn vw-btn-outline vw-btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="vw-pagination-label">Page {page}</span>
              <button className="vw-btn vw-btn-outline vw-btn-sm" disabled={!data.next} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      <Modal open={Boolean(closingSession)} onClose={() => setClosingSession(null)} labelledBy="stop-session-title">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            stopMutation.mutate({ id: closingSession.id, energy: energyKwh });
          }}
        >
          <h3 id="stop-session-title" className="vw-modal-title">Stop session #{closingSession?.id}</h3>
          <p className="vw-modal-message">Enter delivered energy to calculate the final cost.</p>
          <label className="vw-form-group" htmlFor="session-energy">
            <span className="vw-label">Energy delivered (kWh)</span>
            <input id="session-energy" className="vw-input" type="number" min="0" step="0.01" value={energyKwh} onChange={(e) => setEnergyKwh(e.target.value)} autoFocus />
          </label>
          {stopMutation.isError && (
            <div className="vw-alert vw-alert-danger" role="alert">
              {stopMutation.error?.response?.data?.detail || 'Could not stop this session.'}
            </div>
          )}
          <div className="vw-modal-actions">
            <button type="button" className="vw-btn vw-btn-ghost" onClick={() => setClosingSession(null)}>Cancel</button>
            <button type="submit" className="vw-btn vw-btn-primary" disabled={!energyKwh || stopMutation.isPending}>Stop session</button>
          </div>
        </form>
      </Modal>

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
    ['Station', `${session.station_name || '-'} (#${session.station})`],
    ['Connector', `${session.connector_type || '-'} (#${session.connector})`],
    ['Vehicle', session.vehicle ? `#${session.vehicle}` : 'Not specified'],
    ['Booking', session.booking ? `#${session.booking}` : 'Walk-in'],
    ['Start', formatDateTime(session.start_time)],
    ['End', formatDateTime(session.end_time)],
    ['Duration', formatDuration(session.duration_minutes)],
    ['Energy Delivered', formatEnergy(session.energy_delivered_kwh)],
    ['Session Fee', formatMoney(session.session_fee)],
    ['Idle Fee', formatMoney(session.idle_fee)],
    ['Total Cost', formatMoney(session.total_cost)],
  ];

  return (
    <Modal open={Boolean(session)} onClose={onClose} labelledBy="session-detail-title" size="lg">
      <div className="vw-modal-header">
        <h3 id="session-detail-title" className="vw-modal-title">Charging Session #{session.id}</h3>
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
