import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminPayouts, adminPayoutAction } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';
import { IconCheck, IconX } from '../../components/icons';

export default function AdminPayoutsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'payouts', statusFilter],
    queryFn: () => getAdminPayouts({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => adminPayoutAction(id, 'approve'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => adminPayoutAction(id, 'reject', { reason: 'Rejected by admin' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] }),
  });

  const payouts = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Payouts</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="requested">Requested</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : payouts.length === 0 ? (
        <EmptyState title="No payouts found" description="No payouts match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Owner ID</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Processed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td className="vw-text-primary">#{p.id}</td>
                  <td className="vw-text-muted">{p.owner}</td>
                  <td>${Number(p.amount).toFixed(2)}</td>
                  <td>{p.payment_method}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>{p.processed_at ? new Date(p.processed_at).toLocaleDateString() : '—'}</td>
                  <td>
                    <div className="vw-flex vw-gap-sm">
                      {p.status === 'requested' && (
                        <>
                          <button
                            className="vw-btn-icon vw-text-success"
                            onClick={() => approveMutation.mutate(p.id)}
                            title="Approve"
                            disabled={approveMutation.isPending}
                          >
                            <IconCheck size={16} />
                          </button>
                          <button
                            className="vw-btn-icon vw-text-danger"
                            onClick={() => rejectMutation.mutate(p.id)}
                            title="Reject"
                            disabled={rejectMutation.isPending}
                          >
                            <IconX size={16} />
                          </button>
                        </>
                      )}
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
