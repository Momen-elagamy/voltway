import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getOwnerStation, getStationChargers } from '../../api/owner';
import { LoadingState, StatusBadge, ErrorState } from '../../components/ui';
import {
  IconArrowLeft, IconCharger, IconPricing, IconSchedule,
  IconMaintenance, IconMapPin, IconClock, IconEdit,
} from '../../components/icons';

export default function OwnerStationDetailPage() {
  const { id } = useParams();

  const { data: station, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'station', id],
    queryFn: () => getOwnerStation(id).then((r) => r.data),
  });

  const { data: chargers } = useQuery({
    queryKey: ['owner', 'station-chargers', id],
    queryFn: () => getStationChargers(id).then((r) => r.data),
  });

  if (isError) {
    return (
      <div className="vw-page-container">
        <ErrorState message="Couldn't load this station." onRetry={() => refetch()} />
      </div>
    );
  }
  if (isLoading) return <LoadingState />;
  if (!station) return (
    <div className="vw-page-container">
      <div className="vw-alert vw-alert-danger">Station not found</div>
    </div>
  );

  return (
    <div className="vw-page-container">
      <Link to="/owner/stations" className="vw-link-muted" style={{ fontSize: '0.85rem' }}>
        <IconArrowLeft size={14} /> All stations
      </Link>

      <div className="vw-station-hero-wrap">
        {station.image ? (
          <img src={station.image} alt={station.name} className="vw-station-hero" />
        ) : (
          <div className="vw-station-hero vw-station-hero-fallback">
            <svg viewBox="0 0 24 24" width="64" height="64"><path d="M13 2 4.5 13.5h5L10 22l8.5-11.5h-5L13 2z" fill="#fff" opacity="0.35" /></svg>
          </div>
        )}
        <div className="vw-station-hero-overlay">
          <h1>{station.name}</h1>
          <p><IconMapPin size={14} /> {station.address}, {station.city}</p>
          <div className="vw-station-hero-meta">
            <StatusBadge status={station.status} />
            {(station.opening_time && station.closing_time) ? (
              <span className="vw-city-chip">{station.opening_time} â€“ {station.closing_time}</span>
            ) : (
              <span className="vw-city-chip">Open 24/7</span>
            )}
          </div>
        </div>
      </div>

      <section className="vw-quick-actions" aria-label="Station actions">
        <Link to={`/owner/stations/${id}/edit`} className="vw-action-tile"><IconEdit size={20} /><span>Edit Station</span></Link>
        <Link to={`/owner/stations/${id}/chargers`} className="vw-action-tile"><IconCharger size={20} /><span>Chargers</span></Link>
        <Link to="/owner/pricing" className="vw-action-tile"><IconPricing size={20} /><span>Pricing</span></Link>
        <Link to="/owner/schedule" className="vw-action-tile"><IconSchedule size={20} /><span>Schedule</span></Link>
        <Link to="/owner/maintenance" className="vw-action-tile"><IconMaintenance size={20} /><span>Maintenance</span></Link>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
        {station.description && (
          <div className="vw-card">
            <div className="vw-card-body">
              <h3 className="vw-panel-title">About this station</h3>
              <p style={{ margin: '8px 0 0' }}>{station.description}</p>
            </div>
          </div>
        )}

        <div className="vw-card">
          <div className="vw-card-header">
            <h3 className="vw-card-title"><IconCharger size={16} /> Chargers ({chargers?.length || 0})</h3>
            <Link to={`/owner/stations/${id}/chargers`} className="vw-btn vw-btn-outline vw-btn-sm">Manage</Link>
          </div>
          <div className="vw-card-body">
            {chargers?.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {chargers.map((c) => (
                  <div key={c.id} className="vw-card" style={{ marginBottom: 0 }}>
                    <div className="vw-card-body">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <strong>{String(c.connector_type || '').toUpperCase()}</strong>
                        <StatusBadge status={c.status} />
                      </div>
                      <div style={{ fontSize: '0.85rem' }}>
                        <span className="vw-power-value"><strong>{c.power_kw}</strong> kW</span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--vw-text-muted)' }}>
                        ${Number(c.price_per_kwh).toFixed(2)}/kWh آ· #{c.id}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: 'var(--vw-text-muted)', margin: 0 }}>No chargers configured.</p>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
          <div className="vw-card">
            <div className="vw-card-body">
              <h3 className="vw-panel-title"><IconMapPin size={15} /> Location</h3>
              <div className="vw-info-row">
                <span className="vw-label">Latitude</span>
                <span className="vw-info-value">{station.latitude}</span>
              </div>
              <div className="vw-info-row">
                <span className="vw-label">Longitude</span>
                <span className="vw-info-value">{station.longitude}</span>
              </div>
            </div>
          </div>

          <div className="vw-card">
            <div className="vw-card-body">
              <h3 className="vw-panel-title"><IconClock size={15} /> Operating hours</h3>
              <div className="vw-info-row">
                <span className="vw-label">Opens</span>
                <span className="vw-info-value">{station.opening_time || 'â€”'}</span>
              </div>
              <div className="vw-info-row">
                <span className="vw-label">Closes</span>
                <span className="vw-info-value">{station.closing_time || '24/7'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
