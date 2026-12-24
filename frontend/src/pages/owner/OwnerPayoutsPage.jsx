import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerPayouts, getPayoutBalance, requestPayout, cancelPayout } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconPayout, IconTrash } from '../../components/icons';

const STATUS_LABELS = {
  requested: 'Requested',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'payouts'] });
      queryClient.invalidateQueries({ queryKey: ['owner', 'payout-balance'] });
      setAmount('');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: cancelPayout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'payouts'] });
      queryClient.invalidateQueries({ queryKey: ['owner', 'payout-balance'] });
    },
  });

  const items = payouts?.results || [];
  const available = Number(balance?.available_balance || 0);
  const amountNum = Number(amount || 0);
  const overBalance = amountNum > available;

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          <IconPayout size={20} /> Payouts
          <span className="vw-map-count">{items.length}</span>
        </h1>
      </div>

      <div className="vw-stats-grid" style={{ marginBottom: 16 }}>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Available Balance</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>
            ${Number(balance?.available_balance || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Pending</span>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-warning)' }}>
            ${Number(balance?.pending || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Paid Out</span>
          </div>
          <div className="vw-stat-value">
            ${Number(balance?.paid || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Request a payout</span>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <input
              type="number"
              min="0.01"
              step="0.01"
              className="vw-input"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
            />
            <button
              className="vw-btn vw-btn-primary vw-btn-sm"
              onClick={() => requestMutation.mutate()}
              disabled={!amountNum || overBalance || requestMutation.isPending}
            >
              Request
            </button>
          </div>
          {overBalance && (
            <small style={{ color: 'var(--vw-danger)', fontSize: '0.72rem', marginTop: 4, display: 'block' }}>
              Amount exceeds your available balance
            </small>
          )}
          {requestMutation.isSuccess && !requestMutation.isPending && amount === '' && (
            <small style={{ color: 'var(--vw-primary)', fontSize: '0.72rem', display: 'block', marginTop: 4 }}>Requested ✓</small>
          )}
          {requestMutation.isError && (
            <small style={{ color: 'var(--vw-danger)', fontSize: '0.72rem', marginTop: 4, display: 'block' }}>
              {requestMutation.error?.response?.data?.detail || 'Request failed'}
            </small>
          )}
        </div>
      </div>

      {isLoading ? <LoadingState /> : items.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No payouts yet" description="Request a payout above once you have an available balance." />
        </div>
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Processed</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id}>
                  <td data-label="ID" className="vw-text-muted">#{p.id}</td>
                  <td data-label="Amount"><span className="vw-price-value">${Number(p.amount).toFixed(2)}</span></td>
                  <td data-label="Method">
                    <span className="vw-city-chip">{String(p.payment_method || '').replace('_', ' ')}</span>
                  </td>
                  <td data-label="Reference" className="vw-text-muted">{p.transaction_ref || '—'}</td>
                  <td data-label="Status">
                    <span className={`vw-st-pill po-${p.status}`}>
                      <i />
                      {(STATUS_LABELS[p.status]) || p.status}
                    </span>
                  </td>
                  <td data-label="Requested">{new Date(p.created_at).toLocaleDateString()}</td>
                  <td data-label="Processed">
                    {p.processed_at
                      ? new Date(p.processed_at).toLocaleDateString()
                      : <span className="vw-text-muted">—</span>}
                  </td>
                  <td data-label="">
                    {p.status === 'requested' && (
                      <button
                        className="vw-action-circle is-danger"
                        onClick={() => cancelMutation.mutate(p.id)}
                        disabled={cancelMutation.isPending}
                        title="Cancel this payout request"
                      >
                        <IconTrash size={15} />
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
