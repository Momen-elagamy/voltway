import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerBookings, confirmBooking, cancelBooking } from '../../api/owner';
import { LoadingState, EmptyState, StatusBadge, Tabs } from '../../components/ui';

const STATUS_TABS = ['', 'pending', 'confirmed', 'active', 'completed', 'cancelled', 'no_show'];
const STATUS_LABELS = { '': 'All', pending: 'Upcoming', confirmed: 'Confirmed', active: 'Active', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No Show' };

export default function OwnerBookingsPage() {
  const [statusTab, setStatusTab] = useState('');
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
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

  const bookings = data?.results || [];

  const tabs = STATUS_TABS.map((tab) => ({ key: tab, label: STATUS_LABELS[tab] }));

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Bookings</h1>
      </div>

      <Tabs
        tabs={tabs}
        active={statusTab}
        onChange={(key) => { setStatusTab(key); setPage(1); }}
      />

      {isLoading ? <LoadingState /> : bookings.length === 0 ? (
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
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>{b.driver_email}</td>
                    <td>{b.connector_type}</td>
                    <td>{b.start_time ? new Date(b.start_time).toLocaleString() : '—'}</td>
                    <td>{b.end_time ? new Date(b.end_time).toLocaleString() : '—'}</td>
                    <td>${Number(b.total_cost).toFixed(2)}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td>
                      {b.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="vw-btn vw-btn-sm vw-btn-primary" onClick={() => confirmMutation.mutate(b.id)}>Confirm</button>
                          <button className="vw-btn vw-btn-sm vw-btn-danger" onClick={() => cancelMutation.mutate(b.id)}>Cancel</button>
                        </div>
                      )}
                    </td>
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
