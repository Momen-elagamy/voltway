import { useQuery } from '@tanstack/react-query';
import { getAdminAuditLogs } from '../../api/admin';
import { EmptyState, LoadingState } from '../../components/ui';

export default function AdminAuditLogsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'audit-logs'],
    queryFn: () => getAdminAuditLogs().then(r => r.data),
  });

  const logs = Array.isArray(data) ? data : [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Audit Logs</h1>
      </div>

      {isLoading ? <LoadingState /> : logs.length === 0 ? (
        <EmptyState title="No audit logs" description="No audit logs recorded yet." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Details</th>
                <th>IP Address</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className="vw-text-primary">{log.actor_email}</td>
                  <td>{log.action}</td>
                  <td className="vw-text-muted">{log.target_type}#{log.target_id}</td>
                  <td className="vw-text-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {log.details ? JSON.stringify(log.details) : '—'}
                  </td>
                  <td className="vw-text-muted">{log.ip_address || '—'}</td>
                  <td>{new Date(log.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
