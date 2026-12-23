import { useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addFavorite, getStation, removeFavorite } from '../../api/stations';
import { createBooking } from '../../api/bookings';
import { getStationReviews, submitStationReview } from '../../api/reviews';
import { getVehicles } from '../../api/vehicles';
import { StarPicker, StarRating } from '../../components/StarRating';
import SelectMenu from '../../components/SelectMenu';
import { StatusBadge, LoadingState } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/Toast';
import {
  IconArrowLeft, IconClock, IconHeart, IconMapPin, IconUser,
} from '../../components/icons';

export default function StationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [bookingForm, setBookingForm] = useState({
    connector: '',
    vehicle: '',
    start_time: '',
    notes: '',
  });

  const { data: station, isLoading, error } = useQuery({
    queryKey: ['station', id],
    queryFn: () => getStation(id).then((r) => r.data),
  });

  const { data: vehiclesData } = useQuery({
    queryKey: ['vehicles', 'station-booking'],
    queryFn: () => getVehicles().then((r) => r.data),
  });

  const { data: reviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ['station-reviews', id],
    queryFn: () => getStationReviews(id).then((r) => r.data),
  });

  const myReview = useMemo(
    () => (reviews || []).find((review) => review.driver === user?.id),
    [reviews, user],
  );

  // Draft follows the server copy until the user edits, then local changes win.
  const [reviewDraft, setReviewDraft] = useState(null);
  const reviewRating = reviewDraft ? reviewDraft.rating : (myReview?.rating ?? 0);
  const reviewComment = reviewDraft ? reviewDraft.comment : (myReview?.comment ?? '');

  const reviewMutation = useMutation({
    mutationFn: (payload) => submitStationReview(id, payload),
    onSuccess: () => {
      setReviewDraft(null);
      queryClient.invalidateQueries({ queryKey: ['station-reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['station', id] });
      queryClient.invalidateQueries({ queryKey: ['stations'] });
    },
  });

  const bookingMutation = useMutation({
    mutationFn: createBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setBookingForm({ connector: '', vehicle: '', start_time: '', notes: '' });
    },
  });

  const isFavorite = Boolean(station?.is_favorite);
  const toast = useToast();
  const favoriteMutation = useMutation({
    mutationFn: () => (isFavorite ? removeFavorite(id) : addFavorite(id)),
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['station', id] });
      queryClient.invalidateQueries({ queryKey: ['favorite-stations'] });
      toast.success(data.is_favorite ? 'Added to favorites.' : 'Removed from favorites.');
    },
    onError: () => toast.error('Could not update favorites. Try again.'),
  });

  const connectors = station?.connectors || [];
  const vehicles = vehiclesData?.results || [];
  const availableConnectors = connectors.filter((connector) => (
    connector.status === 'available' || connector.status === 'active'
  ));

  const bookingPayload = useMemo(() => ({
    station: Number(id),
    connector: bookingForm.connector ? Number(bookingForm.connector) : undefined,
    vehicle: bookingForm.vehicle ? Number(bookingForm.vehicle) : undefined,
    start_time: bookingForm.start_time ? new Date(bookingForm.start_time).toISOString() : undefined,
    notes: bookingForm.notes.trim(),
  }), [bookingForm, id]);

  const canBook = Boolean(bookingPayload.connector && bookingPayload.start_time);
  const canSubmitReview = reviewRating > 0;

  const submitBooking = (event) => {
    event.preventDefault();
    if (canBook) bookingMutation.mutate(bookingPayload);
  };

  const submitReview = (event) => {
    event.preventDefault();
    if (canSubmitReview && !reviewMutation.isPending) {
      reviewMutation.mutate({
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
    }
  };

  if (isLoading) return <div className="vw-page-container"><LoadingState /></div>;
  if (error) {
    return (
      <div className="vw-page-container">
        <div className="vw-alert vw-alert-danger">Failed to load station details.</div>
        <Link to="/stations" className="vw-btn vw-btn-ghost"><IconArrowLeft size={16} /> Back to stations</Link>
      </div>
    );
  }

  return (
    <div className="vw-page-container">
      <Link to="/stations" className="vw-btn vw-btn-ghost" style={{ marginBottom: 'var(--vw-space-4)', alignSelf: 'flex-start' }}>
        <IconArrowLeft size={16} /> All stations
      </Link>

      <div className="vw-station-hero-wrap">
        {station.image ? (
          <img src={station.image} alt={station.name} className="vw-station-hero" />
        ) : (
          <div className="vw-station-hero vw-station-hero-fallback">
            <svg viewBox="0 0 24 24" width="72" height="72"><path d="M13 2 4.5 13.5h5L10 22l8.5-11.5h-5L13 2z" fill="#fff" opacity="0.35" /></svg>
          </div>
        )}
        <div className="vw-station-hero-overlay">
          <div className="vw-station-hero-text">
            <h1>{station.name}</h1>
            <p>
              <IconMapPin size={14} /> {station.address}, {station.city}
            </p>
            <div className="vw-station-hero-meta">
              <StatusBadge status={station.status} />
              <span className="vw-hero-rating-chip">
                <StarRating value={station.avg_rating || 0} size={12} />
                {station.avg_rating != null ? Number(station.avg_rating).toFixed(1) : 'New'}
                <em>({station.review_count})</em>
              </span>
            </div>
          </div>
          <button
            type="button"
            className={`vw-favorite-btn${isFavorite ? ' is-active' : ''}`}
            onClick={() => favoriteMutation.mutate()}
            disabled={favoriteMutation.isPending}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Remove ${station.name} from favorites` : `Add ${station.name} to favorites`}
            title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <IconHeart size={18} />
          </button>
        </div>
      </div>

      <div className="vw-station-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--vw-space-5)' }}>
          {station.description && (
            <div className="vw-card">
              <div className="vw-card-body">
                <span className="vw-label">About</span>
                <p style={{ margin: 'var(--vw-space-2) 0 0' }}>{station.description}</p>
              </div>
            </div>
          )}

          {connectors.length > 0 && (
            <div className="vw-card">
              <div className="vw-card-body">
                <span className="vw-label" style={{ marginBottom: 'var(--vw-space-3)', display: 'block' }}>Connectors</span>
                <div className="vw-connector-grid">
                  {connectors.map((c) => (
                    <div key={c.id} className="vw-card" style={{ background: 'var(--vw-bg)' }}>
                      <div className="vw-card-body">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--vw-space-2)' }}>
                          <strong style={{ textTransform: 'capitalize' }}>{c.connector_type?.replace('_', ' ')}</strong>
                          <StatusBadge status={c.status} />
                        </div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)' }}>
                          {c.power_kw} kW &middot; ${Number(c.price_per_kwh).toFixed(2)}/kWh
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="vw-card" id="reviews">
            <div className="vw-card-body">
              <span className="vw-label" style={{ display: 'block' }}>Ratings &amp; Reviews</span>

              <div className="vw-reviews-summary">
                <span className="vw-reviews-summary-value">
                  {station.avg_rating != null ? Number(station.avg_rating).toFixed(1) : '—'}
                </span>
                <div>
                  <StarRating value={station.avg_rating || 0} size={16} />
                  <div className="vw-reviews-count">
                    {station.review_count} {station.review_count === 1 ? 'review' : 'reviews'}
                  </div>
                </div>
              </div>

              {!reviewsLoading && (!reviews || reviews.length === 0) && (
                <p className="vw-review-empty">No reviews yet. Be the first to rate this station.</p>
              )}

              {user ? (
                <form className="vw-review-form" onSubmit={submitReview}>
                  <div className="vw-form-group">
                    <span className="vw-label">{myReview ? 'Update your rating' : 'Your rating'}</span>
                    <StarPicker
                      value={reviewRating}
                      onChange={(n) => setReviewDraft({ rating: n, comment: reviewComment })}
                      disabled={reviewMutation.isPending}
                    />
                  </div>
                  <textarea
                    className="vw-textarea"
                    rows="3"
                    maxLength="2000"
                    placeholder="Share your experience at this station (optional)"
                    value={reviewComment}
                    onChange={(e) => setReviewDraft({ rating: reviewRating, comment: e.target.value })}
                  />
                  {reviewMutation.isSuccess && (
                    <div className="vw-alert vw-alert-success">
                      {myReview ? 'Your review was updated.' : 'Thanks! Your review was posted.'}
                    </div>
                  )}
                  {reviewMutation.isError && (
                    <div className="vw-alert vw-alert-danger">
                      {reviewMutation.error?.response?.status === 401 ? (
                        <>Your session expired. <Link to="/login">Log in</Link> again to save your review.</>
                      ) : (
                        'Could not save your review. Please try again.'
                      )}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="vw-btn vw-btn-primary vw-btn-sm"
                    disabled={!canSubmitReview || reviewMutation.isPending}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {reviewMutation.isPending ? 'Saving...' : myReview ? 'Update review' : 'Submit review'}
                  </button>
                </form>
              ) : (
                <div className="vw-login-rate">
                  <StarPicker value={0} onChange={() => navigate('/login')} />
                  <p>Click a star to rate — you&apos;ll be asked to log in first.</p>
                  <Link to="/login" className="vw-btn vw-btn-primary vw-btn-sm">Log in to rate</Link>
                </div>
              )}

              <div className="vw-reviews-list">
                {reviewsLoading ? (
                  <LoadingState />
                ) : !reviews || reviews.length === 0 ? null : (
                  reviews.map((review) => (
                    <div key={review.id} className="vw-review-item">
                      <div className="vw-review-head">
                        <StarRating value={review.rating} />
                        <span className="vw-review-date">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="vw-review-author">{review.driver_email}</div>
                      {review.comment && <p className="vw-review-comment">{review.comment}</p>}
                      {review.owner_response && (
                        <div className="vw-review-response">
                          <strong>Owner response:</strong> {review.owner_response}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <aside className="vw-station-side">
          <div className="vw-card">
            <div className="vw-card-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--vw-space-4)' }}>
                <div>
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconClock size={14} /> Hours</span>
                  <div style={{ color: 'var(--vw-text)', fontWeight: 500, marginTop: 'var(--vw-space-1)' }}>
                    {station.opening_time && station.closing_time
                      ? `${station.opening_time} - ${station.closing_time}`
                      : '24/7'}
                  </div>
                </div>
                <div>
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconMapPin size={14} /> Location</span>
                  <div style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)', marginTop: 'var(--vw-space-1)' }}>
                    {station.address || station.city}
                  </div>
                </div>
                <div>
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconUser size={14} /> Owner</span>
                  <div style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)', marginTop: 'var(--vw-space-1)' }}>
                    {station.owner_name || station.owner_email || 'VoltWay network'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form className="vw-card vw-booking-panel" onSubmit={submitBooking}>
            <div className="vw-card-body">
              <h2 className="vw-panel-title">Book a charger</h2>
              <label className="vw-form-group">
                <span className="vw-label">Connector</span>
                <SelectMenu
                  value={bookingForm.connector}
                  onChange={(v) => setBookingForm({ ...bookingForm, connector: v })}
                  placeholder="Choose connector"
                  options={availableConnectors.map((connector) => ({
                    value: String(connector.id),
                    label: `${connector.connector_type?.replace('_', ' ')} - ${connector.power_kw} kW`,
                    hint: `$${Number(connector.price_per_kwh).toFixed(2)}/kWh`,
                  }))}
                />
                {availableConnectors.length === 0 && <div className="vw-form-hint">No available connectors right now.</div>}
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Vehicle</span>
                <SelectMenu
                  value={bookingForm.vehicle}
                  onChange={(v) => setBookingForm({ ...bookingForm, vehicle: v })}
                  placeholder="No vehicle selected"
                  options={vehicles.map((vehicle) => ({
                    value: String(vehicle.id),
                    label: `${vehicle.make} ${vehicle.model}`,
                    hint: vehicle.license_plate || undefined,
                  }))}
                />
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Start time</span>
                <input
                  type="datetime-local"
                  className="vw-input"
                  value={bookingForm.start_time}
                  onChange={(e) => setBookingForm({ ...bookingForm, start_time: e.target.value })}
                />
                <span className="vw-form-hint">
                  One hour per booking, inside the station&apos;s hours
                  {station.opening_time && station.closing_time ? ` (${station.opening_time} - ${station.closing_time})` : ''}.
                </span>
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Notes</span>
                <textarea
                  className="vw-textarea"
                  rows="3"
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  placeholder="Optional instructions"
                />
              </label>
              {bookingMutation.isSuccess && <div className="vw-alert vw-alert-success" role="status">Booking created successfully. Manage it from <Link to="/bookings">My Bookings</Link>.</div>}
              {bookingMutation.isError && (
                <div className="vw-alert vw-alert-danger" role="alert">
                  {bookingMutation.error?.response?.data?.detail
                    || 'Could not create this booking. Please try another time or connector.'}
                </div>
              )}
              <button className="vw-btn vw-btn-primary" disabled={!canBook || bookingMutation.isPending || availableConnectors.length === 0}>
                {bookingMutation.isPending ? 'Booking...' : 'Book charger'}
              </button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
