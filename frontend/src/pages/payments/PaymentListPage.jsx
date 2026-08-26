import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getPayments, getInvoice } from '../../api/payments';
import { getWallet, topUpWallet } from '../../api/wallet';
import {
  Badge, EmptyState, ErrorState, LoadingState, Modal, PageHeader,
  StatCard, StatusBadge, Tabs,
} from '../../components/ui';
import { formatDateTime, formatMoney } from '../../lib/format';
import SelectMenu from '../../components/SelectMenu';
import { useToast } from '../../components/Toast';
import {
  IconPayment, IconRefresh, IconRevenue, IconWallet,
} from '../../components/icons';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const METHOD_LABELS = {
  credit_card: 'Credit Card',
  debit_card: 'Debit Card',
  wallet: 'Wallet',
  bank_transfer: 'Bank Transfer',
};

const TX_TYPE_LABELS = {
  topup: 'Top-up',
  payment: 'Charging payment',
  refund: 'Refund',
};

export default function PaymentListPage() {
  const [tab, setTab] = useState('transactions');

  return (
    <div className="vw-page-container vw-customer-workspace">
      <PageHeader
        title="Payments & Wallet"
        subtitle="Track charging costs, manage your wallet balance, and download invoice details."
      />

      <Tabs
        tabs={[
          { key: 'transactions', label: 'Transactions' },
          { key: 'wallet', label: 'Wallet' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'transactions' ? <TransactionsTab /> : <WalletTab />}
    </div>
  );
}

/* ---------------- Transactions ---------------- */

function TransactionsTab() {
  const [status, setStatus] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [invoiceId, setInvoiceId] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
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
    <>
      <section className="vw-dashboard-stats">
        <StatCard label="Visible Spend" value={formatMoney(summary.total)} icon={<IconPayment size={18} />} subtitle="Current filtered list" />
        <StatCard label="Completed" value={formatMoney(summary.completed)} icon={<IconRevenue size={18} />} subtitle="Successful payments" />
        <StatCard label="Refunded" value={formatMoney(summary.refunded)} icon={<IconRefresh size={18} />} subtitle="Returned amounts" />
      </section>

      <div className="vw-filter-row">
        <SelectMenu
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          placeholder="All statuses"
          searchable={false}
        />
      </div>

      {isError ? (
        <ErrorState message="We couldn't load your payments." onRetry={() => refetch()} />
      ) : isLoading ? (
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
                <th><span className="vw-visually-hidden">Actions</span></th>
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
                  <td>{formatDateTime(payment.created_at)}</td>
                  <td>
                    <div className="vw-btn-row-nowrap">
                      {payment.status !== 'pending' && (
                        <button
                          className="vw-btn vw-btn-ghost vw-btn-sm"
                          onClick={() => setInvoiceId(payment.id)}
                        >
                          Invoice
                        </button>
                      )}
                      <button
                        className="vw-btn vw-btn-ghost vw-btn-sm"
                        onClick={() => setDetailId(payment.id)}
                      >
                        Details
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
      <InvoiceModal
        paymentId={invoiceId}
        onClose={() => setInvoiceId(null)}
      />
    </>
  );
}

function InvoiceModal({ paymentId, onClose }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['invoice', paymentId],
    queryFn: () => getInvoice(paymentId).then((r) => r.data),
    enabled: Boolean(paymentId),
  });

  return (
    <Modal open={Boolean(paymentId)} onClose={onClose} labelledBy="invoice-title" size="lg">
      <div className="vw-modal-header">
        <h3 id="invoice-title" className="vw-modal-title">
          Invoice {data?.invoice_number || `#${paymentId}`}
        </h3>
        {data && <StatusBadge status={data.status} />}
      </div>

      {isError && <ErrorState message="Could not load the invoice." onRetry={onClose} />}
      {isLoading && <LoadingState text="Loading invoice…" />}

      {data && (
        <div className="vw-invoice">
          <div className="vw-detail-grid">
            <div className="vw-detail-item">
              <span className="vw-detail-label">Issued</span>
              <span>{formatDateTime(data.issued_at)}</span>
            </div>
            <div className="vw-detail-item">
              <span className="vw-detail-label">Method</span>
              <span>{METHOD_LABELS[data.method] || data.method}</span>
            </div>
            {data.station && (
              <div className="vw-detail-item">
                <span className="vw-detail-label">Station</span>
                <span>{data.station.name}, {data.station.city}</span>
              </div>
            )}
            {data.session && (
              <div className="vw-detail-item">
                <span className="vw-detail-label">Session</span>
                <span>
                  #{data.session.id} · {Number(data.session.energy_kwh).toFixed(2)} kWh ·{' '}
                  {formatDateTime(data.session.start_time)}
                </span>
              </div>
            )}
          </div>

          <div className="vw-table-wrap" style={{ marginTop: '1rem' }}>
            <table className="vw-table">
              <thead>
                <tr>
                  <th scope="col">Description</th>
                  <th scope="col" className="vw-col-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.lines.map((line) => (
                  <tr key={line.description}>
                    <td>{line.description}</td>
                    <td className="vw-cell-strong vw-col-right">{formatMoney(line.amount)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="vw-cell-strong">Total</td>
                  <td className="vw-cell-strong vw-col-right">{formatMoney(data.total)}</td>
                </tr>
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

function PaymentDetailModal({ payment, onClose }) {
  if (!payment) return null;

  const transactions = payment.transactions || [];
  const rows = [
    ['Payment ID', `#${payment.id}`],
    ['Amount', formatMoney(payment.amount)],
    ['Platform Fee', formatMoney(payment.platform_fee)],
    ['Method', METHOD_LABELS[payment.method] || payment.method],
    ['Transaction ID', payment.transaction_id || '-'],
    ['Related Booking', payment.booking ? `#${payment.booking}` : '-'],
    ['Charging Session', payment.charging_session ? `#${payment.charging_session}` : '-'],
    ['Created', formatDateTime(payment.created_at)],
    ['Last Updated', formatDateTime(payment.updated_at)],
  ];

  return (
    <Modal open={Boolean(payment)} onClose={onClose} labelledBy="payment-detail-title" size="lg">
      <div className="vw-modal-header">
        <h3 id="payment-detail-title" className="vw-modal-title">Payment #{payment.id}</h3>
        <StatusBadge status={payment.status} />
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
                      <td>{t.type}</td>
                      <td>{formatMoney(t.amount)}</td>
                      <td className="vw-cell-subtitle">{t.description || '-'}</td>
                      <td>{formatDateTime(t.created_at)}</td>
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

/* ---------------- Wallet ---------------- */

const TOPUP_PRESETS = ['10', '25', '50', '100'];

function WalletTab() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [topUpOpen, setTopUpOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => getWallet().then((r) => r.data),
  });

  const wallet = data?.wallet;
  const transactions = data?.transactions || [];

  return (
    <>
      <section className="vw-dashboard-stats">
        <StatCard
          label="Wallet Balance"
          value={wallet ? formatMoney(wallet.balance) : '—'}
          icon={<IconWallet size={18} />}
          subtitle="Available for charging"
        />
        <StatCard label="Ledger Entries" value={String(transactions.length)} icon={<IconPayment size={18} />} subtitle="Top-ups and payments" countUp />
      </section>

      {isError ? (
        <ErrorState message="We couldn't load your wallet." onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : (
        <>
          <div className="vw-wallet-actions">
            <button type="button" className="vw-btn vw-btn-primary" onClick={() => setTopUpOpen(true)}>
              Top up wallet
            </button>
          </div>

          {transactions.length === 0 ? (
            <EmptyState
              title="No wallet activity yet."
              description="Top up your wallet to pay for charging in one tap."
            />
          ) : (
            <div className="vw-table-wrap vw-customer-table">
              <table className="vw-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Balance After</th>
                    <th>Description</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <Badge variant={tx.type === 'topup' ? 'success' : tx.type === 'refund' ? 'info' : 'default'}>
                          {TX_TYPE_LABELS[tx.type] || tx.type}
                        </Badge>
                      </td>
                      <td className="vw-cell-strong">{formatMoney(tx.amount)}</td>
                      <td>{formatMoney(tx.balance_after)}</td>
                      <td className="vw-cell-subtitle">{tx.description || '-'}</td>
                      <td>{formatDateTime(tx.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <TopUpModal
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        onSuccess={(walletData) => {
          toast.success(`Wallet topped up to ${formatMoney(walletData?.balance ?? 0)}.`);
          queryClient.invalidateQueries({ queryKey: ['wallet'] });
          queryClient.invalidateQueries({ queryKey: ['payments'] });
          setTopUpOpen(false);
        }}
      />
    </>
  );
}

function TopUpModal({ open, onClose, onSuccess }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('credit_card');
  const [error, setError] = useState(null);

  const mutation = useMutation({
    mutationFn: () => topUpWallet(amount, method),
    onSuccess: ({ data }) => onSuccess(data.wallet),
    onError: (err) =>
      setError(err.response?.data?.detail || 'Top-up failed. Check the amount and try again.'),
  });

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!(Number(amount) > 0)) {
      setError('Enter an amount greater than zero.');
      return;
    }
    mutation.mutate();
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="topup-title">
      <h3 id="topup-title" className="vw-modal-title">Top up wallet</h3>
      <form onSubmit={submit} noValidate className="vw-stack-sm">
        {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}

        <div className="vw-chip-row" role="group" aria-label="Quick amounts">
          {TOPUP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`vw-issue-chip${amount === preset ? ' is-active' : ''}`}
              onClick={() => setAmount(preset)}
              aria-pressed={amount === preset}
            >
              ${preset}
            </button>
          ))}
        </div>

        <div className="vw-form-group">
          <label htmlFor="topup-amount" className="vw-label">Amount (USD)</label>
          <input
            id="topup-amount"
            className="vw-input"
            inputMode="decimal"
            placeholder="25.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div className="vw-form-group">
          <label htmlFor="topup-method" className="vw-label">Pay with</label>
          <select
            id="topup-method"
            className="vw-input"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="credit_card">Credit Card</option>
            <option value="debit_card">Debit Card</option>
          </select>
        </div>

        <p className="vw-form-hint">
          Demo environment: card charges are simulated and complete instantly.
        </p>

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="vw-btn vw-btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Processing…' : 'Add funds'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
