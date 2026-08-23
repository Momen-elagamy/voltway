import client from './client';

export const getDashboard = () => client.get('/owner/dashboard/');
export const getRevenueChart = (days = 7) => client.get('/owner/revenue/chart/', { params: { days } });
export const getChargerStatusSummary = () => client.get('/owner/chargers/status-summary/');
export const getRevenueSummary = () => client.get('/owner/revenue/summary/');
export const getRevenueDetail = (period = 'daily') => client.get('/owner/revenue/detail/', { params: { period } });
export const getRevenueByStation = () => client.get('/owner/revenue/by-station/');
export const getPayoutBalance = () => client.get('/owner/payouts/balance/');
export const getReport = (type, params) => client.get('/owner/reports/', { params: { type, ...params } });

export const getOwnerStations = (params) => client.get('/owner/stations/', { params });
export const getOwnerStation = (id) => client.get(`/owner/stations/${id}/`);
export const createOwnerStation = (data) => client.post('/owner/stations/', data);
export const updateOwnerStation = (id, data) => client.patch(`/owner/stations/${id}/`, data);
export const deleteOwnerStation = (id) => client.delete(`/owner/stations/${id}/`);
export const getStationChargers = (stationId) => client.get(`/owner/stations/${stationId}/chargers/`);
export const createStationCharger = (stationId, data) => client.post(`/owner/stations/${stationId}/chargers/`, data);

export const getOwnerChargers = (params) => client.get('/owner/chargers/', { params });
export const getOwnerCharger = (id) => client.get(`/owner/chargers/${id}/`);
export const updateOwnerCharger = (id, data) => client.patch(`/owner/chargers/${id}/`, data);
export const deleteOwnerCharger = (id) => client.delete(`/owner/chargers/${id}/`);

export const getOwnerBookings = (params) => client.get('/owner/bookings/', { params });
export const confirmBooking = (id) => client.post(`/owner/bookings/${id}/confirm/`);
export const cancelBooking = (id) => client.post(`/owner/bookings/${id}/cancel/`);
export const markNoShow = (id) => client.post(`/owner/bookings/${id}/mark_no_show/`);

export const getOwnerSessions = (params) => client.get('/owner/sessions/', { params });

export const getOwnerPricing = (params) => client.get('/owner/pricing/', { params });
export const createOwnerPricing = (data) => client.post('/owner/pricing/', data);
export const updateOwnerPricing = (id, data) => client.patch(`/owner/pricing/${id}/`, data);
export const deleteOwnerPricing = (id) => client.delete(`/owner/pricing/${id}/`);

export const getOwnerSchedule = (params) => client.get('/owner/schedule/', { params });
export const createOwnerSchedule = (data) => client.post('/owner/schedule/', data);
export const updateOwnerSchedule = (id, data) => client.patch(`/owner/schedule/${id}/`, data);
export const deleteOwnerSchedule = (id) => client.delete(`/owner/schedule/${id}/`);
export const bulkUpdateSchedule = (data) => client.post('/owner/schedule/bulk/', data);

export const getOwnerPayouts = (params) => client.get('/owner/payouts/', { params });
export const requestPayout = (data) => client.post('/owner/payouts/request/', data);
export const cancelPayout = (id) => client.post(`/owner/payouts/${id}/cancel/`);

export const getOwnerMaintenance = (params) => client.get('/owner/maintenance/', { params });
export const createMaintenanceTicket = (data) => client.post('/owner/maintenance/', data);
export const resolveTicket = (id) => client.patch(`/owner/maintenance/${id}/resolve/`);
export const assignTicket = (id, data) => client.patch(`/owner/maintenance/${id}/assign/`, data);
export const getTicketEvents = (id) => client.get(`/owner/maintenance/${id}/events/`);
export const createTicketEvent = (id, data) => client.post(`/owner/maintenance/${id}/events/`, data);

export const getOwnerStaff = (params) => client.get('/owner/staff/', { params });
export const addStaff = (data) => client.post('/owner/staff/', data);
export const updateStaff = (id, data) => client.patch(`/owner/staff/${id}/`, data);
export const removeStaff = (id) => client.delete(`/owner/staff/${id}/`);

export const getOwnerReviews = (params) => client.get('/owner/reviews/', { params });
export const respondToReview = (id, data) => client.post(`/owner/reviews/${id}/respond/`, data);
export const getReviewStats = () => client.get('/owner/reviews/stats/');
