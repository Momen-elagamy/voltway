import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createReview, getReviews, updateReview, deleteReview } from '../../api/reviews';
import { getSessions } from '../../api/sessions';
import { EmptyState, ErrorState, LoadingState, PageHeader, ConfirmDialog } from '../../components/ui';
import { StarPicker } from '../../components/StarRating';
import { formatDate } from '../../lib/format';
import SelectMenu from '../../components/SelectMenu';
import { IconReview } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const RATING_KEYS = {
  1: 'rev.rating1',
  2: 'rev.rating2',
  3: 'rev.rating3',
  4: 'rev.rating4',
  5: 'rev.rating5',
};

function Stars({ value, onChange }) {
  return <StarPicker value={value} onChange={onChange} />;
}

export default function ReviewListPage() {
  const {t, dir, lang, tl} = useUi();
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
    <div className="vw-page-container vw-customer-workspace" dir={dir}>
      <PageHeader
        title={t('rev.title')}
        subtitle={t('rev.subtitle')}
      />

      <div className="vw-support-grid">
        <form className="vw-card vw-support-form" onSubmit={submit}>
          <div className="vw-card-body">
            <h2 className="vw-panel-title">{t('rev.reviewACharge')}</h2>

            <div className="vw-case-step">
              <span className="vw-case-step-num">1</span>
              <div className="vw-case-step-body">
                <label className="vw-form-group">
                  <span className="vw-label">{t('rev.chargingSession')}</span>
                  <SelectMenu
                    value={form.charging_session}
                    onChange={(v) => setForm({ ...form, charging_session: v })}
                    placeholder={t('rev.chooseSession')}
                    options={reviewableSessions.map((session) => ({
                      value: String(session.id),
                      label: `#${session.id} - ${tl(session.station_name) || t('rev.station')}`,
                      hint: formatDate(session.start_time, lang),
                    }))}
                  />
                </label>
              </div>
            </div>

            <div className="vw-case-step">
              <span className="vw-case-step-num">2</span>
              <div className="vw-case-step-body">
                <span className="vw-label">{t('rev.yourRating')} {form.rating > 0 && <em className="vw-case-optional">- {t(RATING_KEYS[form.rating])}</em>}</span>
                <div style={{ marginTop: 8 }}>
                  <Stars value={form.rating} onChange={(rating) => setForm({ ...form, rating })} />
                </div>
              </div>
            </div>

            <div className="vw-case-step">
              <span className="vw-case-step-num">3</span>
              <div className="vw-case-step-body">
                <label className="vw-form-group">
                  <span className="vw-label">{t('rev.titleLabel')} <em className="vw-case-optional">{t('rev.optional')}</em></span>
                  <input className="vw-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder={t('rev.optionalTitle')} />
                </label>
                <label className="vw-form-group">
                  <span className="vw-label">{t('rev.comment')}</span>
                  <textarea className="vw-textarea" rows="5" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder={t('rev.commentPlaceholder')} />
                </label>
              </div>
            </div>

            {createMutation.isError && <div className="vw-alert vw-alert-danger" role="alert">{t('rev.submitFailed')}</div>}
            <button className="vw-btn vw-btn-primary" disabled={!canSubmit || createMutation.isPending}>
              {createMutation.isPending ? t('rev.posting') : t('rev.post')}
            </button>
          </div>
        </form>

        <section className="vw-customer-list">
          {isError ? (
            <ErrorState message={t('rev.loadFailed')} onRetry={() => refetch()} />
          ) : isLoading ? (
            <LoadingState />
          ) : reviews.length === 0 ? (
            <EmptyState title={t('rev.empty')} description={t('rev.emptyHint')} icon={<IconReview size={34} />} />
          ) : reviews.map((review) => (
            <article key={review.id} className="vw-feed-item">
              <div className="vw-feed-content">
                {editingId === review.id ? (
                  <>
                    <label className="vw-form-group">
                      <span className="vw-label">{t('rev.rating')}</span>
                      <Stars value={editForm.rating} onChange={(rating) => setEditForm({ ...editForm, rating })} />
                    </label>
                    <input
                      className="vw-input"
                      style={{ marginBottom: 8 }}
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      placeholder={t('rev.optionalTitle')}
                    />
                    <textarea
                      className="vw-textarea"
                      rows="4"
                      value={editForm.comment}
                      onChange={(e) => setEditForm({ ...editForm, comment: e.target.value })}
                      placeholder={t('rev.commentPlaceholder')}
                    />
                    {updateMutation.isError && updateMutation.variables?.id === review.id && (
                      <div className="vw-alert vw-alert-danger" role="alert">{t('rev.saveFailed')}</div>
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
                        {t('rev.save')}
                      </button>
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setEditingId(null)}>
                        {t('common.cancel')}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="vw-feed-head">
                      <h2>{tl(review.title) || tl(review.station_name) || t('rev.stationReview')}</h2>
                      <div className="vw-rating-pill">{review.rating}/5</div>
                    </div>
                    <p>{tl(review.comment) || t('rev.noComment')}</p>
                    {review.owner_response && <p className="vw-resolution">{t('rev.ownerResponse')} {tl(review.owner_response)}</p>}
                    <div className="vw-feed-meta">
                      <span>{tl(review.station_name) || `${t('rev.station')} #${review.station}`}</span>
                      <span>{formatDate(review.created_at, lang)}</span>
                    </div>
                    <div className="vw-inline-actions">
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => startEdit(review)}>
                        {t('rev.edit')}
                      </button>
                      <button
                        className="vw-btn vw-btn-ghost is-danger vw-btn-sm"
                        onClick={() => setDeleteId(review.id)}
                      >
                        {t('rev.delete')}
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
        title={t('rev.deleteTitle')}
        message={t('rev.deleteBody')}
        confirmLabel={t('rev.delete')}
        onConfirm={() => deleteMutation.mutate(deleteId)}
        onCancel={() => setDeleteId(null)}
        variant="danger"
      />
    </div>
  );
}
