import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getAdminNotifications, deleteAdminNotification } from '../../api/admin';
import { markNotificationRead, markAllNotificationsRead } from '../../api/notifications';
import {
  Badge, ConfirmDialog, EmptyState, ErrorState, LoadingState, PageHeader,
} from '../../components/ui';
import { timeAgo } from '../../lib/format';
import { IconCheck, IconInfo, IconRefresh, IconTrash, IconEye } from '../../components/icons';
import { useToast } from '../../components/Toast';
import { useUi } from '../../lib/ui/UiContext';

const TYPE_META = {
  booking_created: { label: 'Booking', color: 'primary', icon: 'calendar' },
  booking_confirmed: { label: 'Booking', color: 'primary', icon: 'calendar' },
  booking_cancelled: { label: 'Booking', color: 'warning', icon: 'calendar' },
  booking_expired: { label: 'Booking', color: 'muted', icon: 'calendar' },
  booking_no_show: { label: 'Booking', color: 'warning', icon: 'calendar' },
  charging_started: { label: 'Charging', color: 'success', icon: 'zap' },
  charging_completed: { label: 'Charging', color: 'success', icon: 'zap' },
  payment_successful: { label: 'Payment', color: 'success', icon: 'dollar' },
  payment_failed: { label: 'Payment', color: 'danger', icon: 'dollar' },
  maintenance_created: { label: 'Maintenance', color: 'warning', icon: 'wrench' },
  maintenance_updated: { label: 'Maintenance', color: 'info', icon: 'wrench' },
  payout_requested: { label: 'Payout', color: 'info', icon: 'dollar' },
  payout_completed: { label: 'Payout', color: 'success', icon: 'dollar' },
  review_received: { label: 'Review', color: 'primary', icon: 'star' },
  station_approved: { label: 'Station', color: 'success', icon: 'check' },
  dispute_opened: { label: 'Dispute', color: 'danger', icon: 'alert' },
  dispute_resolved: { label: 'Dispute', color: 'success', icon: 'check' },
  general: { label: 'System', color: 'muted', icon: 'info' },
};

const TYPE_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'booking', label: 'Booking', types: ['booking_created', 'booking_confirmed', 'booking_cancelled', 'booking_expired', 'booking_no_show'] },
  { key: 'charging', label: 'Charging', types: ['charging_started', 'charging_completed'] },
  { key: 'payment', label: 'Payment', types: ['payment_successful', 'payment_failed'] },
  { key: 'maintenance', label: 'Maintenance', types: ['maintenance_created', 'maintenance_updated'] },
  { key: 'dispute', label: 'Dispute', types: ['dispute_opened', 'dispute_resolved'] },
  { key: 'payout', label: 'Payout', types: ['payout_requested', 'payout_completed'] },
];

function getRelatedPath(item) {
  if (item.related_station) return `/admin/stations/${item.related_station}`;
  if (item.related_booking) return `/admin/bookings`;
  if (item.related_session) return `/admin/sessions`;
  return null;
}

