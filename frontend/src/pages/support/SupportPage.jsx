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
import { useUi } from '../../lib/ui/UiContext';

const DISPUTE_TYPES = [
  ['payment', 'sup.type.payment', IconPayment],
  ['charging', 'sup.type.charging', IconZap],
  ['station', 'sup.type.station', IconMapPin],
  ['booking', 'sup.type.booking', IconBooking],
  ['other', 'sup.type.other', IconShield],
];

const HELP_TOPICS = [1, 2, 3, 4, 5, 6];

export default function SupportPage() {
  const { t, dir } = useUi();
  const [tab, setTab] = useState('tickets');

  return (
    <div className="vw-page-container vw-customer-workspace" dir={dir}>
      <PageHeader
        title={t('sup.title')}
        subtitle={t('sup.subtitle')}
      />

      <Tabs
        tabs={[
          { key: 'tickets', label: t('sup.tickets') },
          { key: 'help', label: t('sup.help') },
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
  const {t, lang, tl} = useUi();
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
          <h2 className="vw-panel-title">{t('sup.newCase')}</h2>

          <div className="vw-case-step">
            <span className="vw-case-step-num">1</span>
            <div className="vw-case-step-body">
              <span className="vw-label">{t('sup.issueAbout')}</span>
              <div className="vw-issue-picker" role="radiogroup" aria-label={t('sup.issueTypeAria')}>
                {DISPUTE_TYPES.map(([value, labelKey, Icon]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={form.dispute_type === value}
                    className={`vw-issue-chip${form.dispute_type === value ? ' is-active' : ''}`}
                    onClick={() => setForm({ ...form, dispute_type: value })}
                  >
                    <Icon size={15} />
                    {t(labelKey)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="vw-case-step">
            <span className="vw-case-step-num">2</span>
            <div className="vw-case-step-body">
              <span className="vw-label">{t('sup.linkRecord')} <em className="vw-case-optional">{t('sup.optional')}</em></span>
              <div className="vw-case-links">
                <label className="vw-form-group">
                  <span className="vw-label">{t('sup.payment')}</span>
                  <SelectMenu
                    value={form.payment}
                    onChange={(v) => setForm({ ...form, payment: v })}
                    placeholder={t('sup.none')}
                    options={[{ value: '', label: t('sup.none') }, ...payments.map((payment) => ({
                      value: String(payment.id),
                      label: `#${payment.id} - $${Number(payment.amount).toFixed(2)}`,
                    }))]}
                  />
                </label>
                <label className="vw-form-group">
                  <span className="vw-label">{t('sup.booking')}</span>
                  <SelectMenu
                    value={form.booking}
                    onChange={(v) => setForm({ ...form, booking: v })}
                    placeholder={t('sup.none')}
                    options={[{ value: '', label: t('sup.none') }, ...bookings.map((booking) => ({
                      value: String(booking.id),
                      label: `#${booking.id} - ${tl(booking.station_name) || t('sup.station')}`,
                    }))]}
                  />
                </label>
                <label className="vw-form-group">
                  <span className="vw-label">{t('sup.session')}</span>
                  <SelectMenu
                    value={form.charging_session}
                    onChange={(v) => setForm({ ...form, charging_session: v })}
                    placeholder={t('sup.none')}
                    options={[{ value: '', label: t('sup.none') }, ...sessions.map((session) => ({
                      value: String(session.id),
                      label: `#${session.id} - ${tl(session.station_name) || t('sup.session')}`,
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
                <span className="vw-label">{t('sup.subject')}</span>
                <input className="vw-input" placeholder={t('sup.shortSummary')} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </label>
              <label className="vw-form-group">
                <span className="vw-label">{t('sup.details')}</span>
                <textarea className="vw-textarea" rows="5" placeholder={t('sup.detailsPlaceholder')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>
            </div>
          </div>
            {createMutation.isError && <div className="vw-alert vw-alert-danger" role="alert">{t('sup.createFailed')}</div>}
            {createMutation.isSuccess && <div className="vw-alert vw-alert-success" role="status">{t('sup.created')}</div>}
            <button className="vw-btn vw-btn-primary" disabled={!canSubmit || createMutation.isPending}>
              {createMutation.isPending ? t('sup.sending') : t('sup.openCase')}
            </button>
          </div>
        </form>

        <section className="vw-customer-list" aria-label={t('sup.tickets')}>
          {isError ? (
            <ErrorState message={t('sup.loadFailed')} onRetry={() => refetch()} />
          ) : isLoading ? (
            <LoadingState />
          ) : disputes.length === 0 ? (
            <EmptyState title={t('sup.empty')} description={t('sup.emptyHint')} icon={<IconShield size={34} />} />
          ) : disputes.map((dispute) => (
            <article key={dispute.id} className="vw-feed-item vw-ticket-item">
              <button
                type="button"
                className="vw-ticket-open"
                onClick={() => setOpenTicketId(dispute.id)}
                aria-label={`${t('sup.openConversationAria')} ${tl(dispute.subject)}`}
              >
              <div className="vw-feed-content">
                <div className="vw-feed-head">
                  <h2>{tl(dispute.subject)}</h2>
                  <StatusBadge status={dispute.status} />
                </div>
                <p>{tl(dispute.description)}</p>
                {tl(dispute.resolution) && <p className="vw-resolution">{t('sup.resolution')} {tl(dispute.resolution)}</p>}
                <div className="vw-feed-meta">
                  <span>{t(`sup.type.${dispute.dispute_type}`)}</span>
                  <span>{formatDate(dispute.created_at, lang)}</span>
                  {(dispute.message_count ?? 0) > 0 && (
                    <span className="vw-chip">{dispute.message_count} {dispute.message_count === 1 ? t('sup.messageOne') : t('sup.messages')}</span>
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
  const { t, lang } = useUi();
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
      {isLoading && <LoadingState text={t('sup.loadingConversation')} />}
      {isError && <ErrorState message={t('sup.conversationFailed')} />}

      {!isLoading && !isError && (
        <>
          <h3 id="ticket-thread-title" className="vw-modal-title">{t('sup.conversation')}</h3>
          <div className="vw-thread" aria-live="polite">
            {(messages || []).length === 0 ? (
              <p className="vw-cell-subtitle">{t('sup.noMessages')}</p>
            ) : (
              (messages || []).map((msg) => (
                <div
                  key={msg.id}
                  className={`vw-thread-msg${msg.is_staff ? ' is-staff' : ''}`}
                >
                  <div className="vw-thread-head">
                    <strong>{msg.is_staff ? t('sup.voltwaySupport') : msg.sender_email}</strong>
                    <time>{formatDateTime(msg.created_at, lang)}</time>
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{msg.body}</p>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={submitReply} className="vw-stack-sm" style={{ marginTop: 'var(--vw-space-3)' }}>
            <label htmlFor="ticket-reply" className="vw-label">{t('sup.reply')}</label>
            <textarea
              id="ticket-reply"
              className="vw-textarea"
              rows={3}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder={t('sup.replyPlaceholder')}
            />
            {sendMutation.isError && (
              <div className="vw-alert vw-alert-danger" role="alert">{t('sup.replyFailed')}</div>
            )}
            <div className="vw-modal-actions">
              <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('common.close')}</button>
              <button
                type="submit"
                className="vw-btn vw-btn-primary"
                disabled={!reply.trim() || sendMutation.isPending}
              >
                {sendMutation.isPending ? t('sup.sending') : t('sup.sendReply')}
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
  const { t } = useUi();
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <section className="vw-help-center" aria-label={t('sup.faqAria')}>
      {HELP_TOPICS.map((n, index) => {
        const expanded = openIndex === index;
        return (
          <div key={n} className="vw-card">
            <h3 style={{ margin: 0 }}>
              <button
                type="button"
                className="vw-help-question"
                aria-expanded={expanded}
                aria-controls={`help-answer-${index}`}
                onClick={() => setOpenIndex(expanded ? null : index)}
              >
                {t(`sup.q${n}`)}
                <span aria-hidden="true">{expanded ? '-' : '+'}</span>
              </button>
            </h3>
            {expanded && (
              <div id={`help-answer-${index}`} className="vw-card-body" style={{ paddingTop: 0 }}>
                <p style={{ margin: 0 }}>{t(`sup.a${n}`)}</p>
              </div>
            )}
          </div>
        );
      })}

      <div className="vw-card">
        <div className="vw-card-body">
          <p className="vw-form-hint" style={{ margin: 0 }}>
            {t('sup.stillStuck')}
          </p>
        </div>
      </div>
    </section>
  );
}
