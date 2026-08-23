import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createDispute, getDisputes } from '../../api/disputes';
import { getPayments } from '../../api/payments';
import { getBookings } from '../../api/bookings';
import { getSessions } from '../../api/sessions';
import { EmptyState, LoadingState, PageHeader, StatusBadge } from '../../components/ui';
import { IconShield } from '../../components/icons';

const DISPUTE_TYPES = [
  ['payment', 'Payment'],
  ['charging', 'Charging'],
  ['station', 'Station'],
  ['booking', 'Booking'],
  ['other', 'Other'],
];

const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function SupportPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    dispute_type: 'payment',
    subject: '',
    description: '',
    payment: '',
    booking: '',
    charging_session: '',
  });

  const { data: disputesData, isLoading } = useQuery({
    queryKey: ['disputes'],
    queryFn: () => getDisputes().then((r) => r.data),
  });

  const { data: paymentsData } = useQuery({
    queryKey: ['payments', 'support-options'],
    queryFn: () => getPayments({ page_size: 20 }).then((r) => r.data),
  });

  const { data: bookingsData } = useQuery({
    queryKey: ['bookings', 'support-options'],
    queryFn: () => getBookings({ page_size: 20 }).then((r) => r.data),
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions', 'support-options'],
    queryFn: () => getSessions({ page_size: 20 }).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: createDispute,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disputes'] });
      setForm({ dispute_type: 'payment', subject: '', description: '', payment: '', booking: '', charging_session: '' });
    },
  });

  const disputes = disputesData?.results || [];
  const payments = paymentsData?.results || [];
  const bookings = bookingsData?.results || [];
  const sessions = sessionsData?.results || [];

  const payload = useMemo(() => {
    const data = {
      dispute_type: form.dispute_type,
      subject: form.subject.trim(),
      description: form.description.trim(),
    };
    if (form.payment) data.payment = Number(form.payment);
    if (form.booking) data.booking = Number(form.booking);
    if (form.charging_session) data.charging_session = Number(form.charging_session);
    return data;
  }, [form]);

  const canSubmit = payload.subject.length > 2 && payload.description.length > 9;

  const submit = (event) => {
    event.preventDefault();
    if (canSubmit) createMutation.mutate(payload);
  };

  return (
    <div className="vw-page-container vw-customer-workspace">
      <PageHeader
        title="Support"
        subtitle="Open a case for payment, booking, charging, or station issues and track every response."
      />

      <div className="vw-support-grid">
        <form className="vw-card vw-support-form" onSubmit={submit}>
          <div className="vw-card-body">
            <h2 className="vw-panel-title">New support case</h2>
            <div className="vw-form-grid">
              <label className="vw-form-group">
                <span className="vw-label">Issue type</span>
                <select className="vw-select" value={form.dispute_type} onChange={(e) => setForm({ ...form, dispute_type: e.target.value })}>
                  {DISPUTE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Related payment</span>
                <select className="vw-select" value={form.payment} onChange={(e) => setForm({ ...form, payment: e.target.value })}>
                  <option value="">None</option>
                  {payments.map((payment) => <option key={payment.id} value={payment.id}>#{payment.id} - ${Number(payment.amount).toFixed(2)}</option>)}
                </select>
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Related booking</span>
                <select className="vw-select" value={form.booking} onChange={(e) => setForm({ ...form, booking: e.target.value })}>
                  <option value="">None</option>
                  {bookings.map((booking) => <option key={booking.id} value={booking.id}>#{booking.id} - {booking.station_name || 'Station'}</option>)}
                </select>
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Related session</span>
                <select className="vw-select" value={form.charging_session} onChange={(e) => setForm({ ...form, charging_session: e.target.value })}>
                  <option value="">None</option>
                  {sessions.map((session) => <option key={session.id} value={session.id}>#{session.id} - {session.station_name || 'Session'}</option>)}
                </select>
              </label>
            </div>
            <label className="vw-form-group">
              <span className="vw-label">Subject</span>
              <input className="vw-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Short summary" />
            </label>
            <label className="vw-form-group">
              <span className="vw-label">Details</span>
              <textarea className="vw-textarea" rows="5" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Tell us what happened" />
            </label>
            {createMutation.isError && <div className="vw-alert vw-alert-danger">Could not create the case. Please check the details and try again.</div>}
            <button className="vw-btn vw-btn-primary" disabled={!canSubmit || createMutation.isPending}>
              {createMutation.isPending ? 'Sending...' : 'Open case'}
            </button>
          </div>
        </form>

        <section className="vw-customer-list">
          {isLoading ? (
            <LoadingState />
          ) : disputes.length === 0 ? (
            <EmptyState title="No support cases yet." description="Cases you open will appear here with their current status." icon={<IconShield size={34} />} />
          ) : disputes.map((dispute) => (
            <article key={dispute.id} className="vw-feed-item">
              <div className="vw-feed-content">
                <div className="vw-feed-head">
                  <h2>{dispute.subject}</h2>
                  <StatusBadge status={dispute.status} />
                </div>
                <p>{dispute.description}</p>
                {dispute.resolution && <p className="vw-resolution">Resolution: {dispute.resolution}</p>}
                <div className="vw-feed-meta">
                  <span>{dispute.dispute_type}</span>
                  <span>{formatDate(dispute.created_at)}</span>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