export default function AdminNotificationCenterPage() {
  const {t, tf, dir, lang, tl} = useUi();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-notifications', { type: typeFilter !== 'all' && typeFilter !== 'unread' ? undefined : undefined, is_read: typeFilter === 'unread' ? 'false' : undefined }],
    queryFn: () => {
      const params = {};
      if (typeFilter === 'unread') params.is_read = 'false';
      return getAdminNotifications(params).then((r) => r.data);
    },
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAdminNotification,
    onSuccess: () => {
      toast.success('Notification deleted.');
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
    onError: () => toast.error('Could not delete notification.'),
  });

  const allNotifications = data?.results || data || [];

  const visibleNotifications = useMemo(() => {
    let result = allNotifications;

    if (typeFilter === 'unread') {
      result = result.filter((n) => !n.is_read);
    } else if (typeFilter !== 'all') {
      const filterDef = TYPE_FILTERS.find((f) => f.key === typeFilter);
      if (filterDef?.types) {
        result = result.filter((n) => filterDef.types.includes(n.notification_type));
      }
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (n) => n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q),
      );
    }

    return result;
  }, [allNotifications, typeFilter, search]);

  const unreadCount = allNotifications.filter((n) => !n.is_read).length;

  return (
    <div className="vw-page-container" dir={dir}>
      <PageHeader
        title={t('Notification Center')}
        subtitle={tf('{n} unread notifications', { n: unreadCount })}
        actions={
          <div style={{ display: 'flex', gap: 'var(--vw-space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="vw-btn vw-btn-ghost" onClick={() => refetch()} title={t('Refresh')}>
              <IconRefresh size={16} />
            </button>
            <button
              className="vw-btn vw-btn-ghost"
              onClick={() => readAllMutation.mutate()}
              disabled={!unreadCount || readAllMutation.isPending}
            >
              <IconCheck size={16} /> Mark all read
            </button>
          </div>
        }
      />

      <div className="vw-filter-row" style={{ flexWrap: 'wrap', gap: 'var(--vw-space-3)' }}>
        <div className="vw-search-input" style={{ flex: '1 1 200px' }}>
          <input
            type="search"
            className="vw-input"
            placeholder={t('Search notifications...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t('Search notifications')}
          />
        </div>
        <div className="vw-segmented" role="group" aria-label={t('Filter notifications')} style={{ flexWrap: 'wrap' }}>
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={typeFilter === f.key}
              className={typeFilter === f.key ? 'active' : ''}
              onClick={() => setTypeFilter(f.key)}
            >
              {tl(f.label)}
            </button>
          ))}
        </div>
      </div>

      {(readMutation.isError || readAllMutation.isError) && (
        <div className="vw-alert vw-alert-danger" role="alert">{t('Could not update notifications. Please try again.')}</div>
      )}

      {isError ? (
        <ErrorState message={t('Could not load notifications.')} onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : visibleNotifications.length === 0 ? (
        <EmptyState
          title={t('No notifications found.')}
          description={search || typeFilter !== 'all' ? t('Try adjusting your filters.') : 'System notifications will appear here as events occur.'}
          icon={<IconInfo size={34} />}
        />
      ) : (
        <div className="vw-customer-list">
          {visibleNotifications.map((item) => {
            const meta = TYPE_META[item.notification_type] || { label: t('System'), color: 'muted' };
            const relatedPath = getRelatedPath(item);
            return (
              <article key={item.id} className={`vw-feed-item ${item.is_read ? '' : 'unread'}`}>
                <div className="vw-feed-icon">
                  <Badge variant={meta.color}>{meta.label}</Badge>
                </div>
                <div className="vw-feed-content">
                  <div className="vw-feed-head">
                    <h2>{tl(item.title)}</h2>
                    <Badge variant={item.is_read ? 'muted' : 'primary'}>{item.is_read ? 'Read' : 'New'}</Badge>
                  </div>
                  <p>{tl(item.message)}</p>
                  <div className="vw-feed-meta">
                    <code style={{ fontSize: '0.78rem' }}>{item.notification_type}</code>
                    <span>{timeAgo(item.created_at, lang)}</span>
                    {item.recipient_email && <span>to: {item.recipient_email}</span>}
                  </div>
                </div>
                <div className="vw-btn-row-nowrap">
                  {!item.is_read && (
                    <button
                      className="vw-btn vw-btn-ghost vw-btn-sm"
                      onClick={() => readMutation.mutate(item.id)}
                      disabled={readMutation.isPending}
                      title={t('Mark as read')}
                    >
                      <IconCheck size={14} />
                    </button>
                  )}
                  {relatedPath && (
                    <button
                      className="vw-btn vw-btn-ghost vw-btn-sm"
                      onClick={() => navigate(relatedPath)}
                      title={t('View related resource')}
                    >
                      <IconEye size={14} />
                    </button>
                  )}
                  <button
                    className="vw-btn vw-btn-ghost vw-btn-sm"
                    onClick={() => setDeleting(item)}
                    title={t('Delete notification')}
                    aria-label={tf('Delete notification {name}', { name: tl(item.title) })}
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t('Delete this notification?')}
        message={t('This action cannot be undone.')}
        confirmLabel={t('Delete')}
        onConfirm={() => deleteMutation.mutate(deleting.id)}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
