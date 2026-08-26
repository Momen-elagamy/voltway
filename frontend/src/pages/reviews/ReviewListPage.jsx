import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createReview, getReviews, updateReview, deleteReview } from '../../api/reviews';
import { getSessions } from '../../api/sessions';
import { EmptyState, ErrorState, LoadingState, PageHeader, ConfirmDialog } from '../../components/ui';
import { StarPicker } from '../../components/StarRating';
import { formatDate } from '../../lib/format';
import SelectMenu from '../../components/SelectMenu';
import { IconReview } from '../../components/icons';

const RATING_WORDS = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Excellent',
};

function Stars({ value, onChange }) {
  return <StarPicker value={value} onChange={onChange} />;
}

export default function ReviewListPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    charging_session: '',
    rating: 5,
    title: '',
    comment: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ rating: 5, title: '', comment: '' });
  const [deleteId, setDeleteId] = useState(null);

  const { data: reviewsData, isLoading, isError, refetch } = useQuery({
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

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => updateReview(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setEditingId(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setDeleteId(null);
    },
  });

  const startEdit = (review) => {
    setEditingId(review.id);
    setEditForm({
      rating: review.rating,
      title: review.title || '',
      comment: review.comment || '',
    });
  };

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

            <div className="vw-case-step">
              <span className="vw-case-step-num">1</span>
              <div className="vw-case-step-body">
                <label className="vw-form-group">
                  <span className="vw-label">Charging session</span>
                  <SelectMenu
                    value={form.charging_session}
                    onChange={(v) => setForm({ ...form, charging_session: v })}
                    placeholder="Choose session"
                    options={reviewableSessions.map((session) => ({
                      value: String(session.id),
                      label: `#${session.id} - ${session.station_name || 'Station'}`,
                      hint: formatDate(session.start_time),
                    }))}
                  />
                </label>
              </div>
            </div>

            <div className="vw-case-step">
              <span className="vw-case-step-num">2</span>
              <div className="vw-case-step-body">
                <span className="vw-label">Your rating {form.rating > 0 && <em className="vw-case-optional">— {RATING_WORDS[form.rating]}</em>}</span>
                <div style={{ marginTop: 8 }}>
                  <Stars value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
                </div>
              </div>
            </div>

            <div className="vw-case-step">
              <span className="vw-case-step-num">3</span>
              <div className="vw-case-step-body">
                <label className="vw-form-group">
                  <span className="vw-label">Title <em className="vw-case-optional">(optional)</em></span>
                  <input className="vw-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Optional title" />
                </label>
                <label className="vw-form-group">
                  <span className="vw-label">Comment</span>
                  <textarea className="vw-textarea" rows="5" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="How was the station?" />
                </label>
              </div>
            </div>

            {createMutation.isError && <div className="vw-alert vw-alert-danger" role="alert">Could not submit the review. Try another completed session.</div>}
            <button className="vw-btn vw-btn-primary" disabled={!canSubmit || createMutation.isPending}>
              {createMutation.isPending ? 'Posting...' : 'Post review'}
            </button>
          </div>
        </form>

        <section className="vw-customer-list">
          {isError ? (
            <ErrorState message="We couldn't load your reviews." onRetry={() => refetch()} />
          ) : isLoading ? (
            <LoadingState />
          ) : reviews.length === 0 ? (
            <EmptyState title="No reviews yet." description="Your station feedback will appear here." icon={<IconReview size={34} />} />
          ) : reviews.map((review) => (
            <article key={review.id} className="vw-feed-item">
              <div className="vw-feed-content">
                {editingId === review.id ? (
                  <>
                    <label className="vw-form-group">
                      <span className="vw-label">Rating</span>
                      <Stars value={editForm.rating} onChange={(rating) => setEditForm({ ...editForm, rating })} />
                    </label>
                    <input
                      className="vw-input"
                      style={{ marginBottom: 8 }}
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder="Optional title"
                    />
                    <textarea
                      className="vw-textarea"
                      rows="4"
                      value={editForm.comment}
                      onChange={(e) => setEditForm({ ...editForm, comment: e.target.value })}
                      placeholder="How was the station?"
                    />
                    {updateMutation.isError && updateMutation.variables?.id === review.id && (
                      <div className="vw-alert vw-alert-danger" role="alert">Could not save changes.</div>
                    )}
                    <div className="vw-inline-actions" style={{ marginTop: 8 }}>
                      <button
                        className="vw-btn vw-btn-primary vw-btn-sm"
                        disabled={!editForm.comment.trim() || updateMutation.isPending}
                        onClick={() => updateMutation.mutate({
                          id: review.id,
                          data: {
                            rating: editForm.rating,
                            title: editForm.title.trim(),
                            comment: editForm.comment.trim(),
                          },
                        })}
                      >
                        Save
                      </button>
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <>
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
                    <div className="vw-inline-actions">
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => startEdit(review)}>
                        Edit
                      </button>
                      <button
                        className="vw-btn vw-btn-ghost is-danger vw-btn-sm"
                        onClick={() => setDeleteId(review.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete Review"
        message="This review will be permanently removed. Continue?"
        confirmLabel="Delete"
        onConfirm={() => deleteMutation.mutate(deleteId)}
        onCancel={() => setDeleteId(null)}
        variant="danger"
      />
    </div>
  );
}
