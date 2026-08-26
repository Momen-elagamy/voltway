import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createDispute, getDisputeMessages, getDisputes, sendDisputeMessage,
} from '../../api/disputes';
import { getPayments } from '../../api/payments';
import { getBookings } from '../../api/bookings';
import { getSessions } from '../../api/sessions';
import {
  EmptyState, ErrorState, LoadingState, Modal, PageHeader, StatusBadge, Tabs,
} from '../../components/ui';
import { formatDate, formatDateTime } from '../../lib/format';
import SelectMenu from '../../components/SelectMenu';
import { IconShield, IconPayment, IconZap, IconMapPin, IconBooking } from '../../components/icons';

const DISPUTE_TYPES = [
  ['payment', 'Payment', IconPayment],
  ['charging', 'Charging', IconZap],
  ['station', 'Station', IconMapPin],
  ['booking', 'Booking', IconBooking],
  ['other', 'Other', IconShield],
];

const HELP_TOPICS = [
  {
    q: 'How do I start a charging session?',
    a: 'Find a station on the Stations page, pick an available connector, and either book a slot or start charging directly from the station page. Plug in, then press "Start charging" — the live session shows energy delivered and cost in real time.',
  },
  {
    q: 'How is my session priced?',
    a: 'Each connector has a per-kWh price set by its owner. Some stations add a flat session fee or idle fees after your booking ends. The final price is always calculated by the platform when the session stops — check the invoice on any payment for a full breakdown.',
  },
  {
    q: 'Can I pay with wallet balance?',
    a: 'Yes. Top up your wallet from Payments & Wallet > Wallet. When stopping a session choose "Wallet" as the payment method; if the balance is too low you can switch to card without losing the session.',
  },
  {
    q: 'How do bookings work?',
    a: 'A booking reserves a specific connector for a time window. Arrive within that window and start charging — the booking is confirmed automatically once the session starts. Unused pending bookings expire automatically.',
  },
  {
    q: 'How do refunds and disputes work?',
    a: 'Open a support case below describing the issue (linking the payment or session helps). Our team reviews each case, may assign it to a specialist, and refunds are issued to the original payment method when approved.',
  },
  {
    q: 'My charger shows offline — what now?',
    a: 'Offline chargers are usually reconnecting. Check the station page for other available connectors nearby. If a charger stays offline during a booked slot, open a case and we will help rebook or refund.',
  },
];

