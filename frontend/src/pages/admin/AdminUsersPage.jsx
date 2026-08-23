import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import client from '../../api/client';
import { StatusBadge, EmptyState, LoadingState } from '../../components/ui';

export default function AdminUsersPage() {
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', roleFilter, search],
    queryFn: () => client.get('/auth/admin/users/', {
      params: {
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(search ? { search } : {}),
      },
    }).then(r => r.data),
  });

  const users = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Users</h1>
        <div className="vw-page-filters">
          <input
            className="vw-input"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 240 }}
          />
          <select className="vw-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            <option value="customer">Customers</option>
            <option value="station_owner">Station Owners</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : users.length === 0 ? (
        <EmptyState title="No users found" description="No users match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="vw-text-primary">{u.email}</div>
                    <div className="vw-text-muted vw-text-sm">
                      {[u.first_name, u.last_name].filter(Boolean).join(' ') || '—'}
                    </div>
                  </td>
                  <td><StatusBadge status={u.role} /></td>
                  <td className="vw-text-muted">
                    {new Date(u.date_joined).toLocaleDateString()}
                  </td>
                  <td>
                    <StatusBadge status={u.is_active ? 'active' : 'inactive'} />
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
