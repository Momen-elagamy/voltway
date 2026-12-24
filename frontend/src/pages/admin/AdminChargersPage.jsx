import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminConnectors } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';

const TYPE_FILTERS = [
  { value: '', label: 'All types' },
  { value: 'CCS', label: 'CCS' },
  { value: 'CHAdeMO', label: 'CHAdeMO' },
  { value: 'Type2', label: 'Type 2' },
  { value: 'Tesla', label: 'Tesla' },
  { value: 'Type1', label: 'Type 1' },
];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'available', label: 'Available', color: 'var(--vw-success)' },
  { value: 'occupied', label: 'Occupied', color: 'var(--vw-warning)' },
  { value: 'maintenance', label: 'Maintenance', color: 'var(--vw-warning)' },
  { value: 'offline', label: 'Offline', color: 'var(--vw-muted)' },
];

const TYPE_LABELS = {
  CCS: 'CCS',
  CHAdeMO: 'CHAdeMO',
  Type2: 'Type 2',
  Tesla: 'Tesla',
  Type1: 'Type 1',
};

export default function AdminChargersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'connectors', statusFilter, typeFilter],
    queryFn: () => getAdminConnectors({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(typeFilter ? { connector_type: typeFilter } : {}),
    }).then(r => r.data),
  });

  const connectors = data?.results || data || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Chargers
          <span className="vw-map-count">{connectors.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={typeFilter}
            onChange={setTypeFilter}
            options={TYPE_FILTERS}
            placeholder="All types"
            searchable={false}
          />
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
      ) : isLoading ? <LoadingState /> : connectors.length === 0 ? (
        <EmptyState title="No chargers found" description="No chargers match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Station</th>
                <th>Type</th>
                <th>Power</th>
                <th>Price ($/kWh)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {connectors.map((c) => {
                const typeKey = String(c.connector_type || '').toLowerCase().replace(/\s+/g, '');
                return (
                  <tr key={c.id}>
                    <td data-label="Station">
                      <div className="vw-user-cell">
                        <span className="vw-station-tile">{(c.station_name || '?').charAt(0).toUpperCase()}</span>
                        <div className="vw-user-cell-text">
                          <strong>{c.station_name || `Station #${c.station}`}</strong>
                          <small>Connector #{c.id}</small>
                        </div>
                      </div>
                    </td>
                    <td data-label="Type">
                      <span className={`vw-conn-chip t-${typeKey}`}>{TYPE_LABELS[c.connector_type] || c.connector_type}</span>
                    </td>
                    <td data-label="Power">
                      <span className="vw-power-value">
                        <strong>{c.power_kw}</strong> kW
                      </span>
                    </td>
                    <td data-label="Price ($/kWh)">
                      <span className="vw-price-value">${Number(c.price_per_kwh).toFixed(2)}</span>
                    </td>
                    <td data-label="Status">
                      <span className={`vw-st-pill cs-${c.status}`}>
                        <i />
                        {String(c.status || '').replace('_', ' ')}
                      </span>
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
