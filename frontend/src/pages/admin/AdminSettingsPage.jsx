import { useCallback, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createNotificationTemplate,
  deleteNotificationTemplate,
  getNotificationTemplates,
  updateNotificationTemplate,
} from '../../api/admin';
import { getAdminOperations } from '../../api/admin';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Tabs,
} from '../../components/ui';
import { formatDateTime } from '../../lib/format';
import { useToast } from '../../components/Toast';
import { useUi } from '../../lib/ui/UiContext';

const NOTIFICATION_TYPES = [
  { key: 'booking_created', label: 'Booking Created', category: 'Booking' },
  { key: 'booking_confirmed', label: 'Booking Confirmed', category: 'Booking' },
  { key: 'booking_cancelled', label: 'Booking Cancelled', category: 'Booking' },
  { key: 'booking_expired', label: 'Booking Expired', category: 'Booking' },
  { key: 'booking_no_show', label: 'Booking No-Show', category: 'Booking' },
  { key: 'charging_started', label: 'Charging Started', category: 'Charging' },
  { key: 'charging_completed', label: 'Charging Completed', category: 'Charging' },
  { key: 'payment_successful', label: 'Payment Successful', category: 'Payment' },
  { key: 'payment_failed', label: 'Payment Failed', category: 'Payment' },
  { key: 'maintenance_created', label: 'Maintenance Created', category: 'Maintenance' },
  { key: 'maintenance_updated', label: 'Maintenance Updated', category: 'Maintenance' },
  { key: 'payout_requested', label: 'Payout Requested', category: 'Payout' },
  { key: 'payout_completed', label: 'Payout Completed', category: 'Payout' },
  { key: 'review_received', label: 'Review Received', category: 'Review' },
  { key: 'station_approved', label: 'Station Approved', category: 'Station' },
  { key: 'dispute_opened', label: 'Dispute Opened', category: 'Dispute' },
  { key: 'dispute_resolved', label: 'Dispute Resolved', category: 'Dispute' },
  { key: 'general', label: 'General', category: 'System' },
];

const CATEGORY_COLORS = {
  Booking: 'primary',
  Charging: 'success',
  Payment: 'warning',
  Maintenance: 'danger',
  Payout: 'info',
  Review: 'muted',
  Station: 'success',
  Dispute: 'danger',
  System: 'muted',
};

const COMMON_PLACEHOLDERS = [
  { key: '{station}', label: 'Station' },
  { key: '{name}', label: 'Name' },
  { key: '{date}', label: 'Date' },
  { key: '{time}', label: 'Time' },
  { key: '{amount}', label: 'Amount' },
  { key: '{user}', label: 'User' },
  { key: '{title}', label: 'Title' },
  { key: '{message}', label: 'Message' },
  { key: '{status}', label: 'Status' },
  { key: '{connector}', label: 'Connector' },
  { key: '{energy}', label: 'Energy' },
  { key: '{booking}', label: 'Booking' },
  { key: '{reason}', label: 'Reason' },
];

const PREVIEW_CONTEXT = {
  station: 'Downtown Cairo Station',
  name: 'Ahmed Hassan',
  date: '26 Aug 2026',
  time: '18:30',
  amount: '150.00 EGP',
  user: 'ahmed@example.com',
  title: 'Booking confirmed',
  message: 'Your booking has been confirmed.',
  status: 'Confirmed',
  connector: 'CCS #3',
  energy: '42.5 kWh',
  booking: 'VW-10042',
  reason: 'Charger offline',
};

export default function AdminSettingsPage() {
  const { t, dir } = useUi();
  const [tab, setTab] = useState('templates');

  return (
    <div className="vw-page-container" dir={dir}>
      <PageHeader
        title={t('System Settings')}
        subtitle={t('Manage notification templates and view platform configuration.')}
      />
      <Tabs
        tabs={[
          { key: 'templates', label: t('Notification Templates') },
          { key: 'overview', label: t('System Overview') },
        ]}
        active={tab}
        onChange={setTab}
      />
      {tab === 'templates' && <TemplatesManager />}
      {tab === 'overview' && <SystemOverview />}
    </div>
  );
}

/* ── System Overview (read-only from operations API) ── */

