import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminBookings } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'confirmed', label: 'Confirmed', color: 'var(--vw-info)' },
  { value: 'active', label: 'Active', color: 'var(--vw-success)' },
  { value: 'completed', label: 'Completed', color: 'var(--vw-muted)' },
  { value: 'cancelled', label: 'Cancelled', color: 'var(--vw-danger)' },
  { value: 'no_show', label: 'No Show', color: 'var(--vw-danger)' },
];

const TYPE_LABELS = {
  CCS: 'CCS',
  CHAdeMO: 'CHAdeMO',
  Type2: 'Type 2',
  Tesla: 'Tesla',
  Type1: 'Type 1',
};

function formatWhen(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function AdminBookingsPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'bookings', statusFilter],
    queryFn: () => getAdminBookings({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const bookings = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Bookings
          <span className="vw-map-count">{data?.count ?? bookings.length}</span>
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
      ) : isLoading ? <LoadingState /> : bookings.length === 0 ? (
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
                <th>Start</th>
                <th>Status</th>
                <th>Energy</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const typeKey = String(b.connector_type || '').toLowerCase().replace(/\s+/g, '');
                return (
                  <tr key={b.id}>
                    <td data-label="ID" className="vw-text-muted">#{b.id}</td>
                    <td data-label="Driver">
                      <span className="vw-owner-cell" title={b.driver_email}>{b.driver_email}</span>
                    </td>
                    <td data-label="Station">
                      <div className="vw-user-cell">
                        <span className="vw-station-tile">{(b.station_name || '?').charAt(0).toUpperCase()}</span>
                        <div className="vw-user-cell-text">
                          <strong>{b.station_name}</strong>
                        </div>
                      </div>
                    </td>
                    <td data-label="Connector">
                      <span className={`vw-conn-chip t-${typeKey}`}>
                        {TYPE_LABELS[b.connector_type] || b.connector_type}
                      </span>
                    </td>
                    <td data-label="Start">{formatWhen(b.start_time)}</td>
                    <td data-label="Status">
                      <span className={`vw-st-pill bk-${b.status}`}>
                        <i />
                        {(STATUS_FILTERS.find((s) => s.value === b.status)?.label) || b.status}
                      </span>
                    </td>
                    <td data-label="Energy">
                      {b.energy_delivered_kwh
                        ? <span className="vw-power-value"><strong>{parseFloat(b.energy_delivered_kwh).toFixed(1)}</strong> kWh</span>
                        : <span className="vw-text-muted">—</span>}
                    </td>
                    <td data-label="Cost">
                      {Number(b.total_cost) > 0
                        ? <span className="vw-price-value">${Number(b.total_cost).toFixed(2)}</span>
                        : <span className="vw-text-muted">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
