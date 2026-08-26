import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getBookings, cancelBooking, confirmBooking } from '../../api/bookings';
import { startSession } from '../../api/sessions';
import { SkeletonList, EmptyState, ErrorState, Badge, ConfirmDialog, Modal, PageHeader } from '../../components/ui';
import { formatDateTime } from '../../lib/format';
import { IconCancel, IconZap } from '../../components/icons';

const STATUS_VARIANTS = {
  pending: 'warning',
  confirmed: 'info',
  active: 'success',
  completed: 'default',
  cancelled: 'danger',
  no_show: 'danger',
};

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No Show',
};

export default function BookingListPage() {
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
    <div className="vw-page-container">
      <PageHeader
        title="My Bookings"
        subtitle="Manage upcoming charger reservations and start confirmed sessions from one focused list."
        actions={
          <Link to="/stations" className="vw-btn vw-btn-primary">
            Book a Charger
          </Link>
        }
      />

      {isError ? (
        <ErrorState
          message="We couldn't load your bookings."
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <SkeletonList rows={4} card />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="You have no bookings yet."
          description="Browse the network and reserve a charger in a few taps."
          action={<Link to="/stations" className="vw-btn vw-btn-primary">Find a Station</Link>}
        />
      ) : (
        <div className="vw-list-stack">
          {bookings.map((b) => (
            <div key={b.id} className={`vw-card vw-booking-card vw-st-${b.status}`}>
              <div className="vw-card-body">
                <div className="vw-booking-row">
                  <div className="vw-booking-main">
                    <div className="vw-inline-title">
                      <strong>{b.station_name}</strong>
                      <Badge variant={STATUS_VARIANTS[b.status] || 'default'}>
                        {STATUS_LABELS[b.status] || b.status}
                      </Badge>
                    </div>
                    <p className="vw-cell-subtitle">
                      {b.connector_type} &middot; {formatDateTime(b.start_time)}
                      {b.end_time ? ` - ${formatDateTime(b.end_time)}` : ''}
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
                        Confirm
                      </button>
                    )}
                    {(b.status === 'pending' || b.status === 'confirmed') && (
                      <button
                        className="vw-btn vw-btn-ghost is-danger"
                        onClick={() => setCancelId(b.id)}
                      >
                        <IconCancel size={14} /> Cancel
                      </button>
                    )}
                    {b.status === 'confirmed' && (
                      <button
                        className="vw-btn vw-btn-primary"
                        onClick={() => startMutation.mutate(b)}
                        disabled={startMutation.isPending}
                      >
                        <IconZap size={14} /> Start
                      </button>
                    )}
                    <button
                      className="vw-btn vw-btn-ghost"
                      onClick={() => setDetailId(b.id)}
                    >
                      Details
                    </button>
                  </div>
                </div>
                {confirmMutation.isError && confirmMutation.variables === b.id && (
                  <div className="vw-alert vw-alert-danger" role="alert">
                    {confirmMutation.error?.response?.data?.detail || 'Could not confirm this booking.'}
                  </div>
                )}
                {startMutation.isError && startMutation.variables?.id === b.id && (
                  <div className="vw-alert vw-alert-danger" role="alert">
                    Could not start this session. The connector may no longer be available.
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelId)}
        title="Cancel Booking"
        message="Are you sure you want to cancel this booking? This cannot be undone."
        confirmLabel="Cancel Booking"
        onConfirm={() => cancelMutation.mutate(cancelId)}
        onCancel={() => setCancelId(null)}
        variant="danger"
      />
      {cancelMutation.isError && (
        <div className="vw-alert vw-alert-danger" role="alert">
          {cancelMutation.error?.response?.data?.detail || 'Could not cancel this booking.'}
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
  if (!booking) return null;

  const rows = [
    ['Station', booking.station_name],
    ['Connector', `${booking.connector_type} (#${booking.connector})`],
    ['Vehicle', booking.vehicle ? `#${booking.vehicle}` : 'Not specified'],
    ['Start', formatDateTime(booking.start_time)],
    ['End', formatDateTime(booking.end_time)],
    ['Status', STATUS_LABELS[booking.status] || booking.status],
    ['Energy Delivered', booking.energy_delivered_kwh ? `${booking.energy_delivered_kwh} kWh` : '-'],
    ['Total Cost', booking.total_cost ? `$${Number(booking.total_cost).toFixed(2)}` : '-'],
    ['Booked At', formatDateTime(booking.created_at)],
  ];

  return (
    <Modal open={Boolean(booking)} onClose={onClose} title={`Booking #${booking.id}`} labelledBy="booking-detail-title">
      <div className="vw-modal-header">
        <h3 id="booking-detail-title" className="vw-modal-title">Booking #{booking.id}</h3>
        <Badge variant={STATUS_VARIANTS[booking.status] || 'default'}>
          {STATUS_LABELS[booking.status] || booking.status}
        </Badge>
      </div>
      <div className="vw-detail-grid">
        {rows.map(([label, value]) => (
          <div key={label} className="vw-detail-item">
            <span className="vw-detail-label">{label}</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
      {booking.notes && (
        <div className="vw-form-group" style={{ marginTop: '1rem' }}>
          <span className="vw-detail-label">Notes</span>
          <p className="vw-dispute-description">{booking.notes}</p>
        </div>
      )}
      <div className="vw-modal-actions">
        <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
