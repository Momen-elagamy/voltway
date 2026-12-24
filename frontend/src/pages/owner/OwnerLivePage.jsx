import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOwnerChargers } from '../../api/owner';
import { getBackendOrigin } from '../../api/client';
import { IconLive } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_META = {
  available: { label: 'Available', color: 'var(--vw-success)', cls: 'cs-available' },
  occupied: { label: 'Charging', color: 'var(--vw-warning)', cls: 'cs-occupied' },
  offline: { label: 'Offline', color: 'var(--vw-muted)', cls: 'cs-offline' },
  maintenance: { label: 'Maintenance', color: 'var(--vw-warning)', cls: 'cs-maintenance' },
};

export default function OwnerLivePage() {
  const { t, tf, dir, lang } = useUi();
  const [liveData, setLiveData] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectRef = useRef(null);

  const { data: chargersData, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'chargers'],
    queryFn: () => getOwnerChargers().then((r) => r.data),
  });

  const chargers = chargersData?.results || [];

  useEffect(() => {
    let attempts = 0;

    const connect = () => {
      const backend = getBackendOrigin();
      const protocol = backend.startsWith('https') ? 'wss' : 'ws';
      const access = localStorage.getItem('access_token');
      const suffix = access ? `?token=${encodeURIComponent(access)}` : '';
      const ws = new WebSocket(
        `${protocol}://${backend.replace(/^https?:\/\//, '')}/ws/owner/live/${suffix}`,
      );
      wsRef.current = ws;

      ws.onopen = () => {
        attempts = 0;
        setIsConnected(true);
        if (reconnectRef.current) {
          clearTimeout(reconnectRef.current);
          reconnectRef.current = null;
        }
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'charger.status_changed') {
          setLiveData((prev) => ({
            ...prev,
            [data.charger_id]: { status: data.status },
          }));
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        // Cap reconnection attempts so a dead backend doesn't cause an
        // endless reconnect loop that burns battery/CPU in the background.
        if (attempts < 8) {
          attempts += 1;
          reconnectRef.current = setTimeout(connect, Math.min(3000 * attempts, 30000));
        }
      };

      ws.onerror = () => ws.close();
    };

    connect();

    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, []);

  const getStatusKey = (charger) => {
    const live = liveData[charger.id];
    return live?.status || charger.status || 'offline';
  };

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconLive size={20} /> Live Operations
            <span className="vw-map-count">{chargers.length}</span>
          </h1>
          <span className={`vw-conn-pill ${isConnected ? 'is-on' : 'is-off'}`}>
            <i />
            {isConnected ? 'Connected' : t('Disconnected')}
          </span>
        </div>
      </div>

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : chargers.length === 0 ? (
        <div className="vw-card">
          <EmptyState title={t('No chargers to monitor')} />
        </div>
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Charger')}</th>
                <th>{t('Type')}</th>
                <th>{t('Power')}</th>
                <th>{t('Station')}</th>
                <th>{t('Status')}</th>
              </tr>
            </thead>
            <tbody>
              {chargers.map((c) => {
                const key = getStatusKey(c);
                const meta = STATUS_META[key] || STATUS_META.offline;
                return (
                  <tr key={c.id}>
                    <td data-label={t('Charger')} className="vw-text-muted">#{c.id}</td>
                    <td data-label={t('Type')}>
                      <span className={`vw-conn-chip t-${String(c.connector_type || '').toLowerCase().replace(/\s+/g, '')}`}>
                        {c.connector_type?.toUpperCase()}
                      </span>
                    </td>
                    <td data-label={t('Power')}>
                      <span className="vw-power-value"><strong>{c.power_kw}</strong> kW</span>
                    </td>
                    <td data-label={t('Station')}>{c.station_name || tf('Station #{n}', { n: c.station })}</td>
                    <td data-label={t('Status')}>
                      <span className={`vw-st-pill ${meta.cls}`}>
                        <i style={key === 'occupied' ? { animation: 'vw-pulse-dot 1.4s infinite' } : undefined} />
                        {meta.label}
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
