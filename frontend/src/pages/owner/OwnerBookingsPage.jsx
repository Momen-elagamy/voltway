import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerBookings, confirmBooking, cancelBooking, markNoShow } from '../../api/owner';
import { LoadingState, EmptyState, ErrorState, Tabs } from '../../components/ui';
import { formatDateTime } from '../../lib/format';
import { IconCheck, IconCancel, IconClock } from '../../components/icons';

const TYPE_LABELS = {
  CCS: 'CCS',
  CHAdeMO: 'CHAdeMO',
  Type2: 'Type 2',
  Tesla: 'Tesla',
  Type1: 'Type 1',
};

const STATUS_TABS = ['', 'pending', 'confirmed', 'active', 'completed', 'cancelled', 'no_show'];
const STATUS_LABELS = { '': 'All', pending: 'Upcoming', confirmed: 'Confirmed', active: 'Active', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No Show' };

export default function OwnerBookingsPage() {
  const [statusTab, setStatusTab] = useState('');
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'bookings', statusTab, page],
    queryFn: () => getOwnerBookings({ status: statusTab || undefined, page }).then((r) => r.data),
  });

  const confirmMutation = useMutation({
    mutationFn: confirmBooking,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'bookings'] }),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelBooking,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'bookings'] }),
  });

  const noShowMutation = useMutation({
    mutationFn: markNoShow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['owner', 'bookings'] }),
  });

  const actionError =
    confirmMutation.isError && confirmMutation.error
      ? { id: confirmMutation.variables, message: confirmMutation.error.response?.data?.detail || 'Could not confirm this booking.' }
      : cancelMutation.isError && cancelMutation.error
        ? { id: cancelMutation.variables, message: cancelMutation.error.response?.data?.detail || 'Could not cancel this booking.' }
        : noShowMutation.isError && noShowMutation.error
          ? { id: noShowMutation.variables, message: noShowMutation.error.response?.data?.detail || 'Could not mark as no-show.' }
          : null;

  const bookings = data?.results || [];

  const tabs = STATUS_TABS.map((tab) => ({ key: tab, label: STATUS_LABELS[tab] }));

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Bookings
          <span className="vw-map-count">{data?.count ?? bookings.length}</span>
        </h1>
      </div>

      <Tabs
        tabs={tabs}
        active={statusTab}
        onChange={(key) => { setStatusTab(key); setPage(1); }}
      />

      {actionError && (
        <div className="vw-alert vw-alert-danger" role="alert">
          {actionError.message}
        </div>
      )}
      {isError ? (
        <div className="vw-card"><ErrorState message="Couldn't load bookings." onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : bookings.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No bookings found" />
        </div>
      ) : (
        <>
          <div className="vw-table-wrap">
            <table className="vw-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Charger</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Cost</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const typeKey = String(b.connector_type || '').toLowerCase().replace(/\s+/g, '');
                  return (
                    <tr key={b.id}>
                      <td data-label="Driver">
                        <span className="vw-owner-cell" title={b.driver_email}>{b.driver_email}</span>
                      </td>
                      <td data-label="Charger">
                        <span className={`vw-conn-chip t-${typeKey}`}>
                          {TYPE_LABELS[b.connector_type] || b.connector_type}
                        </span>
                      </td>
                      <td data-label="Start">{formatDateTime(b.start_time)}</td>
                      <td data-label="End">{formatDateTime(b.end_time)}</td>
                      <td data-label="Cost">
                        {Number(b.total_cost) > 0
                          ? <span className="vw-price-value">${Number(b.total_cost).toFixed(2)}</span>
                          : <span className="vw-text-muted">—</span>}
                      </td>
                      <td data-label="Status">
                        <span className={`vw-st-pill bk-${b.status}`}>
                          <i />
                          {(STATUS_LABELS[b.status]) || b.status}
                        </span>
                      </td>
                      <td>
                        <div className="vw-row-circle-actions">
                          {b.status === 'pending' && (
                            <>
                              <button className="vw-action-circle is-success" onClick={() => confirmMutation.mutate(b.id)} title="Confirm booking" aria-label="Confirm booking">
                                <IconCheck size={15} />
                              </button>
                              <button className="vw-action-circle is-danger" onClick={() => cancelMutation.mutate(b.id)} title="Cancel booking" aria-label="Cancel booking">
                                <IconCancel size={15} />
                              </button>
                              {b.start_time && new Date(b.start_time) < new Date() && (
                                <button className="vw-action-circle is-muted" onClick={() => noShowMutation.mutate(b.id)} title="Mark no-show" aria-label="Mark as no-show">
                                  <IconClock size={15} />
                                </button>
                              )}
                            </>
                          )}
                          {b.status === 'confirmed' && b.start_time && new Date(b.start_time) < new Date() && (
                            <button className="vw-action-circle is-muted" onClick={() => noShowMutation.mutate(b.id)} title="Mark no-show" aria-label="Mark as no-show">
                              <IconClock size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
