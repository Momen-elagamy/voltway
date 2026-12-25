import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminStations, adminStationAction } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { IconEye, IconCheck, IconX } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active', color: 'var(--vw-success)' },
  { value: 'pending_review', label: 'Pending Review', color: 'var(--vw-warning)' },
  { value: 'maintenance', label: 'Maintenance', color: 'var(--vw-warning)' },
  { value: 'inactive', label: 'Inactive', color: 'var(--vw-muted)' },
];

export default function AdminStationsPage() {
  const {t, dir, tl} = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState('');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'stations', statusFilter, search],
    queryFn: () => getAdminStations({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(search ? { search } : {}),
    }).then(r => r.data),
  });

  const approveMutation = useMutation({
    mutationFn: (id) => adminStationAction(id, 'approve'),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'stations'] });
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Could not approve this station.'),
  });

  const rejectMutation = useMutation({
    mutationFn: (id) => adminStationAction(id, 'reject'),
    onSuccess: () => {
      setActionError('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'stations'] });
    },
    onError: (err) => setActionError(err.response?.data?.detail || 'Could not reject this station.'),
  });

  const stations = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Stations')}
          <span className="vw-map-count">{data?.count ?? 0}</span>
        </h1>
        <div className="vw-page-filters">
          <input
            className="vw-input"
            placeholder={t('Search stations...')} aria-label={t('Search stations')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 240 }}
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

      {actionError && (
        <div className="vw-alert vw-alert-danger" style={{ marginBottom: '1rem' }}>{actionError}</div>
      )}

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : stations.length === 0 ? (
        <EmptyState title={t('No stations found')} description={t('No stations match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Station')}</th>
                <th>{t('City')}</th>
                <th>{t('Status')}</th>
                <th>{t('Chargers')}</th>
                <th>{t('Owner')}</th>
                <th>{t('Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {stations.map((s) => (
                <tr key={s.id}>
                  <td data-label={t('Station')}>
                    <div className="vw-user-cell">
                      <span className="vw-station-tile">{(tl(s.name) || '?').charAt(0).toUpperCase()}</span>
                      <div className="vw-user-cell-text">
                        <strong>{tl(s.name)}</strong>
                        <small>{tl(s.address)}</small>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('City')}>
                    <span className="vw-city-chip">{tl(s.city)}</span>
                  </td>
                  <td data-label={t('Status')}>
                    <span className={`vw-st-pill st-${s.status}`}>
                      <i />
                      {s.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td data-label={t('Chargers')}>
                    <span className="vw-station-count-chip">{s.connector_count || 0}</span>
                  </td>
                  <td data-label={t('Owner')} className="vw-text-muted vw-owner-cell">
                    {s.owner_email || '?'}
                  </td>
                  <td data-label="">
                    <div className="vw-flex vw-gap-sm" style={{ alignItems: 'center' }}>
                      {s.status === 'pending_review' && (
                        <>
                          <button
                            className="vw-btn-icon vw-text-success"
                            onClick={() => approveMutation.mutate(s.id)}
                            title={t('Approve')} aria-label={t('Approve station')}
                            disabled={approveMutation.isPending}
                          >
                            <IconCheck size={16} />
                          </button>
                          <button
                            className="vw-btn-icon vw-text-danger"
                            onClick={() => rejectMutation.mutate(s.id)}
                            title={t('Reject')} aria-label={t('Reject station')}
                            disabled={rejectMutation.isPending}
                          >
                            <IconX size={16} />
                          </button>
                        </>
                      )}
                      <Link
                        to={`/stations/${s.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="vw-btn-icon"
                        title={t('View public page')} aria-label={t('View public page')}
                      >
                        <IconEye size={16} />
                      </Link>
                    </div>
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
