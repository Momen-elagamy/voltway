import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAdminReviews, adminReviewRespond } from '../../api/admin';
import { EmptyState, LoadingState, Modal } from '../../components/ui';
import SelectMenu from '../../components/SelectMenu';
import { useUi } from '../../lib/ui/UiContext';

const RATING_FILTERS = [
  { value: '', label: 'All ratings' },
  { value: '5', label: '5 stars', color: 'var(--vw-success)' },
  { value: '4', label: '4 stars', color: '#84cc16' },
  { value: '3', label: '3 stars', color: 'var(--vw-warning)' },
  { value: '2', label: '2 stars', color: 'var(--vw-warning)' },
  { value: '1', label: '1 star', color: 'var(--vw-danger)' },
];

function StarRating({ rating }) {
  return (
    <span className="vw-text-warning">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  );
}

function ReplyModal({ review, onClose }) {
  const {t, tf, tl} = useUi();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');

  const replyMutation = useMutation({
    mutationFn: () => adminReviewRespond(review.id, text.trim()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
      onClose();
    },
  });

  if (!review) return null;
  return (
    <Modal
      open={Boolean(review)}
      onClose={onClose}
      labelledBy={`reply-title-${review.id}`}
      title={tf('Reply to Review #{n}', { n: review.id })}
    >
        <p className="vw-modal-message">
          {tl(review.station_name)} &middot; <StarRating rating={review.rating} />
          {review.title ? ` &middot; "${tl(review.title)}"` : ''}
        </p>
        <p className="vw-cell-subtitle">{tl(review.comment)}</p>

        <label className="vw-form-group" style={{ display: 'block' }}>
          <span className="vw-label">{t('Official response')}</span>
          <textarea
            className="vw-textarea"
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('Write the response that will be attached to this review...')}
            autoFocus
          />
        </label>

        {replyMutation.isError && (
          <div className="vw-alert vw-alert-danger" role="alert">
            {replyMutation.error?.response?.data?.detail || 'Failed to post the reply.'}
          </div>
        )}

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('Cancel')}</button>
          <button
            type="button"
            className="vw-btn vw-btn-primary"
            disabled={!text.trim() || replyMutation.isPending}
            onClick={() => replyMutation.mutate()}
          >
            {replyMutation.isPending ? 'Posting...' : 'Post Reply'}
          </button>
        </div>
    </Modal>
  );
}

export default function AdminReviewsPage() {
  const {t, dir, tl} = useUi();
  const [ratingFilter, setRatingFilter] = useState('');
  const [replyId, setReplyId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'reviews', ratingFilter],
    queryFn: () => getAdminReviews({
      ...(ratingFilter ? { rating: ratingFilter } : {}),
    }).then(r => r.data),
  });

  const reviews = data?.results || [];
  const replying = reviews.find((r) => r.id === replyId) || null;

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <h1 className="vw-page-title">
          {t('Reviews')}
          <span className="vw-map-count">{data?.count ?? reviews.length}</span>
        </h1>
        <div className="vw-page-filters">
          <SelectMenu
            value={ratingFilter}
            onChange={setRatingFilter}
            options={RATING_FILTERS}
            placeholder={t('All ratings')}
            searchable={false}
          />
        </div>
      </div>

      {isLoading ? <LoadingState /> : reviews.length === 0 ? (
        <EmptyState title={t('No reviews found')} description={t('No reviews match your filters.')} />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th>{t('Station')}</th>
                <th>{t('Driver')}</th>
                <th>{t('Rating')}</th>
                <th>{t('Title')}</th>
                <th>{t('Comment')}</th>
                <th>{t('Owner Response')}</th>
                <th>{t('Date')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td data-label={t('Station')} className="vw-text-primary">{tl(r.station_name)}</td>
                  <td data-label={t('Driver')} className="vw-text-muted">{r.driver_email}</td>
                  <td data-label={t('Rating')}><StarRating rating={r.rating} /></td>
                  <td data-label={t('Title')}>{tl(r.title) || '?'}</td>
                  <td data-label={t('Comment')} className="vw-text-muted" style={{ maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {tl(r.comment) || '—'}
                  </td>
                  <td data-label={t('Owner Response')} className="vw-text-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {tl(r.owner_response) || '—'}
                  </td>
                  <td data-label={t('Date')}>{new Date(r.created_at).toLocaleDateString()}</td>
                  <td data-label="">
                    <button
                      className="vw-btn vw-btn-sm vw-btn-outline"
                      onClick={() => setReplyId(r.id)}
                    >
                      {tl(r.owner_response) ? 'Edit Reply' : 'Reply'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {replying && (
        <ReplyModal review={replying} onClose={() => setReplyId(null)} />
      )}
    </div>
  );
}