export default function SupportPage() {
  const [tab, setTab] = useState('tickets');

  return (
    <div className="vw-page-container vw-customer-workspace">
      <PageHeader
        title="Support"
        subtitle="Open a case for payment, booking, charging, or station issues and track every response."
      />

      <Tabs
        tabs={[
          { key: 'tickets', label: 'My Tickets' },
          { key: 'help', label: 'Help Center' },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === 'tickets' ? <TicketsTab /> : <HelpCenter />}
    </div>
  );
}

/* ---------------- Tickets ---------------- */

function TicketsTab() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    dispute_type: 'payment',
    subject: '',
    description: '',
    payment: '',
    booking: '',
    charging_session: '',
  });
  const [openTicketId, setOpenTicketId] = useState(null);

  const { data: disputesData, isLoading, isError, refetch } = useQuery({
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
    <>
      <div className="vw-support-grid">
        <form className="vw-card vw-support-form" onSubmit={submit}>
          <div className="vw-card-body">
          <h2 className="vw-panel-title">New support case</h2>

          <div className="vw-case-step">
            <span className="vw-case-step-num">1</span>
            <div className="vw-case-step-body">
              <span className="vw-label">What is the issue about?</span>
              <div className="vw-issue-picker" role="radiogroup" aria-label="Issue type">
                {DISPUTE_TYPES.map(([value, label, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={form.dispute_type === value}
                    className={`vw-issue-chip${form.dispute_type === value ? ' is-active' : ''}`}
                    onClick={() => setForm({ ...form, dispute_type: value })}
                  >
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="vw-case-step">
            <span className="vw-case-step-num">2</span>
            <div className="vw-case-step-body">
              <span className="vw-label">Link a record <em className="vw-case-optional">(optional)</em></span>
              <div className="vw-case-links">
                <label className="vw-form-group">
                  <span className="vw-label">Payment</span>
                  <SelectMenu
                    value={form.payment}
                    onChange={(v) => setForm({ ...form, payment: v })}
                    placeholder="None"
                    options={[{ value: '', label: 'None' }, ...payments.map((payment) => ({
                      value: String(payment.id),
                      label: `#${payment.id} - $${Number(payment.amount).toFixed(2)}`,
                    }))]}
                  />
                </label>
                <label className="vw-form-group">
                  <span className="vw-label">Booking</span>
                  <SelectMenu
                    value={form.booking}
                    onChange={(v) => setForm({ ...form, booking: v })}
                    placeholder="None"
                    options={[{ value: '', label: 'None' }, ...bookings.map((booking) => ({
                      value: String(booking.id),
                      label: `#${booking.id} - ${booking.station_name || 'Station'}`,
                    }))]}
                  />
                </label>
                <label className="vw-form-group">
                  <span className="vw-label">Session</span>
                  <SelectMenu
                    value={form.charging_session}
                    onChange={(v) => setForm({ ...form, charging_session: v })}
                    placeholder="None"
                    options={[{ value: '', label: 'None' }, ...sessions.map((session) => ({
                      value: String(session.id),
                      label: `#${session.id} - ${session.station_name || 'Session'}`,
                    }))]}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="vw-case-step">
            <span className="vw-case-step-num">3</span>
            <div className="vw-case-step-body">
              <label className="vw-form-group">
                <span className="vw-label">Subject</span>
                <input className="vw-input" placeholder="Short summary" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </label>
              <label className="vw-form-group">
                <span className="vw-label">Details</span>
                <textarea className="vw-textarea" rows="5" placeholder="Tell us what happened" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
            </div>
          </div>
            {createMutation.isError && <div className="vw-alert vw-alert-danger" role="alert">Could not create the case. Please check the details and try again.</div>}
            {createMutation.isSuccess && <div className="vw-alert vw-alert-success" role="status">Case opened. Our team will reply here.</div>}
            <button className="vw-btn vw-btn-primary" disabled={!canSubmit || createMutation.isPending}>
              {createMutation.isPending ? 'Sending...' : 'Open case'}
            </button>
          </div>
        </form>

        <section className="vw-customer-list" aria-label="Your support cases">
          {isError ? (
            <ErrorState message="We couldn't load your support cases." onRetry={() => refetch()} />
          ) : isLoading ? (
            <LoadingState />
          ) : disputes.length === 0 ? (
            <EmptyState title="No support cases yet." description="Cases you open will appear here with their current status." icon={<IconShield size={34} />} />
          ) : disputes.map((dispute) => (
            <article key={dispute.id} className="vw-feed-item vw-ticket-item">
              <button
                type="button"
                className="vw-ticket-open"
                onClick={() => setOpenTicketId(dispute.id)}
                aria-label={`Open conversation for ${dispute.subject}`}
              >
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
                  {(dispute.message_count ?? 0) > 0 && (
                    <span className="vw-chip">{dispute.message_count} message{dispute.message_count === 1 ? '' : 's'}</span>
                  )}
                </div>
              </div>
              </button>
            </article>
          ))}
        </section>
      </div>

      <TicketThreadModal
        disputeId={openTicketId}
        onClose={() => setOpenTicketId(null)}
      />
    </>
  );
}

function TicketThreadModal({ disputeId, onClose }) {
  const queryClient = useQueryClient();
  const [reply, setReply] = useState('');
  const bottomRef = useRef(null);

  const { data: messages, isLoading, isError } = useQuery({
    queryKey: ['dispute-messages', disputeId],
    queryFn: () => getDisputeMessages(disputeId).then((r) => r.data),
    enabled: Boolean(disputeId),
  });

  const sendMutation = useMutation({
    mutationFn: () => sendDisputeMessage(disputeId, reply.trim()),
    onSuccess: () => {
      setReply('');
      queryClient.invalidateQueries({ queryKey: ['dispute-messages', disputeId] });
      queryClient.invalidateQueries({ queryKey: ['disputes'] });
    },
  });

  useEffect(() => {
    if (messages?.length) {
      bottomRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [messages]);

  const submitReply = (event) => {
    event.preventDefault();
    if (reply.trim()) sendMutation.mutate();
  };

  return (
    <Modal open={Boolean(disputeId)} onClose={onClose} labelledBy="ticket-thread-title" size="lg">
      {isLoading && <LoadingState text="Loading conversation…" />}
      {isError && <ErrorState message="Could not load this conversation." />}

      {!isLoading && !isError && (
        <>
          <h3 id="ticket-thread-title" className="vw-modal-title">Conversation</h3>
          <div className="vw-thread" aria-live="polite">
            {(messages || []).length === 0 ? (
              <p className="vw-cell-subtitle">No messages yet. Add details below.</p>
            ) : (
              (messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`vw-thread-msg${msg.is_staff ? ' is-staff' : ''}`}
                >
                  <div className="vw-thread-head">
                    <strong>{msg.is_staff ? 'VoltWay Support' : msg.sender_email}</strong>
                    <time>{formatDateTime(msg.created_at)}</time>
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{msg.body}</p>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={submitReply} className="vw-stack-sm" style={{ marginTop: 'var(--vw-space-3)' }}>
            <label htmlFor="ticket-reply" className="vw-label">Reply</label>
            <textarea
              id="ticket-reply"
              className="vw-textarea"
              rows={3}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Add more information or ask a follow-up question…"
            />
            {sendMutation.isError && (
              <div className="vw-alert vw-alert-danger" role="alert">Could not send the reply. Try again.</div>
            )}
            <div className="vw-modal-actions">
              <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>Close</button>
              <button
                type="submit"
                className="vw-btn vw-btn-primary"
                disabled={!reply.trim() || sendMutation.isPending}
              >
                {sendMutation.isPending ? 'Sending…' : 'Send reply'}
              </button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
}

/* ---------------- Help Center ---------------- */

function HelpCenter() {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <section className="vw-help-center" aria-label="Frequently asked questions">
      {HELP_TOPICS.map((topic, index) => {
        const expanded = openIndex === index;
        return (
          <div key={topic.q} className="vw-card">
            <h3 style={{ margin: 0 }}>
              <button
                type="button"
                className="vw-help-question"
                aria-expanded={expanded}
                aria-controls={`help-answer-${index}`}
                onClick={() => setOpenIndex(expanded ? null : index)}
              >
                {topic.q}
                <span aria-hidden="true">{expanded ? '-' : '+'}</span>
              </button>
            </h3>
            {expanded && (
              <div id={`help-answer-${index}`} className="vw-card-body" style={{ paddingTop: 0 }}>
                <p style={{ margin: 0 }}>{topic.a}</p>
              </div>
            )}
          </div>
        );
      })}

      <div className="vw-card">
        <div className="vw-card-body">
          <p className="vw-form-hint" style={{ margin: 0 }}>
            Still stuck? Open a ticket in the My Tickets tab and our team will respond in the thread.
          </p>
        </div>
      </div>
    </section>
  );
}
