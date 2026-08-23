import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminConnectors } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';

export default function AdminChargersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const { data, isLoading } = useQuery({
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
        <h1 className="vw-page-title">Chargers</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All types</option>
            <option value="CCS">CCS</option>
            <option value="CHAdeMO">CHAdeMO</option>
            <option value="Type2">Type 2</option>
            <option value="Tesla">Tesla</option>
            <option value="Type1">Type 1</option>
          </select>
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="offline">Offline</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : connectors.length === 0 ? (
        <EmptyState title="No chargers found" description="No chargers match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Station</th>
                <th>Connector Type</th>
                <th>Power (kW)</th>
                <th>Price ($/kWh)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {connectors.map((c) => (
                <tr key={c.id}>
                  <td className="vw-text-primary">{c.station_name || `Station #${c.station}`}</td>
                  <td>{c.connector_type}</td>
                  <td>{c.power_kw}</td>
                  <td>${Number(c.price_per_kwh).toFixed(4)}</td>
                  <td><StatusBadge status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
