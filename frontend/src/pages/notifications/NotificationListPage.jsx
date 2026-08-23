import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notifications';
import { Badge, EmptyState, LoadingState, PageHeader } from '../../components/ui';
import { IconCheck, IconInfo } from '../../components/icons';

const TYPE_LABELS = {
  booking_confirmed: 'Booking',
  booking_cancelled: 'Booking',
  charging_started: 'Charging',
  charging_completed: 'Charging',
  payment_successful: 'Payment',
  payment_failed: 'Payment',
  dispute_opened: 'Support',
  dispute_resolved: 'Support',
  general: 'General',
};

const formatDate = (iso) => {
  if (!iso) return '-';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function NotificationListPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => getNotifications().then((r) => r.data),
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = data?.results || [];
  const visibleNotifications = filter === 'unread'
    ? notifications.filter((item) => !item.is_read)
    : notifications;

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  return (
    <div className="vw-page-container vw-customer-workspace">
      <PageHeader
        title="Notifications"
        subtitle="Stay on top of booking updates, charging events, payments, and support replies."
        actions={
          <>
            <div className="vw-segmented">
              <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
              <button className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>Unread</button>
            </div>
            <button className="vw-btn vw-btn-ghost" onClick={() => readAllMutation.mutate()} disabled={!unreadCount}>
              <IconCheck size={16} /> Mark all read
            </button>
          </>
        }
      />

      {isLoading ? (
        <LoadingState />
      ) : visibleNotifications.length === 0 ? (
        <EmptyState title="No notifications here." description="Important account updates will show up as soon as they happen." icon={<IconInfo size={34} />} />
      ) : (
        <div className="vw-customer-list">
          {visibleNotifications.map((item) => (
            <article key={item.id} className={`vw-feed-item ${item.is_read ? '' : 'unread'}`}>
              <div className="vw-feed-icon"><IconInfo size={18} /></div>
              <div className="vw-feed-content">
                <div className="vw-feed-head">
                  <h2>{item.title}</h2>
                  <Badge variant={item.is_read ? 'muted' : 'primary'}>{item.is_read ? 'Read' : 'New'}</Badge>
                </div>
                <p>{item.message}</p>
                <div className="vw-feed-meta">
                  <span>{TYPE_LABELS[item.notification_type] || item.notification_type}</span>
                  <span>{formatDate(item.created_at)}</span>
                </div>
              </div>
              {!item.is_read && (
                <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => readMutation.mutate(item.id)}>
                  <IconCheck size={14} /> Read
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
