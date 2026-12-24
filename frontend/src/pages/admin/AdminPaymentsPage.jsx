import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminPayments, adminPaymentAction } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconCheck, IconX, IconInfo } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'completed', label: 'Completed', color: 'var(--vw-success)' },
  { value: 'failed', label: 'Failed', color: 'var(--vw-danger)' },
  { value: 'refunded', label: 'Refunded', color: '#6366f1' },
];

const METHOD_LABELS = {
  credit_card: 'Credit Card',
  debit_card: 'Debit Card',
  wallet: 'Wallet',
  bank_transfer: 'Bank Transfer',
};

const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
};

function PaymentDetailModal({ payment, onClose }) {
  if (!payment) return null;

  const rows = [
    ['Payment ID', `#${payment.id}`],
    ['User', payment.user_email || '-'],
    ['Amount', `$${Number(payment.amount).toFixed(2)}`],
    ['Platform Fee', `$${Number(payment.platform_fee).toFixed(2)}`],
    ['Owner Payout', `$${Number(payment.owner_payout).toFixed(2)}`],
    ['Method', payment.method],
    ['Transaction ID', payment.transaction_id || '-'],
    ['Related Booking', payment.booking ? `#${payment.booking}` : '-'],
    ['Charging Session', payment.charging_session ? `#${payment.charging_session}` : '-'],
    ['Created', formatDate(payment.created_at)],
    ['Last Updated', formatDate(payment.updated_at)],
  ];

  const transactions = payment.transactions || [];

  return (
    <Modal open={Boolean(payment)} onClose={onClose} labelledBy="admin-payment-detail-title" size="lg">
        <div className="vw-modal-header">
          <h3 id="admin-payment-detail-title" className="vw-modal-title">Payment #{payment.id}</h3>
          <span className={`vw-st-pill pm-${payment.status}`}>
            <i />
            {(STATUS_FILTERS.find((f) => f.value === payment.status)?.label) || payment.status}
          </span>
        </div>
        <div className="vw-detail-grid">
          {rows.map(([label, value]) => (
            <div key={label} className="vw-detail-item">
              <span className="vw-detail-label">{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
        {transactions.length > 0 && (
          <div className="vw-form-group" style={{ marginTop: '1.15rem' }}>
            <span className="vw-detail-label">Transaction History</span>
            <div className="vw-table-wrap" style={{ marginTop: '0.5rem' }}>
              <table className="vw-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Description</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id}>
                  <td data-label="Type">{t.type}</td>
                  <td data-label="Amount">${Number(t.amount).toFixed(2)}</td>
                  <td data-label="Description" className="vw-text-muted">{t.description || '-'}</td>
                  <td data-label="Date">{formatDate(t.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>Close</button>
        </div>
    </Modal>
  );
}

export default function AdminPaymentsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [actionError, setActionError] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'payments', statusFilter],
    queryFn: () => getAdminPayments({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const completeMutation = useMutation({
    mutationFn: (id) => adminPaymentAction(id, 'complete'),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Could not complete this payment.'),
  });

  const refundMutation = useMutation({
    mutationFn: (id) => adminPaymentAction(id, 'refund', { reason: 'Admin refund' }),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'payments'] });
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Could not refund this payment.'),
  });

  const payments = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Payments
          <span className="vw-map-count">{data?.count ?? payments.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTERS}
            placeholder="All statuses"
            searchable={false}
          />
        </div>
      </div>

      {actionError && (
        <div className="vw-alert vw-alert-danger" style={{ marginBottom: '1rem' }}>{actionError}</div>
      )}

      {isError ? (
        <div className="vw-card"><ErrorState message="Couldn't load data." onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : payments.length === 0 ? (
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
                  <td data-label="ID" className="vw-text-muted">#{p.id}</td>
                  <td data-label="User">
                    <span className="vw-owner-cell" title={p.user_email}>{p.user_email}</span>
                  </td>
                  <td data-label="Amount">
                    <span className="vw-price-value">${Number(p.amount).toFixed(2)}</span>
                  </td>
                  <td data-label="Platform Fee" className="vw-text-muted">
                    ${Number(p.platform_fee).toFixed(2)}
                  </td>
                  <td data-label="Method">
                    <span className="vw-city-chip">{METHOD_LABELS[p.method] || p.method}</span>
                  </td>
                  <td data-label="Status">
                    <span className={`vw-st-pill pm-${p.status}`}>
                      <i />
                      {(STATUS_FILTERS.find((f) => f.value === p.status)?.label) || p.status}
                    </span>
                  </td>
                  <td data-label="Date">{new Date(p.created_at).toLocaleDateString()}</td>
                  <td data-label="">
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
                      <button
                        className="vw-btn-icon"
                        onClick={() => setDetailId(p.id)}
                        title="Details"
                      >
                        <IconInfo size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaymentDetailModal
        payment={payments.find((p) => p.id === detailId) || null}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}
