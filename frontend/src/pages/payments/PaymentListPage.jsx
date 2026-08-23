import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPayments } from '../../api/payments';
import { Badge, EmptyState, LoadingState, PageHeader, StatCard, StatusBadge } from '../../components/ui';
import { IconPayment, IconRefresh, IconRevenue } from '../../components/icons';

const METHOD_LABELS = {
  credit_card: 'Credit Card',
  debit_card: 'Debit Card',
  wallet: 'Wallet',
  bank_transfer: 'Bank Transfer',
};

const formatMoney = (value) => `$${Number(value || 0).toFixed(2)}`;

const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function PaymentListPage() {
  const [status, setStatus] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['payments', { status }],
    queryFn: () => getPayments(status ? { status } : undefined).then((r) => r.data),
  });

  const payments = data?.results || [];
  const summary = payments.reduce(
    (acc, payment) => {
      const amount = Number(payment.amount || 0);
      acc.total += amount;
      if (payment.status === 'completed') acc.completed += amount;
      if (payment.status === 'refunded') acc.refunded += amount;
      return acc;
    },
    { total: 0, completed: 0, refunded: 0 }
  );

  return (
    <div className="vw-page-container vw-customer-workspace">
      <PageHeader
        title="Payments"
        subtitle="Track charging costs, refunds, and transaction history in one place."
        actions={
          <select className="vw-select vw-control-compact" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        }
      />

      <section className="vw-dashboard-stats">
        <StatCard label="Visible Spend" value={formatMoney(summary.total)} icon={<IconPayment size={18} />} subtitle="Current filtered list" />
        <StatCard label="Completed" value={formatMoney(summary.completed)} icon={<IconRevenue size={18} />} subtitle="Successful payments" />
        <StatCard label="Refunded" value={formatMoney(summary.refunded)} icon={<IconRefresh size={18} />} subtitle="Returned amounts" />
      </section>

      {isLoading ? (
        <LoadingState />
      ) : payments.length === 0 ? (
        <EmptyState title="No payments found." description="Completed charging sessions will appear here automatically." />
      ) : (
        <div className="vw-table-wrap vw-customer-table">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Payment</th>
                <th>Method</th>
                <th>Amount</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <div className="vw-cell-title">#{payment.id}</div>
                    <div className="vw-cell-subtitle">
                      {payment.transaction_id || `Session ${payment.charging_session || payment.booking || '-'}`}
                    </div>
                  </td>
                  <td><Badge variant="muted">{METHOD_LABELS[payment.method] || payment.method}</Badge></td>
                  <td className="vw-cell-strong">{formatMoney(payment.amount)}</td>
                  <td>{formatMoney(payment.platform_fee)}</td>
                  <td><StatusBadge status={payment.status} /></td>
                  <td>{formatDate(payment.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
