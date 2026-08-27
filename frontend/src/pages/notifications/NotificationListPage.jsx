import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notifications';
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { timeAgo } from '../../lib/format';
import { IconCheck, IconInfo } from '../../components/icons';

const TYPE_LABELS = {
  booking: 'Booking',
  charging: 'Charging',
  payment: 'Payment',
  dispute: 'Support',
  system: 'System',
  general: 'General',
};

export default function NotificationListPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => getNotifications().then((r) => r.data),
  });

  const readMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
  });

  const readAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
    },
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
            <div className="vw-segmented" role="group" aria-label="Filter notifications">
              <button type="button" aria-pressed={filter === 'all'} className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>All</button>
              <button type="button" aria-pressed={filter === 'unread'} className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>Unread</button>
            </div>
            <button className="vw-btn vw-btn-ghost" onClick={() => readAllMutation.mutate()} disabled={!unreadCount || readAllMutation.isPending}>
              <IconCheck size={16} /> Mark all read
            </button>
          </>
        }
      />

      {(readMutation.isError || readAllMutation.isError) && (
        <div className="vw-alert vw-alert-danger" role="alert">Could not update notifications. Please try again.</div>
      )}

      {isError ? (
        <ErrorState message="We couldn't load your notifications." onRetry={() => refetch()} />
      ) : isLoading ? (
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
                  <span>{TYPE_LABELS[item.notification_type] || 'Update'}</span>
                  <span>{timeAgo(item.created_at)}</span>
                </div>
              </div>
              {!item.is_read && (
                <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => readMutation.mutate(item.id)} disabled={readMutation.isPending}>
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
