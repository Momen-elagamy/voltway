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
import { useUi } from '../../lib/ui/UiContext';
import {
  IconPayment, IconRefresh, IconRevenue, IconWallet,
} from '../../components/icons';

const STATUS_VALUES = ['', 'pending', 'completed', 'failed', 'refunded'];

const METHOD_KEYS = {
  credit_card: 'pay.m.credit_card',
  debit_card: 'pay.m.debit_card',
  wallet: 'pay.m.wallet',
  bank_transfer: 'pay.m.bank_transfer',
};

const TX_TYPE_KEYS = {
  topup: 'pay.tx.topup',
  payment: 'pay.tx.payment',
  refund: 'pay.tx.refund',
};

export default function PaymentListPage() {
  const { t, dir } = useUi();
  const [tab, setTab] = useState('transactions');

  return (
    <div className="vw-page-container vw-customer-workspace" dir={dir}>
      <PageHeader
        title={t('pay.title')}
        subtitle={t('pay.subtitle')}
      />

      <Tabs
        tabs={[
          { key: 'transactions', label: t('pay.transactions') },
          { key: 'wallet', label: t('pay.wallet') },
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
  const { t, lang } = useUi();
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
        <StatCard label={t('pay.visibleSpend')} value={formatMoney(summary.total)} icon={<IconPayment size={18} />} subtitle={t('pay.visibleSpendSub')} />
        <StatCard label={t('pay.completed')} value={formatMoney(summary.completed)} icon={<IconRevenue size={18} />} subtitle={t('pay.completedSub')} />
        <StatCard label={t('pay.refunded')} value={formatMoney(summary.refunded)} icon={<IconRefresh size={18} />} subtitle={t('pay.refundedSub')} />
      </section>

      <div className="vw-filter-row">
        <SelectMenu
          value={status}
          onChange={setStatus}
          options={STATUS_VALUES.map((v) => ({ value: v, label: v ? t(`status.${v}`) : t('pay.allStatuses') }))}
          placeholder={t('pay.allStatuses')}
          searchable={false}
        />
      </div>

      {isError ? (
        <ErrorState message={t('pay.loadFailed')} onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : payments.length === 0 ? (
        <EmptyState title={t('pay.empty')} description={t('pay.emptyHint')} />
      ) : (
        <div className="vw-table-wrap vw-customer-table">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('pay.payment')}</th>
                <th>{t('pay.method')}</th>
                <th>{t('pay.amount')}</th>
                <th>{t('pay.fee')}</th>
                <th>{t('pay.status')}</th>
                <th>{t('pay.date')}</th>
                <th><span className="vw-visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>
                    <div className="vw-cell-title">#{payment.id}</div>
                    <div className="vw-cell-subtitle">
                      {payment.transaction_id || `${t('pay.session')} ${payment.charging_session || payment.booking || '-'}`}
                    </div>
                  </td>
                  <td><Badge variant="muted">{METHOD_KEYS[payment.method] ? t(METHOD_KEYS[payment.method]) : payment.method}</Badge></td>
                  <td className="vw-cell-strong">{formatMoney(payment.amount)}</td>
                  <td>{formatMoney(payment.platform_fee)}</td>
                  <td><StatusBadge status={payment.status} /></td>
                  <td>{formatDateTime(payment.created_at, lang)}</td>
                  <td>
                    <div className="vw-btn-row-nowrap">
                      {payment.status !== 'pending' && (
                        <button
                          className="vw-btn vw-btn-ghost vw-btn-sm"
                          onClick={() => setInvoiceId(payment.id)}
                        >
                          {t('pay.invoice')}
                        </button>
                      )}
                      <button
                        className="vw-btn vw-btn-ghost vw-btn-sm"
                        onClick={() => setDetailId(payment.id)}
                      >
                        {t('pay.details')}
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
  const {t, lang, tl} = useUi();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['invoice', paymentId],
    queryFn: () => getInvoice(paymentId).then((r) => r.data),
    enabled: Boolean(paymentId),
  });

  return (
    <Modal open={Boolean(paymentId)} onClose={onClose} labelledBy="invoice-title" size="lg">
      <div className="vw-modal-header">
        <h3 id="invoice-title" className="vw-modal-title">
          {t('pay.invoice')} {data?.invoice_number || `#${paymentId}`}
        </h3>
        {data && <StatusBadge status={data.status} />}
      </div>

      {isError && <ErrorState message={t('pay.invoiceLoadFailed')} onRetry={onClose} />}
      {isLoading && <LoadingState text={t('pay.loadingInvoice')} />}

      {data && (
        <div className="vw-invoice">
          <div className="vw-detail-grid">
            <div className="vw-detail-item">
              <span className="vw-detail-label">{t('pay.issued')}</span>
              <span>{formatDateTime(data.issued_at, lang)}</span>
            </div>
            <div className="vw-detail-item">
              <span className="vw-detail-label">{t('pay.method')}</span>
              <span>{METHOD_KEYS[data.method] ? t(METHOD_KEYS[data.method]) : data.method}</span>
            </div>
            {data.station && (
              <div className="vw-detail-item">
                <span className="vw-detail-label">{t('pay.station')}</span>
                <span>{data.station.name}, {data.station.city}</span>
              </div>
            )}
            {data.session && (
              <div className="vw-detail-item">
                <span className="vw-detail-label">{t('pay.session')}</span>
                <span>
                  #{data.session.id} · {Number(data.session.energy_kwh).toFixed(2)} kWh ·{' '}
                  {formatDateTime(data.session.start_time, lang)}
                </span>
              </div>
            )}
          </div>

          <div className="vw-table-wrap" style={{ marginTop: '1rem' }}>
            <table className="vw-table">
              <thead>
                <tr>
                  <th scope="col">{t('pay.description')}</th>
                  <th scope="col" className="vw-col-right">{t('pay.amount')}</th>
                </tr>
              </thead>
              <tbody>
                {data.lines.map((line) => (
                  <tr key={tl(line.description)}>
                    <td>{tl(line.description)}</td>
                    <td className="vw-cell-strong vw-col-right">{formatMoney(line.amount)}</td>
                  </tr>
                ))}
                <tr>
                  <td className="vw-cell-strong">{t('pay.total')}</td>
                  <td className="vw-cell-strong vw-col-right">{formatMoney(data.total)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="vw-modal-actions">
        <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('common.close')}</button>
      </div>
    </Modal>
  );
}

function PaymentDetailModal({ payment, onClose }) {
  const { t, lang } = useUi();
  if (!payment) return null;

  const transactions = payment.transactions || [];
  const rows = [
    [t('pay.paymentId'), `#${payment.id}`],
    [t('pay.amount'), formatMoney(payment.amount)],
    [t('pay.platformFee'), formatMoney(payment.platform_fee)],
    [t('pay.method'), METHOD_KEYS[payment.method] ? t(METHOD_KEYS[payment.method]) : payment.method],
    [t('pay.transactionId'), payment.transaction_id || '-'],
    [t('pay.relatedBooking'), payment.booking ? `#${payment.booking}` : '-'],
    [t('pay.chargingSession'), payment.charging_session ? `#${payment.charging_session}` : '-'],
    [t('pay.created'), formatDateTime(payment.created_at, lang)],
    [t('pay.lastUpdated'), formatDateTime(payment.updated_at, lang)],
  ];

  return (
    <Modal open={Boolean(payment)} onClose={onClose} labelledBy="payment-detail-title" size="lg">
      <div className="vw-modal-header">
        <h3 id="payment-detail-title" className="vw-modal-title">{t('pay.paymentTitle')} #{payment.id}</h3>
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
            <span className="vw-detail-label">{t('pay.txHistory')}</span>
            <div className="vw-table-wrap" style={{ marginTop: '0.5rem' }}>
              <table className="vw-table">
                <thead>
                  <tr>
                    <th>{t('pay.type')}</th>
                    <th>{t('pay.amount')}</th>
                    <th>{t('pay.description')}</th>
                    <th>{t('pay.date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t.id}>
                      <td>{t.type}</td>
                      <td>{formatMoney(t.amount)}</td>
                      <td className="vw-cell-subtitle">{t.description || '-'}</td>
                      <td>{formatDateTime(t.created_at, lang)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('common.close')}</button>
        </div>
    </Modal>
  );
}

/* ---------------- Wallet ---------------- */

const TOPUP_PRESETS = ['10', '25', '50', '100'];

function WalletTab() {
  const {t, lang, tl} = useUi();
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
          label={t('pay.walletBalance')}
          value={wallet ? formatMoney(wallet.balance) : '—'}
          icon={<IconWallet size={18} />}
          subtitle={t('pay.walletSub')}
        />
        <StatCard label={t('pay.ledger')} value={String(transactions.length)} icon={<IconPayment size={18} />} subtitle={t('pay.ledgerSub')} countUp />
      </section>

      {isError ? (
        <ErrorState message={t('pay.walletLoadFailed')} onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : (
        <>
          <div className="vw-wallet-actions">
            <button type="button" className="vw-btn vw-btn-primary" onClick={() => setTopUpOpen(true)}>
              {t('pay.topUp')}
            </button>
          </div>

          {transactions.length === 0 ? (
            <EmptyState
              title={t('pay.noWalletActivity')}
              description={t('pay.noWalletHint')}
            />
          ) : (
            <div className="vw-table-wrap vw-customer-table">
              <table className="vw-table">
                <thead>
                  <tr>
                    <th>{t('pay.type')}</th>
                    <th>{t('pay.amount')}</th>
                    <th>{t('pay.balanceAfter')}</th>
                    <th>{t('pay.description')}</th>
                    <th>{t('pay.date')}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td>
                        <Badge variant={tx.type === 'topup' ? 'success' : tx.type === 'refund' ? 'info' : 'default'}>
                          {TX_TYPE_KEYS[tx.type] ? t(TX_TYPE_KEYS[tx.type]) : tx.type}
                        </Badge>
                      </td>
                      <td className="vw-cell-strong">{formatMoney(tx.amount)}</td>
                      <td>{formatMoney(tx.balance_after)}</td>
                      <td className="vw-cell-subtitle">{tl(tx.description) || '-'}</td>
                      <td>{formatDateTime(tx.created_at, lang)}</td>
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
          toast.success(`${t('pay.toppedUp')} ${formatMoney(walletData?.balance ?? 0)}.`);
          queryClient.invalidateQueries({ queryKey: ['wallet'] });
          queryClient.invalidateQueries({ queryKey: ['payments'] });
          setTopUpOpen(false);
        }}
      />
    </>
  );
}

function TopUpModal({ open, onClose, onSuccess }) {
  const { t } = useUi();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('credit_card');
  const [error, setError] = useState(null);

  const mutation = useMutation({
    mutationFn: () => topUpWallet(amount, method),
    onSuccess: ({ data }) => onSuccess(data.wallet),
    onError: (err) =>
      setError(err.response?.data?.detail || t('pay.topUpFailed')),
  });

  const submit = (e) => {
    e.preventDefault();
    setError(null);
    if (!(Number(amount) > 0)) {
      setError(t('pay.enterAmount'));
      return;
    }
    mutation.mutate();
  };

  return (
    <Modal open={open} onClose={onClose} labelledBy="topup-title">
      <h3 id="topup-title" className="vw-modal-title">{t('pay.topUp')}</h3>
      <form onSubmit={submit} noValidate className="vw-stack-sm">
        {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}

        <div className="vw-chip-row" role="group" aria-label={t('pay.quickAmounts')}>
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
          <label htmlFor="topup-amount" className="vw-label">{t('pay.amountUsd')}</label>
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
          <label htmlFor="topup-method" className="vw-label">{t('pay.payWith')}</label>
          <select
            id="topup-method"
            className="vw-input"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="credit_card">{t('pay.m.credit_card')}</option>
            <option value="debit_card">{t('pay.m.debit_card')}</option>
          </select>
        </div>

        <p className="vw-form-hint">
          {t('pay.demoHint')}
        </p>

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('common.cancel')}</button>
          <button type="submit" className="vw-btn vw-btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? t('pay.processing') : t('pay.addFunds')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
