import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getBookings, cancelBooking } from '../../api/bookings';
import { startSession } from '../../api/sessions';
import { LoadingState, EmptyState, Badge, ConfirmDialog, PageHeader } from '../../components/ui';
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

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function BookingListPage() {
  const queryClient = useQueryClient();
  const [cancelId, setCancelId] = useState(null);

  const { data, isLoading } = useQuery({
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

  const startMutation = useMutation({
    mutationFn: (booking) => startSession({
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

      {isLoading ? (
        <LoadingState />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="You have no bookings yet."
          action={<Link to="/stations" className="vw-btn vw-btn-primary">Find a Station</Link>}
        />
      ) : (
        <div className="vw-list-stack">
          {bookings.map((b) => (
            <div key={b.id} className="vw-card vw-booking-card">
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
                      {b.connector_type} &middot; {formatDate(b.start_time)}
                      {b.end_time ? ` - ${formatDate(b.end_time)}` : ''}
                    </p>
                    {b.total_cost > 0 && (
                      <p className="vw-cell-strong">
                        ${Number(b.total_cost).toFixed(2)}
                        {b.energy_delivered_kwh > 0 && ` (${b.energy_delivered_kwh} kWh)`}
                      </p>
                    )}
                  </div>
                  <div className="vw-row-actions">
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
                  </div>
                </div>
                {startMutation.isError && (
                  <div className="vw-alert vw-alert-danger">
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
        message="Are you sure you want to cancel this booking?"
        confirmLabel="Cancel Booking"
        onConfirm={() => cancelMutation.mutate(cancelId)}
        onCancel={() => setCancelId(null)}
        variant="danger"
      />
    </div>
  );
}
