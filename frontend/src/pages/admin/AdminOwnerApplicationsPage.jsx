import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'approved', label: 'Approved', color: 'var(--vw-success)' },
  { value: 'rejected', label: 'Rejected', color: 'var(--vw-danger)' },
];

function formatDate(iso, lang) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AdminOwnerApplicationsPage() {
  const { t, tf, dir, lang } = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'owner-applications', statusFilter],
    queryFn: () => client.get('/auth/admin/owner-applications/', {
      params: statusFilter ? { status: statusFilter } : {},
    }).then(r => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => client.post(`/auth/admin/owner-applications/${id}/action/`, { action: 'approve' }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin', 'owner-applications'] }); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => client.post(`/auth/admin/owner-applications/${id}/action/`, { action: 'reject', rejection_reason: reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'owner-applications'] });
      setRejectTarget(null);
      setRejectReason('');
    },
  });

  const applications = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Station Owner Applications
          <span className="vw-map-count">{applications.length}</span>
        </h1>
        <div className="vw-page-filters">
          <div className="vw-form-group vw-owners-field">
            <SelectMenu
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTERS}
              placeholder={t('All statuses')}
              searchable={false}
            />
          </div>
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : applications.length === 0 ? (
        <EmptyState title={t('No applications')} description={t('No applications match your filters.')} />
      ) : (
        <div className="vw-app-list">
          {applications.map((app) => (
            <article key={app.id} className="vw-app-card">
              <span className="vw-app-avatar">{(app.business_name || '?').charAt(0).toUpperCase()}</span>

              <div className="vw-app-main">
                <strong>{app.business_name}</strong>
                <small>{app.user_email || app.user?.email || '—'}</small>
                <div className="vw-app-meta">
                  {app.business_type && <span>{String(app.business_type).replace('_', ' ')}</span>}
                  {app.business_city && <span>{app.business_city}</span>}
                  <em>{formatDate(app.created_at, lang)}</em>
                </div>
              </div>

              <span className={`vw-app-chip is-${app.status}`}>{app.status}</span>

              {app.status === 'pending' && (
                <div className="vw-app-actions">
                  <button
                    className="vw-btn vw-btn-primary vw-btn-sm"
                    onClick={() => approveMutation.mutate(app.id)}
                    disabled={approveMutation.isPending}
                  >
                    {t('Approve')}
                  </button>
                  <button
                    className="vw-btn vw-btn-ghost is-danger vw-btn-sm"
                    onClick={() => setRejectTarget(app)}
                  >
                    {t('Reject')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {rejectTarget && (
        <Modal open={Boolean(rejectTarget)} onClose={() => { setRejectTarget(null); setRejectReason(''); }} title={t('Reject Application')}>
            <p className="vw-cell-subtitle" style={{ marginTop: 4 }}>
              {rejectTarget.business_name} — {rejectTarget.user_email || ''}
            </p>
            <div className="vw-form-group" style={{ marginTop: '1rem' }}>
              <label className="vw-label">{t('Rejection Reason')}</label>
              <textarea
                className="vw-textarea"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('Provide a reason for rejection...')}
              />
            </div>
            <div className="vw-modal-actions">
              <button type="button" className="vw-btn vw-btn-ghost" onClick={() => { setRejectTarget(null); setRejectReason(''); }}>
                {t('Cancel')}
              </button>
              <button
                type="button"
                className="vw-btn vw-btn-danger"
                onClick={() => rejectMutation.mutate({ id: rejectTarget.id, reason: rejectReason })}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
              >
                {rejectMutation.isPending ? 'Rejecting...' : t('Reject Application')}
              </button>
            </div>
        </Modal>
      )}
    </div>
  );
}
