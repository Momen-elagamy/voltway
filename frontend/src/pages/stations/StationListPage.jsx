import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getFavoriteStations, getStations, getStationCities } from '../../api/stations';
import StationCard from '../../components/StationCard';
import SelectMenu from '../../components/SelectMenu';
import { SkeletonList, EmptyState, ErrorState, PageHeader } from '../../components/ui';
import { IconHeart, IconSearch, IconFilter } from '../../components/icons';
import { useDebouncedValue } from '../../hooks/useDebounce';
import { useUi } from '../../lib/ui/UiContext';

export default function StationListPage() {
  const { t, dir, tl } = useUi();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput, 350);
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['stations', { search, city, status }],
    queryFn: () => {
      const params = {};
      if (search) params.search = search;
      if (city) params.city = city;
      if (status) params.status = status;
      return getStations(params).then((r) => r.data);
    },
    placeholderData: keepPreviousData,
    enabled: !favoritesOnly,
  });

  const { data: favoritesData, isLoading: favoritesLoading, isError: favoritesError } = useQuery({
    queryKey: ['favorite-stations'],
    queryFn: () => getFavoriteStations().then((r) => r.data),
    enabled: favoritesOnly,
  });

  const { data: citiesData } = useQuery({
    queryKey: ['station-cities'],
    queryFn: () => getStationCities().then((r) => r.data),
    staleTime: 5 * 60 * 1000,
  });

  const cityOptions = [
    { value: '', label: t('stations.allCities') },
    ...(citiesData || []).map((row) => ({
      value: row.city,
      label: tl(row.city),
      hint: `${row.station_count} ${row.station_count === 1 ? t('stations.countOne') : t('stations.count')}`,
    })),
  ];

  const statusOptions = [
    { value: '', label: t('stations.allStatuses') },
    { value: 'active', label: t('stations.active') },
    { value: 'inactive', label: t('stations.inactive') },
    { value: 'maintenance', label: t('stations.maintenance') },
  ];

  const stations = favoritesOnly ? (favoritesData || []) : (data?.results || []);
  const loading = favoritesOnly ? favoritesLoading : isLoading;
  const isErrorShown = favoritesOnly ? favoritesError : isError;
  const hasFilters = Boolean(search || city || status || favoritesOnly);

  return (
    <div className="vw-page-container vw-stations-page" dir={dir}>
      <PageHeader
        title={t('stations.title')}
        subtitle={t('stations.subtitle')}
        actions={<span className="vw-hero-count">{(data?.count ?? 0) === 1 ? t('stations.countOne') : t('stations.count')} {(data?.count ?? 0)}</span>}
      />

      <div className="vw-card vw-filter-card">
        <div className="vw-card-body">
          <div className="vw-filter-grid">
            <div className="vw-form-group">
              <label className="vw-label" htmlFor="station-search">{t('common.search')}</label>
              <div className="vw-input-wrapper">
                <IconSearch size={16} className="vw-search-icon" />
                <input
                  id="station-search"
                  type="text"
                  className="vw-input vw-input-with-icon"
                  placeholder={t('stations.search')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
            </div>
            <div className="vw-form-group">
              <span className="vw-label">{t('stations.city')}</span>
              <SelectMenu
                value={city}
                onChange={setCity}
                options={cityOptions}
                placeholder={t('stations.allCities')}
              />
            </div>
            <div className="vw-form-group">
              <span className="vw-label">{t('stations.status')}</span>
              <SelectMenu
                value={status}
                onChange={setStatus}
                options={statusOptions}
                placeholder={t('stations.allStatuses')}
              />
            </div>
            <button
              type="button"
              className={`vw-btn ${favoritesOnly ? 'vw-btn-primary' : 'vw-btn-ghost'}`}
              onClick={() => setFavoritesOnly((v) => !v)}
              aria-pressed={favoritesOnly}
            >
              <IconHeart size={15} /> {favoritesOnly ? t('stations.favorites') : t('stations.favorites')}
            </button>
          </div>

          {hasFilters && (
            <div className="vw-chip-row">
              {search && (
                <span className="vw-chip">
                  &ldquo;{search}&rdquo;
                  <button type="button" onClick={() => setSearchInput('')} aria-label="Clear search">&#10005;</button>
                </span>
              )}
              {city && (
                <span className="vw-chip">
                  {tl(city)}
                  <button type="button" onClick={() => setCity('')} aria-label="Clear city">&#10005;</button>
                </span>
              )}
              {status && (
                <span className="vw-chip">
                  {status}
                  <button type="button" onClick={() => setStatus('')} aria-label="Clear status">&#10005;</button>
                </span>
              )}
              <button
                type="button"
                className="vw-chip-clear"
                onClick={() => { setSearchInput(''); setCity(''); setStatus(''); setFavoritesOnly(false); }}
              >
                {t('stations.clear')}
              </button>
            </div>
          )}
        </div>
      </div>

      {isErrorShown ? (
        <ErrorState message="Couldn't load stations. Check your connection and try again." onRetry={() => refetch()} />
      ) : loading ? (
        <SkeletonList rows={4} card />
      ) : stations.length === 0 ? (
        <EmptyState
          title={favoritesOnly ? 'No favorites yet.' : 'No stations match your filters.'}
          description={
            favoritesOnly
              ? 'Tap the heart on any station to save it here for quick access.'
              : hasFilters
                ? 'Try adjusting or resetting the filters above.'
                : 'Check back soon - new charging locations are added regularly.'
          }
          icon={favoritesOnly ? <IconHeart /> : <IconFilter />}
        />
      ) : (
        <div className="vw-auto-grid">
          {stations.map((s) => (
            <StationCard key={s.id} station={s} />
          ))}
        </div>
      )}
    </div>
  );
}
