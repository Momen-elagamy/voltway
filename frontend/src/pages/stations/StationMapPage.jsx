import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { useQuery } from '@tanstack/react-query';
import { getStations } from '../../api/stations';
import { LoadingState, EmptyState } from '../../components/ui';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const CENTER = [39.8283, -98.5795];

export default function StationMapPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['stations', { page_size: 200 }],
    queryFn: () => getStations({ page_size: 200 }).then((r) => r.data),
  });

  const stations = data?.results || [];
  const positioned = stations.filter((s) => s.latitude && s.longitude);

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Station Map</h1>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="vw-card" style={{ overflow: 'hidden' }}>
          <MapContainer center={CENTER} zoom={4} style={{ height: '65vh', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {positioned.map((s) => (
              <Marker key={s.id} position={[parseFloat(s.latitude), parseFloat(s.longitude)]}>
                <Popup>
                  <div>
                    <strong>{s.name}</strong><br />
                    <span style={{ fontSize: '0.8rem', color: '#888' }}>{s.address}, {s.city}</span><br />
                    <Link to={`/stations/${s.id}`} style={{ fontSize: '0.8rem' }}>View details →</Link>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      )}

      {!isLoading && positioned.length === 0 && (
        <EmptyState title="No stations with coordinates found." />
      )}
    </div>
  );
}
