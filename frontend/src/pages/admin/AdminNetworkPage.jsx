import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminNetwork } from '../../api/admin';
import {
  Badge, EmptyState, ErrorState, LoadingState, PageHeader,
} from '../../components/ui';
import SelectMenu from '../../components/SelectMenu';
import NetworkMapCanvas from '../../components/admin/NetworkMapCanvas';

function healthVariant(health, stationStatus) {
  if (stationStatus === 'maintenance') return 'warning';
  if (health >= 70) return 'success';
  if (health >= 30) return 'warning';
  return 'danger';
}

export default function AdminNetworkPage() {
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-network'],
    queryFn: () => getAdminNetwork().then((r) => r.data),
    refetchInterval: 45_000,
    refetchIntervalInBackground: false,
  });

  const stations = useMemo(() => {
    const rows = data?.stations || [];
    if (!statusFilter) return rows;
    if (statusFilter === 'issues') {
      return rows.filter(
        (s) => s.offline > 0 || s.maintenance > 0 || s.station_status !== 'active',
      );
    }
    return rows.filter((s) => s.station_status === statusFilter);
  }, [data, statusFilter]);

  const totals = useMemo(() => {
    const rows = data?.stations || [];
    return rows.reduce(
      (acc, s) => {
        acc.total += s.total_connectors;
        acc.available += s.available;
        acc.offline += s.offline;
        acc.maintenance += s.maintenance;
        acc.activeSessions += s.active_sessions;
        return acc;
      },
      { total: 0, available: 0, offline: 0, maintenance: 0, activeSessions: 0 },
    );
  }, [data]);

  return (
    <div className="vw-page-container">
      <PageHeader
        title="Network Map"
        subtitle="Live map of every station in the Egyptian network. Tap a marker for details."
        actions={
          <>
            <Badge variant="muted">{totals.activeSessions} live sessions</Badge>
            <Badge variant={totals.offline + totals.maintenance > 0 ? 'danger' : 'success'}>
              {totals.offline + totals.maintenance} chargers offline/faulted
            </Badge>
          </>
        }
      />

      <div className="vw-filter-row">
        <SelectMenu
          value={statusFilter}
          onChange={setStatusFilter}
          searchable={false}
          options={[
            { value: '', label: 'All stations' },
            { value: 'issues', label: 'With issues' },
            { value: 'active', label: 'Active only' },
            { value: 'inactive', label: 'Inactive' },
            { value: 'maintenance', label: 'Maintenance' },
          ]}
        />
      </div>

      {isError ? (
        <ErrorState message="Could not load the network map." onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <LoadingState text="Loading network…" />
      ) : stations.length === 0 ? (
        <EmptyState title="No stations match this filter." />
      ) : (
        <>
          <NetworkMapCanvas stations={stations} />

          <div className="vw-card" style={{ marginTop: 'var(--vw-space-4)' }}>
            <div className="vw-card-body">
              <h3 className="vw-panel-title">Stations ({stations.length})</h3>
              <div className="vw-table-wrap">
                <table className="vw-table">
                  <thead>
                    <tr>
                      <th scope="col">Station</th>
                      <th scope="col">City</th>
                      <th scope="col">Health</th>
                      <th scope="col">Chargers</th>
                      <th scope="col">Available</th>
                      <th scope="col">Offline/Faulted</th>
                      <th scope="col">Live Sessions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stations.map((s) => (
                      <tr key={s.id}>
                        <td className="vw-cell-strong">{s.name}</td>
                        <td>{s.city}</td>
                        <td>
                          <Badge variant={healthVariant(s.health, s.station_status)}>
                            {s.health}%
                          </Badge>
                        </td>
                        <td>{s.total_connectors}</td>
                        <td>{s.available}</td>
                        <td>{s.offline + s.maintenance}</td>
                        <td>{s.active_sessions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
