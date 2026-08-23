import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAdminReviews } from '../../api/admin';
import { EmptyState, LoadingState } from '../../components/ui';

function StarRating({ rating }) {
  return (
    <span className="vw-text-warning">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  );
}

export default function AdminReviewsPage() {
  const [ratingFilter, setRatingFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'reviews', ratingFilter],
    queryFn: () => getAdminReviews({
      ...(ratingFilter ? { rating: ratingFilter } : {}),
    }).then(r => r.data),
  });

  const reviews = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title">Reviews</h1>
        <div className="vw-page-filters">
          <select className="vw-select" value={ratingFilter} onChange={(e) => setRatingFilter(e.target.value)}>
            <option value="">All ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>
      </div>

      {isLoading ? <LoadingState /> : reviews.length === 0 ? (
        <EmptyState title="No reviews found" description="No reviews match your filters." />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>Station</th>
                <th>Driver</th>
                <th>Rating</th>
                <th>Title</th>
                <th>Comment</th>
                <th>Owner Response</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td className="vw-text-primary">{r.station_name}</td>
                  <td className="vw-text-muted">{r.driver_email}</td>
                  <td><StarRating rating={r.rating} /></td>
                  <td>{r.title || '—'}</td>
                  <td className="vw-text-muted" style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.comment || '—'}
                  </td>
                  <td className="vw-text-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {r.owner_response || '—'}
                  </td>
                  <td>{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
