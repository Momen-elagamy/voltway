import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerReviews, respondToReview, getReviewStats } from '../../api/owner';
import SelectMenu from '../../components/SelectMenu';
import { StarRating } from '../../components/StarRating';
import { IconReview } from '../../components/icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/ui';
import { useUi } from '../../lib/ui/UiContext';

const RATING_FILTERS = [
  { value: '', label: 'All ratings' },
  { value: '5', label: '5 stars', color: 'var(--vw-success)' },
  { value: '4', label: '4 stars', color: '#84cc16' },
  { value: '3', label: '3 stars', color: 'var(--vw-warning)' },
  { value: '2', label: '2 stars', color: 'var(--vw-warning)' },
  { value: '1', label: '1 star', color: 'var(--vw-danger)' },
];

const AVATAR_COLORS = ['var(--vw-primary)', '#2563eb', 'var(--vw-warning)', '#7c3aed', '#be185d', '#0e7490'];

function avatarColor(email) {
  let hash = 0;
  for (let i = 0; i < (email || '').length; i += 1) hash = (hash * 31 + email.charCodeAt(i)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export default function OwnerReviewsPage() {
  const {t, tf, dir, tl} = useUi();
  const queryClient = useQueryClient();
  const [ratingFilter, setRatingFilter] = useState('');
  const [respondingTo, setRespondingTo] = useState(null);
  const [responseText, setResponseText] = useState('');

  const { data: stats } = useQuery({
    queryKey: ['owner', 'review-stats'],
    queryFn: () => getReviewStats().then((r) => r.data),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['owner', 'reviews', ratingFilter],
    queryFn: () => getOwnerReviews(ratingFilter ? { rating: ratingFilter } : {}).then((r) => r.data),
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, response }) => respondToReview(id, { response }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner', 'reviews'] });
      setRespondingTo(null);
      setResponseText('');
    },
  });

  const reviews = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <h1 className="vw-page-title">
            <IconReview size={20} /> {t('Reviews')}
            <span className="vw-map-count">{data?.count ?? reviews.length}</span>
          </h1>
          <div style={{ minWidth: 180 }}>
            <SelectMenu
              value={ratingFilter}
              onChange={setRatingFilter}
              options={RATING_FILTERS}
              placeholder={t('All ratings')}
              searchable={false}
            />
          </div>
        </div>
      </div>

      {stats && (
        <div className="vw-stats-grid" style={{ marginBottom: 16 }}>
          <div className="vw-stat-card">
            <div className="vw-stat-card-header">
              <span className="vw-stat-label">{t('Average Rating')}</span>
              <span className="vw-stat-icon"><IconReview size={18} /></span>
            </div>
            <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>
              {stats.average_rating ? Number(stats.average_rating).toFixed(2) : '—'}
            </div>
          </div>
          <div className="vw-stat-card" style={{ gridColumn: 'span 3' }}>
            <div className="vw-stat-card-header">
              <span className="vw-stat-label">{tf('{n} total reviews', { n: stats.total_reviews || 0 })}</span>
            </div>
            <div style={{ marginTop: 8 }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.distribution?.[String(star)] || 0;
                const total = stats.total_reviews || 1;
                const hue = star >= 4 ? 'var(--vw-success)' : star === 3 ? 'var(--vw-warning)' : 'var(--vw-danger)';
                return (
                  <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ width: 34 }}>{star} ★</span>
                    <div style={{ flex: 1, height: 8, backgroundColor: 'var(--vw-bg)', borderRadius: 4 }}>
                      <div style={{ width: `${(count / total) * 100}%`, height: '100%', backgroundColor: hue, borderRadius: 4 }} />
                    </div>
                    <span style={{ width: 30, textAlign: 'right', fontSize: '0.85rem' }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {isError ? (
        <div className="vw-card"><ErrorState message={t('Couldn\'t load data.')} onRetry={() => refetch()} /></div>
      ) : isLoading ? <LoadingState /> : reviews.length === 0 ? (
        <div className="vw-card">
          <EmptyState title={t('No reviews yet')} description={t('Driver feedback will appear here.')} />
        </div>
      ) : (
        <div className="vw-app-list">
          {reviews.map((r) => (
            <article key={r.id} className="vw-app-card" style={{ alignItems: 'flex-start' }}>
              <span className="vw-user-avatar" style={{ background: avatarColor(r.driver_email) }}>
                {(r.driver_email || '?').slice(0, 2).toUpperCase()}
              </span>

              <div className="vw-app-main">
                <div className="vw-owner-row-titlerow">
                  <strong>{tl(r.title) || tf('{n}/5 review', { n: r.rating })}</strong>
                  <StarRating value={r.rating} size={13} />
                  <small>{new Date(r.created_at).toLocaleDateString()}</small>
                </div>
                <div className="vw-app-meta">
                  <small>{r.driver_email}</small>
                  {tl(r.station_name) && <span>{tl(r.station_name)}</span>}
                </div>
                {tl(r.comment) && <p className="vw-review-comment">{tl(r.comment)}</p>}

                {tl(r.owner_response) ? (
                  <div className="vw-owner-response-box">
                    <strong>{t('Your response:')}</strong> {tl(r.owner_response)}
                  </div>
                ) : respondingTo === r.id ? (
                  <div className="vw-response-inline">
                    <textarea
                      className="vw-textarea"
                      rows={2}
                      value={responseText}
                      onChange={(e) => setResponseText(e.target.value)}
                      placeholder={t('Write a professional response...')}
                    />
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => { setRespondingTo(null); setResponseText(''); }}>{t('Cancel')}</button>
                      <button
                        className="vw-btn vw-btn-primary vw-btn-sm"
                        onClick={() => respondMutation.mutate({ id: r.id, response: responseText })}
                        disabled={!responseText.trim()}
                      >
                        Send
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="vw-btn vw-btn-outline vw-btn-sm"
                    onClick={() => { setRespondingTo(r.id); setResponseText(''); }}
                  >
                    Reply
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
