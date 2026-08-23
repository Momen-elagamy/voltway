import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getOwnerStation, getStationChargers } from '../../api/owner';
import { LoadingState, StatusBadge } from '../../components/ui';
import { IconArrowLeft, IconCharger, IconPricing, IconSchedule, IconMaintenance, IconMap, IconClock } from '../../components/icons';

export default function OwnerStationDetailPage() {
  const { id } = useParams();

  const { data: station, isLoading } = useQuery({
    queryKey: ['owner', 'station', id],
    queryFn: () => getOwnerStation(id).then((r) => r.data),
  });

  const { data: chargers } = useQuery({
    queryKey: ['owner', 'station-chargers', id],
    queryFn: () => getStationChargers(id).then((r) => r.data),
  });

  if (isLoading) return <LoadingState />;
  if (!station) return <div className="vw-page-container"><div className="vw-alert vw-alert-danger">Station not found</div></div>;

  return (
    <div className="vw-page-container">
      <Link to="/owner/stations" className="vw-link-muted" style={{ fontSize: '0.85rem' }}>
        <IconArrowLeft size={14} /> All stations
      </Link>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <div>
            <h1 className="vw-page-title">{station.name}</h1>
            <p style={{ color: 'var(--vw-text-muted)' }}>{station.address}, {station.city}</p>
          </div>
          <StatusBadge status={station.status} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        <div>
          {station.description && (
            <div className="vw-card" style={{ marginBottom: 16 }}>
              <div className="vw-card-body">
                <div className="vw-stat-label" style={{ marginBottom: 8 }}>About</div>
                <p style={{ margin: 0 }}>{station.description}</p>
              </div>
            </div>
          )}

          <div className="vw-card" style={{ marginBottom: 16 }}>
            <div className="vw-card-header">
              <h3 className="vw-card-title"><IconCharger size={16} /> Chargers ({chargers?.length || 0})</h3>
            </div>
            <div className="vw-card-body">
              {chargers?.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {chargers.map((c) => (
                    <div key={c.id} className="vw-card" style={{ border: '1px solid var(--vw-border)' }}>
                      <div className="vw-card-body" style={{ padding: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <strong>{c.connector_type?.toUpperCase()}</strong>
                          <StatusBadge status={c.status} />
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>{c.power_kw} kW · ${Number(c.price_per_kwh).toFixed(2)}/kWh</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--vw-text-muted)', margin: 0 }}>No chargers configured.</p>
              )}
              <Link to={`/owner/stations/${id}/chargers`} className="vw-btn vw-btn-outline vw-btn-sm" style={{ marginTop: 12 }}>Manage Chargers</Link>
            </div>
          </div>
        </div>

        <div>
          <div className="vw-card" style={{ marginBottom: 16 }}>
            <div className="vw-card-body">
              <div className="vw-stat-label"><IconMap size={14} /> Location</div>
              <div style={{ fontSize: '0.85rem' }}>{station.latitude}, {station.longitude}</div>
            </div>
          </div>
          <div className="vw-card" style={{ marginBottom: 16 }}>
            <div className="vw-card-body">
              <div className="vw-stat-label"><IconClock size={14} /> Hours</div>
              <div>
                {station.opening_time && station.closing_time
                  ? `${station.opening_time} – ${station.closing_time}`
                  : '24/7'}
              </div>
            </div>
          </div>
          <div className="vw-card">
            <div className="vw-card-body">
              <h6 style={{ fontWeight: 600, marginBottom: 12 }}>Quick Actions</h6>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link to="/owner/pricing" className="vw-btn vw-btn-outline vw-btn-sm"><IconPricing size={14} /> Configure Pricing</Link>
                <Link to="/owner/schedule" className="vw-btn vw-btn-outline vw-btn-sm"><IconSchedule size={14} /> Set Schedule</Link>
                <Link to="/owner/maintenance" className="vw-btn vw-btn-outline vw-btn-sm"><IconMaintenance size={14} /> Report Maintenance</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
