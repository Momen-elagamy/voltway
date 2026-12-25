import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/notifications';
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader } from '../../components/ui';
import { timeAgo } from '../../lib/format';
import { IconCheck, IconInfo } from '../../components/icons';
import { useUi } from '../../lib/ui/UiContext';

const TYPE_KEYS = {
  booking: 'ntf.type.booking',
  charging: 'ntf.type.charging',
  payment: 'ntf.type.payment',
  dispute: 'ntf.type.dispute',
  system: 'ntf.type.system',
  general: 'ntf.type.general',
};

export default function NotificationListPage() {
  const {t, dir, lang, tl} = useUi();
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
    <div className="vw-page-container vw-customer-workspace" dir={dir}>
      <PageHeader
        title={t('ntf.title')}
        subtitle={t('ntf.subtitle')}
        actions={
          <>
            <div className="vw-segmented" role="group" aria-label={t('ntf.filterAria')}>
              <button type="button" aria-pressed={filter === 'all'} className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>{t('ntf.all')}</button>
              <button type="button" aria-pressed={filter === 'unread'} className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>{t('ntf.unread')}</button>
            </div>
            <button className="vw-btn vw-btn-ghost" onClick={() => readAllMutation.mutate()} disabled={!unreadCount || readAllMutation.isPending}>
              <IconCheck size={16} /> {t('ntf.markAll')}
            </button>
          </>
        }
      />

      {(readMutation.isError || readAllMutation.isError) && (
        <div className="vw-alert vw-alert-danger" role="alert">{t('ntf.updateFailed')}</div>
      )}

      {isError ? (
        <ErrorState message={t('ntf.loadFailed')} onRetry={() => refetch()} />
      ) : isLoading ? (
        <LoadingState />
      ) : visibleNotifications.length === 0 ? (
        <EmptyState title={t('ntf.empty')} description={t('ntf.emptyHint')} icon={<IconInfo size={34} />} />
      ) : (
        <div className="vw-customer-list">
          {visibleNotifications.map((item) => (
            <article key={item.id} className={`vw-feed-item ${item.is_read ? '' : 'unread'}`}>
              <div className="vw-feed-icon"><IconInfo size={18} /></div>
              <div className="vw-feed-content">
                <div className="vw-feed-head">
                  <h2>{tl(item.title)}</h2>
                  <Badge variant={item.is_read ? 'muted' : 'primary'}>{item.is_read ? t('ntf.read') : t('ntf.new')}</Badge>
                </div>
                <p>{tl(item.message)}</p>
                <div className="vw-feed-meta">
                  <span>{TYPE_KEYS[item.notification_type] ? t(TYPE_KEYS[item.notification_type]) : t('ntf.update')}</span>
                  <span>{timeAgo(item.created_at, lang)}</span>
                </div>
              </div>
              {!item.is_read && (
                <button className="vw-btn vw-btn-ghost vw-btn-sm" onClick={() => readMutation.mutate(item.id)} disabled={readMutation.isPending}>
                  <IconCheck size={14} /> {t('ntf.markRead')}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
