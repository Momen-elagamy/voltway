import { Link } from 'react-router-dom';
import { useUi } from '../lib/ui/UiContext';
import { motion } from 'framer-motion';
import { IconClock, IconMapPin } from './icons';
import { StarRating } from './StarRating';
import { StatusBadge } from './ui';

export default function StationCard({ station }) {
  const {t, tl} = useUi();
  const hours = station.opening_time && station.closing_time
    ? `${station.opening_time} - ${station.closing_time}`
    : 'Hours not listed';

  return (
    <motion.article
      className="vw-station-card"
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
    >
      <div className="vw-station-card-media">
        {station.image ? (
          <img src={station.image} alt={tl(station.name)} loading="lazy" />
        ) : (
          <div className="vw-station-card-bg-fallback">
            <svg viewBox="0 0 24 24" width="34" height="34"><path d="M13 2 4.5 13.5h5L10 22l8.5-11.5h-5L13 2z" fill="#fff" opacity="0.4" /></svg>
          </div>
        )}
        <span className="vw-station-card-status"><StatusBadge status={station.status} /></span>
      </div>

      <div className="vw-station-card-body">
        <h3 className="vw-station-card-title">
          <Link to={`/stations/${station.id}`}>{tl(station.name)}</Link>
        </h3>
        <p className="vw-station-card-city">
          <IconMapPin size={14} />
          {tl(station.city) || 'Charging station'}
        </p>

        <div className="vw-station-rating">
          <StarRating value={station.avg_rating || 0} />
          <span className="vw-station-rating-text">
            {station.avg_rating != null
              ? `${Number(station.avg_rating).toFixed(1)}${station.review_count ? ` (${station.review_count})` : ''}`
              : t('No ratings yet')}
          </span>
        </div>

        <div className="vw-station-card-foot">
          <span className="vw-station-card-hours">
            <IconClock size={14} />
            {hours}
          </span>
          <Link to={`/stations/${station.id}`} className="vw-station-card-arrow" aria-label={`Open ${tl(station.name)}`}>
            →
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
