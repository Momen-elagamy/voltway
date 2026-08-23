import { Link } from 'react-router-dom';
import { IconClock, IconMapPin } from './icons';
import { StatusBadge } from './ui';

export default function StationCard({ station }) {
  const hours = station.opening_time && station.closing_time
    ? `${station.opening_time} - ${station.closing_time}`
    : 'Hours not listed';

  return (
    <article className="vw-station-card">
      <div className="vw-station-card-top">
        <div>
          <h3>{station.name}</h3>
          <p>{station.city || 'Charging station'}</p>
        </div>
        <StatusBadge status={station.status} />
      </div>

      <div className="vw-station-card-meta">
        <div>
          <IconMapPin size={15} />
          <span>{station.address || 'Address unavailable'}</span>
        </div>
        <div>
          <IconClock size={15} />
          <span>{hours}</span>
        </div>
      </div>

      <Link to={`/stations/${station.id}`} className="vw-btn vw-btn-ghost vw-btn-sm">
        View Details
      </Link>
    </article>
  );
}
