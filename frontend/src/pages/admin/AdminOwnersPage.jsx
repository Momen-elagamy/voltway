import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import client from '../../api/client';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';

export default function AdminOwnersPage() {
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'owners'],
    queryFn: () => client.get('/auth/admin/users/', {
      params: { role: 'station_owner', ...(search ? { search } : {}) },
    }).then(r => r.data),
  });

  const owners = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Station Owners</h1>
        <div className="vw-page-filters">
          <input
            className="vw-input"
            placeholder="Search owners..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 240 }}
          />
        </div>
      </div>

      {isLoading ? <LoadingState /> : owners.length === 0 ? (
        <EmptyState title="No station owners" description="No station owners found." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Owner</th>
                <th>Name</th>
                <th>Stations</th>
                <th>Application</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {owners.map((u) => (
                <tr key={u.id}>
                  <td className="vw-text-primary">{u.email}</td>
                  <td className="vw-text-muted">
                    {[u.first_name, u.last_name].filter(Boolean).join(' ') || '—'}
                  </td>
                  <td>{u.station_count ?? 0}</td>
                  <td><StatusBadge status={u.onboarding_status || 'pending'} /></td>
                  <td className="vw-text-muted">
                    {new Date(u.date_joined).toLocaleDateString()}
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
