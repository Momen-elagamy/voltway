import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAdminDisputes,
  adminDisputeAssign,
  adminDisputeResolve,
  adminDisputeReject,
  getAdminUsers,
} from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const TYPE_OPTIONS = [
  ['payment', 'Payment'],
  ['charging', 'Charging'],
  ['station', 'Station'],
  ['booking', 'Booking'],
  ['other', 'Other'],
];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open', color: 'var(--vw-danger)' },
  { value: 'under_review', label: 'Under Review', color: 'var(--vw-info)' },
  { value: 'resolved', label: 'Resolved', color: 'var(--vw-success)' },
  { value: 'rejected', label: 'Rejected', color: 'var(--vw-muted)' },
  { value: 'closed', label: 'Closed', color: 'var(--vw-muted)' },
];

const TYPE_LABELS = Object.fromEntries(TYPE_OPTIONS);

function formatDate(iso, lang) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function DisputeDetailModal({ dispute, onClose }) {
  const { t, tf, lang } = useUi();
  const queryClient = useQueryClient();
  const [assignee, setAssignee] = useState('');
  const [resolution, setResolution] = useState(dispute.resolution || '');
  const [refundAmount, setRefundAmount] = useState(
    dispute.refund_amount ? String(dispute.refund_amount) : '0'
  );
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState(null);

  const { data: usersData } = useQuery({
    queryKey: ['admin', 'users', 'for-assign'],
    queryFn: () => getAdminUsers({ page_size: 100 }).then((r) => r.data),
    enabled: Boolean(dispute),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'disputes'] });
    onClose();
  };

  const assignMutation = useMutation({
    mutationFn: () => adminDisputeAssign(dispute.id, Number(assignee)),
    onSuccess: invalidate,
    onError: (err) => setActionError(err?.response?.data?.detail || 'Failed to assign.'),
  });

  const resolveMutation = useMutation({
    mutationFn: () => adminDisputeResolve(dispute.id, {
      resolution,
      refund_amount: Number(refundAmount) || 0,
    }),
    onSuccess: invalidate,
    onError: (err) => setActionError(err?.response?.data?.detail || 'Failed to resolve.'),
  });

  const rejectMutation = useMutation({
    mutationFn: () => adminDisputeReject(dispute.id, rejectReason),
    onSuccess: invalidate,
    onError: (err) => setActionError(err?.response?.data?.detail || 'Failed to reject.'),
  });

  if (!dispute) return null;

  const busy = assignMutation.isPending || resolveMutation.isPending || rejectMutation.isPending;
  const actionable = !['resolved', 'rejected', 'closed'].includes(dispute.status);

  return (
    <Modal open={Boolean(dispute)} onClose={onClose} labelledBy="dispute-detail-title" size="lg">
        <div className="vw-modal-header">
          <div>
            <h3 id="dispute-detail-title" className="vw-modal-title">{dispute.subject}</h3>
            <p className="vw-cell-subtitle">
              #{dispute.id} &middot; {tf('Filed by {email}', { email: dispute.user_email })} &middot; {formatDate(dispute.created_at, lang)}
            </p>
          </div>
          <span className={`vw-st-pill dp-${dispute.status}`}>
            <i />
            {t(STATUS_FILTERS.find((f) => f.value === dispute.status)?.label || dispute.status)}
          </span>
        </div>

        <div className="vw-detail-grid">
          <div className="vw-detail-item">
            <span className="vw-detail-label">{t('Type')}</span>
            <span>{TYPE_LABELS[dispute.dispute_type] || dispute.dispute_type}</span>
          </div>
          <div className="vw-detail-item">
            <span className="vw-detail-label">{t('Assigned To')}</span>
            <span>{dispute.assigned_to_email || 'Unassigned'}</span>
          </div>
          <div className="vw-detail-item">
            <span className="vw-detail-label">{t('Related Booking')}</span>
            <span>{dispute.booking ? `#${dispute.booking}` : '-'}</span>
          </div>
          <div className="vw-detail-item">
            <span className="vw-detail-label">{t('Charging Session')}</span>
            <span>{dispute.charging_session ? `#${dispute.charging_session}` : '-'}</span>
          </div>
          <div className="vw-detail-item">
            <span className="vw-detail-label">{t('Payment')}</span>
            <span>{dispute.payment ? `#${dispute.payment}` : '-'}</span>
          </div>
          <div className="vw-detail-item">
            <span className="vw-detail-label">{t('Last Updated')}</span>
            <span>{formatDate(dispute.updated_at, lang)}</span>
          </div>
        </div>

        <div className="vw-form-group">
          <span className="vw-detail-label">{t('Description')}</span>
          <p className="vw-dispute-description">{dispute.description}</p>
        </div>

        {actionable && (
          <>
            <div className="vw-form-group">
              <label className="vw-label">{t('Assign to staff member')}</label>
              <div className="vw-inline-actions">
                <select
                  className="vw-select"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                >
                  <option value="">{t('Select user...')}</option>
                  {(usersData?.results || []).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.email} ({u.role})
                    </option>
                  ))}
                </select>
                <button
                  className="vw-btn vw-btn-ghost"
                  disabled={!assignee || busy}
                  onClick={() => assignMutation.mutate()}
                >
                  Assign
                </button>
              </div>
            </div>

            <div className="vw-form-group">
              <label className="vw-label">{t('Resolution notes')}</label>
              <textarea
                className="vw-textarea"
                rows={2}
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder={t('Describe how the dispute was resolved...')}
              />
            </div>

            <div className="vw-form-group">
              <label className="vw-label">{t('Refund amount ($)')}</label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="vw-input"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
              />
            </div>

            <div className="vw-form-group">
              <label className="vw-label">{t('Rejection reason (only used when rejecting)')}</label>
              <input
                className="vw-input"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('Why is this dispute being rejected?')}
              />
            </div>
          </>
        )}

        {!actionable && dispute.resolution && (
          <div className="vw-form-group">
            <span className="vw-detail-label">{t('Resolution')}</span>
            <p className="vw-dispute-description">{dispute.resolution}</p>
          </div>
        )}

        {actionError && <div className="vw-alert vw-alert-danger" role="alert">{actionError}</div>}

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('Close')}</button>
          {actionable && (
            <>
              <button
                type="button"
                className="vw-btn vw-btn-danger"
                disabled={busy || !rejectReason.trim()}
                onClick={() => rejectMutation.mutate()}
              >
                {t('Reject')}
              </button>
              <button
                type="button"
                className="vw-btn vw-btn-primary"
                disabled={busy || !resolution.trim()}
                onClick={() => resolveMutation.mutate()}
              >
                {t('Resolve')}
              </button>
            </>
          )}
        </div>
    </Modal>
  );
}

