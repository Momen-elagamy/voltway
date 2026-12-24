import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import { getAdminPayouts, adminPayoutAction } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconCheck, IconX } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'requested', label: 'Requested', color: 'var(--vw-warning)' },
  { value: 'processing', label: 'Processing', color: 'var(--vw-info)' },
  { value: 'completed', label: 'Completed', color: 'var(--vw-success)' },
  { value: 'failed', label: 'Failed', color: 'var(--vw-danger)' },
  { value: 'cancelled', label: 'Cancelled', color: 'var(--vw-muted)' },
];

export default function AdminPayoutsPage() {
  const { t, tf, dir, lang } = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [actionError, setActionError] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'payouts', statusFilter],
    queryFn: () => getAdminPayouts({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const { data: ownersData } = useQuery({
    queryKey: ['admin', 'payouts', 'owners-lookup'],
    queryFn: () => client.get('/auth/admin/users/', {
      params: { role: 'station_owner', page_size: 200 },
    }).then(r => r.data),
    staleTime: 5 * 60 * 1000,
  });

  const ownerEmails = useMemo(() => {
    const map = {};
    (ownersData?.results || []).forEach((u) => { map[u.id] = u.email; });
    return map;
  }, [ownersData]);

  const approveMutation = useMutation({
    mutationFn: (id) => adminPayoutAction(id, 'approve'),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] });
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Could not approve this payout.'),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => adminPayoutAction(id, 'reject', { reason: 'Rejected by admin' }),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] });
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Could not reject this payout.'),
  });

  const payouts = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Payouts')}
          <span className="vw-map-count">{data?.count ?? payouts.length}</span>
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
      ) : isLoading ? <LoadingState /> : payouts.length === 0 ? (
        <EmptyState title={t('No payouts found')} description={t('No payouts match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('ID')}</th>
                <th>{t('Owner')}</th>
                <th>{t('Amount')}</th>
                <th>{t('Method')}</th>
                <th>{t('Reference')}</th>
                <th>{t('Status')}</th>
                <th>{t('Requested')}</th>
                <th>{t('Processed')}</th>
                <th>{t('Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id}>
                  <td data-label={t('ID')} className="vw-text-muted">#{p.id}</td>
                  <td data-label={t('Owner')}>
                    <span className="vw-owner-cell" title={ownerEmails[p.owner] || tf('Owner #{n}', { n: p.owner })}>
                      {ownerEmails[p.owner] || tf('Owner #{n}', { n: p.owner })}
                    </span>
                  </td>
                  <td data-label={t('Amount')}>
                    <span className="vw-price-value">${Number(p.amount).toFixed(2)}</span>
                  </td>
                  <td data-label={t('Method')}>
                    <span className="vw-city-chip">{String(p.payment_method || '').replace('_', ' ')}</span>
                  </td>
                  <td data-label={t('Reference')} className="vw-text-muted">{p.transaction_ref || '—'}</td>
                  <td data-label={t('Status')}>
                    <span className={`vw-st-pill po-${p.status}`}>
                      <i />
                      {t(STATUS_FILTERS.find((f) => f.value === p.status)?.label || p.status)}
                    </span>
                  </td>
                  <td data-label={t('Requested')}>{new Date(p.created_at).toLocaleDateString()}</td>
                  <td data-label={t('Processed')}>
                    {p.processed_at
                      ? new Date(p.processed_at).toLocaleDateString()
                      : <span className="vw-text-muted">—</span>}
                  </td>
                  <td data-label="">
                    {p.status === 'requested' && (
                      <div className="vw-flex vw-gap-sm">
                        <button
                          className="vw-btn-icon vw-text-success"
                          onClick={() => approveMutation.mutate(p.id)}
                          title={t('Approve')}
                          disabled={approveMutation.isPending}
                        >
                          <IconCheck size={16} />
                        </button>
                        <button
                          className="vw-btn-icon vw-text-danger"
                          onClick={() => rejectMutation.mutate(p.id)}
                          title={t('Reject')}
                          disabled={rejectMutation.isPending}
                        >
                          <IconX size={16} />
                        </button>
                      </div>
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
