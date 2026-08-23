import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '../../api/client';
import { StatusBadge, EmptyState, LoadingState, ConfirmDialog } from '../../components/ui';
import { IconCheck, IconX } from '../../components/icons';

export default function AdminOwnerApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [actionTarget, setActionTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'owner-applications', statusFilter],
    queryFn: () => client.get('/auth/admin/owner-applications/', {
      params: statusFilter ? { status: statusFilter } : {},
    }).then(r => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => client.post(`/auth/admin/owner-applications/${id}/action/`, { action: 'approve' }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin', 'owner-applications'] }); setActionTarget(null); },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }) => client.post(`/auth/admin/owner-applications/${id}/action/`, { action: 'reject', rejection_reason: reason }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin', 'owner-applications'] }); setActionTarget(null); setRejectReason(''); },
  });

  const applications = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Station Owner Applications</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : applications.length === 0 ? (
        <EmptyState title="No applications" description="No applications match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Business</th>
                <th>Type</th>
                <th>City</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id}>
                  <td>
                    <div className="vw-text-primary">{app.user_email || app.user?.email || '—'}</div>
                  </td>
                  <td className="vw-text-primary">{app.business_name}</td>
                  <td className="vw-text-muted">{app.business_type}</td>
                  <td className="vw-text-muted">{app.business_city}</td>
                  <td><StatusBadge status={app.status} /></td>
                  <td>
                    {app.status === 'pending' && (
                      <div className="vw-flex vw-gap-sm">
                        <button
                          className="vw-btn-icon vw-text-success"
                          onClick={() => approveMutation.mutate(app.id)}
                          title="Approve"
                        >
                          <IconCheck size={16} />
                        </button>
                        <button
                          className="vw-btn-icon vw-text-danger"
                          onClick={() => setActionTarget(app)}
                          title="Reject"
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

      <ConfirmDialog
        open={!!actionTarget && !rejectReason}
        title="Reject Application"
        message={`Reject the application from ${actionTarget?.business_name || ''}?`}
        confirmLabel="Reject"
        onConfirm={() => { setRejectReason('reason'); }}
        onCancel={() => { setActionTarget(null); setRejectReason(''); }}
        variant="danger"
      />

      {actionTarget && rejectReason !== '' && (
        <div className="vw-modal-overlay" onClick={() => { setActionTarget(null); setRejectReason(''); }}>
          <div className="vw-modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="vw-modal-title">Reject Application</h3>
            <div className="vw-form-group">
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
              <button className="vw-btn vw-btn-ghost" onClick={() => { setActionTarget(null); setRejectReason(''); }}>
                Cancel
              </button>
              <button
                className="vw-btn vw-btn-danger"
                onClick={() => rejectMutation.mutate({ id: actionTarget.id, reason: rejectReason })}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
              >
                {rejectMutation.isPending ? 'Rejecting...' : 'Reject Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