function SystemOverview() {
  const { t } = useUi();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'operations-overview'],
    queryFn: () => getAdminOperations().then((r) => r.data),
  });

  if (isError) return <ErrorState message={t('Could not load system overview.')} onRetry={() => refetch()} />;
  if (isLoading) return <LoadingState />;

  return (
    <div className="vw-stack">
      <div className="vw-card">
        <div className="vw-card-body">
          <h3 className="vw-panel-title">{t('Platform Health')}</h3>
          <div className="vw-stat-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))' }}>
            <StatBlock label={t('Network Health')} value={`${data?.network_health ?? 0}%`} />
            <StatBlock label={t('Active Sessions')} value={data?.active_sessions ?? 0} />
            <StatBlock label={t('Total Stations')} value={data?.total_stations ?? 0} />
            <StatBlock label={t('Total Chargers')} value={data?.total_connectors ?? 0} />
            <StatBlock label={t('Bookings Today')} value={data?.bookings_today ?? 0} />
            <StatBlock label={t('Payments 24h')} value={data?.payments_24h ?? 0} />
            <StatBlock label={t('Pending Approvals')} value={data?.pending_approvals ?? 0} />
            <StatBlock label={t('Open Disputes')} value={data?.open_disputes ?? 0} />
          </div>
        </div>
      </div>

      <div className="vw-card">
        <div className="vw-card-body">
          <h3 className="vw-panel-title">{t('Notification Types')}</h3>
          <p className="vw-form-hint" style={{ marginBottom: 'var(--vw-space-4)' }}>
            These are all notification types supported by the platform. Create templates below to customize the messages for each type.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--vw-space-2)' }}>
            {NOTIFICATION_TYPES.map((nt) => (
              <span key={nt.key} className="vw-badge-row">
                <Badge variant={CATEGORY_COLORS[nt.category] || 'muted'}>{nt.category}</Badge>
                <span className="vw-cell-strong" style={{ fontSize: '0.85rem' }}>{nt.label}</span>
                <code style={{ fontSize: '0.78rem', color: 'var(--vw-muted)' }}>{nt.key}</code>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatBlock({ label, value }) {
  return (
    <div className="vw-stat-block">
      <div className="vw-stat-value">{value}</div>
      <div className="vw-stat-label">{label}</div>
    </div>
  );
}

/* ── Templates Manager ── */

function TemplatesManager() {
  const {t, tf, lang, tl} = useUi();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notification-templates'],
    queryFn: () => getNotificationTemplates().then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteNotificationTemplate(id),
    onSuccess: () => {
      toast.success('Template deleted.');
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ['notification-templates'] });
    },
    onError: () => toast.error('Could not delete the template.'),
  });

  const templates = data?.results || data || [];

  const filtered = useMemo(() => {
    let result = templates;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) => t.key.toLowerCase().includes(q) || t.title.toLowerCase().includes(q) || t.message.toLowerCase().includes(q),
      );
    }
    if (filterStatus === 'active') result = result.filter((t) => t.is_active);
    if (filterStatus === 'inactive') result = result.filter((t) => !t.is_active);
    return result;
  }, [templates, search, filterStatus]);

  const coveredKeys = new Set(templates.map((t) => t.key));
  const uncoveredCount = NOTIFICATION_TYPES.filter((nt) => !coveredKeys.has(nt.key)).length;

  return (
    <>
      <div className="vw-filter-row" style={{ flexWrap: 'wrap', gap: 'var(--vw-space-3)' }}>
        <div className="vw-search-input" style={{ flex: '1 1 200px' }}>
          <input
            type="search"
            className="vw-input"
            placeholder={t('Search templates...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t('Search templates')}
          />
        </div>
        <div className="vw-segmented" role="group" aria-label={t('Filter by status')}>
          <button type="button" aria-pressed={filterStatus === 'all'} className={filterStatus === 'all' ? 'active' : ''} onClick={() => setFilterStatus('all')}>{t('All')}</button>
          <button type="button" aria-pressed={filterStatus === 'active'} className={filterStatus === 'active' ? 'active' : ''} onClick={() => setFilterStatus('active')}>{t('Active')}</button>
          <button type="button" aria-pressed={filterStatus === 'inactive'} className={filterStatus === 'inactive' ? 'active' : ''} onClick={() => setFilterStatus('inactive')}>{t('Inactive')}</button>
        </div>
        <button type="button" className="vw-btn vw-btn-primary" onClick={() => setEditing('new')}>
          {t('New template')}
        </button>
      </div>

      {uncoveredCount > 0 && (
        <div className="vw-alert vw-alert-info" role="status">
          {uncoveredCount} notification type{uncoveredCount > 1 ? 's have' : ' has'} no custom template. Notifications for these types use built-in defaults.
        </div>
      )}

      {isError ? (
        <ErrorState message={t('Could not load templates.')} onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={search || filterStatus !== 'all' ? 'No templates match your filters.' : 'No custom templates yet.'}
          description={search || filterStatus !== 'all' ? 'Try adjusting your search or filters.' : 'Notifications fall back to sensible built-in copy until you define templates.'}
        />
      ) : (
        <div className="vw-table-wrap">
          <table className="vw-table">
            <thead>
              <tr>
                <th scope="col">{t('Key')}</th>
                <th scope="col">{t('Title')}</th>
                <th scope="col">{t('Message')}</th>
                <th scope="col">{t('Status')}</th>
                <th scope="col">{t('Updated')}</th>
                <th scope="col"><span className="vw-visually-hidden">{t('Actions')}</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((template) => {
                const typeInfo = NOTIFICATION_TYPES.find((nt) => nt.key === template.key);
                return (
                  <tr key={template.id}>
                    <td>
                      <div className="vw-cell-strong">{template.key}</div>
                      {typeInfo && (
                        <Badge variant={CATEGORY_COLORS[typeInfo.category] || 'muted'}>{typeInfo.category}</Badge>
                      )}
                    </td>
                    <td>{tl(template.title)}</td>
                    <td className="vw-cell-subtitle" style={{ maxWidth: 320 }}>
                      {tl(template.message).length > 90 ? `${tl(template.message).slice(0, 90)}...` : tl(template.message)}
                    </td>
                    <td>
                      <Badge variant={template.is_active ? 'success' : 'muted'}>
                        {template.is_active ? t('Active') : t('Inactive')}
                      </Badge>
                    </td>
                    <td>{formatDateTime(template.updated_at, lang)}</td>
                    <td>
                      <div className="vw-btn-row-nowrap">
                        <button type="button" className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => setEditing(template)}>
                          {t('Edit')}
                        </button>
                        <button
                          type="button"
                          className="vw-btn vw-btn-ghost vw-btn-sm"
                          onClick={() => setDeleting(template)}
                          aria-label={tf('Delete {name}', { name: template.key })}
                        >
                          {t('Delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <TemplateEditorModal
        template={editing === 'new' ? null : editing}
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        coveredKeys={coveredKeys}
        onSaved={() => {
          setEditing(null);
          queryClient.invalidateQueries({ queryKey: ['notification-templates'] });
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title={tf('Delete template "{name}"?', { name: deleting?.key })}
        message={t('Notifications of this type will fall back to the built-in copy.')}
        confirmLabel={t('Delete')}
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

/* ── Template Editor Modal ── */

function TemplateEditorModal({ template, open, onClose, coveredKeys, onSaved }) {
  const { t, tf } = useUi();
  const toast = useToast();
  const isNew = !template;
  const [key, setKey] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const messageRef = useRef(null);

  const [lastId, setLastId] = useState(null);
  if ((template?.id ?? 'new') !== lastId && open) {
    setLastId(template?.id ?? 'new');
    setKey(template?.key || '');
    setTitle(template?.title || '');
    setMessage(template?.message || '');
    setIsActive(template?.is_active ?? true);
    setError(null);
  }

  const insertPlaceholder = useCallback((placeholder) => {
    const el = messageRef.current;
    if (!el) {
      setMessage((prev) => prev + placeholder);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const newValue = message.slice(0, start) + placeholder + message.slice(end);
    setMessage(newValue);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + placeholder.length, start + placeholder.length);
    }, 0);
  }, [message]);

  const previewTitle = useMemo(() => {
    try {
      return title.format ? title.format(PREVIEW_CONTEXT) : title.replace(/\{(\w+)\}/g, (_, k) => PREVIEW_CONTEXT[k] ?? `{${k}}`);
    } catch {
      return title;
    }
  }, [title]);

  const previewMessage = useMemo(() => {
    try {
      return message.replace(/\{(\w+)\}/g, (_, k) => PREVIEW_CONTEXT[k] ?? `{${k}}`);
    } catch {
      return message;
    }
  }, [message]);

  const save = async (event) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isNew) {
        await createNotificationTemplate({ key: key.trim(), title, message, is_active: isActive });
      } else {
        await updateNotificationTemplate(template.id, { title, message, is_active: isActive });
      }
      toast.success(isNew ? 'Template created.' : 'Template updated.');
      onSaved();
    } catch (err) {
      const data = err.response?.data;
      setError(
        data?.key?.[0] || data?.title?.[0] || data?.message?.[0] ||
          data?.detail || 'Could not save the template.',
      );
    } finally {
      setBusy(false);
    }
  };

  const placeholdersInMessage = useMemo(() => {
    const found = [];
    let match;
    const regex = /\{(\w+)\}/g;
    while ((match = regex.exec(message)) !== null) {
      found.push(match[0]);
    }
    return [...new Set(found)];
  }, [message]);

  return (
    <Modal open={open} onClose={onClose} labelledBy="template-editor-title" size="lg">
      <h3 id="template-editor-title" className="vw-modal-title">
        {isNew ? t('New notification template') : tf('Edit {name}', { name: template.key })}
      </h3>
      <form onSubmit={save} noValidate className="vw-stack-sm">
        {error && <div className="vw-alert vw-alert-danger" role="alert">{error}</div>}

        {isNew ? (
          <div className="vw-form-group">
            <label htmlFor="tpl-key" className="vw-label">{t('Notification type')}</label>
            <select
              id="tpl-key"
              className="vw-select"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              required
            >
              <option value="">{t('Select a type...')}</option>
              {NOTIFICATION_TYPES.map((nt) => (
                <option key={nt.key} value={nt.key} disabled={coveredKeys.has(nt.key)}>
                  {nt.label} ({nt.key})
                </option>
              ))}
            </select>
            <p className="vw-form-hint">{t('Choose which notification event this template controls.')}</p>
          </div>
        ) : (
          <div className="vw-form-group">
            <label className="vw-label">{t('Type key (fixed)')}</label>
            <div className="vw-cell-strong" style={{ padding: 'var(--vw-space-2) 0' }}>{template.key}</div>
          </div>
        )}

        <div className="vw-form-group">
          <label htmlFor="tpl-title" className="vw-label">{t('Title')}</label>
          <input
            id="tpl-title"
            className="vw-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('Booking confirmed at {station}')}
            required
          />
        </div>

        <div className="vw-form-group">
          <label htmlFor="tpl-message" className="vw-label">{t('Message')}</label>
          <textarea
            id="tpl-message"
            ref={messageRef}
            className="vw-textarea"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('Your booking for {station} was confirmed for {date} at {time}.')}
            required
          />
          <p className="vw-form-hint">{t('Use {placeholder} syntax. Unknown placeholders fall back safely.')}</p>
        </div>

        <div className="vw-form-group">
          <label className="vw-label">{t('Available placeholders')}</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--vw-space-1)' }}>
            {COMMON_PLACEHOLDERS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`vw-btn vw-btn-xs ${placeholdersInMessage.includes(p.key) ? 'vw-btn-primary' : 'vw-btn-ghost'}`}
                onClick={() => insertPlaceholder(p.key)}
                title={tf('Insert {name}', { name: p.key })}
              >
                {p.key}
              </button>
            ))}
          </div>
        </div>

        <div className="vw-user-active-row">
          <div>
            <strong>{t('Active')}</strong>
            <small>{t('Inactive templates are ignored; notifications use built-in copy.')}</small>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            className={`vw-toggle${isActive ? ' is-on' : ''}`}
            onClick={() => setIsActive((v) => !v)}
          >
            <i />
          </button>
        </div>

        {(title || message) && (
          <div className="vw-card" style={{ background: 'var(--vw-surface-alt, #f8f9fa)' }}>
            <div className="vw-card-body">
              <h4 className="vw-panel-title" style={{ marginBottom: 'var(--vw-space-2)' }}>{t('Preview')}</h4>
              <div style={{ padding: 'var(--vw-space-3)', background: '#fff', borderRadius: 'var(--vw-radius)', border: '1px solid var(--vw-line, #e2e8f0)' }}>
                <div style={{ fontWeight: 600, marginBottom: 'var(--vw-space-1)' }}>{previewTitle || 'Notification title'}</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--vw-text-secondary, var(--vw-muted))' }}>{previewMessage || 'Notification message will appear here.'}</div>
              </div>
            </div>
          </div>
        )}

        <div className="vw-modal-actions">
          <button type="button" className="vw-btn vw-btn-ghost" onClick={onClose}>{t('Cancel')}</button>
          <button type="submit" className="vw-btn vw-btn-primary" disabled={busy || (isNew && !key)}>
            {busy ? 'Saving...' : 'Save template'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
