import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminBookings } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';

export default function AdminBookingsPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'bookings', statusFilter],
    queryFn: () => getAdminBookings({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const bookings = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Bookings</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no_show">No Show</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : bookings.length === 0 ? (
        <EmptyState title="No bookings found" description="No bookings match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Driver</th>
                <th>Station</th>
                <th>Connector</th>
                <th>Start Time</th>
                <th>Status</th>
                <th>Energy (kWh)</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="vw-text-primary">#{b.id}</td>
                  <td className="vw-text-muted">{b.driver_email}</td>
                  <td>{b.station_name}</td>
                  <td>{b.connector_type}</td>
                  <td>{new Date(b.start_time).toLocaleString()}</td>
                  <td><StatusBadge status={b.status} /></td>
                  <td>{b.energy_delivered_kwh || 0}</td>
                  <td>${Number(b.total_cost).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
