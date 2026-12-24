import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminPayments, adminPaymentAction } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconCheck, IconX, IconInfo } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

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
  const { t, tf, lang } = useUi();
  if (!payment) return null;

  const rows = [
    [t('Payment ID'), `#${payment.id}`],
    [t('User'), payment.user_email || '-'],
    [t('Amount'), `$${Number(payment.amount).toFixed(2)}`],
    [t('Platform Fee'), `$${Number(payment.platform_fee).toFixed(2)}`],
    [t('Owner Payout'), `$${Number(payment.owner_payout).toFixed(2)}`],
    [t('Method'), payment.method],
    [t('Transaction ID'), payment.transaction_id || '-'],
    [t('Related Booking'), payment.booking ? `#${payment.booking}` : '-'],
    [t('Charging Session'), payment.charging_session ? `#${payment.charging_session}` : '-'],
    [t('Created'), formatDate(payment.created_at, lang)],
    [t('Last Updated'), formatDate(payment.updated_at, lang)],
  ];

  const transactions = payment.transactions || [];

  return (
    <Modal open={Boolean(payment)} onClose={onClose} labelledBy="admin-payment-detail-title" size="lg">
        <div className="vw-modal-header">
          <h3 id="admin-payment-detail-title" className="vw-modal-title">{tf('Payment #{n}', { n: payment.id })}</h3>
          <span className={`vw-st-pill pm-${payment.status}`}>
            <i />
            {t(STATUS_FILTERS.find((f) => f.value === payment.status)?.label || payment.status)}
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
            <span className="vw-detail-label">{t('Transaction History')}</span>
            <div className="vw-table-wrap" style={{ marginTop: '0.5rem' }}>
              <table className="vw-table">
                <thead>
                  <tr>
                    <th>{t('Type')}</th>
                    <th>{t('Amount')}</th>
                    <th>{t('Description')}</th>
                    <th>{t('Date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                  <td data-label={t('Type')}>{tx.type}</td>
                  <td data-label={t('Amount')}>${Number(tx.amount).toFixed(2)}</td>
                  <td data-label={t('Description')} className="vw-text-muted">{tx.description || '-'}</td>
                  <td data-label={t('Date')}>{formatDate(tx.created_at, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('Close')}</button>
        </div>
    </Modal>
  );
}

export default function AdminPaymentsPage() {
  const { t, tf, dir, lang } = useUi();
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
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Payments')}
          <span className="vw-map-count">{data?.count ?? payments.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTERS}
            placeholder={t('All statuses')}
            searchable={false}
          />
        </div>
      </div>

      {actionError && (
        <div className="vw-alert vw-alert-danger" style={{ marginBottom: '1rem' }}>{actionError}</div>
      )}

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : payments.length === 0 ? (
        <EmptyState title={t('No payments found')} description={t('No payments match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('ID')}</th>
                <th>{t('User')}</th>
                <th>{t('Amount')}</th>
                <th>{t('Platform Fee')}</th>
                <th>{t('Method')}</th>
                <th>{t('Status')}</th>
                <th>{t('Date')}</th>
                <th>{t('Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td data-label={t('ID')} className="vw-text-muted">#{p.id}</td>
                  <td data-label={t('User')}>
                    <span className="vw-owner-cell" title={p.user_email}>{p.user_email}</span>
                  </td>
                  <td data-label={t('Amount')}>
                    <span className="vw-price-value">${Number(p.amount).toFixed(2)}</span>
                  </td>
                  <td data-label={t('Platform Fee')} className="vw-text-muted">
                    ${Number(p.platform_fee).toFixed(2)}
                  </td>
                  <td data-label={t('Method')}>
                    <span className="vw-city-chip">{METHOD_LABELS[p.method] || p.method}</span>
                  </td>
                  <td data-label={t('Status')}>
                    <span className={`vw-st-pill pm-${p.status}`}>
                      <i />
                      {t(STATUS_FILTERS.find((f) => f.value === p.status)?.label || p.status)}
                    </span>
                  </td>
                  <td data-label={t('Date')}>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td data-label="">
                    <div className="vw-flex vw-gap-sm">
                      {p.status === 'pending' && (
                        <button
                          className="vw-btn-icon vw-text-success"
                          onClick={() => completeMutation.mutate(p.id)}
                          title={t('Complete')}
                          disabled={completeMutation.isPending}
                        >
                          <IconCheck size={16} />
                        </button>
                      )}
                      {p.status === 'completed' && (
                        <button
                          className="vw-btn-icon vw-text-danger"
                          onClick={() => refundMutation.mutate(p.id)}
                          title={t('Refund')}
                          disabled={refundMutation.isPending}
                        >
                          <IconX size={16} />
                        </button>
                      )}
                      <button
                        className="vw-btn-icon"
                        onClick={() => setDetailId(p.id)}
                        title={t('Details')}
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
