import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getOwnerChargers } from '../../api/owner';
import { LoadingState, EmptyState, StatusDot } from '../../components/ui';
import { IconLive } from '../../components/icons';

export default function OwnerLivePage() {
  const [liveData, setLiveData] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectRef = useRef(null);

  const { data: chargersData, isLoading } = useQuery({
    queryKey: ['owner', 'chargers'],
    queryFn: () => getOwnerChargers().then((r) => r.data),
  });

  const chargers = chargersData?.results || [];

  useEffect(() => {
    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const wsUrl = `${protocol}://${window.location.host}/ws/owner/live/`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[Live] Connected');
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
            [data.charger_id]: { status: data.status, timestamp: Date.now() },
          }));
        }
      };

      ws.onclose = () => {
        console.log('[Live] Disconnected, reconnecting in 3s...');
        setIsConnected(false);
        reconnectRef.current = setTimeout(connect, 3000);
      };

      ws.onerror = () => ws.close();
    };

    connect();

    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, []);

  const getStatusDisplay = (charger) => {
    const live = liveData[charger.id];
    const status = live?.status || charger.status;
    const map = {
      available: { label: 'Available', color: 'var(--vw-primary)' },
      occupied: { label: 'Charging', color: 'var(--vw-warning)' },
      offline: { label: 'Offline', color: '#999' },
      maintenance: { label: 'Maintenance', color: 'var(--vw-danger)' },
    };
    return map[status] || map.offline;
  };

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title"><IconLive size={20} /> Live Operations</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusDot status={isConnected ? 'available' : 'maintenance'} />
            <span style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
      </div>

      {isLoading ? <LoadingState /> : chargers.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No chargers to monitor" />
        </div>
      ) : (
        <div className="vw-stations-grid">
          {chargers.map((c) => {
            const display = getStatusDisplay(c);
            return (
              <div key={c.id} className="vw-card" style={{ borderLeft: `4px solid ${display.color}` }}>
                <div className="vw-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                    <h6 className="vw-card-title" style={{ margin: 0 }}>{c.connector_type?.toUpperCase()}</h6>
                    <span style={{ fontSize: '0.75rem', color: display.color, fontWeight: 600 }}>{display.label}</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>{c.power_kw} kW</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
