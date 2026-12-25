import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminAuditLogs } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

export default function AdminAuditLogsPage() {
  const {t, dir, tl} = useUi();
  const [actionFilter, setActionFilter] = useState('');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => getAdminAuditLogs().then(r => r.data),
  });

  const logs = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const actionOptions = useMemo(() => {
    const actions = [...new Set(logs.map((l) => l.action))];
    return [{ value: '', label: t('All actions') }, ...actions.map((a) => ({ value: a, label: a.replace(/[._]/g, ' ') }))];
  }, [logs]);

  const filtered = actionFilter
    ? logs.filter((l) => l.action === actionFilter)
    : logs;

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Audit Logs
          <span className="vw-map-count">{filtered.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={actionFilter}
            onChange={setActionFilter}
            options={actionOptions}
            placeholder={t('All actions')}
            searchable={false}
          />
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : filtered.length === 0 ? (
        <EmptyState title={t('No audit logs')} description={t('No audit logs recorded yet.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Actor')}</th>
                <th>{t('Action')}</th>
                <th>{t('Target')}</th>
                <th>{t('Details')}</th>
                <th>{t('IP Address')}</th>
                <th>{t('Date')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((log) => (
                <tr key={log.id}>
                  <td data-label={t('Actor')} className="vw-text-primary">{log.actor_email}</td>
                  <td data-label={t('Action')}>
                    <span className="vw-conn-chip t-type2">{tl(log.action).replace(/[._]/g, ' ')}</span>
                  </td>
                  <td data-label={t('Target')} className="vw-text-muted">{log.target_type}#{log.target_id}</td>
                  <td data-label={t('Details')} className="vw-text-muted vw-truncate-cell">
                    {log.details && tl(log.details.note) ? tl(log.details.note) : (log.details ? JSON.stringify(log.details) : '—')}
                  </td>
                  <td data-label={t('IP Address')} className="vw-text-muted">{log.ip_address || '?'}</td>
                  <td data-label={t('Date')}>{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
