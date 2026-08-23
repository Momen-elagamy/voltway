import client from './client';

export const getAdminUsers = (params) =>
  client.get('/auth/admin/users/', { params });

export const getAdminUser = (id) =>
  client.get(`/auth/admin/users/${id}/`);

export const updateAdminUser = (id, data) =>
  client.patch(`/auth/admin/users/${id}/`, data);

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
