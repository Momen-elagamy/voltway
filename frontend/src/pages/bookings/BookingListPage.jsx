import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getBookings, cancelBooking, confirmBooking } from '../../api/bookings';
import { startSession } from '../../api/sessions';
import { SkeletonList, EmptyState, ErrorState, Badge, ConfirmDialog, Modal, PageHeader } from '../../components/ui';
import { formatDateTime } from '../../lib/format';
import { IconCancel, IconZap } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const STATUS_VARIANTS = {
  pending: 'warning',
  confirmed: 'info',
  active: 'success',
  completed: 'default',
  cancelled: 'danger',
  no_show: 'danger',
};

const STATUS_KEYS = {
  pending: 'status.pending',
  confirmed: 'status.confirmed',
  active: 'status.active',
  completed: 'status.completed',
  cancelled: 'status.cancelled',
  no_show: 'status.no_show',
};

export default function BookingListPage() {
  const {t, dir, lang, tl} = useUi();
  const statusLabel = (s) => (STATUS_KEYS[s] ? t(STATUS_KEYS[s]) : s);
  const queryClient = useQueryClient();
  const [cancelId, setCancelId] = useState(null);
  const [detailId, setDetailId] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => getBookings().then((r) => r.data),
  });

  const cancelMutation = useMutation({
    mutationFn: (id) => cancelBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setCancelId(null);
    },
  });

  const confirmMutation = useMutation({
    mutationFn: (id) => confirmBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  const startMutation = useMutation({
    mutationFn: (booking) =>
      startSession({
        station_id: booking.station,
        connector_id: booking.connector,
        vehicle_id: booking.vehicle || undefined,
        booking_id: booking.id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['stations'] });
    },
  });

  const bookings = data?.results || [];

  return (
    <div className="vw-page-container" dir={dir}>
      <PageHeader
        title={t('bookings.title')}
        subtitle={t('bookings.subtitle')}
        actions={
          <Link to="/stations" className="vw-btn vw-btn-primary">
            {t('bookings.bookCharger')}
          </Link>
        }
      />

      {isError ? (
        <ErrorState
          message={t('bookings.loadFailed')}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <SkeletonList rows={4} card />
      ) : bookings.length === 0 ? (
        <EmptyState
          title={t('bookings.empty')}
          description={t('bookings.emptyHint')}
          action={<Link to="/stations" className="vw-btn vw-btn-primary">{t('bookings.findStation')}</Link>}
        />
      ) : (
        <div className="vw-list-stack">
          {bookings.map((b) => (
            <div key={b.id} className={`vw-card vw-booking-card vw-st-${b.status}`}>
              <div className="vw-card-body">
                <div className="vw-booking-row">
                  <div className="vw-booking-main">
                    <div className="vw-inline-title">
                      <strong>{tl(b.station_name)}</strong>
                      <Badge variant={STATUS_VARIANTS[b.status] || 'default'}>
                        {statusLabel(b.status)}
                      </Badge>
                    </div>
                    <p className="vw-cell-subtitle">
                      {b.connector_type} &middot; {formatDateTime(b.start_time, lang)}
                      {b.end_time ? ` - ${formatDateTime(b.end_time, lang)}` : ''}
                    </p>
                    {b.total_cost > 0 && (
                      <p className="vw-cell-strong">
                        ${Number(b.total_cost).toFixed(2)}
                        {b.energy_delivered_kwh > 0 && ` (${b.energy_delivered_kwh} kWh)`}
                      </p>
                    )}
                  </div>
                  <div className="vw-row-actions">
                    {b.status === 'pending' && (
                      <button
                        className="vw-btn vw-btn-primary"
                        onClick={() => confirmMutation.mutate(b.id)}
                        disabled={confirmMutation.isPending}
                      >
                        {t('bookings.confirm')}
                      </button>
                    )}
                    {(b.status === 'pending' || b.status === 'confirmed') && (
                      <button
                        className="vw-btn vw-btn-ghost is-danger"
                        onClick={() => setCancelId(b.id)}
                      >
                        <IconCancel size={14} /> {t('bookings.cancel')}
                      </button>
                    )}
                    {b.status === 'confirmed' && (
                      <button
                        className="vw-btn vw-btn-secondary"
                        onClick={() => startMutation.mutate(b)}
                        disabled={startMutation.isPending}
                      >
                        <IconZap size={14} /> {t('bookings.start')}
                      </button>
                    )}
                    <button
                      className="vw-btn vw-btn-ghost"
                      onClick={() => setDetailId(b.id)}
                    >
                      {t('bookings.details')}
                    </button>
                  </div>
                </div>
                {confirmMutation.isError && confirmMutation.variables === b.id && (
                  <div className="vw-alert vw-alert-danger" role="alert">
                    {confirmMutation.error?.response?.data?.detail || t('bookings.confirmFailed')}
                  </div>
                )}
                {startMutation.isError && startMutation.variables?.id === b.id && (
                  <div className="vw-alert vw-alert-danger" role="alert">
                    {t('bookings.startFailed')}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelId)}
        title={t('bookings.cancelTitle')}
        message={t('bookings.cancelBody')}
        confirmLabel={t('bookings.cancelConfirm')}
        onConfirm={() => cancelMutation.mutate(cancelId)}
        onCancel={() => setCancelId(null)}
        variant="danger"
      />
      {cancelMutation.isError && (
        <div className="vw-alert vw-alert-danger" role="alert">
          {cancelMutation.error?.response?.data?.detail || t('bookings.cancelFailed')}
        </div>
      )}

      <BookingDetailModal
        booking={bookings.find((b) => b.id === detailId) || null}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}

function BookingDetailModal({ booking, onClose }) {
  const {t, dir, lang, tl} = useUi();
  if (!booking) return null;

  const rows = [
    [t('bookings.station'), booking.station_name],
    [t('bookings.connector'), `${booking.connector_type} (#${booking.connector})`],
    [t('bookings.vehicle'), booking.vehicle ? `#${booking.vehicle}` : t('bookings.notSpecified')],
    [t('bookings.startAt'), formatDateTime(booking.start_time, lang)],
    [t('bookings.endAt'), formatDateTime(booking.end_time, lang)],
    [t('bookings.status'), STATUS_KEYS[booking.status] ? t(STATUS_KEYS[booking.status]) : booking.status],
    [t('bookings.energy'), booking.energy_delivered_kwh ? `${booking.energy_delivered_kwh} kWh` : '-'],
    [t('bookings.total'), booking.total_cost ? `$${Number(booking.total_cost).toFixed(2)}` : '-'],
    [t('bookings.bookedAt'), formatDateTime(booking.created_at, lang)],
  ];
  const heading = `${t('bookings.detailTitle')} #${booking.id}`;

  return (
    <Modal open={Boolean(booking)} onClose={onClose} title={heading} labelledBy="booking-detail-title">
      <div className="vw-modal-header" dir={dir}>
        <h3 id="booking-detail-title" className="vw-modal-title">{heading}</h3>
        <Badge variant={STATUS_VARIANTS[booking.status] || 'default'}>
          {STATUS_KEYS[booking.status] ? t(STATUS_KEYS[booking.status]) : booking.status}
        </Badge>
      </div>
      <div className="vw-detail-grid" dir={dir}>
        {rows.map(([label, value]) => (
          <div key={label} className="vw-detail-item">
            <span className="vw-detail-label">{label}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
      {booking.notes && (
        <div className="vw-form-group" style={{ marginTop: '1rem' }}>
          <span className="vw-detail-label">{t('bookings.notes')}</span>
          <p className="vw-dispute-description">{tl(booking.notes)}</p>
        </div>
      )}
      <div className="vw-modal-actions">
        <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('bookings.close')}</button>
      </div>
    </Modal>
  );
}
