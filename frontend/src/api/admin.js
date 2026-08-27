import client from './client';

export const getAdminUsers = (params) =>
  client.get('/auth/admin/users/', { params });

export const updateAdminUser = (id, data) =>
  client.patch(`/auth/admin/users/${id}/`, data);

export const getAdminOwnerApplications = (params) =>
  client.get('/auth/admin/owner-applications/', { params });

export const getCustomerDashboard = () =>
  client.get('/auth/customer/dashboard/');

export const getAdminAuditLogs = (params) =>
  client.get('/auth/admin/audit-logs/', { params });

export const getAdminStations = (params) =>
  client.get('/stations/admin/', { params });

export const adminStationAction = (id, action) =>
  client.post(`/stations/admin/${id}/action/`, { action });

export const getAdminConnectors = (params) =>
  client.get('/stations/admin/connectors/', { params });

export const getAdminBookings = (params) =>
  client.get('/bookings/admin/', { params });

export const getAdminSessions = (params) =>
  client.get('/charging/admin/', { params });

export const getAdminPayments = (params) =>
  client.get('/payments/admin/', { params });

export const adminPaymentAction = (id, action, data) =>
  client.post(`/payments/admin/${id}/${action}/`, data || {});

export const getAdminPayouts = (params) =>
  client.get('/payouts/admin/', { params });

export const adminPayoutAction = (id, action, data) =>
  client.post(`/payouts/admin/${id}/${action}/`, data || {});

export const getAdminMaintenance = (params) =>
  client.get('/maintenance/admin/', { params });

export const adminMaintenanceAction = (id, action, data) =>
  client.patch(`/maintenance/admin/${id}/${action}/`, data || {});

export const getAdminReviews = (params) =>
  client.get('/reviews/admin/', { params });

export const adminReviewRespond = (id, response) =>
  client.post(`/reviews/admin/${id}/respond/`, { response });

export const getAdminDisputes = (params) =>
  client.get('/disputes/admin/', { params });

export const adminDisputeAssign = (id, userId) =>
  client.patch(`/disputes/admin/${id}/assign/`, { user_id: userId });

export const adminDisputeResolve = (id, data) =>
  client.patch(`/disputes/admin/${id}/resolve/`, data);

export const adminDisputeReject = (id, reason) =>
  client.patch(`/disputes/admin/${id}/reject/`, { reason });

export const adminDisputeMessages = (id) =>
  client.get(`/disputes/admin/${id}/messages/`);

export const adminDisputeReply = (id, body) =>
  client.post(`/disputes/admin/${id}/messages/`, { body });

/* ---- Operations center / network / analytics ---- */

export const getAdminOperations = () =>
  client.get('/admin/operations/overview/');

export const getAdminNetwork = () =>
  client.get('/admin/operations/network/');

export const getAdminAnalytics = () =>
  client.get('/admin/operations/analytics/');

export const getAdminReconciliation = () =>
  client.get('/admin/operations/reconciliation/');

/* ---- Notification templates ---- */

export const getNotificationTemplates = (params) =>
  client.get('/notifications/admin/templates/', { params });

export const createNotificationTemplate = (data) =>
  client.post('/notifications/admin/templates/', data);

export const updateNotificationTemplate = (id, data) =>
  client.patch(`/notifications/admin/templates/${id}/`, data);

export const deleteNotificationTemplate = (id) =>
  client.delete(`/notifications/admin/templates/${id}/`);

/* ---- Admin notifications ---- */

export const getAdminNotifications = (params) =>
  client.get('/notifications/admin/', { params });

export const deleteAdminNotification = (id) =>
  client.delete(`/notifications/admin/${id}/`);
