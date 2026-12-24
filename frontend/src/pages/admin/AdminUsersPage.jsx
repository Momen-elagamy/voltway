import { useState } from 'react';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { getAdminUsers, updateAdminUser } from '../../api/admin';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui';
import SelectMenu from '../../components/SelectMenu';
import { IconEdit } from '../../components/icons';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { useUi } from '../../lib/ui/UiContext';

const ROLE_FILTER_OPTIONS = [
  { value: '', label: 'All roles' },
  { value: 'customer', label: 'Customers', color: 'var(--vw-info)' },
  { value: 'station_owner', label: 'Owners', color: 'var(--vw-warning)' },
  { value: 'admin', label: 'Admins', color: '#8b5cf6' },
];

const ROLE_LABELS = {
  customer: 'Customer',
  station_owner: 'Owner',
  admin: 'Admin',
};

const AVATAR_COLORS = ['var(--vw-primary)', '#2563eb', 'var(--vw-warning)', '#7c3aed', '#be185d', '#0e7490'];

function avatarColor(email) {
  let hash = 0;
  for (let i = 0; i < (email || '').length; i += 1) hash = (hash * 31 + email.charCodeAt(i)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function userInitials(u) {
  const first = u.first_name?.[0];
  const last = u.last_name?.[0];
  if (first || last) return `${first || ''}${last || ''}`.toUpperCase();
  return u.email.slice(0, 2).toUpperCase();
}

const ROLE_DEFS = [
  { value: 'customer', label: 'Customer', desc: 'Books sessions and charges' },
  { value: 'station_owner', label: 'Station Owner', desc: 'Runs charging stations' },
  { value: 'admin', label: 'Admin', desc: 'Full platform access' },
];

function UserEditDrawer({ user, onClose }) {
  const { t, tf } = useUi();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    first_name: user.first_name || '',
    last_name: user.last_name || '',
    phone_number: user.phone_number || '',
    role: user.role,
    is_active: user.is_active,
  });

  const updateMutation = useMutation({
    mutationFn: (data) => updateAdminUser(user.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      onClose();
    },
  });

  if (!user) return null;

  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email;

  return (
    <Modal open={Boolean(user)} onClose={onClose} labelledBy="user-edit-title">
      <div className="vw-modal-header vw-user-edit-head">
        <span className="vw-user-avatar" style={{ background: avatarColor(user.email) }}>
          {userInitials(user)}
        </span>
        <div className="vw-user-cell-text">
          <h3 id="user-edit-title" className="vw-modal-title">{displayName}</h3>
          <small>{user.email}</small>
        </div>
      </div>

        <div className="vw-user-edit-body">
          <div className="vw-form-row">
            <div className="vw-form-group">
              <label className="vw-label">{t('First name')}</label>
              <input
                className="vw-input"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="vw-form-group">
              <label className="vw-label">{t('Last name')}</label>
              <input
                className="vw-input"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="vw-form-group">
            <label className="vw-label">{t('Phone number')}</label>
            <input
              className="vw-input"
              value={form.phone_number}
              onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
            />
          </div>

          <div className="vw-form-group">
            <span className="vw-label">{t('Role')}</span>
            <div className="vw-user-role-grid" role="radiogroup" aria-label={t('Role')}>
              {ROLE_DEFS.map((roleDef) => (
                <button
                  key={roleDef.value}
                  type="button"
                  role="radio"
                  aria-checked={form.role === roleDef.value}
                  className={`vw-user-role${form.role === roleDef.value ? ' is-active' : ''}`}
                  onClick={() => setForm({ ...form, role: roleDef.value })}
                >
                  <strong>{t(roleDef.label)}</strong>
                  <small>{t(roleDef.desc)}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="vw-user-active-row">
            <div>
              <strong>{t('Account active')}</strong>
              <small>{t('Inactive users cannot sign in')}</small>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.is_active}
              className={`vw-toggle${form.is_active ? ' is-on' : ''}`}
              onClick={() => setForm({ ...form, is_active: !form.is_active })}
            >
              <i />
            </button>
          </div>

          {updateMutation.isError && (
            <div className="vw-alert vw-alert-danger" role="alert">
              {updateMutation.error?.response?.data?.detail || 'Failed to save changes.'}
            </div>
          )}
        </div>

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('Cancel')}</button>
          <button
            type="button"
            className="vw-btn vw-btn-primary"
            disabled={updateMutation.isPending}
            onClick={() => updateMutation.mutate(form)}
          >
            {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
    </Modal>
  );
}

export default function AdminUsersPage() {
  const { t, tf, dir, lang } = useUi();
  const [roleFilter, setRoleFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput, 350);
  const [editId, setEditId] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'users', roleFilter, search],
    queryFn: () => getAdminUsers({
      ...(roleFilter ? { role: roleFilter } : {}),
      ...(search ? { search } : {}),
    }).then(r => r.data),
    placeholderData: keepPreviousData,
  });

  const users = data?.results || [];
  const editing = users.find((u) => u.id === editId) || null;

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Users')}
          <span className="vw-map-count">{data?.count ?? 0}</span>
        </h1>
        <div className="vw-page-filters">
          <input
            className="vw-input"
            placeholder={t('Search users...')}
            aria-label={t('Search users')}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{ maxWidth: 240 }}
          />
          <SelectMenu
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_FILTER_OPTIONS}
            placeholder={t('All roles')}
            searchable={false}
          />
        </div>
      </div>

      {isError ? (
        <ErrorState message={t('Couldn\'t load users.')} onRetry={() => refetch()} />
      ) : isLoading ? <LoadingState /> : users.length === 0 ? (
        <EmptyState title={t('No users found')} description={t('No users match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('User')}</th>
                <th>{t('Role')}</th>
                <th>{t('Joined')}</th>
                <th>{t('Status')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td data-label={t('User')}>
                    <div className="vw-user-cell">
                      <span className="vw-user-avatar" style={{ background: avatarColor(u.email) }}>
                        {userInitials(u)}
                      </span>
                      <div className="vw-user-cell-text">
                        <strong>{u.email}</strong>
                        <small>{[u.first_name, u.last_name].filter(Boolean).join(' ') || '—'}</small>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('Role')}>
                    <span className={`vw-role-chip is-${u.role}`}>{t(ROLE_LABELS[u.role] || u.role)}</span>
                  </td>
                  <td data-label={t('Joined')} className="vw-text-muted">
                    {new Date(u.date_joined).toLocaleDateString()}
                  </td>
                  <td data-label={t('Status')}>
                    <span className={`vw-status-pill ${u.is_active ? 'is-on' : 'is-off'}`}>
                      <i />
                      {u.is_active ? t('Active') : t('Inactive')}
                    </span>
                  </td>
                  <td data-label="">
                    <button
                      className="vw-btn-icon vw-users-edit"
                      onClick={() => setEditId(u.id)}
                      aria-label={`Edit ${u.email}`}
                      title={t('Edit user')}
                    >
                      <IconEdit size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <UserEditDrawer user={editing} onClose={() => setEditId(null)} />
      )}
    </div>
  );
}
