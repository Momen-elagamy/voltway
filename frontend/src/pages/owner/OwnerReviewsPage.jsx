import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOwnerReviews, getReviewStats, respondToReview } from '../../api/owner';
import { LoadingState, EmptyState } from '../../components/ui';
import { IconReview } from '../../components/icons';
import { useState } from 'react';

export default function OwnerReviewsPage() {
  const queryClient = useQueryClient();
  const [respondingTo, setRespondingTo] = useState(null);
  const [responseText, setResponseText] = useState('');

  const { data: stats } = useQuery({
    queryKey: ['owner', 'review-stats'],
    queryFn: () => getReviewStats().then((r) => r.data),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['owner', 'reviews'],
    queryFn: () => getOwnerReviews().then((r) => r.data),
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, response }) => respondToReview(id, { response }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['owner', 'reviews'] }); setRespondingTo(null); setResponseText(''); },
  });

  const reviews = data?.results || [];

  return (
    <div className="vw-page-container">
      <div className="vw-page-header">
        <h1 className="vw-page-title"><IconReview size={20} /> Reviews</h1>
      </div>

      <div className="vw-stats-grid" style={{ marginBottom: 24 }}>
        <div className="vw-stat-card">
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">Average Rating</span>
            <div className="vw-stat-icon"><IconReview size={18} /></div>
          </div>
          <div className="vw-stat-value" style={{ color: 'var(--vw-primary)' }}>{stats?.average_rating || '—'}</div>
        </div>
        <div className="vw-stat-card" style={{ gridColumn: 'span 3' }}>
          <div className="vw-stat-card-header">
            <span className="vw-stat-label">{stats?.total_reviews || 0} total reviews</span>
          </div>
          <div style={{ marginTop: 8 }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats?.distribution?.[String(star)] || 0;
              const total = stats?.total_reviews || 1;
              return (
                <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ width: 30 }}>{star} <IconReview size={12} /></span>
                  <div style={{ flex: 1, height: 8, backgroundColor: 'var(--vw-bg)', borderRadius: 4 }}>
                    <div style={{ width: `${(count / total) * 100}%`, height: '100%', backgroundColor: 'var(--vw-primary)', borderRadius: 4 }} />
                  </div>
                  <span style={{ width: 30, textAlign: 'right', fontSize: '0.85rem' }}>{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {isLoading ? <LoadingState /> : reviews.length === 0 ? (
        <div className="vw-card">
          <EmptyState title="No reviews yet" />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {reviews.map((r) => (
            <div key={r.id} className="vw-card">
              <div className="vw-card-body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <span style={{ fontWeight: 600 }}>{Array.from({ length: r.rating }, (_, i) => <IconReview key={i} size={14} style={{ color: 'var(--vw-primary)' }} />)}{Array.from({ length: 5 - r.rating }, (_, i) => <IconReview key={`empty-${i}`} size={14} style={{ color: 'var(--vw-border)' }} />)}</span>
                    <span style={{ color: 'var(--vw-text-muted)', fontSize: '0.85rem', marginLeft: 8 }}>{r.rating}/5</span>
                  </div>
                  <span style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)' }}>{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--vw-text-muted)', marginBottom: 4 }}>{r.driver_email} · {r.station_name}</div>
                {r.title && <h6 style={{ marginBottom: 4 }}>{r.title}</h6>}
                <p style={{ marginBottom: 8 }}>{r.comment}</p>
                {r.owner_response && (
                  <div style={{ background: 'var(--vw-bg)', borderRadius: 4, padding: 8, fontSize: '0.85rem' }}>
                    <strong>Owner response:</strong> {r.owner_response}
                  </div>
                )}
                {!r.owner_response && (
                  respondingTo === r.id ? (
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <input className="vw-input" style={{ flex: 1 }} value={responseText} onChange={(e) => setResponseText(e.target.value)} placeholder="Write a response..." />
                      <button className="vw-btn vw-btn-primary vw-btn-sm" onClick={() => respondMutation.mutate({ id: r.id, response: responseText })} disabled={!responseText}>Send</button>
                      <button className="vw-btn vw-btn-outline vw-btn-sm" onClick={() => { setRespondingTo(null); setResponseText(''); }}>Cancel</button>
                    </div>
                  ) : (
                    <button className="vw-btn vw-btn-outline vw-btn-sm" style={{ marginTop: 8 }} onClick={() => setRespondingTo(r.id)}>Respond</button>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
