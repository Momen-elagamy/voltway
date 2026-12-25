import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerStations, deleteOwnerStation } from '../../api/owner';
import { LoadingState, EmptyState, StatCard, StatusBadge } from '../../components/ui';
import SelectMenu from '../../components/SelectMenu';
import {
  IconPlus, IconTrash, IconChevronRight,
  IconStation, IconZap, IconCharger, IconReview,
} from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active', color: 'var(--vw-success)' },
  { value: 'pending_review', label: 'Pending Review', color: 'var(--vw-warning)' },
  { value: 'maintenance', label: 'Maintenance', color: 'var(--vw-warning)' },
  { value: 'inactive', label: 'Inactive', color: 'var(--vw-muted)' },
];

export default function OwnerStationsPage() {
  const {t, tf, dir, tl} = useUi();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'stations'],
    queryFn: () => getOwnerStations().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteOwnerStation,
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'stations'] }); setConfirmDelete(null); },
  });

  const allStations = useMemo(() => data?.results || [], [data]);

  const stations = useMemo(() => {
    const needle = search.trim().toLowerCase();
    let list = allStations.filter((s) => (
      !needle || `${s.name} ${s.city} ${s.address}`.toLowerCase().includes(needle)
    ));
    if (statusFilter) list = list.filter((s) => s.status === statusFilter);
    return list;
  }, [allStations, search, statusFilter]);

  const activeCount = allStations.filter((s) => s.status === 'active').length;
  const chargerTotal = allStations.reduce((sum, s) => sum + (s.connector_count || 0), 0);

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('My Stations')}
          <span className="vw-map-count">{data?.count ?? allStations.length}</span>
        </h1>
        <Link to="/owner/stations/new" className="vw-btn vw-btn-primary vw-btn-sm">
          <IconPlus size={16} /> Add Station
        </Link>
      </div>

      <div className="vw-stats-grid" style={{ marginBottom: 16 }}>
        <StatCard label={t('My Stations')} value={allStations.length} icon={<IconStation size={20} />} subtitle={t('Owned locations')} />
        <StatCard label={t('Active')} value={activeCount} icon={<IconZap size={20} />} subtitle={t('Serving drivers now')} />
        <StatCard label={t('Chargers')} value={chargerTotal} icon={<IconCharger size={20} />} subtitle={t('Across all stations')} />
        <StatCard
          label={t('Avg Rating')}
          value={allStations.length ? (allStations.reduce((sum, s) => sum + Number(s.avg_rating || 0), 0) / allStations.filter((s) => s.avg_rating).length || 0).toFixed(1) : '—'}
          icon={<IconReview size={20} />}
          subtitle={t('From driver reviews')}
        />
      </div>

      <div className="vw-card vw-owners-toolbar">
        <div className="vw-card-body vw-owners-toolbar-body">
          <input
            className="vw-input"
            placeholder={t('Search by name, city, or address...')}
            aria-label={t('Search stations')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ minWidth: 240 }}
          />
          <div className="vw-owners-field" style={{ minWidth: 200 }}>
            <SelectMenu
              value={statusFilter}
              onChange={setStatusFilter}
              options={STATUS_FILTERS}
              placeholder={t('All statuses')}
              searchable={false}
            />
          </div>
          {(search || statusFilter) && (
            <button
              type="button"
              className="vw-btn vw-btn-ghost vw-btn-sm vw-owners-reset"
              onClick={() => { setSearch(''); setStatusFilter(''); }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {deleteMutation.isError && (
        <div className="vw-alert vw-alert-danger" role="alert">
          Could not delete this station. Make sure it has no active sessions, then try again.
        </div>
      )}

      {isLoading ? <LoadingState /> : stations.length === 0 ? (
        <div className="vw-card">
          <EmptyState
            title={allStations.length ? t('No stations match your filters.') : 'No stations yet'}
            description={allStations.length ? undefined : "You haven't added any stations yet."}
            action={!allStations.length ? <Link to="/owner/stations/new" className="vw-btn vw-btn-primary vw-btn-sm">{t('Add Your First Station')}</Link> : undefined}
          />
        </div>
      ) : (
        <div className="vw-owner-rows">
          {stations.map((s) => (
            <article key={s.id} className="vw-owner-row">
              <Link to={`/owner/stations/${s.id}`} className="vw-owner-row-thumb">
                {s.image ? (
                  <img src={s.image} alt={tl(s.name)} loading="lazy" />
                ) : (
                  <span className="vw-owner-row-thumb-letter">{(tl(s.name) || '?').charAt(0).toUpperCase()}</span>
                )}
              </Link>

              <div className="vw-owner-row-main">
                <div className="vw-owner-row-titlerow">
                  <strong>{tl(s.name)}</strong>
                  <StatusBadge status={s.status} />
                </div>
                <p>{tl(s.address)}, {tl(s.city)}</p>
                <div className="vw-owner-row-chips">
                  <span className="vw-station-count-chip">{tf('{n} chargers', { n: s.connector_count || 0 })}</span>
                  {Number(s.avg_rating) > 0 && (
                    <span className="vw-city-chip">★ {Number(s.avg_rating).toFixed(1)}</span>
                  )}
                </div>
              </div>

              <div className="vw-owner-row-actions">
                <Link to={`/owner/stations/${s.id}`} className="vw-btn vw-btn-outline vw-btn-sm">
                  {t('Details')} <IconChevronRight size={14} />
                </Link>
                <Link to={`/owner/stations/${s.id}/chargers`} className="vw-btn vw-btn-ghost vw-btn-sm">
                  {t('Chargers')}
                </Link>
                {confirmDelete === s.id ? (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button className="vw-btn vw-btn-danger vw-btn-sm" onClick={() => deleteMutation.mutate(s.id)} disabled={deleteMutation.isPending}>{t('Confirm')}</button>
                    <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setConfirmDelete(null)}>{t('Cancel')}</button>
                  </div>
                ) : (
                  <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setConfirmDelete(s.id)} aria-label={tf('Delete {name}', { name: tl(s.name) })}>
                    <IconTrash size={14} />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
