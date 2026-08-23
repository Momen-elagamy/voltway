import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminMaintenance, adminMaintenanceAction } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';
import { IconCheck } from '../../components/icons';

export default function AdminMaintenancePage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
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
        <h1 className="vw-page-title">Maintenance</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : tickets.length === 0 ? (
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
                  <td className="vw-text-primary">#{t.id}</td>
                  <td>{t.title}</td>
                  <td className="vw-text-muted">{t.station_name}</td>
                  <td><StatusBadge status={t.priority} /></td>
                  <td><StatusBadge status={t.status} /></td>
                  <td className="vw-text-muted">{t.reported_by_email || '—'}</td>
                  <td className="vw-text-muted">{t.assigned_to_email || '—'}</td>
                  <td>${Number(t.estimated_cost).toFixed(2)}</td>
                  <td>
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
