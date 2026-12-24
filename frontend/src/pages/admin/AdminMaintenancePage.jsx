import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminMaintenance, adminMaintenanceAction } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconCheck } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';

const PRIORITY_FILTERS = [
  { value: '', label: 'All priorities' },
  { value: 'low', label: 'Low', color: 'var(--vw-muted)' },
  { value: 'medium', label: 'Medium', color: 'var(--vw-info)' },
  { value: 'high', label: 'High', color: 'var(--vw-warning)' },
  { value: 'critical', label: 'Critical', color: 'var(--vw-danger)' },
];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open', color: 'var(--vw-danger)' },
  { value: 'assigned', label: 'Assigned', color: 'var(--vw-info)' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--vw-success)' },
  { value: 'resolved', label: 'Resolved', color: 'var(--vw-muted)' },
  { value: 'cancelled', label: 'Cancelled', color: 'var(--vw-muted)' },
];

export default function AdminMaintenancePage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'maintenance', statusFilter, priorityFilter],
    queryFn: () => getAdminMaintenance({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(priorityFilter ? { priority: priorityFilter } : {}),
    }).then(r => r.data),
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => adminMaintenanceAction(id, 'resolve'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'maintenance'] }),
  });

  const tickets = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Maintenance
          <span className="vw-map-count">{data?.count ?? tickets.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={PRIORITY_FILTERS}
            placeholder="All priorities"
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
      ) : isLoading ? <LoadingState /> : tickets.length === 0 ? (
        <EmptyState title="No tickets found" description="No maintenance tickets match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Title</th>
                <th>Station</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Reported By</th>
                <th>Assigned To</th>
                <th>Est. Cost</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td data-label="ID" className="vw-text-muted">#{t.id}</td>
                  <td data-label="Title">
                    <div className="vw-user-cell-text">
                      <strong>{t.title}</strong>
                    </div>
                  </td>
                  <td data-label="Station" className="vw-text-muted">{t.station_name}</td>
                  <td data-label="Priority">
                    <span className={`vw-st-pill pr-${t.priority}`}>
                      <i />
                      {t.priority}
                    </span>
                  </td>
                  <td data-label="Status">
                    <span className={`vw-st-pill mt-${t.status}`}>
                      <i />
                      {(STATUS_FILTERS.find((f) => f.value === t.status)?.label) || t.status}
                    </span>
                  </td>
                  <td data-label="Reported By" className="vw-text-muted">{t.reported_by_email || '—'}</td>
                  <td data-label="Assigned To" className="vw-text-muted">{t.assigned_to_email || <em>Unassigned</em>}</td>
                  <td data-label="Est. Cost">
                    {Number(t.estimated_cost) > 0
                      ? <span className="vw-price-value">${Number(t.estimated_cost).toFixed(2)}</span>
                      : <span className="vw-text-muted">—</span>}
                  </td>
                  <td data-label="">
                    {t.status !== 'resolved' && t.status !== 'cancelled' && (
                      <button
                        className="vw-btn-icon vw-text-success"
                        onClick={() => resolveMutation.mutate(t.id)}
                        title="Resolve"
                        disabled={resolveMutation.isPending}
                      >
                        <IconCheck size={16} />
                      </button>
                    )}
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
