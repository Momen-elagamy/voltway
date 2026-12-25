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
import { useUi } from '../../lib/ui/UiContext';
import { formatDate } from '../../lib/format';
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
  const {t, dir, lang, tl} = useUi();
  const favoriteMutation = useMutation({
    mutationFn: () => (isFavorite ? removeFavorite(id) : addFavorite(id)),
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['station', id] });
      queryClient.invalidateQueries({ queryKey: ['favorite-stations'] });
      toast.success(data.is_favorite ? t('sd.favAdded') : t('sd.favRemoved'));
    },
    onError: () => toast.error(t('sd.favFailed')),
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
        <div className="vw-alert vw-alert-danger">{t('sd.failed')}</div>
        <Link to="/stations" className="vw-btn vw-btn-ghost"><IconArrowLeft size={16} /> {t('sd.back')}</Link>
      </div>
    );
  }

  return (
    <div className="vw-page-container" dir={dir}>
      <Link to="/stations" className="vw-btn vw-btn-ghost" style={{ marginBottom: 'var(--vw-space-4)', alignSelf: 'flex-start' }}>
        <IconArrowLeft size={16} /> {t('sd.allStations')}
      </Link>

      <div className="vw-station-hero-wrap">
        {station.image ? (
          <img src={station.image} alt={tl(station.name)} className="vw-station-hero" />
        ) : (
          <div className="vw-station-hero vw-station-hero-fallback">
            <svg viewBox="0 0 24 24" width="72" height="72"><path d="M13 2 4.5 13.5h5L10 22l8.5-11.5h-5L13 2z" fill="#fff" opacity="0.35" /></svg>
          </div>
        )}
        <div className="vw-station-hero-overlay">
          <div className="vw-station-hero-text">
            <h1>{tl(station.name)}</h1>
            <p>
              <IconMapPin size={14} /> <span dir="ltr">{station.city && !String(station.address || '').includes(station.city)
                ? `${tl(station.address)}, ${tl(station.city)}`
                : tl(station.address)}</span>
            </p>
            <div className="vw-station-hero-meta">
              <StatusBadge status={station.status} />
              <span className="vw-hero-rating-chip" dir="ltr">
                <StarRating value={station.avg_rating || 0} size={12} />
                {station.avg_rating != null ? Number(station.avg_rating).toFixed(1) : t('sd.new')}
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
            aria-label={isFavorite ? `${t('sd.favRemove')} - ${tl(station.name)}` : `${t('sd.favAdd')} - ${tl(station.name)}`}
            title={isFavorite ? t('sd.favRemove') : t('sd.favAdd')}
          >
            <IconHeart size={18} />
          </button>
        </div>
      </div>

      <div className="vw-station-detail-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--vw-space-5)' }}>
          {(tl(station.description) || tl(station.description_ar)) && (
            <div className="vw-card">
              <div className="vw-card-body">
                <span className="vw-label">{t('sd.about')}</span>
                <p style={{ margin: 'var(--vw-space-2) 0 0' }}>
                  {lang === 'ar' && tl(station.description_ar) ? tl(station.description_ar) : tl(station.description)}
                </p>
              </div>
            </div>
          )}

          {connectors.length > 0 && (
            <div className="vw-card">
              <div className="vw-card-body">
                <span className="vw-label" style={{ marginBottom: 'var(--vw-space-3)', display: 'block' }}>{t('sd.connectors')}</span>
                <div className="vw-connector-grid">
                  {connectors.map((c) => (
                    <div key={c.id} className="vw-card" style={{ background: 'var(--vw-bg)' }}>
                      <div className="vw-card-body">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--vw-space-2)' }}>
                          <strong style={{ textTransform: 'capitalize' }}>{c.connector_type?.replace('_', ' ')}</strong>
                          <StatusBadge status={c.status} />
                        </div>
                        <div dir="ltr" style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)', textAlign: 'start' }}>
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
              <span className="vw-label" style={{ display: 'block' }}>{t('sd.reviews')}</span>

              <div className="vw-reviews-summary">
                <span className="vw-reviews-summary-value">
                  {station.avg_rating != null ? Number(station.avg_rating).toFixed(1) : '—'}
                </span>
                <div>
                  <StarRating value={station.avg_rating || 0} size={16} />
                  <div className="vw-reviews-count">
                    {station.review_count} {station.review_count === 1 ? t('sd.reviewOne') : t('sd.reviewMany')}
                  </div>
                </div>
              </div>

              {!reviewsLoading && (!reviews || reviews.length === 0) && (
                <p className="vw-review-empty">{t('sd.noReviews')}</p>
              )}

              {user ? (
                <form className="vw-review-form" onSubmit={submitReview}>
                  <div className="vw-form-group">
                    <span className="vw-label">{myReview ? t('sd.updateRating') : t('sd.yourRating')}</span>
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
                    placeholder={t('sd.reviewPlaceholder')}
                    value={reviewComment}
                    onChange={(e) => setReviewDraft({ rating: reviewRating, comment: e.target.value })}
                  />
                  {reviewMutation.isSuccess && (
                    <div className="vw-alert vw-alert-success">
                      {myReview ? t('sd.reviewUpdated') : t('sd.reviewPosted')}
                    </div>
                  )}
                  {reviewMutation.isError && (
                    <div className="vw-alert vw-alert-danger">
                      {reviewMutation.error?.response?.status === 401 ? (
                        <>{t('sd.sessionExpired')} <Link to="/login">{t('sd.loginAgain')}</Link> {t('sd.loginAgainTail')}</>
                      ) : (
                        t('sd.reviewFailed')
                      )}
                    </div>
                  )}
                  <button
                    type="submit"
                    className="vw-btn vw-btn-secondary vw-btn-sm"
                    disabled={!canSubmitReview || reviewMutation.isPending}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {reviewMutation.isPending ? t('sd.saving') : myReview ? t('sd.updateReview') : t('sd.submitReview')}
                  </button>
                </form>
              ) : (
                <div className="vw-login-rate">
                  <StarPicker value={0} onChange={() => navigate('/login')} />
                  <p>{t('sd.clickStar')}</p>
                  <Link to="/login" className="vw-btn vw-btn-secondary vw-btn-sm">{t('sd.loginToRate')}</Link>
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
                          {formatDate(review.created_at, lang)}
                        </span>
                      </div>
                      <div className="vw-review-author">{review.driver_email}</div>
                      {review.comment && <p className="vw-review-comment">{tl(review.comment)}</p>}
                      {review.owner_response && (
                        <div className="vw-review-response">
                          <strong>{t('sd.ownerResponse')}</strong> {tl(review.owner_response)}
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
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconClock size={14} /> {t('sd.hours')}</span>
                  <div dir="ltr" style={{ color: 'var(--vw-text)', fontWeight: 500, marginTop: 'var(--vw-space-1)' }}>
                    {station.opening_time && station.closing_time
                      ? `${station.opening_time} - ${station.closing_time}`
                      : '24/7'}
                  </div>
                </div>
                <div>
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconMapPin size={14} /> {t('sd.location')}</span>
                  <div dir="ltr" style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)', marginTop: 'var(--vw-space-1)', textAlign: 'start' }}>
                    {tl(station.address) || tl(station.city)}
                  </div>
                </div>
                <div>
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconUser size={14} /> {t('sd.owner')}</span>
                  <div style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)', marginTop: 'var(--vw-space-1)' }}>
                    {tl(station.owner_name) || station.owner_email || t('sd.network')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form className="vw-card vw-booking-panel" onSubmit={submitBooking}>
            <div className="vw-card-body">
              <h2 className="vw-panel-title">{t('sd.bookTitle')}</h2>
              <label className="vw-form-group">
                <span className="vw-label">{t('sd.connector')}</span>
                <SelectMenu
                  value={bookingForm.connector}
                  onChange={(v) => setBookingForm({ ...bookingForm, connector: v })}
                  placeholder={t('sd.chooseConnector')}
                  options={availableConnectors.map((connector) => ({
                    value: String(connector.id),
                    label: `${connector.connector_type?.replace('_', ' ')} - ${connector.power_kw} kW`,
                    hint: `$${Number(connector.price_per_kwh).toFixed(2)}/kWh`,
                  }))}
                />
                {availableConnectors.length === 0 && <div className="vw-form-hint">{t('sd.noConnectors')}</div>}
              </label>
              <label className="vw-form-group">
                <span className="vw-label">{t('sd.vehicle')}</span>
                <SelectMenu
                  value={bookingForm.vehicle}
                  onChange={(v) => setBookingForm({ ...bookingForm, vehicle: v })}
                  placeholder={t('sd.noVehicle')}
                  options={vehicles.map((vehicle) => ({
                    value: String(vehicle.id),
                    label: `${tl(vehicle.make)} ${vehicle.model}`,
                    hint: vehicle.license_plate || undefined,
                  }))}
                />
              </label>
              <label className="vw-form-group">
                <span className="vw-label">{t('sd.startTime')}</span>
                <input
                  type="datetime-local"
                  className="vw-input"
                  value={bookingForm.start_time}
                  onChange={(e) => setBookingForm({ ...bookingForm, start_time: e.target.value })}
                />
                <span className="vw-form-hint">
                  {t('sd.hourRule')}
                  {station.opening_time && station.closing_time ? ` (${station.opening_time} - ${station.closing_time})` : ''}.
                </span>
              </label>
              <label className="vw-form-group">
                <span className="vw-label">{t('sd.notes')}</span>
                <textarea
                  className="vw-textarea"
                  rows="3"
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  placeholder={t('sd.optionalInstructions')}
                />
              </label>
              {bookingMutation.isSuccess && <div className="vw-alert vw-alert-success" role="status">{t('sd.bookingCreated')} <Link to="/bookings">{t('sd.myBookings')}</Link>.</div>}
              {bookingMutation.isError && (
                <div className="vw-alert vw-alert-danger" role="alert">
                  {bookingMutation.error?.response?.data?.detail
                    || t('sd.bookingFailed')}
                </div>
              )}
              <button className="vw-btn vw-btn-primary" disabled={!canBook || bookingMutation.isPending || availableConnectors.length === 0}>
                {bookingMutation.isPending ? t('sd.booking') : t('sd.bookCharger')}
              </button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
