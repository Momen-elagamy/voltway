import { useUi } from '../../lib/ui/UiContext';
import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/* Real interactive map (OpenStreetMap tiles) of the Egyptian charging
   network. One CircleMarker per station -- Leaflet renders these on a
   single canvas/SVG layer, so even hundreds of stations stay smooth. */

const EGYPT_CENTER = [26.8, 30.5];
const EGYPT_ZOOM = 6;

function healthColor(health, stationStatus) {
  if (stationStatus === 'maintenance') return 'var(--vw-warning)';
  if (health >= 70) return '#16a34a';
  if (health >= 30) return 'var(--vw-warning)';
  return 'var(--vw-danger)';
}

function FitBounds({ stations }) {
  const map = useMap();
  useEffect(() => {
    const points = stations
      .map((s) => [Number(s.latitude), Number(s.longitude)])
      .filter(([la, ln]) => Number.isFinite(la) && Number.isFinite(ln));
    if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points).pad(0.12));
    } else if (points.length === 1) {
      map.setView(points[0], 11);
    }
  }, [map, stations]);
  return null;
}

export default function NetworkMapCanvas({ stations }) {
  const {t, tf, tl} = useUi();
  // Keep markers stable across refetches.
  const markers = useMemo(
    () =>
      stations.map((s) => ({
        ...s,
        lat: Number(s.latitude),
        lng: Number(s.longitude),
      })),
    [stations],
  );

  return (
    <div className="vw-card vw-network-canvas-card" aria-label="Interactive network map">
      <MapContainer
        center={EGYPT_CENTER}
        zoom={EGYPT_ZOOM}
        scrollWheelZoom
        style={{ height: 460, width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <FitBounds stations={markers} />

        {markers.map((s) => (
          <CircleMarker
            key={s.id}
            center={[s.lat, s.lng]}
            radius={Math.min(7 + s.total_connectors * 0.6, 14)}
            pathOptions={{
              color: healthColor(s.health, s.station_status),
              weight: 2,
              fillColor: healthColor(s.health, s.station_status),
              fillOpacity: 0.45,
            }}
          >
            <Popup>
              <div className="vw-map-popup">
                <strong>{tl(s.name)}</strong>
                <div>{tl(s.city)}</div>
                <ul>
                  <li>{t('Health')}: <strong style={{ color: healthColor(s.health, s.station_status) }}>{s.health}%</strong></li>
                  <li>{tf('Chargers: {available}/{total} available', { available: s.available, total: s.total_connectors })}</li>
                  {s.offline > 0 && <li>{tf('Offline: {n}', { n: s.offline })}</li>}
                  {s.maintenance > 0 && <li>{tf('Maintenance: {n}', { n: s.maintenance })}</li>}
                  {s.active_sessions > 0 && <li>{tf('Live sessions: {n}', { n: s.active_sessions })}</li>}
                </ul>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      <div className="vw-map-legend" aria-hidden="true">
        <span><i style={{ background: 'rgba(22,163,74,.55)', border: '1.5px solid #16a34a' }} /> Healthy (70-100%)</span>
        <span><i style={{ background: 'rgba(245,158,11,.55)', border: '1.5px solid #d97706' }} /> Degraded (30-69%)</span>
        <span><i style={{ background: 'rgba(220,38,38,.5)', border: '1.5px solid var(--vw-danger)' }} /> Critical (&lt;30%)</span>
        <span><i style={{ background: 'rgba(249,115,22,.5)', border: '1.5px solid #ea580c' }} /> Station in maintenance</span>
      </div>
    </div>
  );
}
