import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import client from '../../api/client';
import SelectMenu from '../../components/SelectMenu';
import { IconStaff, IconShield, IconStation, IconCharger } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState, StatCard } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const AVATAR_COLORS = ['var(--vw-primary)', '#2563eb', 'var(--vw-warning)', '#7c3aed', '#be185d', '#0e7490'];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'approved', label: 'Approved', color: 'var(--vw-success)' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'rejected', label: 'Rejected', color: 'var(--vw-danger)' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'stations', label: 'Most stations' },
];

function avatarColor(email) {
  let hash = 0;
  for (let i = 0; i < (email || '').length; i += 1) hash = (hash * 31 + email.charCodeAt(i)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

function ownerInitials(u) {
  const first = u.first_name?.[0];
  const last = u.last_name?.[0];
  if (first || last) return `${first || ''}${last || ''}`.toUpperCase();
  return u.email.slice(0, 2).toUpperCase();
}

export default function AdminOwnersPage() {
  const {t, dir, tl} = useUi();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'owners'],
    queryFn: () => client.get('/auth/admin/users/', {
      params: { role: 'station_owner', page_size: 200 },
    }).then(r => r.data),
  });

  const owners = useMemo(() => {
    const all = data?.results || [];
    const needle = search.trim().toLowerCase();
    let list = all.filter((u) => (
      !needle
      || u.email.toLowerCase().includes(needle)
      || `${u.first_name} ${u.last_name}`.toLowerCase().includes(needle)
    ));
    if (statusFilter) {
      list = list.filter((u) => (u.onboarding_status || 'pending') === statusFilter);
    }
    if (sortBy === 'stations') {
      list = [...list].sort((a, b) => (b.station_count || 0) - (a.station_count || 0));
    } else if (sortBy === 'oldest') {
      list = [...list].sort((a, b) => new Date(a.date_joined) - new Date(b.date_joined));
    } else {
      list = [...list].sort((a, b) => new Date(b.date_joined) - new Date(a.date_joined));
    }
    return list;
  }, [data, search, statusFilter, sortBy]);

  const stats = useMemo(() => {
    const all = data?.results || [];
    return {
      total: all.length,
      approved: all.filter((u) => u.onboarding_status === 'approved').length,
      pending: all.filter((u) => !u.onboarding_status || u.onboarding_status === 'pending').length,
      stations: all.reduce((sum, u) => sum + (u.station_count || 0), 0),
    };
  }, [data]);

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          Station Owners
          <span className="vw-map-count">{stats.total}</span>
        </h1>
        <div className="vw-page-filters">
          <input
            className="vw-input"
            placeholder={t('Search owners...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 240 }}
          />
        </div>
      </div>

      <div className="vw-stats-grid">
        <StatCard label={t('Total Owners')} value={stats.total} icon={<IconStaff size={20} />} subtitle={t('All station owners')} />
        <StatCard label={t('Approved')} value={stats.approved} icon={<IconShield size={20} />} subtitle={t('Active partners')} />
        <StatCard label={t('Pending Review')} value={stats.pending} icon={<IconShield size={20} />} subtitle={t('Awaiting decision')} />
        <StatCard label={t('Stations Managed')} value={stats.stations} icon={<IconStation size={20} />} subtitle={t('Across the network')} />
      </div>

      <div className="vw-card vw-owners-toolbar">
        <div className="vw-card-body vw-owners-toolbar-body">
          <div className="vw-form-group vw-owners-field">
            <span className="vw-label">{t('Application status')}</span>
            <SelectMenu value={statusFilter} onChange={setStatusFilter} options={STATUS_FILTERS} placeholder={t('All statuses')} searchable={false} />
          </div>

          <span className="vw-owners-divider" aria-hidden="true" />

          <div className="vw-form-group vw-owners-field">
            <span className="vw-label">{t('Sort by')}</span>
            <SelectMenu value={sortBy} onChange={setSortBy} options={SORT_OPTIONS} placeholder={t('Newest first')} searchable={false} />
          </div>

          {(search || statusFilter || sortBy !== 'newest') && (
            <button
              type="button"
              className="vw-btn vw-btn-ghost vw-btn-sm vw-owners-reset"
              onClick={() => { setSearch(''); setStatusFilter(''); setSortBy('newest'); }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : owners.length === 0 ? (
        <EmptyState title={t('No station owners found')} description={t('Try adjusting your filters.')} icon={<IconCharger size={30} />} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Owner')}</th>
                <th>{t('Phone')}</th>
                <th>{t('Stations')}</th>
                <th>{t('Application')}</th>
                <th>{t('Account')}</th>
                <th>{t('Joined')}</th>
              </tr>
            </thead>
            <tbody>
              {owners.map((u) => (
                <tr key={u.id}>
                  <td data-label={t('Owner')}>
                    <div className="vw-user-cell">
                      <span className="vw-user-avatar" style={{ background: avatarColor(u.email) }}>
                        {ownerInitials(u)}
                      </span>
                      <div className="vw-user-cell-text">
                        <strong>{u.email}</strong>
                        <small>{[tl(u.first_name), tl(u.last_name)].filter(Boolean).join(' ') || '—'}</small>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('Phone')} className="vw-text-muted">
                    {u.phone_number || '—'}
                  </td>
                  <td data-label={t('Stations')}>
                    <span className="vw-station-count-chip">{u.station_count ?? 0}</span>
                  </td>
                  <td data-label={t('Application')}>
                    <span className={`vw-app-chip is-${u.onboarding_status || 'pending'}`}>
                      {u.onboarding_status || 'pending'}
                    </span>
                  </td>
                  <td data-label={t('Account')}>
                    <span className={`vw-status-pill ${u.is_active ? 'is-on' : 'is-off'}`}>
                      <i />
                      {u.is_active ? t('Active') : t('Inactive')}
                    </span>
                  </td>
                  <td data-label={t('Joined')} className="vw-text-muted">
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
