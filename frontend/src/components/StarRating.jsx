import { IconReview } from './icons';

export function StarRating({ value = 0, size = 14 }) {
  const safe = Math.max(0, Math.min(5, Number(value) || 0));
  const pct = (safe / 5) * 100;
  return (
    <span
      className="vw-stars"
      role="img"
      aria-label={safe > 0 ? `Rated ${safe} out of 5` : 'Not rated yet'}
    >
      <span className="vw-stars-row vw-stars-bg">
        {[0, 1, 2, 3, 4].map((i) => <IconReview key={i} size={size} strokeWidth={1.2} />)}
      </span>
      {pct > 0 && (
        <span className="vw-stars-row vw-stars-fill" style={{ width: `${pct}%` }}>
          {[0, 1, 2, 3, 4].map((i) => <IconReview key={i} size={size} strokeWidth={1.2} />)}
        </span>
      )}
    </span>
  );
}

export function StarPicker({ value = 0, onChange, disabled = false }) {
  return (
    <div className="vw-star-picker" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={`vw-star-btn${n <= value ? ' is-active' : ''}`}
          onClick={() => onChange(n)}
          disabled={disabled}
          aria-pressed={n <= value}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
        >
          <IconReview size={22} strokeWidth={1.4} />
        </button>
      ))}
    </div>
  );
}
