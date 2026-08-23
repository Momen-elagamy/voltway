import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerPayouts, getPayoutBalance, requestPayout, cancelPayout } from '../../api/owner';
import { LoadingState, EmptyState, StatusBadge } from '../../components/ui';
import { IconPayout, IconTrash } from '../../components/icons';

export default function OwnerPayoutsPage() {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');

  const { data: balance } = useQuery({
    queryKey: ['owner', 'payout-balance'],
    queryFn: () => getPayoutBalance().then((r) => r.data),
  });

  const { data: payouts, isLoading } = useQuery({
    queryKey: ['owner', 'payouts'],
    queryFn: () => getOwnerPayouts().then((r) => r.data),
  });

  const requestMutation = useMutation({
    mutationFn: () => requestPayout({ amount }).then((r) => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'payouts'] }); queryClient.invalidateQueries({ queryKey: ['owner', 'payout-balance'] }); setAmount(''); },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelPayout,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'payouts'] }); queryClient.invalidateQueries({ queryKey: ['owner', 'payout-balance'] }); },
  });

  const items = payouts?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title"><IconPayout size={20} /> Payouts</h1>
      </div>

      <div className="vw-stats-grid" style={{ marginBottom: 24 }}>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Available Balance</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(balance?.available_balance || 0).toFixed(2)}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Pending</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-warning)' }}>${Number(balance?.pending || 0).toFixed(2)}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Paid Out</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>${Number(balance?.paid || 0).toFixed(2)}</div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Request Payout</span>
          </div>
          <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', padding: '0 8px', background: 'var(--vw-bg)', borderRadius: 4, fontSize: '0.85rem' }}>$</span>
            <input type="number" className="vw-input" style={{ flex: 1 }} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" step="0.01" min="0.01" />
            <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => requestMutation.mutate()} disabled={!amount || requestMutation.isPending}>Request</button>
          </div>
        </div>
      </div>

      {isLoading ? <LoadingState /> : items.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No payouts yet" />
        </div>
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr><th>ID</th><th>Amount</th><th>Status</th><th>Requested</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td>#{p.id}</td>
                  <td style={{ fontWeight: 600 }}>${Number(p.amount).toFixed(2)}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td>
                    {p.status === 'requested' && (
                      <button className="vw-btn vw-btn-sm vw-btn-outline vw-btn-danger" onClick={() => cancelMutation.mutate(p.id)}>
                        <IconTrash size={14} /> Cancel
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