export default function AdminDisputesPage() {
  const { t, tf, dir, lang } = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'disputes', statusFilter, typeFilter],
    queryFn: () => getAdminDisputes({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(typeFilter ? { dispute_type: typeFilter } : {}),
    }).then((r) => r.data),
  });

  const disputes = data?.results || [];
  const selected = disputes.find((d) => d.id === selectedId) || null;

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Disputes')}
          <span className="vw-map-count">{data?.count ?? disputes.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={typeFilter}
            onChange={setTypeFilter}
            options={[{ value: '', label: t('All types') }, ...TYPE_OPTIONS.map(([value, label]) => ({ value, label }))]}
            placeholder={t('All types')}
            searchable={false}
          />
          <SelectMenu
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_FILTERS}
            placeholder={t('All statuses')}
            searchable={false}
          />
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : disputes.length === 0 ? (
        <EmptyState title={t('No disputes found')} description={t('No disputes match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('ID')}</th>
                <th>{t('Subject')}</th>
                <th>{t('Customer')}</th>
                <th>{t('Type')}</th>
                <th>{t('Status')}</th>
                <th>{t('Assigned To')}</th>
                <th>{t('Created')}</th>
              </tr>
            </thead>
            <tbody>
              {disputes.map((d) => (
                <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedId(d.id)}>
                  <td data-label={t('ID')} className="vw-text-muted">#{d.id}</td>
                  <td data-label={t('Subject')}>
                    <div className="vw-user-cell-text">
                      <strong>{d.subject}</strong>
                      {d.description && (
                        <small>{d.description.length > 60 ? `${d.description.slice(0, 60)}…` : d.description}</small>
                      )}
                    </div>
                  </td>
                  <td data-label={t('Customer')}>
                    <span className="vw-owner-cell" title={d.user_email}>{d.user_email}</span>
                  </td>
                  <td data-label={t('Type')}>
                    <span className={`vw-type-chip dt-${d.dispute_type}`}>
                      {TYPE_LABELS[d.dispute_type] || d.dispute_type}
                    </span>
                  </td>
                  <td data-label={t('Status')}>
                    <span className={`vw-st-pill dp-${d.status}`}>
                      <i />
                      {t(STATUS_FILTERS.find((f) => f.value === d.status)?.label || d.status)}
                    </span>
                  </td>
                  <td data-label={t('Assigned To')} className="vw-text-muted">
                    {d.assigned_to_email || <em>{t('Unassigned')}</em>}
                  </td>
                  <td data-label={t('Created')}>{formatDate(d.created_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <DisputeDetailModal dispute={selected} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}
