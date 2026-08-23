import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminStations, adminStationAction } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';
import { IconEye, IconCheck, IconX } from '../../components/icons';

export default function AdminStationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'stations', statusFilter, search],
    queryFn: () => getAdminStations({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search ? { search } : {}),
    }).then(r => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => adminStationAction(id, 'approve'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'stations'] }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => adminStationAction(id, 'reject'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'stations'] }),
  });

  const stations = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Stations</h1>
        <div className="vw-page-filters">
          <input
            className="vw-input"
            placeholder="Search stations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 240 }}
          />
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending_review">Pending Review</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : stations.length === 0 ? (
        <EmptyState title="No stations found" description="No stations match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Station</th>
                <th>City</th>
                <th>Status</th>
                <th>Chargers</th>
                <th>Owner</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="vw-text-primary">{s.name}</div>
                    <div className="vw-text-muted vw-text-sm">{s.address}</div>
                  </td>
                  <td>{s.city}</td>
                  <td><StatusBadge status={s.status} /></td>
                  <td>{s.connector_count || 0}</td>
                  <td className="vw-text-muted">{s.owner_email || '—'}</td>
                  <td>
                    <div className="vw-flex vw-gap-sm" style={{ alignItems: 'center' }}>
                      {s.status === 'pending_review' && (
                        <>
                          <button
                            className="vw-btn-icon vw-text-success"
                            onClick={() => approveMutation.mutate(s.id)}
                            title="Approve"
                            disabled={approveMutation.isPending}
                          >
                            <IconCheck size={16} />
                          </button>
                          <button
                            className="vw-btn-icon vw-text-danger"
                            onClick={() => rejectMutation.mutate(s.id)}
                            title="Reject"
                            disabled={rejectMutation.isPending}
                          >
                            <IconX size={16} />
                          </button>
                        </>
                      )}
                      <Link to={`/admin/stations/${s.id}`} className="vw-btn-icon" title="View">
                        <IconEye size={16} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
