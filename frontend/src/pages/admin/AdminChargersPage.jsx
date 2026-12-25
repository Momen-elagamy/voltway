import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminConnectors } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const TYPE_FILTERS = [
  { value: '', label: 'All types' },
  { value: 'CCS', label: 'CCS' },
  { value: 'CHAdeMO', label: 'CHAdeMO' },
  { value: 'Type2', label: 'Type 2' },
  { value: 'Tesla', label: 'Tesla' },
  { value: 'Type1', label: 'Type 1' },
];

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'available', label: 'Available', color: 'var(--vw-success)' },
  { value: 'occupied', label: 'Occupied', color: 'var(--vw-warning)' },
  { value: 'maintenance', label: 'Maintenance', color: 'var(--vw-warning)' },
  { value: 'offline', label: 'Offline', color: 'var(--vw-muted)' },
];

const TYPE_LABELS = {
  CCS: 'CCS',
  CHAdeMO: 'CHAdeMO',
  Type2: 'Type 2',
  Tesla: 'Tesla',
  Type1: 'Type 1',
};

export default function AdminChargersPage() {
  const {t, tf, dir, tl} = useUi();
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'connectors', statusFilter, typeFilter],
    queryFn: () => getAdminConnectors({
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(typeFilter ? { connector_type: typeFilter } : {}),
    }).then(r => r.data),
  });

  const connectors = data?.results || data || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Chargers')}
          <span className="vw-map-count">{connectors.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={typeFilter}
            onChange={setTypeFilter}
            options={TYPE_FILTERS}
            placeholder={t('All types')}
            searchable={false}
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

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : connectors.length === 0 ? (
        <EmptyState title={t('No chargers found')} description={t('No chargers match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Station')}</th>
                <th>{t('Type')}</th>
                <th>{t('Power')}</th>
                <th>{t('Price ($/kWh)')}</th>
                <th>{t('Status')}</th>
              </tr>
            </thead>
            <tbody>
              {connectors.map((c) => {
                const typeKey = String(c.connector_type || '').toLowerCase().replace(/\s+/g, '');
                return (
                  <tr key={c.id}>
                    <td data-label={t('Station')}>
                      <div className="vw-user-cell">
                        <span className="vw-station-tile">{(tl(c.station_name) || '?').charAt(0).toUpperCase()}</span>
                        <div className="vw-user-cell-text">
                          <strong>{tl(c.station_name) || tf('Station #{n}', { n: c.station })}</strong>
                          <small>{tf('Connector #{n}', { n: c.id })}</small>
                        </div>
                      </div>
                    </td>
                    <td data-label={t('Type')}>
                      <span className={`vw-conn-chip t-${typeKey}`}>{TYPE_LABELS[c.connector_type] || c.connector_type}</span>
                    </td>
                    <td data-label={t('Power')}>
                      <span className="vw-power-value">
                        <strong>{c.power_kw}</strong> kW
                      </span>
                    </td>
                    <td data-label={t('Price ($/kWh)')}>
                      <span className="vw-price-value">${Number(c.price_per_kwh).toFixed(2)}</span>
                    </td>
                    <td data-label={t('Status')}>
                      <span className={`vw-st-pill cs-${c.status}`}>
                        <i />
                        {String(c.status || '').replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
