import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminBookings } from '../../api/admin';
import SelectMenu from '../../components/SelectMenu';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_FILTERS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending', color: 'var(--vw-warning)' },
  { value: 'confirmed', label: 'Confirmed', color: 'var(--vw-info)' },
  { value: 'active', label: 'Active', color: 'var(--vw-success)' },
  { value: 'completed', label: 'Completed', color: 'var(--vw-muted)' },
  { value: 'cancelled', label: 'Cancelled', color: 'var(--vw-danger)' },
  { value: 'no_show', label: 'No Show', color: 'var(--vw-danger)' },
];

const TYPE_LABELS = {
  CCS: 'CCS',
  CHAdeMO: 'CHAdeMO',
  Type2: 'Type 2',
  Tesla: 'Tesla',
  Type1: 'Type 1',
};

function formatWhen(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function AdminBookingsPage() {
  const { t, tf, dir, lang } = useUi();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'bookings', statusFilter],
    queryFn: () => getAdminBookings({
      ...(statusFilter ? { status: statusFilter } : {}),
    }).then(r => r.data),
  });

  const bookings = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Bookings')}
          <span className="vw-map-count">{data?.count ?? bookings.length}</span>
        </h1>
        <div className="vw-page-filters">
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
      ) : isLoading ? <LoadingState /> : bookings.length === 0 ? (
        <EmptyState title={t('No bookings found')} description={t('No bookings match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('ID')}</th>
                <th>{t('Driver')}</th>
                <th>{t('Station')}</th>
                <th>{t('Connector')}</th>
                <th>{t('Start')}</th>
                <th>{t('Status')}</th>
                <th>{t('Energy')}</th>
                <th>{t('Cost')}</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const typeKey = String(b.connector_type || '').toLowerCase().replace(/\s+/g, '');
                return (
                  <tr key={b.id}>
                    <td data-label={t('ID')} className="vw-text-muted">#{b.id}</td>
                    <td data-label={t('Driver')}>
                      <span className="vw-owner-cell" title={b.driver_email}>{b.driver_email}</span>
                    </td>
                    <td data-label={t('Station')}>
                      <div className="vw-user-cell">
                        <span className="vw-station-tile">{(b.station_name || '?').charAt(0).toUpperCase()}</span>
                        <div className="vw-user-cell-text">
                          <strong>{b.station_name}</strong>
                        </div>
                      </div>
                    </td>
                    <td data-label={t('Connector')}>
                      <span className={`vw-conn-chip t-${typeKey}`}>
                        {TYPE_LABELS[b.connector_type] || b.connector_type}
                      </span>
                    </td>
                    <td data-label={t('Start')}>{formatWhen(b.start_time)}</td>
                    <td data-label={t('Status')}>
                      <span className={`vw-st-pill bk-${b.status}`}>
                        <i />
                        {t(STATUS_FILTERS.find((s) => s.value === b.status)?.label || b.status)}
                      </span>
                    </td>
                    <td data-label={t('Energy')}>
                      {b.energy_delivered_kwh
                        ? <span className="vw-power-value"><strong>{parseFloat(b.energy_delivered_kwh).toFixed(1)}</strong> kWh</span>
                        : <span className="vw-text-muted">—</span>}
                    </td>
                    <td data-label={t('Cost')}>
                      {Number(b.total_cost) > 0
                        ? <span className="vw-price-value">${Number(b.total_cost).toFixed(2)}</span>
                        : <span className="vw-text-muted">—</span>}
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
