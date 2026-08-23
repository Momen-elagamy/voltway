import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getStation } from '../../api/stations';
import { createBooking } from '../../api/bookings';
import { getVehicles } from '../../api/vehicles';
import { StatusBadge, LoadingState } from '../../components/ui';
import { IconArrowLeft, IconClock, IconMapPin, IconUser } from '../../components/icons';

export default function StationDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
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

  const bookingMutation = useMutation({
    mutationFn: createBooking,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setBookingForm({ connector: '', vehicle: '', start_time: '', notes: '' });
    },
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

  const submitBooking = (event) => {
    event.preventDefault();
    if (canBook) bookingMutation.mutate(bookingPayload);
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

      <div className="vw-page-header">
        <div className="vw-page-header-row">
          <div>
            <h1 className="vw-page-title">{station.name}</h1>
            <p style={{ color: 'var(--vw-text-muted)', margin: 0 }}>{station.address}, {station.city}</p>
          </div>
          <StatusBadge status={station.status} />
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
                    {station.latitude}, {station.longitude}
                  </div>
                </div>
                <div>
                  <span className="vw-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IconUser size={14} /> Owner</span>
                  <div style={{ fontSize: '0.875rem', color: 'var(--vw-text-muted)', marginTop: 'var(--vw-space-1)' }}>
                    {station.owner_email || 'Station Owner'}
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
                <select className="vw-select" value={bookingForm.connector} onChange={(e) => setBookingForm({ ...bookingForm, connector: e.target.value })}>
                  <option value="">Choose connector</option>
                  {availableConnectors.map((connector) => (
                    <option key={connector.id} value={connector.id}>
                      {connector.connector_type?.replace('_', ' ')} - {connector.power_kw} kW - ${Number(connector.price_per_kwh).toFixed(2)}/kWh
                    </option>
                  ))}
                </select>
                {availableConnectors.length === 0 && <div className="vw-form-hint">No available connectors right now.</div>}
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Vehicle</span>
                <select className="vw-select" value={bookingForm.vehicle} onChange={(e) => setBookingForm({ ...bookingForm, vehicle: e.target.value })}>
                  <option value="">No vehicle selected</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.make} {vehicle.model}
                    </option>
                  ))}
                </select>
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Start time</span>
                <input
                  type="datetime-local"
                  className="vw-input"
                  value={bookingForm.start_time}
                  onChange={(e) => setBookingForm({ ...bookingForm, start_time: e.target.value })}
                />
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
              {bookingMutation.isSuccess && <div className="vw-alert vw-alert-success">Booking created successfully.</div>}
              {bookingMutation.isError && <div className="vw-alert vw-alert-danger">Could not create this booking. Please try another time or connector.</div>}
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
