import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createReview, getReviews } from '../../api/reviews';
import { getSessions } from '../../api/sessions';
import { EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { IconReview } from '../../components/icons';

const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

function Stars({ value, onChange }) {
  return (
    <div className="vw-stars" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          type="button"
          key={rating}
          className={rating <= value ? 'active' : ''}
          onClick={() => onChange(rating)}
          aria-label={`${rating} stars`}
        >
          <IconReview size={20} />
        </button>
      ))}
    </div>
  );
}

export default function ReviewListPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    charging_session: '',
    rating: 5,
    title: '',
    comment: '',
  });

  const { data: reviewsData, isLoading } = useQuery({
    queryKey: ['reviews'],
    queryFn: () => getReviews().then((r) => r.data),
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions', 'review-options'],
    queryFn: () => getSessions({ page_size: 40 }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: createReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setForm({ charging_session: '', rating: 5, title: '', comment: '' });
    },
  });

  const reviews = reviewsData?.results || [];
  const sessions = sessionsData?.results || [];
  const reviewedSessionIds = new Set(reviews.map((review) => review.charging_session).filter(Boolean));
  const reviewableSessions = sessions.filter((session) => {
    const hasStation = session.station || session.station_id;
    return hasStation && !reviewedSessionIds.has(session.id);
  });

  const selectedSession = reviewableSessions.find((session) => String(session.id) === String(form.charging_session));
  const station = selectedSession?.station || selectedSession?.station_id;
  const payload = {
    station,
    charging_session: form.charging_session ? Number(form.charging_session) : undefined,
    rating: form.rating,
    title: form.title.trim(),
    comment: form.comment.trim(),
  };

  const canSubmit = Boolean(payload.station && payload.charging_session && payload.comment.length > 2);

  const submit = (event) => {
    event.preventDefault();
    if (canSubmit) createMutation.mutate(payload);
  };

  return (
    <div className="vw-page-container vw-customer-workspace">
      <PageHeader
        title="Reviews"
        subtitle="Share feedback from your charging sessions and see station owner responses."
      />

      <div className="vw-support-grid">
        <form className="vw-card vw-support-form" onSubmit={submit}>
          <div className="vw-card-body">
            <h2 className="vw-panel-title">Review a charge</h2>
            <label className="vw-form-group">
              <span className="vw-label">Charging session</span>
              <select className="vw-select" value={form.charging_session} onChange={(e) => setForm({ ...form, charging_session: e.target.value })}>
                <option value="">Choose session</option>
                {reviewableSessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    #{session.id} - {session.station_name || 'Station'} - {formatDate(session.start_time)}
                  </option>
                ))}
              </select>
            </label>
            <label className="vw-form-group">
              <span className="vw-label">Rating</span>
              <Stars value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
            </label>
            <label className="vw-form-group">
              <span className="vw-label">Title</span>
              <input className="vw-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Optional title" />
            </label>
            <label className="vw-form-group">
              <span className="vw-label">Comment</span>
              <textarea className="vw-textarea" rows="5" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="How was the station?" />
            </label>
            {createMutation.isError && <div className="vw-alert vw-alert-danger">Could not submit the review. Try another completed session.</div>}
            <button className="vw-btn vw-btn-primary" disabled={!canSubmit || createMutation.isPending}>
              {createMutation.isPending ? 'Posting...' : 'Post review'}
            </button>
          </div>
        </form>

        <section className="vw-customer-list">
          {isLoading ? (
            <LoadingState />
          ) : reviews.length === 0 ? (
            <EmptyState title="No reviews yet." description="Your station feedback will appear here." icon={<IconReview size={34} />} />
          ) : reviews.map((review) => (
            <article key={review.id} className="vw-feed-item">
              <div className="vw-feed-content">
                <div className="vw-feed-head">
                  <h2>{review.title || review.station_name || 'Station review'}</h2>
                  <div className="vw-rating-pill">{review.rating}/5</div>
                </div>
                <p>{review.comment || 'No comment added.'}</p>
                {review.owner_response && <p className="vw-resolution">Owner response: {review.owner_response}</p>}
                <div className="vw-feed-meta">
                  <span>{review.station_name || `Station #${review.station}`}</span>
                  <span>{formatDate(review.created_at)}</span>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
