import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'approved', label: 'Approved', color: 'var(--vw-success)' },
  { value: 'rejected', label: 'Rejected', color: 'var(--vw-danger)' },
];

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AdminOwnerApplicationsPage() {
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
    <div className="vw-page-container">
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
              placeholder="All statuses"
              searchable={false}
            />
          </div>
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message="Couldn't load data." onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : applications.length === 0 ? (
        <EmptyState title="No applications" description="No applications match your filters." />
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
                  <em>{formatDate(app.created_at)}</em>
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
                    Approve
                  </button>
                  <button
                    className="vw-btn vw-btn-ghost is-danger vw-btn-sm"
                    onClick={() => setRejectTarget(app)}
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {rejectTarget && (
        <Modal open={Boolean(rejectTarget)} onClose={() => { setRejectTarget(null); setRejectReason(''); }} title="Reject Application">
            <p className="vw-cell-subtitle" style={{ marginTop: 4 }}>
              {rejectTarget.business_name} — {rejectTarget.user_email || ''}
            </p>
            <div className="vw-form-group" style={{ marginTop: '1rem' }}>
              <label className="vw-label">Rejection Reason</label>
              <textarea
                className="vw-textarea"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Provide a reason for rejection..."
              />
            </div>
            <div className="vw-modal-actions">
              <button type="button" className="vw-btn vw-btn-ghost" onClick={() => { setRejectTarget(null); setRejectReason(''); }}>
                Cancel
              </button>
              <button
                type="button"
                className="vw-btn vw-btn-danger"
                onClick={() => rejectMutation.mutate({ id: rejectTarget.id, reason: rejectReason })}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
              >
                {rejectMutation.isPending ? 'Rejecting...' : 'Reject Application'}
              </button>
            </div>
        </Modal>
      )}
    </div>
  );
}
