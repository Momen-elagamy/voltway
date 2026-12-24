import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminMaintenance, adminMaintenanceAction } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconCheck } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const PRIORITY_FILTERS = [
  { value: '', label: 'All priorities' },
  { value: 'low', label: 'Low', color: 'var(--vw-muted)' },
  { value: 'medium', label: 'Medium', color: 'var(--vw-info)' },
  { value: 'high', label: 'High', color: 'var(--vw-warning)' },
  { value: 'critical', label: 'Critical', color: 'var(--vw-danger)' },
];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'open', label: 'Open', color: 'var(--vw-danger)' },
  { value: 'assigned', label: 'Assigned', color: 'var(--vw-info)' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--vw-success)' },
  { value: 'resolved', label: 'Resolved', color: 'var(--vw-muted)' },
  { value: 'cancelled', label: 'Cancelled', color: 'var(--vw-muted)' },
];

export default function AdminMaintenancePage() {
  const { t, tf, dir, lang } = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'maintenance', statusFilter, priorityFilter],
    queryFn: () => getAdminMaintenance({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(priorityFilter ? { priority: priorityFilter } : {}),
    }).then(r => r.data),
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => adminMaintenanceAction(id, 'resolve'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'maintenance'] }),
  });

  const tickets = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Maintenance')}
          <span className="vw-map-count">{data?.count ?? tickets.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={PRIORITY_FILTERS}
            placeholder={t('All priorities')}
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
      ) : isLoading ? <LoadingState /> : tickets.length === 0 ? (
        <EmptyState title={t('No tickets found')} description={t('No maintenance tickets match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('ID')}</th>
                <th>{t('Title')}</th>
                <th>{t('Station')}</th>
                <th>{t('Priority')}</th>
                <th>{t('Status')}</th>
                <th>{t('Reported By')}</th>
                <th>{t('Assigned To')}</th>
                <th>{t('Est. Cost')}</th>
                <th>{t('Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td data-label={t('ID')} className="vw-text-muted">#{ticket.id}</td>
                  <td data-label={t('Title')}>
                    <div className="vw-user-cell-text">
                      <strong>{ticket.title}</strong>
                    </div>
                  </td>
                  <td data-label={t('Station')} className="vw-text-muted">{ticket.station_name}</td>
                  <td data-label={t('Priority')}>
                    <span className={`vw-st-pill pr-${ticket.priority}`}>
                      <i />
                      {t('status.' + ticket.priority)}
                    </span>
                  </td>
                  <td data-label={t('Status')}>
                    <span className={`vw-st-pill mt-${ticket.status}`}>
                      <i />
                      {t(STATUS_FILTERS.find((f) => f.value === ticket.status)?.label || ticket.status)}
                    </span>
                  </td>
                  <td data-label={t('Reported By')} className="vw-text-muted">{ticket.reported_by_email || '—'}</td>
                  <td data-label={t('Assigned To')} className="vw-text-muted">{ticket.assigned_to_email || <em>{t('Unassigned')}</em>}</td>
                  <td data-label={t('Est. Cost')}>
                    {Number(ticket.estimated_cost) > 0
                      ? <span className="vw-price-value">${Number(ticket.estimated_cost).toFixed(2)}</span>
                      : <span className="vw-text-muted">—</span>}
                  </td>
                  <td data-label="">
                    {ticket.status !== 'resolved' && ticket.status !== 'cancelled' && (
                      <button
                        className="vw-btn-icon vw-text-success"
                        onClick={() => resolveMutation.mutate(ticket.id)}
                        title={t('Resolve')}
                        disabled={resolveMutation.isPending}
                      >
                        <IconCheck size={16} />
                      </button>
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
