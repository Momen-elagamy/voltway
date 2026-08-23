import client from './client';

export const getNotifications = (params) =>
  client.get('/notifications/my/', { params });

export const markNotificationRead = (id) =>
  client.post(`/notifications/my/${id}/mark_read/`);

export const markAllNotificationsRead = () =>
  client.post('/notifications/my/mark_all_read/');

export const getUnreadNotificationCount = () =>
  client.get('/notifications/my/unread_count/');
