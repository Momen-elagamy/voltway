import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminPayments, adminPaymentAction } from '../../api/admin';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';
import { IconCheck, IconX } from '../../components/icons';

export default function AdminPaymentsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'payments', statusFilter],
    queryFn: () => getAdminPayments({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const completeMutation = useMutation({
    mutationFn: (id) => adminPaymentAction(id, 'complete'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] }),
  });

  const refundMutation = useMutation({
    mutationFn: (id) => adminPaymentAction(id, 'refund', { reason: 'Admin refund' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] }),
  });

  const payments = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Payments</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : payments.length === 0 ? (
        <EmptyState title="No payments found" description="No payments match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Amount</th>
                <th>Platform Fee</th>
                <th>Method</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="vw-text-primary">#{p.id}</td>
                  <td className="vw-text-muted">{p.user_email}</td>
                  <td>${Number(p.amount).toFixed(2)}</td>
                  <td>${Number(p.platform_fee).toFixed(2)}</td>
                  <td>{p.method}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="vw-flex vw-gap-sm">
                      {p.status === 'pending' && (
                        <button
                          className="vw-btn-icon vw-text-success"
                          onClick={() => completeMutation.mutate(p.id)}
                          title="Complete"
                          disabled={completeMutation.isPending}
                        >
                          <IconCheck size={16} />
                        </button>
                      )}
                      {p.status === 'completed' && (
                        <button
                          className="vw-btn-icon vw-text-danger"
                          onClick={() => refundMutation.mutate(p.id)}
                          title="Refund"
                          disabled={refundMutation.isPending}
                        >
                          <IconX size={16} />
                        </button>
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
