import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getStations } from '../../api/stations';
import StationCard from '../../components/StationCard';
import { LoadingState, EmptyState, Badge, PageHeader } from '../../components/ui';
import { IconSearch, IconFilter } from '../../components/icons';

const CITY_OPTIONS = ['', 'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'San Francisco', 'Seattle', 'Denver'];

export default function StationListPage() {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['stations', { search, city, status }],
    queryFn: () => {
      const params = {};
      if (search) params.search = search;
      if (city) params.city = city;
      if (status) params.status = status;
      return getStations(params).then((r) => r.data);
    },
  });

  const stations = data?.results || [];

  return (
    <div className="vw-page-container">
      <PageHeader
        title="Charging Stations"
        subtitle="Find reliable charging locations by name, city, and operating status."
        actions={
          <Badge variant="primary">{data?.count ?? 0} found</Badge>
        }
      />

      <div className="vw-card vw-filter-card">
        <div className="vw-card-body">
          <div className="vw-filter-grid">
            <div className="vw-form-group">
              <div className="vw-input-wrapper">
                <IconSearch size={16} className="vw-search-icon" />
                <input
                  type="text"
                  className="vw-input vw-input-with-icon"
                  placeholder="Search stations..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="vw-form-group">
              <select
                className="vw-select"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              >
                <option value="">All cities</option>
                {CITY_OPTIONS.filter(Boolean).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="vw-form-group">
              <select
                className="vw-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
            <button
              className="vw-btn vw-btn-ghost"
              onClick={() => { setSearch(''); setCity(''); setStatus(''); }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : stations.length === 0 ? (
        <EmptyState
          title="No stations match your filters."
          icon={<IconFilter />}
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
